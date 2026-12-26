# Performance regression report

26 December 2026.

| Risk | Check | Result |
|---|---|---|
| Faster lookups return different records | the original matcher still decides each result; search counts compared with the database | 55 of 55 equal |
| Private photos leak through resized copies | signed-out request for a photo | refused, as before |
| Stale data after an edit | cache is cleared for the collections written | covered by unit tests |
| Lazy dialogs miss an early click | click before load is kept and replayed | pass |
| Map loads on pages that did not need it | property page opened without scrolling | not loaded |

One trade-off to know about: `/properties` and property pages gained features in Phases 05–08, so their main-thread blocking time did not fall the way their weight did.
