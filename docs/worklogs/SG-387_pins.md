# SG-387 G1 — every pin candidate (`PG-SC-11`)

G1 start stamp: `1796581004` (`date +%s`, quoted).

Command run literally from the repository root:

```
rg -n '20261102_sg279_candidate_state|20261205_sg385_asset_kind|\"head\"|'"'"'head'"'"'|\[-1\]|latest' backend --glob '!backend/alembic/versions/**'
```

Exit 0. Full hit list quoted below (64 lines). Classification: **pin** = true only while its subject is the newest revision; **not a pin** = correct by construction (upgrade to whatever head is, or non-revision `latest`/`[-1]`).

Raw hits (quoted verbatim from `rg`):

```
backend/app/plugins/expiry_tracker.py:55:        isinstance(entry, str) and entry.split(".")[-1] == "expiry_date"
backend/app/api/v1/assets.py:122:    `review_state == "accepted"`, the latest by `created_at`, `value.reason`
backend/app/api/v1/assets.py:125:    latest-by-`created_at` pick happens here. A malformed value gives `None`
backend/app/api/v1/assets.py:129:    latest = None
backend/app/api/v1/assets.py:133:        if latest is None:
backend/app/api/v1/assets.py:134:            latest = ass
backend/app/api/v1/assets.py:136:            latest.created_at is None or ass.created_at > latest.created_at
backend/app/api/v1/assets.py:138:            latest = ass
backend/app/api/v1/assets.py:139:    if latest is None:
backend/app/api/v1/assets.py:142:        value = json.loads(latest.value_json)
backend/app/api/v1/assets.py:345:    """SG-272 G1/G2 (`PG-SC-02` read-back): each page asset's latest gone reason.
backend/app/api/v1/assets.py:472:        last = items[-1]
backend/app/api/v1/jobs.py:128:        last = items[-1]
backend/app/api/v1/review_tasks.py:35:                return field_path.rsplit("/", 1)[-1]
backend/app/api/v1/review_tasks.py:81:        last = items[-1]
backend/tests/test_candidates.py:161:    command.upgrade(config, "head")
backend/tests/test_candidates.py:165:    command.upgrade(config, "head")
backend/tests/test_sg100_snapshot_persistence.py:122:    command.upgrade(config, "head")
backend/tests/test_sg100_snapshot_persistence.py:132:    command.upgrade(config, "head")
backend/tests/test_sg279_candidate_state.py:66:    command.upgrade(config, "head")
backend/tests/test_chat.py:452:    document_content = provider.texts[-1]
backend/tests/test_sg113_locations.py:49:    command.upgrade(config, "head")
backend/tests/test_sg113_locations.py:68:    command.upgrade(config, "head")
backend/tests/test_saved_searches.py:263:    command.upgrade(config, "head")
backend/tests/test_saved_searches.py:275:    command.upgrade(config, "head")
backend/app/services/enrich/scoring.py:76:    return previous[-1]
backend/tests/test_backup_drill.py:200:        [_sg374_sys.executable, "-m", "alembic", "upgrade", "head"],
backend/tests/test_backup_drill.py:433:    assert manifest["alembic_version"] == "20261102_sg279_candidate_state"
backend/tests/test_sg233_reminders.py:74:    command.upgrade(_alembic_config(url), "head")
backend/tests/test_sg233_reminders.py:164:    command.upgrade(config, "head")
backend/tests/test_sg233_reminders.py:241:    command.upgrade(config, "head")
backend/tests/test_sg279_rehearsal.py:21:NEW_HEAD = "20261102_sg279_candidate_state"
backend/tests/test_sg279_rehearsal.py:80:    print(f"SG279_ALEMBIC_INVOCATION=command.upgrade(_alembic_config(url), '{OLD_HEAD}') then command.upgrade(config, 'head')")
backend/tests/test_sg279_rehearsal.py:116:    command.upgrade(config, "head")
backend/tests/test_sg279_rehearsal.py:235:    command.upgrade(config, "head")
backend/tests/test_sg279_rehearsal.py:275:    print(f"SG279_ALEMBIC_INVOCATION_FOR_RIDER=command.upgrade(_alembic_config(url), 'head') with settings.database_url={url}")
backend/tests/test_sg235_daily_caller.py:69:    command.upgrade(_alembic_config(url), "head")
backend/app/services/asset_service.py:217:    """The latest accepted gone reason for one asset, or None when live/never-gone."""
backend/app/services/signals.py:197:    return int(value[-1]) == expected
backend/app/services/signals.py:202:    return int(value[-1]) == expected
backend/tests/test_search.py:242:    command.upgrade(config, "head")
backend/tests/test_search.py:255:        command.upgrade(config, "head")
backend/app/services/expiry_engine.py:119:def _latest_active_expiry(db: Session, asset_id: str) -> Assertion | None:
backend/app/services/expiry_engine.py:159:def _unresolved_reason_from_assertion(latest: Assertion | None) -> str:
backend/app/services/expiry_engine.py:160:    if latest is None:
backend/app/services/expiry_engine.py:162:    if latest.review_state == "proposed":
backend/app/services/expiry_engine.py:164:    if latest.review_state == "needs_evidence":
backend/app/services/expiry_engine.py:170:    latest = _latest_active_expiry(db, asset_id)
backend/app/services/expiry_engine.py:171:    return _unresolved_reason_from_assertion(latest)
backend/app/services/expiry_engine.py:192:    latest_active_expiry_map: dict[str, Assertion],
backend/app/services/expiry_engine.py:195:    if asset_id not in latest_active_expiry_map:
backend/app/services/expiry_engine.py:196:        latest_active_expiry_map[asset_id] = assertion
backend/app/services/expiry_engine.py:213:    latest_active_expiry_map: dict[str, Assertion] = {}
backend/app/services/expiry_engine.py:216:        return accepted_classification_map, accepted_expiry_map, latest_active_expiry_map
backend/app/services/expiry_engine.py:233:            _process_expiry_assertion(assertion, accepted_expiry_map, latest_active_expiry_map)
backend/app/services/expiry_engine.py:235:    return accepted_classification_map, accepted_expiry_map, latest_active_expiry_map
backend/app/services/expiry_engine.py:264:    classification_map, accepted_expiry_map, latest_active_expiry_map = (
backend/app/services/expiry_engine.py:309:                    latest_active_expiry_map.get(asset.id)
backend/tests/test_sg114_relations.py:54:    command.upgrade(config, "head")
backend/tests/test_sg114_relations.py:77:    command.upgrade(config, "head")
backend/tests/test_sg155_scene_t0.py:114:    user = body["messages"][-1]
backend/tests/test_sg155_scene_t0.py:125:    text_parts = [p for p in body["messages"][-1]["content"] if p["type"] == "text"]
backend/tests/test_sg148_offline_sql.py:39:        [str(alembic), "upgrade", "head", "--sql"],
backend/app/services/evidence_service.py:151:        background.paste(thumb, mask=thumb.split()[-1] if thumb.mode == "RGBA" else None)
backend/tests/test_foundations.py:65:    command.upgrade(config, "head")
backend/tests/test_foundations.py:85:    command.upgrade(config, "head")
backend/tests/test_sg385_asset_kind.py:345:        [sys.executable, "-m", "alembic", "upgrade", "head"],
backend/tests/test_sg385_asset_kind.py:480:    assert alembic("upgrade", "head").returncode == 0
backend/tests/test_sg385_asset_kind.py:492:    assert alembic("upgrade", "head").returncode == 0
backend/tests/test_sg048_name_optional.py:55:    command.upgrade(config, "head")
backend/tests/test_sg048_name_optional.py:66:    command.upgrade(config, "head")
backend/tests/test_sg048_name_optional.py:76:    command.upgrade(config, "head")
backend/tests/test_sg048_name_optional.py:124:    command.upgrade(_alembic_config(url), "head")
backend/tests/test_drill_seed.py:82:        [sys.executable, "-m", "alembic", "upgrade", "head"],
backend/tests/test_signals.py:164:    bad_value = ean_value[:-1] + ("0" if ean_value[-1] != "0" else "1")
backend/tests/test_signals.py:165:    bad_image, _ = _ean13_image(ean_value[:-1], bad_value[-1])
backend/tests/test_signals.py:262:    command.upgrade(config, "head")
backend/tests/test_signals.py:268:    command.upgrade(config, "head")
backend/scripts/sg224_classify.py:213:        if int(body.get("status_code")) != int(str(row["error_state"]).split(":")[-1]):
backend/scripts/sg223_render.py:730:        if outcomes and outcomes[-1]["status"] != "rendered":
backend/scripts/backfill_asset_kind.py:55:    if norm.rsplit("/", 1)[-1] == "storagegenie.db" and "/output/" not in hay:
```

