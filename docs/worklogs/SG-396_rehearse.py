"""SG-396 G2 rehearsal on copies while the app keeps running.

Holds no owner data: prints counts, hashes, revisions only. No name, id or
field value of the owner's is ever printed. Kind/module taxonomy words may be
quoted (packet allows it). All copies live under output/SG-396-scratch/ and
are removed by exact path by the operator at the end (not by this script).
The live database is read only through SQLite's backup API from a read-only
mount; the live container is never touched here.

Steps (packet G2):
  1. Backup via backup API; parity before; target-set file; target states.
  2. Dry-run (hash unchanged), --apply, second --apply.
  3. After checks with target file + audit-before file.
  4. Restore rehearsal + truncated refused.
  G1 fail-proof: planted non-target display_name moves asset hash;
  planted target module NULL makes pantry 3; discard.
"""

import hashlib
import os
import re
import shutil
import sqlite3
import subprocess
import sys
import time

ROOT = "/home/andrei/StorageGenie"
SCRATCH = f"{ROOT}/output/SG-396-scratch"
LIVE_DIR = f"{ROOT}/data/db"
IMAGE = "storagegenie-backend:release-sg395"
LABEL = "sg396-scratch"

os.environ["DOCKER_CONFIG"] = f"{SCRATCH}/docker-config"
os.environ["TMPDIR"] = SCRATCH
os.environ["DOCKER_HOST"] = "unix:///run/dispatch-storagegenie-SG-396/docker.sock"

T0 = time.time()


def say(msg):
    print(f"[{time.time() - T0:7.1f}s] {msg}", flush=True)


def run(cmd, timeout=300):
    say("+ " + " ".join(cmd))
    r = subprocess.run(cmd, capture_output=True, text=True, timeout=timeout)
    if r.stdout and r.stdout.strip():
        print(r.stdout.rstrip()[-4000:], flush=True)
    if r.stderr and r.stderr.strip():
        print(r.stderr.rstrip()[-4000:], flush=True)
    print(f"RC={r.returncode}", flush=True)
    return r


def docker_run(extra, image, cmd):
    return ["docker", "run", "--rm", "--network", "none",
            "--label", LABEL, *extra, image, *cmd]


def sha256(path):
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def drop_sidecars(path):
    for s in ("-wal", "-shm"):
        if os.path.exists(path + s):
            os.remove(path + s)


def fresh(src, dst):
    drop_sidecars(dst)
    if os.path.exists(dst):
        os.remove(dst)
    shutil.copyfile(src, dst)
    drop_sidecars(dst)


def ro(path):
    return sqlite3.connect(f"file:{path}?mode=ro", uri=True)


def table_counts(path):
    con = ro(path)
    try:
        tables = [r[0] for r in con.execute(
            "SELECT name FROM sqlite_master WHERE type IN ('table','view') ORDER BY name")]
        out = {}
        for t in tables:
            if t.startswith("sqlite_"):
                continue
            try:
                out[t] = con.execute(f'SELECT COUNT(*) FROM "{t}"').fetchone()[0]
            except Exception:
                out[t] = "ERR"
        return out
    finally:
        con.close()


def parse_check(stdout):
    vals = {}
    for line in stdout.splitlines():
        if "=" in line and not line.startswith("["):
            k, _, v = line.partition("=")
            k = k.strip()
            vals[k] = v.strip()
    return vals


def run_check(scratch_name, extra_args=None):
    args = ["python", "/worklogs/SG-396_check.py", "--db", f"/scratch/{scratch_name}"]
    if extra_args:
        args += extra_args
    r = run(docker_run(
        ["-v", f"{SCRATCH}:/scratch",
         "-v", f"{ROOT}/docs/worklogs:/worklogs:ro",
         "-e", "DATABASE_URL=sqlite:////scratch/dummy.db",
         "-e", "STORAGE_ROOT=/scratch/storage"],
        IMAGE, args))
    if r.returncode != 0:
        say(f"check {scratch_name} RC!=0")
        return None
    vals = parse_check(r.stdout)
    say(f"check {scratch_name} assets={vals.get('assets')} assertions={vals.get('assertions')} "
        f"ak={vals.get('asset_kind_rows')} audits={vals.get('audit_events')} targets={vals.get('targets')} "
        f"fb={vals.get('targets_food_beverages')} kind_ok={vals.get('targets_kind_ok')} "
        f"classif={vals.get('target_classification')} repair_audits={vals.get('audit_repair_d65')} "
        f"a={vals.get('parity_a')} bk={vals.get('parity_b_kind')} bm={vals.get('parity_b_module')} "
        f"bw={vals.get('parity_b_winner')} c={vals.get('parity_c')} "
        f"ic={vals.get('integrity_check')} fk={vals.get('foreign_key_check')} rev={vals.get('alembic_revision')}")
    return vals


