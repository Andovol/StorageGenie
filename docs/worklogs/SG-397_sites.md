# SG-397 G1 — enumerate expiry / reminders / planning list sites

BASE REF requested: `origin/automation`. Resolved: `47a55eb6987202b1e4f3da20e4d72e38241888b3` (HEAD == origin/automation at G0; see report for WORK-HEAD).
Contract version as received: **I received none** (no contract folder read; denial not attempted).
Stamps (date +%s): G0 1796671538/1796671539, G1 start 1796671546.

## Searches (run from repository root, quoted literally)

```
rg -n 'query\(Asset|query\(Reminder|Reminder\(|select\(Asset' backend/app --glob '!**/__pycache__/**'
```

```
rg -n 'def compute_status|def build_catalog|def list_reminders|Reminder\(' backend/app --glob '!**/__pycache__/**'
```

```
rg -n '"(top|jacket|bottom|one-piece|shoes|accessory)"' backend/tests
```

Raw outputs are logged in `docs/worklogs/SG-397_fail.log` header / scratch (G1 section) and quoted in the report; summary classification below covers every hit.

## Site table — every query over Asset (or Reminder joined to Asset) reached from the six roots

Roots: `backend/app/services/expiry_engine.py`, `backend/app/api/v1/reminders.py`, `backend/app/api/v1/plugins.py`, `backend/app/plugins/expiry_tracker.py`, `backend/app/services/planning/service.py`, and the Reminder-creating pass `backend/app/services/reminders/service.py`.

| # | file:line · symbol | hit | verdict |
|---|---|---|---|
| S1 | `backend/app/services/expiry_engine.py:238` · `compute_status` / `:257` `db.query(Asset).filter(household, active)` | `query(Asset` | **site** — filter in G3. Lists every ACTIVE asset, then skips unclassified (`:270-271`) and narrows only when `category` set (`:272-273`). A garment with an accepted non-food classification appears on the unfiltered read today (SG-384 §G5 rows 21/49). |
| S2 | `backend/app/services/opened_countdown.py:75` · `compute_opened_countdown` / `:86` `db.query(Asset).filter(household, active)` | `query(Asset` | **site (defensive, does not leak today)** — reached from `plugins.py:95-117` (`read_opened_countdown` → `compute_opened_countdown`). Today skips `slug is None` (`:93-94`) and non-tracking categories (`:96-97`), so a garment never emits a row; still filtered in G3 so the rule holds once a garment's module and classification differ (packet SG397-A). |
| S3 | `backend/app/api/v1/reminders.py:68` · `list_reminders` / `:82` `db.query(Reminder).join(Asset).filter(household, active)` | `query(Reminder` + join Asset | **site** — admits every ACTIVE asset's reminder (`:84`); category only sizes `window_days` in `_serialize:41`, never filters (SG-384 §G5 row 51). |
| S4 | `backend/app/services/reminders/service.py:41` · `record_due` / `:51` `compute_status(...)` + `:54` `db.query(Reminder.asset_id)` + `:69` `Reminder(` | `Reminder(` + `query(Reminder` | **site (via S1 + own insert)** — creates one unread row per tiered `compute_status` row. Filtering S1 covers the creating pass; the `Reminder(` constructor itself is the write, not a separate list. Listed separately per packet expectation. |
| S5 | `backend/app/services/planning/service.py:104` · `build_catalog` / `:113` `db.query(Asset).filter(household, active)` + `:125` `db.query(Assertion)` batch | `query(Asset` | **site** — returns every ACTIVE asset with `category` possibly `None` (`:143-150,175-187`); no module filter (SG-384 §G5 row 46). Unclassified garments (g1) appear here today, unlike S1/S2/S4. |
| A1 | `backend/app/api/v1/plugins.py:69-100` · `read_status` → `compute_status:100` | delegation | **already narrowed** — thin wrapper; filtering S1 covers it. `category=` canonicalisation (`:95-99`) only narrows, never widens. |
| A2 | `backend/app/api/v1/plugins.py:103-127` · `read_opened_countdown` → `compute_opened_countdown:127` | delegation | **already narrowed** — thin wrapper; filtering S2 covers it. |
| A3 | `backend/app/api/v1/reminders.py:30-34` · `_asset_names` (`query(Asset.id, display_name)`) | `query(Asset` | **already narrowed** — batch label lookup for already-selected reminder rows; never admits new items. Filtered indirectly via S3's row set. |
| A4 | `backend/app/api/v1/reminders.py:37-55` · `_serialize` (`_accepted_classification_slug:41`) | per-asset read | **already narrowed** — sizes `window_days` only, never filters/admits (SG-384 row 51). |
| A5 | `backend/app/services/expiry_engine.py:83-235` · `_accepted_classification_slug`, `_accepted_expiry`, `_latest_active_expiry`, `_fetch_expiry_assertion_maps` | per-asset/batch assertion reads | **already narrowed** — single-item or batched reads for S1's already-selected assets; no independent listing. |
| A6 | `backend/app/services/opened_countdown.py:49-72` · `_accepted_opened_date` | per-asset read | **already narrowed** — opened-date read for S2's already-selected assets. |
| A7 | `backend/app/services/planning/service.py:91-101` · `_active_assertion` | per-asset read | **already narrowed** — helper for S5 (unused by `build_catalog` batch path, kept for other callers). |
| O1 | `backend/app/api/v1/assets.py:101,570,590,618,672,693,783,811` single-item `query(Asset).filter_by(id=)` | `query(Asset` | **other surface** — asset detail / patch / delete guards; catalog list/facets/saved-searches are W-a3b (plan P1), out of SG-397 scope. |
| O2 | `backend/app/api/v1/assets.py:324,431,435` catalog list base + filters | `query(Asset` | **other surface** — catalog list/facets (W-a3b). |
| O3 | `backend/app/api/v1/relations.py:53,88,131,164`, `locations.py:88`, `enrich.py:164`, `asset_service.py:407`, `candidates.py:1062,1235,1283`, `dedup.py:36`, `review_tasks.py:48,101` | `query(Asset` / `select(Asset` | **other surface** — relations/locations/enrich/candidates/dedup/review-tasks; not expiry/reminders/planning. |
| O4 | `backend/app/services/chat/service.py:151,185` · `_active_assets` + `build_catalog` | `query(Asset` / `def build_catalog` | **other surface** — chat catalog (W-a3b/never Pantry); per-category keep (`:246`) already narrows that caller. |
| O5 | `backend/app/api/v1/exports.py:35` · `export_catalog` | `query(Asset` | **other surface** — exports add columns, never filter (W-a3b). |
| O6 | `backend/app/services/analytics/service.py:252` | `query(Asset` | **other surface** — analytics counts (W-a3b + W15). |
| O7 | `backend/app/services/asset_kind.py:44`, `backend/app/models/reminder.py:8` | `query(AssetKind` / class def | **other surface** — writer lookup / model definition, not a listing. |
| O8 | `backend/app/api/v1/reminders.py:59` · `_owned_reminder`, `reminders/service.py:54` existing-set | `query(Reminder` | **other surface / already narrowed** — single-reminder ownership check and idempotence set for S4's household/day; no new admission. |

