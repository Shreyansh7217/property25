# Phase 09 — Locality architecture

For developers.

| Part | Where |
|---|---|
| Address | `/cities/<city>/<locality>` |
| Data | locality service, read through [discovery service](src/modules/discovery) and `getLocalityIntelligenceBySlugs` |
| Page | [locality-intelligence-client.tsx](src/components/locality/locality-intelligence-client.tsx) |
| Map | [place-map-section.tsx](src/components/discovery/place-map-section.tsx) |

Sections appear only with data behind them: snapshot, market figures, projects, connectivity, nearby places. A locality is indexed when it has listings or its own editorial text.

Connectivity and nearby places need a configured provider. Without one, those sections are not shown.
