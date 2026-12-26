# Phase 01 competitor and component analysis

26 December 2026. No competitor code, artwork, branding or exact layout was copied.

## What could and could not be reviewed

| Site | Result in this phase |
| --- | --- |
| NoBroker | Reviewed at desktop and 390 px |
| CommonFloor | Reviewed at desktop and 390 px |
| 99acres, Housing, Square Yards, Magicbricks, Zillow, Redfin | **Not reviewed.** Each refused the automated browser. The blocks were not bypassed. |

The project already holds [earlier competitor research](docs/ui-redesign/03-competitor-research.md), dated 11 December 2026. It was based on readable page text, not a full browser, and it covers the blocked sites except 99acres. Points below marked "earlier research" come from there and were not rechecked.

## Marketplace findings

| Pattern | Seen on | What Property25 should do |
| --- | --- | --- |
| Choose intent, then city and locality in one row, with few filters beneath | NoBroker | Follow this in the search phase. Property25 currently shows many filters at once. |
| A city dialog blocks the page on arrival | CommonFloor | Avoid. This is the same problem as our automatic ₹25 dialog. |
| Advertising fills the first screen | CommonFloor | Avoid. Keep search first. |
| Small interface text of 12 to 14 px | Both | Keep 12 px as the minimum and use 14 to 16 px for reading. |
| Rent, deposit, BHK and furnishing shown together | NoBroker (earlier research) | Keep the same order on every rental card. |
| Carpet area shown on sale cards, RERA numbers on projects | Square Yards (earlier research) | Always name the area basis. Present RERA numbers as disclosed, not verified. |
| Map view and draw controls on results | Redfin (earlier research) | Consider in the map phase, once coordinates exist. Keep an equivalent list. |
| A trust mark explains what was checked, and when | Bayut (earlier research) | Add an explanation beside "Verified Listing" in the property phase. |

At 390 px NoBroker showed a desktop-width layout with a clipped search row. The test browser did not identify itself as a phone, so this may not be what phone users see.

## Component references

| Reference | Access | Use in this phase |
| --- | --- | --- |
| shadcn/ui | Loaded | Page viewed. Property25 already follows its composition style. |
| Radix UI | Loaded | Already installed. The new confirmation dialog uses the existing Radix alert dialog. |
| Origin UI (now "coss ui") | Loaded | Page viewed. Nothing installed. |
| Lucide | Loaded | Remains the only icon set |
| Motion | Loaded | Page viewed. No new animation added. |
| Mobbin | Loaded | Public page viewed. Its pattern library needs an account and was not used. |
| React Aria | Loaded | Page access confirmed only. No detailed review. |
| Tailwind Plus | Login page only | Not reviewed |

## Where Property25 can stand out

1. State the area basis of every rate, or say that it is not known.
2. Separate "disclosed by the advertiser" from "checked by Property25".
3. Say plainly when there is no inventory, and offer a useful next step.
4. Keep interruptions away from search and property pages.
