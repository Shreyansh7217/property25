# Phase 07 — Performance report

26 December 2026.

- The map library loads only when the map view is opened, or when the map on a property page is scrolled to. Checked in the network log.
- The map asks for one record per locality instead of one per home, so its reply grows with places, not listings.
- Moving the map sends nothing until "Search this area" is pressed.
- Clusters are computed in the browser.

Not measured: frame rate on real phones, and tile speed of a paid provider.
