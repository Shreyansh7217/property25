# Phase 04 — Section verification matrix

26 December 2026. Fixture databases: one with 138 listings, one nearly empty. Re-run on the final build.

| Section | Check | Rich data | Thin data |
|---|---|---|---|
| Header and hero | links, search, tabs | pass | pass |
| Categories | every card opens results with the count shown | pass | pass |
| Featured / recent listings | cards open their listing; filter works | pass | recent hidden when empty |
| Projects and builders | project and builder pages open | pass | hidden when empty |
| Browse by budget | each band's count matches its results | pass | pass |
| Popular cities and localities | links open the right place | pass | pass |
| Spotlight, services, tools | destinations open | pass | pass |
| Return visit | absent on first visit, appears after viewing | pass | pass |
| Questions | keyboard and topic filter | pass | pass |

Link check on the final build: 158 links (122 different) with a full site and 126 (95) with a nearly empty one: 0 failures

Not covered: the content currently stored in the live CMS.
