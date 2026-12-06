#!/usr/bin/env python3
"""SG-388 G1 parity: asset_kind rows equal today's rule, counts only.

Runs INSIDE a one-shot storagegenie-backend:release-sg386 container
(--network none, no env_file, DATABASE_URL/STORAGE_ROOT point at scratch).
Takes --db <sqlite file>. Prints counts only, never an id or owner value.
Kind/module taxonomy words may appear only as aggregated mismatch evidence
(the packet allows quoting kind names); no id, name or field value is printed.

Checks:
  assets, asset_kind_rows, assets_without_row, rows_without_asset
  (a) row kind vs SQL effective_kinds_for_ids
  (b) row kind/module/source_assertion_id vs Python kind_and_winner + MODULE_FOR_KIND
      reported as b_kind / b_module / b_winner mismatch counts
  (c) SQL vs Python kind for every asset, row or not
  sha256 over asset and assertion (all columns, rows ordered by id)
  integrity_check, foreign_key_check count, alembic revision.
Exit 0 always on a readable file; exit 2 when the file cannot be read.
Mismatches are reported as counts, never repaired.
"""

from __future__ import annotations

import argparse
import hashlib
import sqlite3
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] if Path(__file__).name != "SG-388_parity.py" else "/app"))


def sha256_table(ro_path: str, table: str) -> str:
    con = sqlite3.connect(f"file:{ro_path}?mode=ro", uri=True)
    try:
        cur = con.execute(f'SELECT * FROM "{table}" ORDER BY id')
        h = hashlib.sha256()
        for row in cur.fetchall():
            parts = []
            for v in row:
                if v is None:
                    parts.append("\x00NULL")
                elif isinstance(v, (bytes, bytearray)):
                    parts.append("\x00BLOB:" + bytes(v).hex())
                else:
                    parts.append("\x00T:" + str(v))
            h.update(("\x01".join(parts) + "\x02\n").encode("utf-8"))
        return h.hexdigest()
    finally:
        con.close()


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--db", required=True, type=str)
    args = ap.parse_args()
    db_path = args.db

    # Read-only probe first: integrity, FK, revision, counts, hashes.
    try:
        con = sqlite3.connect(f"file:{db_path}?mode=ro", uri=True)
        try:
            assets = con.execute('SELECT COUNT(*) FROM "asset"').fetchone()[0]
            ak_rows = con.execute('SELECT COUNT(*) FROM "asset_kind"').fetchone()[0]
            assets_without = con.execute(
                'SELECT COUNT(*) FROM "asset" WHERE id NOT IN (SELECT asset_id FROM "asset_kind")'
            ).fetchone()[0]
            rows_without = con.execute(
                'SELECT COUNT(*) FROM "asset_kind" WHERE asset_id NOT IN (SELECT id FROM "asset")'
            ).fetchone()[0]
            ic_rows = con.execute("PRAGMA integrity_check").fetchall()
            ic = ic_rows[0][0] if len(ic_rows) == 1 else f"ERRORS:{len(ic_rows)}"
            fk_violations = len(con.execute("PRAGMA foreign_key_check").fetchall())
            try:
                rev = con.execute("SELECT version_num FROM alembic_version").fetchone()[0]
            except Exception:
                rev = "MISSING"
        finally:
            con.close()
        asset_h = sha256_table(db_path, "asset")
        assertion_h = sha256_table(db_path, "assertion")
    except Exception as e:
        print(f"STOP unreadable {type(e).__name__}")
        return 2

    # Rule comparison via the serving image's own code.
    try:
        from sqlalchemy import create_engine
        from sqlalchemy.orm import sessionmaker

        from app.models.asset import Asset
        from app.models.asset_kind import AssetKind
        from app.models.assertion import Assertion
        from app.services.asset_kind import MODULE_FOR_KIND
        from app.services.effective_kind import effective_kinds_for_ids, kind_and_winner

        engine = create_engine(f"sqlite:///file:{db_path}?mode=ro&uri=true")
        try:
            db = sessionmaker(bind=engine)()
            try:
                asset_rows = db.query(Asset.id, Asset.asset_type).order_by(Asset.id).all()
                asset_ids = [str(r[0]) for r in asset_rows]
                asset_type_of = {str(r[0]): str(r[1]) for r in asset_rows}
                kind_rows = db.query(AssetKind).all()
                kind_of = {str(r.asset_id): r for r in kind_rows}
                sql_kinds = effective_kinds_for_ids(db, asset_ids)

                mismatch_a = 0
                mismatch_b_kind = 0
                mismatch_b_module = 0
                mismatch_b_winner = 0
                mismatch_c = 0
                kinds_involved: set[str] = set()

                # (c) SQL vs Python for every asset, row or not.
                py_kind_of: dict[str, str] = {}
                winner_of: dict[str, str | None] = {}
                for aid in asset_ids:
                    arows = db.query(Assertion).filter_by(asset_id=aid).all()
                    py_kind, winner = kind_and_winner(arows, asset_type_of[aid])
                    py_kind_of[aid] = py_kind
                    winner_of[aid] = winner
                    if sql_kinds.get(aid) != py_kind:
                        mismatch_c += 1
                        kinds_involved.add(f"sql={sql_kinds.get(aid)}|py={py_kind}")

                # (a)(b) per asset with a row.
                for aid, row in kind_of.items():
                    if aid not in asset_type_of:
                        continue
                    sql_kind = sql_kinds.get(aid)
                    if row.kind != sql_kind:
                        mismatch_a += 1
                        kinds_involved.add(f"row={row.kind}|sql={sql_kind}")
                    py_kind = py_kind_of.get(aid)
                    winner = winner_of.get(aid)
                    if row.kind != py_kind:
                        mismatch_b_kind += 1
                        kinds_involved.add(f"row={row.kind}|py={py_kind}")
                    exp_module = MODULE_FOR_KIND.get(py_kind) if py_kind is not None else None
                    if (row.module or None) != (exp_module or None):
                        mismatch_b_module += 1
                        kinds_involved.add(f"mod={row.module}|exp={exp_module}")
                    row_winner = str(row.source_assertion_id) if row.source_assertion_id else None
                    if row_winner != winner:
                        mismatch_b_winner += 1
                        kinds_involved.add("winner-mismatch")
            finally:
                db.close()
        finally:
            engine.dispose()
    except Exception as e:
        print(f"STOP rule-compare failed {type(e).__name__}")
        return 2

    print(f"assets={assets}")
    print(f"asset_kind_rows={ak_rows}")
    print(f"assets_without_row={assets_without}")
    print(f"rows_without_asset={rows_without}")
    print(f"mismatch_a={mismatch_a}")
    print(f"mismatch_b_kind={mismatch_b_kind}")
    print(f"mismatch_b_module={mismatch_b_module}")
    print(f"mismatch_b_winner={mismatch_b_winner}")
    print(f"mismatch_c={mismatch_c}")
    print(f"asset_sha256={asset_h}")
    print(f"assertion_sha256={assertion_h}")
    print(f"integrity_check={ic}")
    print(f"foreign_key_check={fk_violations}")
    print(f"alembic_revision={rev}")
    if mismatch_a or mismatch_b_kind or mismatch_b_module or mismatch_b_winner or mismatch_c:
        # Taxonomy words only (kind/module names), never ids or owner values.
        print(f"kinds_involved={sorted(kinds_involved)[:10]}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