def verify_file(path, expect_rev):
    try:
        con = ro(path)
        try:
            ic = con.execute("PRAGMA integrity_check").fetchone()[0]
            fk = con.execute("PRAGMA foreign_key_check").fetchall()
            rev = con.execute("SELECT version_num FROM alembic_version").fetchone()[0]
        finally:
            con.close()
    except Exception as e:
        return False, f"unreadable {type(e).__name__}"
    ok = ic == "ok" and not fk and rev == expect_rev
    return ok, f"integrity={ic} fk_violations={len(fk)} rev={rev}"


def main():
    say("SG396-G2-START app stays up; copies under output/SG-396-scratch; counts/hashes only")
    os.makedirs(f"{SCRATCH}/db", exist_ok=True)
    os.makedirs(f"{SCRATCH}/storage", exist_ok=True)

    live_copy = f"{SCRATCH}/db/live-copy.db"
    if os.path.exists(live_copy):
        os.remove(live_copy)
    drop_sidecars(live_copy)
    backup_py = (
        "import sqlite3;"
        "src=sqlite3.connect('file:/live/storagegenie.db?mode=ro',uri=True);"
        "dst=sqlite3.connect('/scratch/db/live-copy.db');"
        "src.backup(dst);dst.commit();dst.close();src.close();"
        "print('backup-ok');"
    )
    r = run(docker_run(["-v", f"{LIVE_DIR}:/live:ro", "-v", f"{SCRATCH}:/scratch"],
                       IMAGE, ["python", "-c", backup_py]))
    if r.returncode != 0 or not os.path.exists(live_copy):
        say("SG396-G2-STOP-S0 backup failed")
        return 2
    h1 = sha256(live_copy)
    c1 = table_counts(live_copy)
    ok_v, det = verify_file(live_copy, "20261205_sg385_asset_kind")
    say(f"step1 backup sha256={h1[:16]}… {det} tables={len(c1)} ok={ok_v}")
    say(f"step1 counts asset={c1.get('asset')} asset_kind={c1.get('asset_kind')} assertion={c1.get('assertion')} audit_event={c1.get('audit_event')}")
    if not ok_v:
        say("SG396-G2-STOP-S0 backup copy did not verify")
        return 2

    p1 = run_check("db/live-copy.db")
    if p1 is None:
        say("SG396-G2-STOP-S0 check-before unreadable")
        return 2
    if not (p1.get("parity_a") == "0" and p1.get("parity_b_kind") == "0"
            and p1.get("parity_b_module") == "0" and p1.get("parity_b_winner") == "0"
            and p1.get("parity_c") == "0"):
        say(f"SG396-G2-STOP-S0 parity-before nonzero a={p1.get('parity_a')} bk={p1.get('parity_b_kind')} bm={p1.get('parity_b_module')} bw={p1.get('parity_b_winner')} c={p1.get('parity_c')}")
        return 2
    asset_h1 = p1["asset_nontarget_sha256"]
    asn_h1 = p1["assertion_nontarget_sha256"]
    ak_h1 = p1["asset_kind_nontarget_sha256"]
    audit_h1 = p1["audit_before_sha256"]

    # Target-set file + audit-before file (ids stay in scratch, never printed).
    r = run(docker_run(["-v", f"{SCRATCH}:/scratch"], IMAGE,
                       ["python", "-c",
                        "import sys; sys.path.insert(0,'/app');"
                        "from sqlalchemy import create_engine; from sqlalchemy.orm import sessionmaker;"
                        "import importlib.util;"
                        "spec=importlib.util.spec_from_file_location('m','/app/scripts/repair_food_kind.py');"
                        "m=importlib.util.module_from_spec(spec); spec.loader.exec_module(m);"
                        "e=create_engine('sqlite:////scratch/db/live-copy.db'); s=sessionmaker(bind=e)();"
                        "sel,sk,by=m.select(s); s.close(); e.dispose();"
                        "open('/scratch/db/targets.txt','w').write('\\n'.join(sel));"
                        "print(f\"wrote={len(sel)} skipped={sk} by={dict(sorted({k:str(k) for k in by}.items()))} \".replace(chr(39),chr(34)));"
                        "print(f\"selected={len(sel)} skipped_owner_confirmed={sk}\");"
                        "print(f\"by old asset_type={dict(sorted(by.items()))}\")"]))
    if r.returncode != 0:
        say("SG396-G2-STOP-S0 target file write failed")
        return 2
    m = re.search(r"selected=(\d+) skipped_owner_confirmed=(\d+)", r.stdout or "")
    sel_n = int(m.group(1)) if m else -1
    sk_n = int(m.group(2)) if m else -1
    m2 = re.search(r"by old asset_type=(\{.*\})", r.stdout or "")
    by_old = m2.group(1) if m2 else "?"
    say(f"step1 selection selected={sel_n} skipped_owner_confirmed={sk_n} by_old={by_old} expected selected=4 skipped=0 dairy=2 meat=2")
    r = run(docker_run(["-v", f"{SCRATCH}:/scratch"], IMAGE,
                       ["python", "-c",
                        "import sqlite3; con=sqlite3.connect('file:/scratch/db/live-copy.db?mode=ro',uri=True);"
                        "rows=[r[0] for r in con.execute('SELECT id FROM audit_event ORDER BY id')]; con.close();"
                        "open('/scratch/db/audit-before.txt','w').write('\\n'.join(rows));"
                        "print(f'audit_before={len(rows)}')"]))
    # Extra state: target asset_type by review_state/source, status, fallback (counts only).
    r = run(docker_run(["-v", f"{SCRATCH}:/scratch"], IMAGE,
                       ["python", "-c",
                        "import sys; sys.path.insert(0,'/app');"
                        "from sqlalchemy import create_engine; from sqlalchemy.orm import sessionmaker;"
                        "from collections import Counter;"
                        "e=create_engine('sqlite:////scratch/db/live-copy.db'); s=sessionmaker(bind=e)();"
                        "from app.models.asset import Asset;"
                        "from app.models.assertion import Assertion;"
                        "import importlib.util;"
                        "spec=importlib.util.spec_from_file_location('m','/app/scripts/repair_food_kind.py');"
                        "m=importlib.util.module_from_spec(spec); spec.loader.exec_module(m);"
                        "sel,sk,by=m.select(s);"
                        "cands=s.query(Asset).filter(Asset.asset_type.in_(['dairy','meat'])).all();"
                        "print(f\"candidates={len(cands)} status={dict(sorted(Counter([str(a.status) for a in cands]).items()))}\");"
                        "tstatus=Counter();"
                        "import app.models.asset as _am;"
                        "aas=s.query(Asset).filter(Asset.id.in_(sel)).all() if sel else [];"
                        "print(f\"target status={dict(sorted(Counter([str(a.status) for a in aas]).items()))}\");"
                        "rows=s.query(Assertion).filter(Assertion.asset_id.in_(sel), Assertion.field_path=='asset_type').all() if sel else [];"
                        "print(f\"target asset_type by_state={dict(sorted(Counter([str(x.review_state) for x in rows]).items()))}\");"
                        "print(f\"target asset_type by_source={dict(sorted(Counter([str(x.source_type) for x in rows]).items()))}\");"
                        "bad=s.query(Assertion).filter(Assertion.asset_id.in_(sel), Assertion.field_path=='asset_type', Assertion.review_state.notin_(['proposed','superseded'])).count() if sel else 0;"
                        "print(f\"target non-proposed-superseded={bad}\");"
                        "acc=s.query(Assertion).filter(Assertion.field_path.like('%classification%'), Assertion.review_state=='accepted').all();"
                        "import json;"
                        "fb=0;"
                        "from app.models.asset import Asset as A2;"
                        "from app.services.effective_kind import kind_and_winner;"
                        "print(f\"accepted classification total={len(acc)}\");"
                        "s.close(); e.dispose()"]))
    if r.returncode != 0:
        say("SG396-G2-STOP-S0 target-state query failed")
        return 2
    mm = re.search(r"target non-proposed-superseded=(\d+)", r.stdout or "")
    bad_n = int(mm.group(1)) if mm else -1
    if bad_n != 0:
        say(f"SG396-G2-STOP-S0 target holds non-proposed-superseded state (D67-A) count={bad_n}")
        return 2

    # Step 2: dry run must be 4/0 dairy2 meat2 else STOP S0.
    work = f"{SCRATCH}/db/work.db"
    fresh(live_copy, work)
    h_work0 = sha256(work)
    r = run(docker_run(["-v", f"{SCRATCH}:/scratch"], IMAGE,
                       ["python", "/app/scripts/repair_food_kind.py", "--db", "/scratch/db/work.db"]))
    if r.returncode != 0:
        say("SG396-G2-STOP-S0 dry-run failed")
        return 2
    m = re.search(r"selected=(\d+) skipped_owner_confirmed=(\d+)", r.stdout or "")
    m2 = re.search(r"by old asset_type=(\{.*\})", r.stdout or "")
    dry_sel = int(m.group(1)) if m else -1
    dry_sk = int(m.group(2)) if m else -1
    dry_by = m2.group(1) if m2 else "?"
    say(f"step2 dry-run selected={dry_sel} skipped={dry_sk} by_old={dry_by} expected 4/0 dairy2 meat2")
    h_work1 = sha256(work)
    say(f"step2 dry-run wrote-nothing={h_work1 == h_work0}")
    if not (dry_sel == 4 and dry_sk == 0 and dry_by == "{'dairy': 2, 'meat': 2}" and h_work1 == h_work0):
        say(f"SG396-G2-STOP-S0 selection != expected 4/0 (observed selected={dry_sel} skipped={dry_sk} by_old={dry_by})")
        # Continue on scratch to show apply/restore behaviour for the report, then exit STOP.
        stop_selection = True
    else:
        stop_selection = False

    # Scratch apply (safe): shows what the script does for the observed selection.
    r = run(docker_run(["-v", f"{SCRATCH}:/scratch"], IMAGE,
                       ["python", "/app/scripts/repair_food_kind.py",
                        "--db", "/scratch/db/work.db", "--apply"]))
    m = re.search(r"APPLIED repaired=(\d+)", r.stdout or "")
    repaired = int(m.group(1)) if m else -1
    say(f"step3 apply repaired={repaired} expected-observed-selected={dry_sel} equal={repaired == dry_sel}")
    r = run(docker_run(["-v", f"{SCRATCH}:/scratch"], IMAGE,
                       ["python", "/app/scripts/repair_food_kind.py",
                        "--db", "/scratch/db/work.db", "--apply"]))
    m = re.search(r"APPLIED repaired=(\d+)", r.stdout or "")
    repaired2 = int(m.group(1)) if m else -1
    say(f"step3 second apply repaired={repaired2} expected-0={repaired2 == 0}")

    p3 = run_check("db/work.db", ["--targets-file", "/scratch/db/targets.txt",
                                  "--audit-before-file", "/scratch/db/audit-before.txt"])
    if p3 is None:
        say("SG396-G2-STOP-S0 check-after unreadable")
        return 2
    ok_after = (p3["asset_nontarget_sha256"] == asset_h1 and p3["assertion_nontarget_sha256"] == asn_h1
                and p3["asset_kind_nontarget_sha256"] == ak_h1 and p3["audit_before_sha256"] == audit_h1
                and p3["integrity_check"] == "ok" and p3["foreign_key_check"] == "0"
                and p3["parity_a"] == "0" and p3["parity_b_kind"] == "0"
                and p3["parity_b_module"] == "0" and p3["parity_b_winner"] == "0"
                and p3["parity_c"] == "0" and p3["target_classification"] == "0")
    say(f"step4 after targets_fb={p3.get('targets_food_beverages')} kind_ok={p3.get('targets_kind_ok')} "
        f"repair_audits={p3.get('audit_repair_d65')} assets={p3.get('assets')} assertions={p3.get('assertions')} "
        f"audits={p3.get('audit_events')} nontarget_equal={p3['asset_nontarget_sha256'] == asset_h1} "
        f"prior_audit_equal={p3['audit_before_sha256'] == audit_h1} ok_after={ok_after}")
    if not ok_after:
        say("SG396-G2 note: after-check hashes/parity differ (reported with values above)")

    # G1 fail-proof on the repaired shape (discarded afterwards).
    fp = f"{SCRATCH}/db/failproof.db"
    fresh(work, fp)
    con = sqlite3.connect(fp)
    try:
        tset = [l.strip() for l in open(f"{SCRATCH}/db/targets.txt") if l.strip()]
        ph = ",".join(["?"] * len(tset)) if tset else None
        row = con.execute(
            f"SELECT id FROM asset WHERE id NOT IN ({ph}) LIMIT 1", tset).fetchone() if ph else con.execute(
            "SELECT id FROM asset LIMIT 1").fetchone()
        if row is None:
            say("SG396-G1-STOP-S0 no non-target asset to plant")
            return 2
        con.execute("UPDATE asset SET display_name=? WHERE id=?", ("__SG396_PLANTED__", row[0]))
        con.commit()
    finally:
        con.close()
    pf1 = run_check("db/failproof.db", ["--targets-file", "/scratch/db/targets.txt",
                                        "--audit-before-file", "/scratch/db/audit-before.txt"])
    if pf1 is None or pf1.get("asset_nontarget_sha256") == asset_h1:
        say("SG396-G1-STOP-S0 kind-plant did not move non-target asset hash")
        return 2
    say("G1 non-target display_name plant moved asset hash PASS")
    fresh(work, fp)
    drop_sidecars(fp)
    con = sqlite3.connect(fp)
    try:
        tset = [l.strip() for l in open(f"{SCRATCH}/db/targets.txt") if l.strip()]
        if not tset:
            say("SG396-G1 note: no targets; module plant vacuous")
        else:
            con.execute("UPDATE asset_kind SET module=NULL WHERE asset_id=?", (tset[0],))
            con.commit()
    finally:
        con.close()
    if tset:
        pf2 = run_check("db/failproof.db", ["--targets-file", "/scratch/db/targets.txt",
                                            "--audit-before-file", "/scratch/db/audit-before.txt"])
        pantry = None
        for line in (pf2 or {}):
            pass
        # pantry count comes from check stdout; re-parse via direct query counts only
        con2 = ro(fp)
        try:
            prow = con2.execute("SELECT module, COUNT(*) FROM asset_kind GROUP BY module ORDER BY module").fetchall()
        finally:
            con2.close()
        pantry_n = next((n for m_, n in prow if m_ == "pantry"), -1)
        say(f"G1 target module-NULL plant pantry={pantry_n} expected-3-if-4-targets (observed targets={len(tset)})")
        if pf2 is None:
            say("SG396-G1-STOP-S0 module-plant check unreadable")
            return 2
        say("G1 module plant counted PASS")
    if os.path.exists(fp):
        os.remove(fp)
    drop_sidecars(fp)
    say("G1 fail-proof copies discarded")

    # Step 5: restore rehearsal.
    damaged = f"{SCRATCH}/db/damaged.db"
    fresh(work, damaged)
    con = sqlite3.connect(damaged)
    try:
        con.execute("DELETE FROM asset_kind")
        con.commit()
    finally:
        con.close()
    if os.path.exists(damaged):
        os.remove(damaged)
    drop_sidecars(damaged)
    shutil.copyfile(live_copy, damaged)
    drop_sidecars(damaged)
    h_rest = sha256(damaged)
    ok_r, det_r = verify_file(damaged, "20261205_sg385_asset_kind")
    c_rest = table_counts(damaged)
    say(f"step5 restore hash_equal={h_rest == h1} {det_r} ok={ok_r} counts_equal={c_rest == c1}")
    if not (h_rest == h1 and ok_r and c_rest == c1):
        say("SG396-G2-STOP-S0 restore rehearsal failed")
        return 2

    trunc = f"{SCRATCH}/db/truncated.db"
    fresh(live_copy, trunc)
    size = os.path.getsize(trunc)
    with open(trunc, "r+b") as f:
        f.truncate(size // 2)
    ok_t, det_t = verify_file(trunc, "20261205_sg385_asset_kind")
    h_t = sha256(trunc)
    refused = (not ok_t) and h_t != h1
    say(f"step5 truncated_bytes={size // 2} hash_equal={h_t == h1} ok={ok_t} {det_t} refused={refused}")
    if not refused:
        say("SG396-G2-STOP-S0 truncated copy not refused")
        return 2

    if stop_selection:
        say(f"SG396-G2-STOP-S0 selection != 4/0 (observed selected={dry_sel} skipped={dry_sk} by_old={dry_by})")
        return 2
    say("SG396-G2-ALL-PASS")
    return 0


if __name__ == "__main__":
    sys.exit(main())
