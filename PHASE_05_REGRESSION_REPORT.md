# Phase 05 — Regression report

26 December 2026. In the working tree and verified locally on fixture data. **Not committed, not deployed.**

| Check | Result on the final build |
|---|---|
| Save, undo, sort, filter, compare, merge at sign-in | 8 of 8 pass |
| Homepage links and card counts | 158 links (122 different) with a full site and 126 (95) with a nearly empty one: 0 failures |
| New unit tests | `tests/phase05-property-cards.test.tsx`, `tests/server-client-boundary.test.ts` |
| Whole suite, lint, types, build | see [final audit](docs/ui-redesign/final-audit/PROPERTY25_FINAL_AUDIT_REPORT.md) |

## Removed

`property-compare.tsx` and `search-results-grid-client.tsx`: replaced, with no remaining users.

## Changed for users

Signed-out visitors can save. Compare opens a page, not a popup.
