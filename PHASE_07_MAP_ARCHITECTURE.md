# Phase 07 — Map architecture

For developers.

| Part | File |
|---|---|
| Data | [map-service.ts](src/modules/search/map-service.ts) behind `/api/search/map` |
| Position of a place | [place-centre.ts](src/lib/maps/place-centre.ts), [place-coordinates.ts](src/lib/maps/place-coordinates.ts) |
| Drawing, clusters | [leaflet-map-canvas.tsx](src/components/maps/leaflet-map-canvas.tsx) (Leaflet, Supercluster) |
| Card on a marker | [map-listing-card.tsx](src/components/search/map-listing-card.tsx) |
| Map on city and locality pages | [place-map-section.tsx](src/components/discovery/place-map-section.tsx) |

Markers stand for **localities**, not homes. Each one carries the number of matching listings and opens their cards. A listing in a locality without a known position is counted in the list and reported as not on the map.

"Search this area" adds the visible bounds to the address, so the list and map agree and the link can be shared. If map data or tiles fail, the list stays.
