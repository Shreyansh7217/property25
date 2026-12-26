# Phase 11 — Saved properties report

26 December 2026. In the working tree and verified locally on fixture data. **Not committed, not deployed.** Screenshots: [docs/ui-redesign/phase-11-saved/](docs/ui-redesign/phase-11-saved/).

**Buyers could not open their saved list.** Every dashboard address sent them back to `/properties`, so "Saved Properties" and "My Enquiries" led nowhere. The dashboard's access rule is unchanged; the two pages now have public addresses, `/saved` and `/my-enquiries`, and old links lead there.

| Feature | State |
|---|---|
| Save signed out; list joins the account at sign-in | works, no duplicates |
| Search, filter, sort, grid or list | works |
| Undo after removing | works |
| Withdrawn listings | shown as unavailable |
| Collections or folders | **not built: the backend has nowhere to store them** |

Buyers still cannot open the dashboard's notification and settings pages. That follows the existing access rule and is a decision for the owner.
