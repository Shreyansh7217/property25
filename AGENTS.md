<!-- hercules:start -->
## End-to-end tests with Hercules

Every end-to-end, UI or QA test (when the user asks to test, verify or reproduce something a user sees or does,
and after you change user-facing behaviour) goes through the `hercules` MCP server, not a throwaway browser
script; the full guide is `.agents/skills/hercules-test/SKILL.md`.

1. `hercules_check_env` once; if the model server is not ready, ask the user to run `hercules doctor`.
2. Write a case in `.hercules/cases/<id>.json` (quote visible labels, put what must be true in `expected`,
   reference secrets as `{"secret": "ENV_NAME"}`).
3. `hercules_run` with `case_path` and `base_url`, then `hercules_run_status` (`wait_s` 50) until `finished`.
4. `hercules_run_result`: fix the product code (or the case, if the case was wrong), then `hercules_rerun` with
   `scope: "failed_only"` until it passes. Never weaken a case just to make it pass.
5. Optionally keep it as a test with `hercules_export_code`.

To hunt for bugs nobody wrote a case for ("explore", "bug hunt", "find bugs", "what's broken"), use `hercules_explore`
on a test host only (never one that looks like production unless the user said it is theirs) with the time and swarm
size the user asked for (get their OK before more than 30 minutes or 2 explorers), poll `hercules_explore_status`,
read `hercules_explore_report`, and show each of `hercules_explore_findings` to the user (id, severity proposed or
confirmed, title, expected vs actual, UI link). No findings is not a pass: list the coverage gaps. Never triage
on your own judgement: call `hercules_explore_triage` only on the user's explicit decision, with their name and
their words. After a fix, run `hercules_explore_reverify`.

Without MCP: `hercules run .hercules/cases/<id>.json --base-url URL --json` (exit 0 passed, 1 failed, 2 could not run).
<!-- hercules:end -->
