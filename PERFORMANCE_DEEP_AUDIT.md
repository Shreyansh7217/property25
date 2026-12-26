# Performance deep audit

26 December 2026. Causes and fixes are listed one by one in the [root cause register](PERFORMANCE_ROOT_CAUSE_REGISTER.md); numbers are in the [matrix](PERFORMANCE_BEFORE_AFTER_MATRIX.md).

## How it was measured

Production builds of the old and new code ran side by side on the same machine and fixture database. Lighthouse gave page metrics; a counting proxy in front of MongoDB gave bytes read per request; Chromium traces gave blocking scripts. The live site was only read, with a few ordinary page loads.

## Findings, largest first

1. **The data layer read whole collections.** Checking one signed-in visitor loaded every account; showing any listing loaded every account again. Cost grew with each new user.
2. **Recording a property view emptied the whole shared cache**, so the next visitor paid to rebuild it.
3. **Photos and fonts were sent at full size.** `/guides` transferred 3.8 MB and showed its main image after 19 seconds on a simulated phone.
4. **Code few visitors use was sent to all of them** (offer dialog, toasts, maps).
5. **A React bug sometimes discarded the server's HTML** and rendered the page again in the browser.

## Still limiting

- Public pages are rendered for each visitor because the header shows account state, so the edge cannot cache them.
- Several collections, including view history, are still read whole. **This should be fixed before listings reach the thousands.**
- About 460 KB of HTML on the homepage (99 KB compressed).
