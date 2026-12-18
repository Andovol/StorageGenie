ask_model model=gemini/gemini-4-hydrogen-high requested=gemini/gemini-4-hydrogen-high variant=default elapsed=26 exit=0 commit=6f8835b6bcff36d66e8d8fcbfcd913832a831db4 excluded=2901 inlined=7 inline_bytes=23999 inline_dropped=0 excerpts=0 excerpt_bytes=0 excerpts_clamped=0 bare_resolved=0 denied=0
Files read beyond `AGENTS.md`, prompt, and report: `CLAUDE.md`, `.review-include`, `.review-exclude`, `backend/app/config.py`.

**Case against A (`opinion`):** A forces two model switches, relies on an unverified server login (`opencode` auth was never checked; only `opencode-go` ran on 2026-12-12), and risks mid-stage cutoff because Zen free is *"for a limited time"*. Choosing B avoids churn if Launcher #125 refreshes quickly.

**Unchecked load-bearing facts challenged:**
- **Root cause:** SG-422 (`result=no_receipt exit=1`, 7s) and workstation `Unexpected server error` (rc 1) fit a withdrawn model, *but* unchecked server logs could still show expired `opencode-go` auth or `/usr/local/bin/dispatch` failure.
- **Server support for A:** Workstation `OK` (rc 0) and the 2026-12-12 catalogue (`effort up to max`) do not prove server `opencode` auth or `effort=xhigh` execution.
- **Cost and allowance:** Owner's Go plan tier, Ember allowance, and token burn per slice are unknown.

**Missing owner disclosures:**
- Go pricing omits the `$10 a month` base, `$0.002` cache-read rate per 1M tokens, and shared limit (*"The paid models you use on Go share one allowance"*).
- `AGENTS.md` requires Launcher approval (`D636`: *"another model needs the owner's approval recorded in Launcher"*) and still states *"the owner knows Muse's provider trains on prompts"*, conflicting with provider docs (*"No data training"*).
- `D61` explicitly designated *"Terra as a backup in case of issues"* before `D769`, and SG-386's two stops (40, 45) were on a single slice.

**Settling observations (`opinion`):**
- Inspect server SG-422/debug logs via the provisioning key and run one read-only `dispatch` probe with `opencode/muse-ember-1.1-free effort=xhigh` to settle cause, auth, and effort.
- Check SG-418–421 token usage and the owner's Go account to bound allowance spend.
- Check Launcher #125 catalogue refresh status to time `opencode-go/muse-ember-1.1`.