Classification, one line each:

- `expiry_tracker.py:55 split(".")[-1]` — not a pin (string split, not a revision).
- `api/v1/assets.py:122 latest by created_at (docstring)` — not a pin (asset pick, not a revision).
- `api/v1/assets.py:125 latest-by-created_at (comment)` — not a pin.
- `api/v1/assets.py:129 latest = None` — not a pin.
- `api/v1/assets.py:133 if latest is None` — not a pin.
- `api/v1/assets.py:134 latest = ass` — not a pin.
- `api/v1/assets.py:136 latest.created_at ...` — not a pin.
- `api/v1/assets.py:138 latest = ass` — not a pin.
- `api/v1/assets.py:139 if latest is None` — not a pin.
- `api/v1/assets.py:142 latest.value_json` — not a pin.
- `api/v1/assets.py:345 latest gone reason (docstring)` — not a pin.
- `api/v1/assets.py:472 items[-1]` — not a pin (pagination list tail).
- `api/v1/jobs.py:128 items[-1]` — not a pin.
- `api/v1/review_tasks.py:35 rsplit("/",1)[-1]` — not a pin (field path tail).
- `api/v1/review_tasks.py:81 items[-1]` — not a pin.
- `test_candidates.py:161 upgrade head` — not a pin (upgrade to whatever head is, no revision assertion).
- `test_candidates.py:165 upgrade head` — not a pin.
- `test_sg100_snapshot_persistence.py:122 upgrade head` — not a pin.
- `test_sg100_snapshot_persistence.py:132 upgrade head` — not a pin.
- `test_sg279_candidate_state.py:66 upgrade head` — not a pin (proves current head via ScriptDirectory.get_current_head, never a literal; correct by construction).
- `test_chat.py:452 provider.texts[-1]` — not a pin.
- `test_sg113_locations.py:49 upgrade head` — not a pin.
- `test_sg113_locations.py:68 upgrade head` — not a pin.
- `test_saved_searches.py:263 upgrade head` — not a pin.
- `test_saved_searches.py:275 upgrade head` — not a pin.
- `enrich/scoring.py:76 previous[-1]` — not a pin.
- `test_backup_drill.py:200 alembic upgrade head (subprocess helper)` — not a pin (the helper upgrades to whatever head is; correct by construction).
- `test_backup_drill.py:433 assert == "20261102_sg279_candidate_state"` — **PIN 2/2** (true only while SG-279 is the newest revision; fails after SG-385 advances the head).
- `test_sg233_reminders.py:74 upgrade head` — not a pin.
- `test_sg233_reminders.py:164 upgrade head` — not a pin.
- `test_sg233_reminders.py:241 upgrade head` — not a pin.
- `test_sg279_rehearsal.py:21 NEW_HEAD literal` + `:116 upgrade head` + `:235 upgrade head` with `:120/:236/:249/:268 assert rev == NEW_HEAD` — **PIN 1/2** (upgrade-to-head then assert-equals-old-head; true only while SG-279 is the newest revision; G2 changes the two upgrade calls to `NEW_HEAD`, keeping OLD_HEAD/NEW_HEAD and every assertion).
- `test_sg279_rehearsal.py:80 print ... 'head'` — not a pin (log string only).
- `test_sg279_rehearsal.py:275 print ... 'head'` — not a pin (log string only).
- `test_sg235_daily_caller.py:69 upgrade head` — not a pin.
- `asset_service.py:217 latest accepted (docstring)` — not a pin.
- `signals.py:197 value[-1]` — not a pin (EAN digit check).
- `signals.py:202 value[-1]` — not a pin.
- `test_search.py:242 upgrade head` — not a pin.
- `test_search.py:255 upgrade head` — not a pin.
- `expiry_engine.py:119 _latest_active_expiry` — not a pin (expiry logic, not a revision).
- `expiry_engine.py:159 _unresolved_reason_from_assertion(latest...)` — not a pin.
- `expiry_engine.py:160 if latest is None` — not a pin.
- `expiry_engine.py:162 latest.review_state` — not a pin.
- `expiry_engine.py:164 latest.review_state` — not a pin.
- `expiry_engine.py:170 latest = _latest_active_expiry` — not a pin.
- `expiry_engine.py:171 return _unresolved_reason_from_assertion(latest)` — not a pin.
- `expiry_engine.py:192/195/196/213/216/233/235/264/309 latest_active_expiry_map` — not a pin (9 lines, all expiry-map naming, not a revision).
- `test_sg114_relations.py:54 upgrade head` — not a pin.
- `test_sg114_relations.py:77 upgrade head` — not a pin.
- `test_sg155_scene_t0.py:114 messages[-1]` — not a pin.
- `test_sg155_scene_t0.py:125 messages[-1]` — not a pin.
- `test_sg148_offline_sql.py:39 upgrade head --sql` — not a pin (offline SQL render to whatever head is).
- `evidence_service.py:151 split()[-1]` — not a pin (image mask).
- `test_foundations.py:65 upgrade head` — not a pin.
- `test_foundations.py:85 upgrade head` — not a pin.
- `test_sg385_asset_kind.py:345 upgrade head` — not a pin.
- `test_sg385_asset_kind.py:480 assert upgrade head returncode==0` — not a pin (no revision literal).
- `test_sg385_asset_kind.py:492 assert upgrade head returncode==0` — not a pin.
- `test_sg048_name_optional.py:55 upgrade head` — not a pin.
- `test_sg048_name_optional.py:66 upgrade head` — not a pin.
- `test_sg048_name_optional.py:76 upgrade head` — not a pin.
- `test_sg048_name_optional.py:124 upgrade head` — not a pin.
- `test_drill_seed.py:82 upgrade head` — not a pin.
- `test_signals.py:164 ean_value[:-1]/[-1]` — not a pin.
- `test_signals.py:165 ean_value[:-1]/[-1]` — not a pin.
- `test_signals.py:262 upgrade head` — not a pin.
- `test_signals.py:268 upgrade head` — not a pin.
- `sg224_classify.py:213 split(":")[-1]` — not a pin.
- `sg223_render.py:730 outcomes[-1]` — not a pin.
- `backfill_asset_kind.py:55 rsplit("/",1)[-1]` — not a pin (live-path guard, not a revision).

Result: exactly the two pins named in G2; no other pin. No unnamed pin — no STOP.

ScriptDirectory head evidence: `get_current_head() == "20261205_sg385_asset_kind"`, single head `['20261205_sg385_asset_kind']` (PYTHONPATH=backend, from repo root). Chain: `20261205_sg385_asset_kind down_revision 20261102_sg279_candidate_state`; `20261102_sg279_candidate_state down_revision 20261023_sg233_reminder`.
