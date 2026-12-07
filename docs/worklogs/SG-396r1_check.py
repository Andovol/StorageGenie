#!/usr/bin/env python3
"""SG-396r1 G1 check: counts and hashes only, never an id or value.

Runs INSIDE a one-shot storagegenie-backend:release-sg395 container
(--network none, no env_file, DATABASE_URL/STORAGE_ROOT point at scratch).
Takes --db <sqlite file> plus optional --targets-file and
--audit-before-file (both live in scratch, never printed).

Target set: import select() from /app/scripts/repair_food_kind.py (never a
second copy of the rule) — or, after a repair, read it from --targets-file.
Prints counts and hashes only. Kind/module slugs are taxonomy words.
No name, id or field value of the owner's is ever printed.
"""

from __future__ import annotations

import argparse
import hashlib
import importlib.util
import sqlite3
import subprocess
import sys
from pathlib import Path

sys.path.insert(0, "/app")
sys.path.insert(0, "/app/scripts")


def load_select():
    spec = importlib.util.spec_from_file_location(
        "repair_food_kind", "/app/scripts/repair_food_kind.py"
    )
    mod = importlib.util.module_from_spec(spec)
    assert spec is not None and spec.loader is not None
    spec.loader.exec_module(mod)  # type: ignore[union-attr]
    return mod.select


def read_ids(path: str) -> list[str]:
    out: list[str] = []
    with open(path, "r", encoding="utf-8") as f:
        for line in f:
            s = line.strip()
            if s:
                out.append(s)
    return out


def sha256_rows(rows: list[tuple]) -> str:
    h = hashlib.sha256()
    for row in rows:
        parts: list[str] = []
        for v in row:
            if v is None:
                parts.append("\x00NULL")
            elif isinstance(v, (bytes, bytearray)):
                parts.append("\x00BLOB:" + bytes(v).hex())
            else:
                parts.append("\x00T:" + str(v))
        h.update(("\x01".join(parts) + "\x02\n").encode("utf-8"))
    return h.hexdigest()


