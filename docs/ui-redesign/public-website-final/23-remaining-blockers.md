# 23 — Remaining Blockers & Non-Blocking Technical Notes

**Release Gate Verdict:** **ZERO Critical or High Public-Website Blockers.** The public-facing Property25 website (Prompts 01–25) is complete and cleared to advance to **Prompt 26/50 (Authentication Experience)**.

## 1. Critical Blockers
- **None (`0`).**

## 2. Pre-Existing Unrelated Test Failure (Outside Prompt 25 Scope)

| Item | Location | Details | Recommended Resolution Timing |
| --- | --- | --- | --- |
| Rolling 30-day analytics window test fixture | `tests/broker-agency.test.ts:884` (`periodViews` expects `12`, gets `0`) | Fixture hardcodes event date `2026-11-15`, which became `> 30` days old on `2026-12-15`. `viewsTotal` (`42`) passes. Pre-existing before Phases 24 & 25. | Update test fixture to use relative dates (e.g., `Date.now() - 5 * 86400_000`) during Broker Dashboard phase (Prompts 27–33). |

## 3. Non-Blocking Observations Logged for Future Optimization

1. **Cold `force-dynamic` SSR TTFB on CMS / City Pages:** Under remote-DB network latency, initial cold requests to `/cities/gurugram` (`4.8s`), `/help` (`3.1s`), and `/about` (`2.2s`) show higher TTFB than warm hits (`75–136 ms`). Adding bounded `unstable_cache` / ISR revalidation for published CMS content will eliminate cold latency in the final platform optimization phase (Prompts 46–50).
2. **Intermittent Playwright Sequential-Run React `#418` Notice:** During multi-route automated Playwright loops (`p25-qa.mjs`), isolated React `#418` notices appeared sporadically across different routes, while isolated production (`task-5384`) and dev (`task-5372`) checks on those exact routes produced `0` hydration errors. Continue monitoring with React strict hydration checks during Prompt 26 (Auth) and final QA (Prompt 48–50).
3. **WebKit Native Search Clear Icon:** Chrome/Safari displays its native blue cancel glyph beside our custom `X` clear button inside `<input type="search">` on `/help`; adding `[&::-webkit-search-cancel-button]:hidden` can polish this trivially in a future CSS pass.
4. **Canonical Host Environment Variable:** Local QA uses `http://localhost:3000` fallback because `NEXT_PUBLIC_APP_URL` is unset locally; set canonical production URL in Vercel environment variables before public launch.
5. **Business & Legal Approvals:** Tracked completely in `22-content-approval-requirements.md` (not a technical blocker for Prompt 26 development).
