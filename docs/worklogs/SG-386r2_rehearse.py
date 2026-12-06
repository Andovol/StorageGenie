"""SG-386r2 G3 rehearsal on copies while the app keeps running.

Holds no owner data: prints counts, hashes, schema comparison results,
revisions, image ids and HTTP status codes only. No name, id or field value
of the owner's is ever printed. All copies live under
output/SG-386r2-scratch/ and are removed by exact path by the operator at
the end of the slice (not by this script). The live database is read only
through SQLite's backup API from a read-only mount; the live container is
never touched here.

Steps (packet G3):
  1. Upgrade a copy to head with the new image; check only asset_kind +
     ix_asset_kind_module added, counts equal, asset_kind empty, FKs to
     asset (CASCADE) and assertion (SET NULL), revision new. Then the write
     path: refresh_asset_kind on the first asset row by rowid makes 1 row
     with non-empty kind, rolled back to 0.
  2. Interrupted migration (os._exit after create_table, before
     create_index): report the damaged state; then a plain re-run on that
     damaged copy only, reported either way.
  3. Restore by the exact S2 procedure on a fresh damaged copy; verify it.
  4. The previous image serves the restored file (health + households 200).
  5. The previous image serves the upgraded file (health + households 200).
  6. The step-3 verification refuses a deliberately truncated copy.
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
SCRATCH = f"{ROOT}/output/SG-386r2-scratch"
LIVE_DIR = f"{ROOT}/data/db"
NEW_IMAGE = "storagegenie-backend:latest"
PREV_IMAGE = "storagegenie-backend:release-sg382"
OLD_REV = "20261102_sg279_candidate_state"
NEW_REV = "20261205_sg385_asset_kind"
LABEL = "sg386r2-scratch"

os.environ["DOCKER_CONFIG"] = f"{SCRATCH}/docker-config"
os.environ["DOCKER_HOST"] = "unix:///run/dispatch-storagegenie-SG-386r2/docker.sock"

T0 = time.time()

KILL_SCRIPT = '''"""Interrupt the real SG-385 migration after asset_kind is created."""
import os
from sqlalchemy import event
from sqlalchemy.engine import Engine


def _after(conn, cursor, statement, parameters, context, executemany):
    s = (statement or "").upper()
    if "CREATE TABLE" in s and "ASSET_KIND" in s:
        print("KILLPOINT after create_table asset_kind; exiting", flush=True)
        os._exit(99)


event.listen(Engine, "after_cursor_execute", _after)
from alembic.config import Config
from alembic import command

command.upgrade(Config("/app/alembic.ini"), "head")
'''

WRITE_SCRIPT = '''"""Write path: one refresh_asset_kind row, then roll back."""
import os
from sqlalchemy import create_engine, text
from sqlalchemy.orm import sessionmaker

url = os.environ["DATABASE_URL"]
db = sessionmaker(bind=create_engine(url))()
try:
    from app.models.asset import Asset
    from app.models.asset_kind import AssetKind
    from app.services.asset_kind import refresh_asset_kind
    asset = db.query(Asset).order_by(text("rowid")).first()
    print("HAS_ASSET", asset is not None)
    print("BEFORE", db.query(AssetKind).count())
    refresh_asset_kind(db, asset)
    db.flush()
    print("MID", db.query(AssetKind).count())
    row = db.query(AssetKind).filter_by(asset_id=asset.id).one()
    print("KIND_NONEMPTY", bool(row.kind))
    db.rollback()
    print("AFTER", db.query(AssetKind).count())
finally:
    db.close()
'''

PROBE = (
    "import urllib.request as u, urllib.error as e\n"
    "def g(p):\n"
    "    try:\n"
    "        return str(u.urlopen('http://127.0.0.1:8000' + p, timeout=10).status)\n"
    "    except e.HTTPError as x:\n"
    "        return str(x.code)\n"
    "    except Exception as x:\n"
    "        return type(x).__name__\n"
    "print('HEALTH', g('/v1/health'))\n"
    "print('HOUSEHOLDS', g('/v1/households'))\n"
)


def say(msg):
    print(f"[{time.time() - T0:7.1f}s] {msg}", flush=True)


def run(cmd, timeout=300):
    say("+ " + " ".join(cmd))
    r = subprocess.run(cmd, capture_output=True, text=True, timeout=timeout)
    if r.stdout and r.stdout.strip():
        print(r.stdout.rstrip()[-3000:], flush=True)
    if r.stderr and r.stderr.strip():
        print(r.stderr.rstrip()[-3000:], flush=True)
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


def norm(s):
    return re.sub(r"\s+", " ", (s or "").strip())


def ro(path):
    return sqlite3.connect(f"file:{path}?mode=ro", uri=True)


def master_map(path):
    con = ro(path)
    try:
        return {(t, n): norm(s) for t, n, s in con.execute("SELECT type, name, sql FROM sqlite_master")}
    finally:
        con.close()


def table_counts(path):
    con = ro(path)
    try:
        tables = [r[0] for r in con.execute("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name")]
        return {t: con.execute(f'SELECT COUNT(*) FROM "{t}"').fetchone()[0] for t in tables}
    finally:
        con.close()


def verify(path, expect_rev):
    """Refusal is any exception or any failed check. Shared by step 3 and 6."""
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


def fk_list_asset_kind(path):
    con = ro(path)
    try:
        return sorted((r[2], r[6]) for r in con.execute("PRAGMA foreign_key_list(asset_kind)"))
    finally:
        con.close()


def step1_upgrade(live_copy, base_counts):
    s1 = f"{SCRATCH}/s1-upgrade.db"
    fresh(live_copy, s1)
    pre_master = master_map(s1)
    pre_counts = table_counts(s1)
    r = run(docker_run(["-v", f"{SCRATCH}:/scratch", "-e", "DATABASE_URL=sqlite:////scratch/s1-upgrade.db"],
                       NEW_IMAGE, ["alembic", "upgrade", "head"]))
    if r.returncode != 0:
        say("STEP1 upgrade command failed")
        return False, None
    ok_v, det = verify(s1, NEW_REV)
    post_master = master_map(s1)
    post_counts = table_counts(s1)
    changed = sorted(k for k in set(pre_master) | set(post_master) if pre_master.get(k) != post_master.get(k))
    auto = sorted(k for k in changed if k[0] == "index" and k[1].startswith("sqlite_autoindex_"))
    changed_nonauto = sorted(k for k in changed if k not in auto)
    ak_count = post_counts.get("asset_kind")
    con = ro(s1)
    try:
        ic = con.execute("PRAGMA integrity_check").fetchone()[0]
        fk = con.execute("PRAGMA foreign_key_check").fetchall()
    finally:
        con.close()
    fks = fk_list_asset_kind(s1)
    say(f"step1 verify {det} ok={ok_v}")
    say(f"step1 objects_changed={changed_nonauto} implicit_autoindex={auto}")
    say(f"step1 counts_equal={post_counts.get('asset_kind', 0) == 0 and all(post_counts.get(k) == v for k, v in pre_counts.items())}")
    say(f"step1 asset_kind_count={ak_count} integrity={ic} fk_violations={len(fk)} fk_list={fks}")
    schema_ok = (changed_nonauto == [("index", "ix_asset_kind_module"), ("table", "asset_kind")]
                 and auto == [("index", "sqlite_autoindex_asset_kind_1")])
    data_ok = ak_count == 0 and all(post_counts.get(k) == v for k, v in pre_counts.items())
    fk_ok = fks == [("assertion", "SET NULL"), ("asset", "CASCADE")]
    if not (ok_v and schema_ok and data_ok and fk_ok and ic == "ok" and not fk):
        say("STEP1 upgrade verification failed")
        return False, None
    with open(f"{SCRATCH}/write_path.py", "w") as f:
        f.write(WRITE_SCRIPT)
    r2 = run(docker_run(["-v", f"{SCRATCH}:/scratch",
                         "-e", "DATABASE_URL=sqlite:////scratch/s1-upgrade.db",
                         "-e", "STORAGE_ROOT=/scratch/storage"],
                        NEW_IMAGE, ["python", "/scratch/write_path.py"]))
    vals = dict(line.split(" ", 1) for line in r2.stdout.splitlines() if " " in line and line.split(" ")[0] in ("HAS_ASSET", "BEFORE", "MID", "KIND_NONEMPTY", "AFTER"))
    write_ok = (r2.returncode == 0 and vals.get("HAS_ASSET") == "True" and vals.get("BEFORE") == "0"
                and vals.get("MID") == "1" and vals.get("KIND_NONEMPTY") == "True" and vals.get("AFTER") == "0")
    say(f"step1 write_path {vals} ok={write_ok}")
    passed = write_ok
    say(f"STEP1 {'PASS' if passed else 'FAIL'}")
    return passed, (s1 if passed else None)


def step2_interrupt(live_copy):
    s2 = f"{SCRATCH}/s2-interrupted.db"
    fresh(live_copy, s2)
    with open(f"{SCRATCH}/kill_after_create.py", "w") as f:
        f.write(KILL_SCRIPT)
    r = run(docker_run(["-v", f"{SCRATCH}:/scratch", "-e", "DATABASE_URL=sqlite:////scratch/s2-interrupted.db"],
                       NEW_IMAGE, ["python", "/scratch/kill_after_create.py"]))
    try:
        names = master_map(s2)
        ak_present = ("table", "asset_kind") in names
        ix_present = ("index", "ix_asset_kind_module") in names
        rev = ro(s2).execute("SELECT version_num FROM alembic_version").fetchone()[0]
    except Exception as e:
        say(f"step2 damaged file unreadable {type(e).__name__}")
        return False, None
    damage = r.returncode != 0 and ak_present and not ix_present and rev == OLD_REV
    say(f"step2 killer_rc={r.returncode} asset_kind_present={ak_present} ix_present={ix_present} rev={rev}")
    say(f"STEP2 damage_landed={damage}")
    if not damage:
        say("STEP2 FAIL no damage landed; rehearsal proves nothing")
        return False, None
    r2 = run(docker_run(["-v", f"{SCRATCH}:/scratch", "-e", "DATABASE_URL=sqlite:////scratch/s2-interrupted.db"],
                        NEW_IMAGE, ["alembic", "upgrade", "head"]))
    try:
        names2 = master_map(s2)
        rev2 = ro(s2).execute("SELECT version_num FROM alembic_version").fetchone()[0]
        ix2 = ("index", "ix_asset_kind_module") in names2
    except Exception as e:
        say(f"step2 re-run left file unreadable {type(e).__name__}")
        return True, s2
    say(f"step2 rerun_rc={r2.returncode} rev={rev2} ix_present={ix2}")
    say("STEP2 PASS (damage landed; re-run result reported either way)")
    return True, s2


def step3_restore(live_copy, s2, base_counts, h_live):
    s3 = f"{SCRATCH}/s3-restored.db"
    # Copy the damaged file WITH its sidecars: the kill used os._exit, so no
    # clean close ran and the re-run's state may live partly in the -wal.
    # A main-file-only copy would silently show the pre-damage state.
    if os.path.exists(s3):
        os.remove(s3)
    drop_sidecars(s3)
    shutil.copyfile(s2, s3)
    for s in ("-wal", "-shm"):
        if os.path.exists(s2 + s):
            shutil.copyfile(s2 + s, s3 + s)
    pre_names = master_map(s3)
    pre_rev = ro(s3).execute("SELECT version_num FROM alembic_version").fetchone()[0]
    pre_damaged = (("table", "asset_kind") in pre_names
                   and ("index", "ix_asset_kind_module") not in pre_names
                   and pre_rev == NEW_REV)
    say(f"step3 damaged_before_restore asset_kind={('table', 'asset_kind') in pre_names} ix={('index', 'ix_asset_kind_module') in pre_names} rev={pre_rev} damaged={pre_damaged}")
    if not pre_damaged:
        say("STEP3 FAIL restore source was not the damaged state")
        return False, None
    # Exact S2 procedure: replace with the backup copy, removing -wal/-shm.
    if os.path.exists(s3):
        os.remove(s3)
    drop_sidecars(s3)
    shutil.copyfile(live_copy, s3)
    drop_sidecars(s3)
    h_s3 = sha256(s3)
    ok_v, det = verify(s3, OLD_REV)
    c = table_counts(s3)
    say(f"step3 hash_equal_to_backup={h_s3 == h_live} {det} ok={ok_v} counts_equal={c == base_counts}")
    passed = h_s3 == h_live and ok_v and c == base_counts
    say(f"STEP3 {'PASS' if passed else 'FAIL'}")
    return passed, (s3 if passed else None)


def step_serve(prev_db, name):
    os.makedirs(f"{SCRATCH}/storage", exist_ok=True)
    started = run(["docker", "run", "-d", "--name", name, "--label", LABEL, "--network", "none",
                   "-v", f"{SCRATCH}:/scratch",
                   "-e", f"DATABASE_URL=sqlite:////scratch/{prev_db}",
                   "-e", "STORAGE_ROOT=/scratch/storage",
                   PREV_IMAGE], timeout=300)
    health = households = "not-run"
    try:
        if started.returncode != 0:
            say(f"{name} container did not start")
            return False
        deadline = time.time() + 120
        while time.time() < deadline:
            p = subprocess.run(["docker", "exec", name, "python", "-c", PROBE],
                               capture_output=True, text=True, timeout=120)
            vals = dict(line.split(" ", 1) for line in p.stdout.splitlines() if " " in line)
            health = vals.get("HEALTH", "no-output")
            households = vals.get("HOUSEHOLDS", "no-output")
            if health == "200":
                break
            time.sleep(2)
        say(f"{name} GET /v1/health={health} GET /v1/households={households}")
    finally:
        run(["docker", "stop", "-t", "20", name], timeout=300)
        run(["docker", "rm", name], timeout=120)
        gone = subprocess.run(["docker", "ps", "-a", "--filter", f"name=^{name}$", "--format", "{{.Names}}"],
                              capture_output=True, text=True, timeout=60).stdout.strip() == ""
        say(f"{name} scratch_container_removed_by_name={gone}")
    passed = health == "200" and households == "200" and gone
    say(f"{name} {'PASS' if passed else 'FAIL'}")
    return passed


def step6_truncated(live_copy, h_live):
    trunc = f"{SCRATCH}/s6-truncated.db"
    fresh(live_copy, trunc)
    size = os.path.getsize(trunc)
    with open(trunc, "r+b") as f:
        f.truncate(size // 2)
    ok_v, det = verify(trunc, OLD_REV)
    h_t = sha256(trunc)
    refused = (not ok_v) and h_t != h_live
    say(f"step6 truncated_bytes={size // 2} hash_equal_to_backup={h_t == h_live} verify_ok={ok_v} {det}")
    say(f"STEP6 {'PASS (refused)' if refused else 'FAIL (accepted)'}")
    return refused


def main():
    say("SG386R2-G3-START app stays up; copies under output/SG-386r2-scratch; counts/hashes only")
    live_copy = f"{SCRATCH}/live-copy.db"
    if os.path.exists(live_copy):
        os.remove(live_copy)
    drop_sidecars(live_copy)
    backup_py = (
        "import sqlite3;"
        "src=sqlite3.connect('file:/live/storagegenie.db?mode=ro',uri=True);"
        "dst=sqlite3.connect('/scratch/live-copy.db');"
        "src.backup(dst);dst.commit();dst.close();src.close();"
        "print('backup-ok');"
    )
    r = run(docker_run(["-v", f"{LIVE_DIR}:/live:ro", "-v", f"{SCRATCH}:/scratch"],
                       NEW_IMAGE, ["python", "-c", backup_py]))
    if r.returncode != 0 or not os.path.exists(live_copy):
        say("SG386R2-G3-STOP-S0 backup failed")
        return 2
    h_live = sha256(live_copy)
    base_counts = table_counts(live_copy)
    ok_base, det_base = verify(live_copy, OLD_REV)
    say(f"live-copy sha256={h_live[:16]} {det_base} tables={len(base_counts)} ok={ok_base}")
    if not ok_base:
        say("SG386R2-G3-STOP-S0 backup copy did not verify")
        return 2

    ok1, s1 = step1_upgrade(live_copy, base_counts)
    if not ok1:
        say("SG386R2-G3-STOP-S0 step 1")
        return 2
    ok2, s2 = step2_interrupt(live_copy)
    if not ok2:
        say("SG386R2-G3-STOP-S0 step 2 no damage landed; rehearsal proves nothing")
        return 2
    ok3, s3 = step3_restore(live_copy, s2, base_counts, h_live)
    if not ok3:
        say("SG386R2-G3-STOP-S0 step 3")
        return 2
    if not step_serve("s3-restored.db", "sg386r2-step4"):
        say("SG386R2-G3-STOP-S0 step 4")
        return 2
    shutil.copyfile(s1, f"{SCRATCH}/s5-upgraded.db")
    drop_sidecars(f"{SCRATCH}/s5-upgraded.db")
    if not step_serve("s5-upgraded.db", "sg386r2-step5"):
        say("SG386R2-G3-STOP-S0 step 5")
        return 2
    if not step6_truncated(live_copy, h_live):
        say("SG386R2-G3-STOP-S0 step 6")
        return 2
    say("SG386R2-G3-ALL-PASS")
    return 0


if __name__ == "__main__":
    sys.exit(main())