## Differences from my four expected sites (packet SG397-A)

Expected: `expiry_engine.compute_status (:238)`, opened-countdown read (`plugins.py:95-117` → `compute_opened_countdown`), reminders list (`reminders.py:68`), reminder-creating pass (`app/services/reminders/service.py`, find it), `planning/service.py build_catalog (:104)`.

Found: all five, with two refinements: (1) the opened-countdown site lives at `opened_countdown.py:75-90`, reached from `plugins.py:103-127` (not `:95-117`; the status route is `:69-100`), and it **does not leak today** (tracking-gate `:96-97`) so G3 covers it defensively; (2) the reminder-creating pass is `record_due` at `reminders/service.py:41-83` (creates via S1 at `:51`, existing-set at `:54`, `Reminder(` at `:69`) — filtering S1 covers creation, S3 covers listing; both are filtered in G3 anyway. No additional list/iterate function for these four surfaces was found beyond S1–S5 + delegations A1–A4.

## Old tests that put a garment-part asset_type on an item and read it through a G1 site

Search: `rg -n '"(top|jacket|bottom|one-piece|shoes|accessory)"' backend/tests` → **1 hit**: `backend/tests/test_backup_drill.py:300: asset_type="accessory"` (synthetic `a-synth-3`, `status="ARCHIVED"`, no classification, no expiry).

Verdict: **none**. `a-synth-3` is ARCHIVED and unclassified: S1 skips unclassified, S2 skips unclassified/non-tracking, S3/S4 admit ACTIVE only, S5 admits ACTIVE only. It never reads through a G1 site, so no old-test expectation changes in SG-397. Any other old-test failure after G3 is a defect of this slice (packet G1 rule).
