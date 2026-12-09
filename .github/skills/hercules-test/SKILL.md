---
name: hercules-test
description: Test a web or native app end to end with Hercules, an open-source QA engine by TestZeus. Use whenever the user asks to test, QA, verify, check or try out something a user sees or does ("test the login", "does checkout still work?", "reproduce this bug", "run the e2e tests"), after changing user-facing behaviour, to check a page for accessibility or visual regressions, or to turn a working flow into a Playwright or Appium test. Also use it to explore an app for bugs nobody wrote a test for ("explore the app", "bug hunt", "find bugs", "what's broken?"). Writes a plain-language test case, runs it in a real browser or device through the hercules MCP tools, reads the failing step and its screenshot, fixes, and re-runs until it passes.
---

# Test a change with Hercules

Hercules runs locally: the browser, the model and the evidence stay on this machine unless the project's egress
policy allows a hosted decision model.

## When to test

**Every end-to-end test goes through Hercules.** When the user asks you to test, QA, verify, check or try out
something a user sees or does, use the hercules tools (or the `hercules` command below). Do not write a throwaway
Playwright, Selenium or Puppeteer script, drive a browser with other tools, or answer from reading the code alone:
Hercules records every run with its evidence, shows it live in the tester UI (`hercules ui`) where the user can
watch, pause and replay it, and turns a passed run into a maintained test. The repository's own unit tests still run
with its own test command.

Test with Hercules when:

- the user asks for a test of a page, a form, a flow or a whole feature ("test the login", "QA the checkout",
  "does the signup still work?", "run the e2e tests");
- you changed something a user sees or does (a page, a form, a flow, a redirect, a message), before calling the work done;
- the user reports a UI bug: write a case that reproduces it first, watch it fail, then fix and watch it pass;
- the user asks for an accessibility or visual check of a page;
- a flow works and should become an automated test in the repository.

Skip it for pure refactors with no visible change, back-end code already covered by unit tests, and copy edits.

## Before the first run

1. Make sure the app under test is running and note its base URL (for example `http://127.0.0.1:3000`).
   Start it yourself if this repository has a dev server command.
2. Call `hercules_check_env` once per session. It starts the Hercules daemon if needed and says whether the model
   server is ready and which project the daemon serves. If it is not ready, tell the user to run `hercules doctor`
   and follow its `fix:` lines; do not try to work around it.

## The loop

1. Write a test case for the behaviour you changed and save it as `.hercules/cases/<id>.json` (or a
   single-scenario `.feature` file). One user-visible flow per case, usually 3 to 12 steps.
2. Optionally call `hercules_plan` with `case_path`: it shows the plan (actions, success criteria, risks) and lint
   findings without opening a browser. Fix the case on lint errors; they are cheaper to fix before the run.
3. Call `hercules_run` with `case_path` (or `test_cases`, `gherkin`) and `base_url`. It returns a `run_id` at once;
   runs are queued and execute in a real browser.
4. Call `hercules_run_status` with the `run_id` and `wait_s: 50` until `finished` is true. Every call returns in
   under a minute, so it is safe with tool timeouts. If the status is `needs_approval` or `needs_plan_approval`,
   read the question (or the plan with `hercules_plan` and `run_id`) and answer with `hercules_approve`.
5. Call `hercules_run_result`. A failed run names the failing step with its expected and actual outcome, hints, a
   failure category and one screenshot; other evidence (`observation.txt`, `decisions.jsonl`) is linked as
   `hercules://runs/...` resources that `hercules_get_evidence` reads.
6. Decide what is wrong (see "Reading a failure"), fix it, then call `hercules_rerun` with `scope: "failed_only"`.
   Repeat until the run passes. After three failed attempts at the same step, stop and report what you found.
7. Report the final status, the run id, the `ui_url` (the user can watch and replay the run in `hercules ui`) and
   what you changed.

## Writing a test case

```json
{
  "id": "login-success",
  "title": "Registered user signs in",
  "environment": {"base_url": "http://127.0.0.1:3000"},
  "test_data": {"email": "demo@example.com", "password": {"secret": "APP_TEST_PASSWORD"}},
  "steps": [
    {"action": "Open \"/login\""},
    {"action": "Fill \"{{email}}\" in \"Email\""},
    {"action": "Fill \"{{password}}\" in \"Password\""},
    {"action": "Click the \"Sign in\" button", "expected": "The text \"Welcome back\" is shown"},
    {"action": "verify", "expected": "the url contains \"/dashboard\""}
  ]
}
```

- `id` is lowercase letters, digits, `.`, `_` or `-`. One action per step, quoting the visible label the user sees
  (button text, field label), not a CSS selector.
- Put what must be true in `expected`; a step with `"action": "verify"` only checks. Every case needs at least one
  `expected`, or a run can only show that nothing crashed.
- Secrets are never written into cases: use `{"secret": "ENV_NAME"}` in `test_data` and `{{name}}` in steps. The
  daemon reads the variable from its own environment.
- Gherkin works too (one scenario per file or per `gherkin` text):

  ```gherkin
  Feature: Sign in
    Scenario: Registered user signs in
      Given I open "/login"
      When I fill "demo@example.com" in "Email"
      And I click the "Sign in" button
      Then the text "Welcome back" is shown
  ```

- Another browser or browser setup goes in `environment`: `"browser": "firefox"` (or `webkit`, `chrome`, `msedge`;
  Chromium by default) and `"browser_options"` with Playwright's option names, for example
  `{"locale": "de-DE", "timezone_id": "Europe/Berlin", "storage_state": ".hercules/auth/admin.json",
  "extra_http_headers": {"Authorization": {"secret": "APP_AUTH_HEADER"}}}`. `storage_state` is a signed-in auth JSON file in
  the project; secrets are `{"secret": "ENV_NAME"}`, never values.
