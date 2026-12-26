# Phase 03 — Regression report (hero and search)

26 December 2026. Committed (d51d9e7) and pushed by the project owner; not checked on the live site here.

| Check | Result |
|---|---|
| Hero and autocomplete behaviour (keyboard, clear, stale replies, server error, back button, phone sheets) | 26 of 26 pass on the final build |
| Hero search result counts | 55 of 55, see [matrix](PHASE_03_SEARCH_VERIFICATION_MATRIX.md) |
| Navigation, city selector, interaction checks at 9 widths | 462 checks, 0 failures |
| Unit tests, lint, type check, production build | see [final audit](docs/ui-redesign/final-audit/PROPERTY25_FINAL_AUDIT_REPORT.md) |

## Changed on purpose

- The onboarding offer no longer opens by itself on buyer pages. It still opens from its buttons, from `?register=1`, and once on advertiser pages. From Phase 15 it also waits while someone is filling in the posting form.
- Changing the property category clears a budget or possession choice that no longer applies.

## Not tested

- **Hercules.** `.mcp.json` points to `/Users/shauryapratapsingh/.local/bin/hercules`, which does not exist on this machine. The repository's Playwright was used instead.
- Safari, Firefox and real phones.
