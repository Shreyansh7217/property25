# Phase 07 — Map provider comparison

**A paid or licensed provider must be chosen before launch.** This is the owner's decision; nothing was bought or configured.

| Option | Fit | Concern |
|---|---|---|
| OpenStreetMap public tiles (current default) | works for development and evaluation | its usage policy does not suit a commercial site's traffic; no service guarantee |
| MapTiler, Mapbox, CARTO | already allowed by the site's content policy and settings | paid plan; check India's border drawing |
| Mappls (MapmyIndia) | Indian provider | would need its own integration |
| Google Maps | familiar | separate library, billing account, stricter display terms |

## India's borders

Indian rules require maps published in India to show the country's external borders as the Survey of India does. **OpenStreetMap's standard style shows disputed areas differently.** Ask each provider for a style that meets the Indian depiction, in writing, and take legal advice before launch.

Provider terms and prices were not checked online in this phase. Confirm them before choosing.

## How to switch

Set `NEXT_PUBLIC_MAP_PROVIDER`, `NEXT_PUBLIC_MAP_TILE_URL`, `NEXT_PUBLIC_MAP_ATTRIBUTION` and, if needed, `NEXT_PUBLIC_MAP_API_KEY`. Restrict that key to the site's domain, because browsers can see it.