- A native app case replaces `base_url` with `environment.mobile`, for example
  `{"platform": "android", "package": "com.android.settings", "activity": ".Settings"}` or an app file
  (`"app": "apps/demo.apk"`); add `"cloud": "hearth"` (or `browserstack`, `saucelabs`, `testmu`) with `device` to run it on a
  device cloud. It needs an Appium server, or a connected cloud.
- `hercules_run` also accepts a plain-language `description`, one step per line. It becomes a draft that waits for
  `hercules_approve`; prefer writing the case yourself so it is saved in the repository.

## Reading a failure

`hercules_run_result` classifies a failure. Use the category, the expected and actual outcome and the screenshot:

| Category | Usually means | What to do |
|---|---|---|
| `product_bug` | The app did not do what the step expects | Fix the product code, then re-run |
| `contract_violation` | An API or page broke a stated rule | Fix the code that broke it |
| `test_fragility` | The case names a label or path that is ambiguous or changed on purpose | Fix the case: quote the current visible label |
| `test_data` | The data the case relies on is missing or wrong | Fix `test_data`, the seed, or the environment |
| `environment` | The app, the browser or the model server was not reachable | Check the base URL and `hercules_check_env`; do not change code |
| `unclassified` | Not sure | Read the screenshot and `observation.txt` before deciding |

If an element was not found, read the step's `observation.txt` with `hercules_get_evidence`: it lists what the page
actually showed.

## More than pass or fail

- Accessibility and visual checks: pass `a11y: true` and/or `visual: true` to `hercules_run`. Read every finding
  with `hercules_quality_report`; each comes with a fix (`snippet`, `likely_file`). Add `fail_on: "serious"` when
  the user wants findings to fail the run.
- Risky clicks: pass `confirm_destructive: true` so the run stops for approval before clicking anything that looks
  like delete, pay or transfer, when testing against shared data.
- Keep a passed run as a test: call `hercules_export_code` with the `run_id` and `format` (`playwright-ts`,
  `playwright-py`, or `appium-py` for a native app run). Write the file where this repository keeps its tests, in
  its conventions, resolve the `notes` it lists, and run it with the repository's test command.
- Device clouds: a passed run can run on Hearth (the free self-hosted farm), BrowserStack, Sauce Labs or TestMu AI with
  `hercules cloud run <run_id> --cloud <cloud>` once the user has connected the cloud (`hercules cloud list` shows
  which are). Never ask for or handle the cloud's access key yourself.

## Exploring for bugs

When the user asks to explore, bug-hunt, "find bugs" or "what's broken" without giving steps, start an exploration;
when they name a known flow with known steps, write a case and run it (the loop above).

**Safety first.** Explore test hosts only (local, staging, test, qa, dev): explorers fill in and submit forms and
change data. Never explore a host that looks like production unless the user explicitly said it is theirs; only then
pass `i_own_this_environment: true`. Use the time and swarm size the user asked for, else the defaults; show the
estimate `hercules_explore` returns and get the user's OK before a session over 30 minutes or over 2 explorers.

1. `hercules_explore` with `base_url` (or `environment`, `start_case`), `mission` (`p1` by default, `forms`,
   `changed` with `changed_paths`, ...) and `time_s`. It returns a `session_id` at once.
2. Poll `hercules_explore_status` with `wait_s: 50` until `finished` is true; its `next` field says what to do.
   `hercules_explore_stop` ends a session early with what it has.
3. Read the summary from `hercules_explore_report` (`full: true` adds the markdown report).
4. List `hercules_explore_findings` with the `session_id` and show each finding to the user: its id, severity
   (say whether it is proposed by the model or confirmed by a person), title, expected vs actual, and the UI link.
   `hercules_explore_finding` gives the steps, the evidence (read it with `hercules_get_evidence`) and the audit trail.
5. **No findings is not a pass.** Say so, and list the coverage gaps and the charters that did not run.

**Triage is the user's decision.** Call `hercules_explore_triage` (confirm, set a severity, dismiss, keep or reject
a case, mark a duplicate) only on the user's explicit decision about that finding: pass their name as `by` and their
own words as `user_said`. It is recorded as "<name> via coding agent". Never triage on your own judgement, and never
change findings the user did not decide. `hercules_explore_issue` writes a finding as an issue; show it to the user
and file it only when they ask. After a fix ships, run `hercules_explore_reverify`: a kept case that passes moves its
finding to `verify_fixed`, a regression case that fails reopens it, and an inconclusive run changes nothing.

## Without the MCP tools

If the hercules MCP tools are not available, use the command line; it does the same work:

```bash
hercules doctor                                    # is the model server ready? follow its fix: lines
hercules plan .hercules/cases/login-success.json   # the plan and lint findings, no browser
hercules run .hercules/cases/login-success.json --base-url http://127.0.0.1:3000 --json
hercules export <run_id> --format playwright-ts --out tests/e2e/login-success.spec.ts
```

`hercules run` exits 0 when the run passed, 1 when it failed and 2 when it could not run (bad case, no browser,
model server down). With `--json` standard output is one RunResult document; progress goes to standard error. A run
can take a few minutes: give the command a timeout of at least 10 minutes, or run it in the background.

## Rules

- Never weaken a case just to make it pass (dropping an `expected`, loosening a check, deleting a step). Change the
  case only when the case itself was wrong, and say so in your report.
- Never write passwords, keys or other secrets into cases, prompts or commits; reference them by variable name.
- Do not commit `.hercules/runs/` (evidence) or `~/.hercules`; do commit `.hercules/cases/`.
- Test against a local or test environment, never production, unless the user says otherwise.
