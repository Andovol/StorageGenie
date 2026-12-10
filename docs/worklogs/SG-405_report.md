# SG-405 W-b2 — edit a garment, one commit, hidden catalog
Model: opencode-go/muse-spark-1.3-contributor (DISPATCH_MODEL), effort: xhigh (DISPATCH_EFFORT).
Workdir: /home/andrei/StorageGenie. Remote: git@github.com:Andovol/StorageGenie.git.
BASE ref: origin/automation, resolved: 6d50728d8f39c0b5b95e1d8f976e3051f3c30979.
WORK_HEAD: c0a9f20f96bb29f68d20ff3c237510c8f81dd297 (G3); report commit in receipt note.
Engine ~464s vs ~750s estimate. G0 1796934960. G1 1796934975-1796934989 + reads.
G2 1796935075-1796935102. G3 1796935114-1796935264. G4 gate 1796935271-~1796935395 (124s).
Close/health 1796935424-1796935444. No optional goal. Budget 1100s respected.

Contract version line as received: none (no version line received in dispatch).
Lane denies contract folder; no read attempted (expected denial, not a STOP).

G0 preflight literal:
mkdir -p output/SG-405-scratch/pytest output/SG-405-scratch/db
TMPDIR/PATH/PYTEST_ADDOPTS/DATABASE_URL/STORAGE_ROOT exports (absolute for backend runs)
curl -s -o /dev/null -w '%{http_code}\n' http://127.0.0.1:8003/v1/health
git rev-parse HEAD origin/automation; date +%s
Health 200 at start, 200 at end (port 8003 only use).
G0 pair quoted: 6d50728d8f39c0b5b95e1d8f976e3051f3c30979 6d50728d8f39c0b5b95e1d8f976e3051f3c30979.

G1 notes: docs/worklogs/SG-405_notes.md.
(1) Callers of create_asset/update_asset under backend/app:
api/v1/assets.py:104 create_asset, :652 update_asset; services/wardrobe.py:157 create_asset.
None passes commit today.
(2) Commits: audit_service.record adds only; refresh_asset_kind flush x2; upsert_assertion flush + audit add.
None commits (UNVERIFIED, read-only).
(3) update_asset: sets display_name/asset_type (+others) via setattr, upsert supersedes old accepted,
refresh_asset_kind on asset_type, version=(version or 1)+1, audit asset.update, commit, refresh.
(4) Clothing-then-catalog with switch off, only:
backend/tests/test_sg399_module_param.py::test_c1_module_filters_by_table
backend/tests/test_sg399_module_param.py::test_c2_module_combines_with_other_filters
backend/tests/test_sg399_module_param.py::test_c3_module_narrows_facets
backend/tests/test_sg399_module_param.py::test_c4_filter_reads_table_not_kind_word
Fix applied: fixture sets sg_wardrobe_enabled True, nothing else.
Others unaffected: test_e1 export (no catalog), sg403 R7 already flag-on,
sg397/sg401/backup_drill do not GET /v1/assets nor facets.

G2 FAIL: docs/worklogs/SG-405_fail.log. 10 failed, 1 passed.
P1 assertion 405 vs 404 (PATCH route missing, flag off).
P2 assertion POST lacks version.
P3 assertion 405 vs 200 (no PATCH).
P4 assertion 405 vs 200.
P5 assertion 405 vs 422.
P6 assertion 405 vs 404.
P7 assertion 1==0 one-commit (create_asset had committed before fact boom).
P8 AttributeError wardrobe.update_garment missing (expected only here).
P9 assertion garment listed while hidden.
P11 KeyError version (GET lacks version pre-change).
P10 passed before and after (guards default commit).

G3 change:
asset_service.py: `commit: bool=True` on create_asset + update_asset; False flushes, keeps refresh.
wardrobe.py: create_garment commit=False + one commit; _garment_to_dict adds version;
update_garment(changes=exclude_unset dict), validate-first, one update_asset(commit=False),
fact set via upsert / clear via supersede + audit_service.record, one commit.
wardrobe router: GarmentPatch all-optional, exclude_unset, If-Match int-422/mismatch-409 pre-write,
empty 422, 404s.
assets.py _apply_asset_filters only: D49 Leakage comment + switch-off exclude_module clothing.
sg399 fixture flag-on only.

PASS twice: docs/worklogs/SG-405_pass.log. 11 passed + 11 passed.
Gate: docs/worklogs/SG-405_gate.log. 930 passed (919 + 11 new), 0 failed, 2 deselected.
Ruff: clean on asset_service, wardrobe service, both routers, new test.

No live DB or stored file touched; no key/.env opened; no spend.
No /data listing. Scratch removed: `rm -rf output/SG-405-scratch` (output/ + dispatch kept).

PB-3 vacuity, catcher by test:line:
half-create P7 test_p7:296-298 counts equal; half-edit P8 test_p8:342-345 unchanged;
caller commit P10 test_p10:434/442 fresh read; kind move P3 test_p3:150 + superseded;
non-clothing P5 422 product; null-vs-absent P4 :205 wearer stays + clears;
facet leak P9 :375/:382-385 exact; switch-on P9 module=clothing==[gid];
no-kind P9 :375 kept + kind tool:1; stale If-Match P11 :411 409 + unchanged;
version step P2 :127 ==2, P3 :153 +1. All proven, none unproven.

Next: W-c add flow (D70 pantry module=pantry switch in first Wardrobe screen slice).
Verification: PASS
