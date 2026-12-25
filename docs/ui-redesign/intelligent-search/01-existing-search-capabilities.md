# Phase 13 — Existing Search Capabilities Inventory

**Product:** Property25 (`https://property25-new-476a7f.vercel.app/`)  
**Authoritative Endpoints:** `/api/locations/suggest`, `/api/locations/cities`, `/api/locations/states`, `/api/locations/districts`, `/api/locations/localities`, `/api/locations/resolve`, `/api/search/properties`, `/api/search/filters`  
**Backend Modules:** `src/modules/locations/pan-india-queries.ts`, `src/modules/locations/service.ts`, `src/modules/search/query-compiler.ts`

---

## 1. Complete Verified Searchable Entity Matrix

| Entity Type (`kind`) | API Source | Parent Geographic Context | Query Parameter(s) | Destination Route | Selection Semantics |
|---|---|---|---|---|---|
| **Search Region** (`SEARCH_REGION`) | `/api/locations/suggest`, `/api/locations/cities` | Metropolitan Region (e.g., Delhi NCR) | `region=<slug>` | `/properties` | Sets region scope, clears city & old localities, preserves compatible filters |
| **City / Town** (`CITY`) | `/api/locations/suggest`, `/api/locations/cities` (5,055 LGD cities/towns) | `<District> District, <State>` + optional `Alias: Gurgaon` | `city=<slug>` | `/properties`, `/projects` | Sets canonical city scope, prunes stale localities from prior city, preserves compatible filters |
| **Locality** (`LOCALITY`) | `/api/locations/suggest`, `/api/locations/localities` | `<City>, <State>` | `city=<city>&localities=<name>` | `/properties` | Multi-select within same city; switches city & prunes prior localities cleanly when picking a locality in another city |
| **Sub-locality / Sector** (`SUB_LOCALITY`) | `/api/locations/suggest` | `<Locality>, <City>, <State>` | `city=<city>&localities=<name>` | `/properties` | Multi-select within same city |
| **District** (`DISTRICT`) | `/api/locations/suggest`, `/api/locations/districts` (790 districts) | `District, <State>` | `state=<state>&district=<name>` | `/properties` | Sets district scope within parent State/UT |
| **State / UT** (`STATE`) | `/api/locations/suggest`, `/api/locations/states` (28 States + 8 UTs) | `State / Union Territory` | `state=<state>` | `/properties` | Sets state-wide property discovery scope |
| **Published Project** (`PROJECT`) | `/api/locations/suggest` (`ProjectModel` ACTIVE/UPCOMING) | `<Locality>, <City>, <State>` | `city=<city>&q=<projectName>` (or `/search` under New Projects) | `/properties`, `/search` | Populates keyword/project query and parent city scope |
| **Keyword / RERA ID** | `/api/search/properties` (`q`) | Active geographic scope | `q=<text>` | `/properties` | Matches property titles, reference codes, RERA numbers, builder/project text |

---

## 2. Authoritative Server Ranking & Limitations

- **Server-Side Ranking (`computeRankScore`):** Exact canonical match (`120`) > exact alias (`110`) > canonical prefix (`90`) > alias prefix (`80`) > substring (`55`) + popularity boost (`+12`). Client preserves authoritative server order verbatim.
- **Scoped City Ordering:** When `city` is set, `/api/locations/suggest` emits matching localities in that city first, followed by broader matching cities.
- **Disclosed Limitations:**
  - Natural-language AI query parsing (e.g., `"flat under 80 lakh near metro"`) is NOT implemented and intentionally NOT misrepresented as AI search.
  - Client-side fuzzy typo correction is not fabricated; canonical alias resolution (e.g., `Gurgaon → Gurugram`, `Bangalore → Bengaluru`, `Bombay → Mumbai`) is powered by real `LocationAliasModel` records.
  - Local database currently holds `5` active published Residential Sale listings and `0` seeded `Project` records (project suggestion rendering is verified via real API contract and integration tests without fabricating production project records).
