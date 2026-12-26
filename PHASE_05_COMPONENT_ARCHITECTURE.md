# Phase 05 — Component architecture

For developers working on listing cards.

| File | Job |
|---|---|
| [property-card.tsx](src/components/property/property-card.tsx) | The card, in grid and list form |
| [property-specifications.tsx](src/components/property/property-specifications.tsx) | Picks and lays out the facts for each property type |
| [property-image-gallery.tsx](src/components/property/property-image-gallery.tsx) | Photo area: photos, locked photos, or drawing |
| [listing-media.ts](src/lib/property/listing-media.ts) | Decides which of those three applies |
| [property-media-access.tsx](src/components/property/property-media-access.tsx) | What this visitor may see: guest, needs phone, or full |
| [property-card-actions.tsx](src/components/property/property-card-actions.tsx) | Share, compare, save |
| [saved-properties-context.tsx](src/components/property/saved-properties-context.tsx) | One saved list for the page: account or device |
| [tray-entry.ts](src/lib/compare/tray-entry.ts) | What compare stores in the browser (no private fields) |

## Rules to keep

- Providers sit in the public layout. A card outside it (the dashboard saved page, for example) needs `CompareProvider`.
- Server components must not call functions exported from a `"use client"` file. `tests/server-client-boundary.test.ts` checks this.
- The device list stores listing ids and public card facts only.
- `/api/properties/summaries` returns public fields for a list of ids. Do not add owner names or coordinates to it.
