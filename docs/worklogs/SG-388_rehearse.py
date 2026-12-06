"""SG-388 G2 rehearsal on copies while the app keeps running.

Holds no owner data: prints counts, hashes, revisions only. No name, id or
field value of the owner's is ever printed. Kind/module taxonomy words may be
quoted from the backfill script's own counts (packet allows it). All copies
live under output/SG-388-scratch/ and are removed by exact path by the
operator at the end (not by this script). The live database is read only
through SQLite's backup API from a read-only mount; the live container is
never touched here.

Steps (packet G2):
  1. Backup via backup API; parity before.
  2. Dry-run (hash unchanged), --apply (inserted == missing), second --apply (0).
  3. Parity after: all zero, checksums equal, integrity ok, FK 0.
  4. Restore rehearsal + truncated refused.
  G1 fail-proof lives here too (same backfilled copy shape): plant a wrong
  kind (mismatch counts 1) and separately a NULL winner (mismatch 1); discard.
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
SCRATCH = f"{ROOT}/output/SG-388-scratch"
LIVE_DIR = f"{ROOT}/data/db"
IMAGE = "storagegenie-backend:release-sg386"
LABEL = "sg388-scratch"
PARITY_HOST = f"{ROOT}/docs/worklogs/SG-388_parity.py"

os.environ["DOCKER_CONFIG"] = f"{SCRATCH}/docker-config"
os.environ["TMPDIR"] = SCRATCH
os.environ["DOCKER_HOST"] = "unix:///run/dispatch-storagegenie-SG-388/docker.sock"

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


def parse_parity(stdout):
    vals = {}
    for line in stdout.splitlines():
        if "=" in line and not line.startswith("["):
            k, _, v = line.partition("=")
            k = k.strip()
            if k in ("assets", "asset_kind_rows", "assets_without_row",
                     "rows_without_asset", "mismatch_a", "mismatch_b_kind",
                     "mismatch_b_module", "mismatch_b_winner", "mismatch_c",
                     "asset_sha256", "assertion_sha256", "integrity_check",
                     "foreign_key_check", "alembic_revision"):
                vals[k] = v.strip()
    return vals


def run_parity(scratch_name):
    r = run(docker_run(
        ["-v", f"{SCRATCH}:/scratch",
         "-v", f"{ROOT}/docs/worklogs:/worklogs:ro",
         "-e", "DATABASE_URL=sqlite:////scratch/dummy.db",
         "-e", "STORAGE_ROOT=/scratch/storage"],
        IMAGE, ["python", "/worklogs/SG-388_parity.py", "--db", f"/scratch/{scratch_name}"]))
    if r.returncode != 0:
        say(f"parity {scratch_name} RC!=0")
        return None
    vals = parse_parity(r.stdout)
    say(f"parity {scratch_name} assets={vals.get('assets')} ak={vals.get('asset_kind_rows')} "
        f"without={vals.get('assets_without_row')} orphan={vals.get('rows_without_asset')} "
        f"a={vals.get('mismatch_a')} bk={vals.get('mismatch_b_kind')} bm={vals.get('mismatch_b_module')} "
        f"bw={vals.get('mismatch_b_winner')} c={vals.get('mismatch_c')} "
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
    say("SG388-G2-START app stays up; copies under output/SG-388-scratch; counts/hashes only")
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
        say("SG388-G2-STOP-S0 backup failed")
        return 2
    h1 = sha256(live_copy)
    c1 = table_counts(live_copy)
    ok_v, det = verify_file(live_copy, "20261205_sg385_asset_kind")
    say(f"step1 backup sha256={h1[:16]}… {det} tables={len(c1)} ok={ok_v}")
    say(f"step1 counts asset={c1.get('asset')} asset_kind={c1.get('asset_kind')} assertion={c1.get('assertion')}")
    if not ok_v:
        say("SG388-G2-STOP-S0 backup copy did not verify")
        return 2

    # G2 step 1 parity.
    p1 = run_parity("db/live-copy.db")
    if p1 is None:
        say("SG388-G2-STOP-S0 parity-before unreadable")
        return 2
    try:
        assets = int(p1["assets"]); ak = int(p1["asset_kind_rows"])
        without = int(p1["assets_without_row"]); orphan = int(p1["rows_without_asset"])
        a = int(p1["mismatch_a"]); bk = int(p1["mismatch_b_kind"])
        bm = int(p1["mismatch_b_module"]); bw = int(p1["mismatch_b_winner"])
        cc = int(p1["mismatch_c"])
    except Exception:
        say("SG388-G2-STOP-S0 parity-before unparsable")
        return 2
    say(f"step1 expect without==assets-ak: {without}=={assets}-{ak} -> {without == assets - ak}")
    if without != assets - ak or orphan != 0 or a != 0 or bk != 0 or bm != 0 or bw != 0 or cc != 0:
        say(f"SG388-G2-STOP-S0 step1 parity mismatch a={a} bk={bk} bm={bm} bw={bw} c={cc} without={without} orphan={orphan}")
        return 2
    asset_h1 = p1["asset_sha256"]; assertion_h1 = p1["assertion_sha256"]

    # G2 step 2: dry run, apply, second apply.
    work = f"{SCRATCH}/db/work.db"
    fresh(live_copy, work)
    h_work0 = sha256(work)
    r = run(docker_run(["-v", f"{SCRATCH}:/scratch"], IMAGE,
                       ["python", "/app/scripts/backfill_asset_kind.py", "--db", "/scratch/db/work.db"]))
    if r.returncode != 0:
        say("SG388-G2-STOP-S0 dry-run failed")
        return 2
    m = re.search(r"missing asset_kind rows=(\d+)", r.stdout or "")
    dry_missing = int(m.group(1)) if m else -1
    say(f"step2 dry-run missing={dry_missing} expected-without={without} equal={dry_missing == without}")
    h_work1 = sha256(work)
    say(f"step2 dry-run wrote-nothing={h_work1 == h_work0}")
    if dry_missing != without or h_work1 != h_work0:
        say("SG388-G2-STOP-S0 dry-run wrote or count differs")
        return 2
    r = run(docker_run(["-v", f"{SCRATCH}:/scratch"], IMAGE,
                       ["python", "/app/scripts/backfill_asset_kind.py",
                        "--db", "/scratch/db/work.db", "--apply"]))
    if r.returncode != 0:
        say("SG388-G2-STOP-S0 apply failed")
        return 2
    m = re.search(r"APPLIED inserted=(\d+)", r.stdout or "")
    inserted = int(m.group(1)) if m else -1
    say(f"step2 apply inserted={inserted} dry={dry_missing} equal={inserted == dry_missing}")
    if inserted != dry_missing:
        say("SG388-G2-STOP-S0 apply count != dry-run")
        return 2
    r = run(docker_run(["-v", f"{SCRATCH}:/scratch"], IMAGE,
                       ["python", "/app/scripts/backfill_asset_kind.py",
                        "--db", "/scratch/db/work.db", "--apply"]))
    m = re.search(r"APPLIED inserted=(\d+)", r.stdout or "")
    inserted2 = int(m.group(1)) if m else -1
    say(f"step2 second apply inserted={inserted2} expected-0={inserted2 == 0}")
    if r.returncode != 0 or inserted2 != 0:
        say("SG388-G2-STOP-S0 second apply != 0")
        return 2

    # G2 step 3 parity after.
    p3 = run_parity("db/work.db")
    if p3 is None:
        say("SG388-G2-STOP-S0 parity-after unreadable")
        return 2
    ok_after = (p3["assets_without_row"] == "0" and p3["rows_without_asset"] == "0"
                and p3["mismatch_a"] == "0" and p3["mismatch_b_kind"] == "0"
                and p3["mismatch_b_module"] == "0" and p3["mismatch_b_winner"] == "0"
                and p3["mismatch_c"] == "0"
                and p3["asset_sha256"] == asset_h1 and p3["assertion_sha256"] == assertion_h1
                and p3["integrity_check"] == "ok" and p3["foreign_key_check"] == "0")
    say(f"step3 after without={p3.get('assets_without_row')} orphan={p3.get('rows_without_asset')} "
        f"a={p3.get('mismatch_a')} bk={p3.get('mismatch_b_kind')} bm={p3.get('mismatch_b_module')} "
        f"bw={p3.get('mismatch_b_winner')} c={p3.get('mismatch_c')} "
        f"asset_same={p3.get('asset_sha256') == asset_h1} assertion_same={p3.get('assertion_sha256') == assertion_h1}")
    if not ok_after:
        say("SG388-G2-STOP-S0 step3 after-parity failed")
        return 2

    # G1 fail-proof on the backfilled shape (discarded afterwards).
    fp = f"{SCRATCH}/db/failproof.db"
    fresh(work, fp)
    # Plant 1: wrong kind.
    con = sqlite3.connect(fp)
    try:
        row = con.execute("SELECT asset_id, kind FROM asset_kind LIMIT 1").fetchone()
        if row is None:
            say("SG388-G1-STOP-S0 no asset_kind row to plant kind mismatch")
            return 2
        wrong = "__SG388_WRONG__" if row[1] != "__SG388_WRONG__" else "__SG388_WRONG2__"
        con.execute("UPDATE asset_kind SET kind=? WHERE asset_id=?", (wrong, row[0]))
        con.commit()
    finally:
        con.close()
    pf1 = run_parity("db/failproof.db")
    if pf1 is None or pf1.get("mismatch_a") != "1" or pf1.get("mismatch_b_kind") != "1":
        say(f"SG388-G1-STOP-S0 kind-plant did not count 1 (a={pf1.get('mismatch_a') if pf1 else 'n/a'} "
            f"bk={pf1.get('mismatch_b_kind') if pf1 else 'n/a'})")
        return 2
    say("G1 kind-plant counted a=1 bk=1 PASS")
    # Plant 2: NULL winner where the rule names one.
    fresh(work, fp)
    drop_sidecars(fp)
    con = sqlite3.connect(fp)
    planted = False
    try:
        row = con.execute(
            "SELECT asset_id FROM asset_kind WHERE source_assertion_id IS NOT NULL LIMIT 1").fetchone()
        if row is None:
            say("SG388-G1 note: no winner row; winner-plant skipped as vacuous (0 winner rows)")
        else:
            con.execute("UPDATE asset_kind SET source_assertion_id=NULL WHERE asset_id=?", (row[0],))
            con.commit()
            planted = True
    finally:
        con.close()
    if planted:
        pf2 = run_parity("db/failproof.db")
        if pf2 is None or pf2.get("mismatch_b_winner") != "1":
            say(f"SG388-G1-STOP-S0 winner-plant did not count 1 (bw={pf2.get('mismatch_b_winner') if pf2 else 'n/a'})")
            return 2
        say("G1 winner-plant counted bw=1 PASS")
    if os.path.exists(fp):
        os.remove(fp)
    drop_sidecars(fp)
    say("G1 fail-proof copies discarded")

    # G2 step 4: restore rehearsal.
    damaged = f"{SCRATCH}/db/damaged.db"
    fresh(work, damaged)
    con = sqlite3.connect(damaged)
    try:
        con.execute("DELETE FROM asset_kind")
        con.commit()
    finally:
        con.close()
    # Exact restore procedure: replace with the backup copy, removing -wal/-shm.
    if os.path.exists(damaged):
        os.remove(damaged)
    drop_sidecars(damaged)
    shutil.copyfile(live_copy, damaged)
    drop_sidecars(damaged)
    h_rest = sha256(damaged)
    ok_r, det_r = verify_file(damaged, "20261205_sg385_asset_kind")
    c_rest = table_counts(damaged)
    say(f"step4 restore hash_equal={h_rest == h1} {det_r} ok={ok_r} counts_equal={c_rest == c1}")
    if not (h_rest == h1 and ok_r and c_rest == c1):
        say("SG388-G2-STOP-S0 restore rehearsal failed")
        return 2
    pr = run_parity("db/damaged.db")
    if pr is None:
        say("SG388-G2-STOP-S0 restored parity unreadable")
        return 2
    if not (pr["assets_without_row"] == p1["assets_without_row"]
            and pr["mismatch_c"] == "0" and pr["mismatch_a"] == "0"):
        say("SG388-G2-STOP-S0 restored parity differs from step1")
        return 2

    # Truncated copy refused.
    trunc = f"{SCRATCH}/db/truncated.db"
    fresh(live_copy, trunc)
    size = os.path.getsize(trunc)
    with open(trunc, "r+b") as f:
        f.truncate(size // 2)
    ok_t, det_t = verify_file(trunc, "20261205_sg385_asset_kind")
    h_t = sha256(trunc)
    refused = (not ok_t) and h_t != h1
    say(f"step4 truncated_bytes={size // 2} hash_equal={h_t == h1} ok={ok_t} {det_t} refused={refused}")
    if not refused:
        say("SG388-G2-STOP-S0 truncated copy not refused")
        return 2

    say("SG388-G2-ALL-PASS")
    return 0


if __name__ == "__main__":
    sys.exit(main())
