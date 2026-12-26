# Phase 04 — Visual asset register

No image-generation tool was available, so **no new photograph was created**. Every photograph was already in the repository. The only new files are resized copies, listed at the end.

Each photograph appears in one homepage section only.

| Section | Images | Files | Alt text |
|---|---|---|---|
| Hero | 1 | `marketplace-hero.jpg`, or `hero/courtyard-mobile.jpg` on phones | Describes the building |
| Categories | 9 | `images/categories/*.jpg`, one per card | Empty: the card title names the link |
| Featured | Listing photos | From each listing | Existing card behaviour, unchanged |
| Recent, return visit | Listing photos | From each listing | Empty: the listing title names the link |
| Projects | Project covers | From each project; no picture area when there is none | Project and place on the lead; empty on the list, where the name is beside it |
| Cities | Up to 12 | `images/cities/*.jpg`, one per city | Empty: the city name is on the tile |
| Spotlight | 1 listing photo | From the listing | Listing title |
| Owners | 1 | `images/hero/luxury-living-interior.jpg` | Describes the room |
| Guides | 0 or 1 | The lead article's cover, unless it is one of the photographs already used on the page | The article's own alt text |
| Budget, localities, tools, why, brokers and builders, FAQ | 0 | Typography and CSS shapes | – |

## How honesty is kept

- **Listing photos are private until sign-in.** This is an existing rule and it is unchanged: `/images/properties/*` returns 401 to visitors. Signed-out visitors therefore see the general photograph for the property type on listing cards, so several cards can show the same picture.
- The spotlight labels such a picture **"Representative image"**.
- The hero is labelled "Illustrative image, not a listing".
- Cities without their own photograph are listed as text links. No other city's picture is borrowed.
- Images hosted elsewhere are never used.

## Files added or changed

| File | Change |
|---|---|
| `public/images/hero/courtyard-mobile.jpg` | Phone crop of the hero (Phase 03) |
| `public/branding/property25-mark-256.webp` | Small copy of the logo |
| `src/app/icon.svg` | Same favicon, 246 KB → 19 KB |
| `public/images/properties/lodha-world-towers.jpg` | Same photo, 4.1 MB → 298 KB. It contained the GPS position of the phone that took it, which is now removed |

## To confirm

- The repository does not record the source or licence of its original photographs. Please confirm the rights before launch.
- The original of the photo with GPS data is still in Git history. Removing it means rewriting history, which has not been done.