def ro(db_path: str) -> sqlite3.Connection:
    return sqlite3.connect(f"file:{db_path}?mode=ro", uri=True)


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--db", required=True, type=str)
    ap.add_argument("--targets-file", required=False, default=None, type=str)
    ap.add_argument("--audit-before-file", required=False, default=None, type=str)
    args = ap.parse_args()
    db_path: str = args.db

    # Target set.
    if args.targets_file:
        targets = read_ids(args.targets_file)
    else:
        from sqlalchemy import create_engine
        from sqlalchemy.orm import sessionmaker

        select = load_select()
        engine = create_engine(f"sqlite:///{db_path}")
        try:
            session = sessionmaker(bind=engine)()
            try:
                selected, _skipped, _by_old = select(session)
                targets = [str(x) for x in selected]
            finally:
                session.close()
        finally:
            engine.dispose()
    tset = set(targets)
    n_targets = len(targets)

    audit_before: set[str] | None = None
    if args.audit_before_file:
        audit_before = set(read_ids(args.audit_before_file))

    try:
        con = ro(db_path)
        try:
            assets = con.execute('SELECT COUNT(*) FROM "asset"').fetchone()[0]
            assertions = con.execute('SELECT COUNT(*) FROM "assertion"').fetchone()[0]
            ak_rows = con.execute('SELECT COUNT(*) FROM "asset_kind"').fetchone()[0]
            audits = con.execute('SELECT COUNT(*) FROM "audit_event"').fetchone()[0]

            kind_rows = con.execute(
                'SELECT kind, COUNT(*) FROM "asset_kind" GROUP BY kind ORDER BY kind'
            ).fetchall()
            mod_rows = con.execute(
                'SELECT module, COUNT(*) FROM "asset_kind" GROUP BY module ORDER BY module'
            ).fetchall()

            # Non-target hashes: all columns, ordered by id (asset_kind by asset_id).
            asset_cols = [r[1] for r in con.execute('PRAGMA table_info("asset")').fetchall()]
            asset_id_idx = asset_cols.index("id") if "id" in asset_cols else 0
            asset_all = con.execute('SELECT * FROM "asset" ORDER BY id').fetchall()
            asset_nt = [r for r in asset_all if str(r[asset_id_idx]) not in tset]

            asn_cols = [r[1] for r in con.execute('PRAGMA table_info("assertion")').fetchall()]
            asn_asset_idx = asn_cols.index("asset_id")
            asn_all = con.execute('SELECT * FROM "assertion" ORDER BY id').fetchall()
            asn_nt = [r for r in asn_all if str(r[asn_asset_idx]) not in tset]

            ak_cols = [r[1] for r in con.execute('PRAGMA table_info("asset_kind")').fetchall()]
            ak_asset_idx = ak_cols.index("asset_id")
            ak_order = "asset_id" if "asset_id" in ak_cols else "rowid"
            ak_all = con.execute(f'SELECT * FROM "asset_kind" ORDER BY "{ak_order}"').fetchall()
            ak_nt = [r for r in ak_all if str(r[ak_asset_idx]) not in tset]

            audit_cols = [r[1] for r in con.execute('PRAGMA table_info("audit_event")').fetchall()]
            audit_id_idx = audit_cols.index("id")
            audit_all = con.execute('SELECT * FROM "audit_event" ORDER BY id').fetchall()
            if audit_before is not None:
                audit_sel = [r for r in audit_all if str(r[audit_id_idx]) in audit_before]
            else:
                audit_sel = audit_all

            # Target rows.
            if n_targets:
                ph = ",".join(["?"] * n_targets)
                tlist = list(tset)
                targets_fb = con.execute(
                    f'SELECT COUNT(*) FROM "asset" WHERE id IN ({ph}) AND asset_type=\'food_beverages\'',
                    tlist,
                ).fetchone()[0]
                targets_ak_ok = con.execute(
                    f"SELECT COUNT(*) FROM \"asset_kind\" WHERE asset_id IN ({ph}) "
                    "AND kind='food_beverages' AND module='pantry' "
                    "AND source_assertion_id IS NULL",
                    tlist,
                ).fetchone()[0]
                at_rows = con.execute(
                    f"SELECT review_state, source_type, COUNT(*) FROM \"assertion\" "
                    f"WHERE asset_id IN ({ph}) AND field_path='asset_type' "
                    "GROUP BY review_state, source_type ORDER BY review_state, source_type",
                    tlist,
                ).fetchall()
                classif_n = con.execute(
                    f"SELECT COUNT(*) FROM \"assertion\" WHERE asset_id IN ({ph}) "
                    "AND field_path LIKE '%classification%'",
                    tlist,
                ).fetchone()[0]
            else:
                targets_fb = 0
                targets_ak_ok = 0
                at_rows = []
                classif_n = 0
            repair_audits = con.execute(
                "SELECT COUNT(*) FROM \"audit_event\" WHERE actor='repair-d65'"
            ).fetchone()[0]

            ic_rows = con.execute("PRAGMA integrity_check").fetchall()
            ic = ic_rows[0][0] if len(ic_rows) == 1 else f"ERRORS:{len(ic_rows)}"
            fk_n = len(con.execute("PRAGMA foreign_key_check").fetchall())
            try:
                rev = con.execute("SELECT version_num FROM alembic_version").fetchone()[0]
            except Exception:
                rev = "MISSING"
        finally:
            con.close()
    except Exception as e:
        print(f"STOP unreadable {type(e).__name__}")
        return 2

    asset_nt_h = sha256_rows(asset_nt)
    asn_nt_h = sha256_rows(asn_nt)
    ak_nt_h = sha256_rows(ak_nt)
    audit_h = sha256_rows(audit_sel)

    # Parity reuse: run SG-388_parity.py on the same --db path.
    parity_candidates = [
        "/worklogs/SG-388_parity.py",
        "/app/docs/worklogs/SG-388_parity.py",
        "docs/worklogs/SG-388_parity.py",
        "/github/workspace/docs/worklogs/SG-388_parity.py",
    ]
    parity_path: str | None = None
    for c in parity_candidates:
        if Path(c).exists():
            parity_path = c
            break
    mismatch_a = mismatch_bk = mismatch_bm = mismatch_bw = mismatch_c = "?"
    if parity_path is not None:
        try:
            r = subprocess.run(
                [sys.executable, parity_path, "--db", db_path],
                capture_output=True,
                text=True,
                timeout=120,
            )
            for line in (r.stdout or "").splitlines():
                if "=" in line and not line.startswith("["):
                    k, _, v = line.partition("=")
                    k = k.strip()
                    if k == "mismatch_a":
                        mismatch_a = v.strip()
                    elif k == "mismatch_b_kind":
                        mismatch_bk = v.strip()
                    elif k == "mismatch_b_module":
                        mismatch_bm = v.strip()
                    elif k == "mismatch_b_winner":
                        mismatch_bw = v.strip()
                    elif k == "mismatch_c":
                        mismatch_c = v.strip()
        except Exception:
            pass

    print(f"assets={assets}")
    print(f"assertions={assertions}")
    print(f"asset_kind_rows={ak_rows}")
    print(f"audit_events={audits}")
    print(f"targets={n_targets}")
    for k, n in kind_rows:
        print(f"kind:{k}={n}")
    for m, n in mod_rows:
        label = "NULL" if m is None else str(m)
        print(f"module:{label}={n}")
    print(f"parity_a={mismatch_a}")
    print(f"parity_b_kind={mismatch_bk}")
    print(f"parity_b_module={mismatch_bm}")
    print(f"parity_b_winner={mismatch_bw}")
    print(f"parity_c={mismatch_c}")
    print(f"asset_nontarget_sha256={asset_nt_h}")
    print(f"assertion_nontarget_sha256={asn_nt_h}")
    print(f"asset_kind_nontarget_sha256={ak_nt_h}")
    print(f"audit_before_sha256={audit_h}")
    print(f"targets_food_beverages={targets_fb}")
    print(f"targets_kind_ok={targets_ak_ok}")
    for rs, st, n in at_rows:
        print(f"target_asset_type:{rs}/{st}={n}")
    print(f"target_classification={classif_n}")
    print(f"audit_repair_d65={repair_audits}")
    print(f"integrity_check={ic}")
    print(f"foreign_key_check={fk_n}")
    print(f"alembic_revision={rev}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
