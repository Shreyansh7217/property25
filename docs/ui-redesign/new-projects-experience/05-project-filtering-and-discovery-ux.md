# 05 — Project Filtering & Discovery UX

## Supported URL-Synced Filters (`/projects`)
| Parameter | Control | Backend Mapping |
|---|---|---|
| `city` | City dropdown + city quick-browse strip | `buildPublicActiveProjectWhere({ city })` |
| `q` | Project, Locality or Developer keyword input | Matches project name, builder name, locality, sub-locality, city |
| `developer` | Verified developer dropdown | Matches organization slug or name |
| `status` | Possession stage (`READY_TO_MOVE`, `UNDER_CONSTRUCTION`, `NEW_LAUNCH`) | Exact enum filter |
| `minPrice` / `maxPrice` | Buy budget brackets (`BUY_BUDGET_BRACKETS`) | Filters linked properties, units, and project range |
| `bhk` | Multi-select BHK chips (`1`–`5+ BHK`) | Comma-separated `bedrooms` array |
| `reraOnly` | Checkbox (`reraOnly=true`) | `reraRegistrationNo: { not: null }` |
| `sortBy` | `RELEVANCE`, `NEWEST`, `PRICE_ASC`, `PRICE_DESC` | Prisma deterministic ordering |
| `page` | Pagination controls (`Previous` / `Next`) | Server-paginated (`pageSize: 12`) |

## UX Improvements Implemented
- Replaced browser-native select styling with `appearance-none` + custom Lucide `ChevronDown` inside `rounded-[10px]` `44px` controls.
- Replaced raw mobile filter overlay with `@radix-ui/react-dialog` (`max-h-[86dvh]`, drag handle, keyboard `Escape` dismissal, sticky safe-area Reset & Apply Filters footer).
- Added **Explore New Projects by City** strip prioritizing India's 8 major markets (`Bengaluru`, `Mumbai`, `Gurugram`, `Noida`, `Hyderabad`, `Pune`, `Chennai`, `Delhi`) plus dynamically prepending any active non-metro city so active city state is always highlighted.
- Connected every filter submission, reset, sort change, and pagination link to `startNavigationProgress()` for instant visual feedback.
