# Phase 07 — Location privacy report

26 December 2026. In the working tree and verified locally on fixture data. **Not committed, not deployed.**

**A listing's exact position is not sent to people who may not see it.**

| Where | Check | Result |
|---|---|---|
| `/api/search/map` reply | locality centre and count only | pass |
| Search by area or radius | uses public centres. **Before, it filtered on private coordinates**, so a narrow search could reveal where a home was | fixed |
| Compare data | **included coordinates and the owner's name** | fixed |
| Project and developer pages | **included private listing-photo addresses** | fixed; those fields are gone from the page source |
| Property page, signed out | area circle around the locality centre | pass |
| "Use my location" | asked for only when pressed; not stored or sent to the server | pass |

The three fixed leaks are **still on the live site until this work is deployed.**
