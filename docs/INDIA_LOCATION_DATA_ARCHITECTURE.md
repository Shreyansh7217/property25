# India Location Data Architecture — Land Space Finder

## 1. Geographic Hierarchy

Land Space Finder models India's administrative and real-estate discovery hierarchy in MongoDB Atlas (`landspacefinder`) via Mongoose models registered in `src/lib/db/schema-metadata.ts` and `src/models/Location.ts`:

```text
Country (India, code: IN)
 └── State / Union Territory (36 official entities: 28 States + 8 Union Territories)
      ├── District (790 official LGD districts)
      │    └── City / Town (5,055 official settlements: ULBs, Census Towns & canonical metros)
      │         └── Locality (curated + property-created micro-markets)
      │              └── SubLocality (sectors, phases, corridors, blocks)
      └── SearchRegion (multi-city metropolitan overlays, e.g., Delhi NCR — never a State)
           └── SearchRegionCity (canonical member city links)

LocationAlias (normalized search aliases across State, District, City, Locality, Region)
LocationImportRun (auditable history of Pan-India dataset imports)
```

## 2. Administrative Accuracy Guarantees

- **States vs Union Territories**: Every entity in `states` carries an explicit `type` enum (`STATE` or `UNION_TERRITORY`) validated against LGD (`State or UT` = `S` or `U`).
- **No Misclassification**: Delhi (`DL`), Jammu and Kashmir (`JK`), Ladakh (`LA`), Chandigarh (`CH`), Puducherry (`PY`), Lakshadweep (`LD`), Andaman and Nicobar Islands (`AN`), and Dadra and Nagar Haveli and Daman and Diu (`DH`) are strictly stored as `UNION_TERRITORY`.
- **Search Regions Are Distinct**: `Delhi NCR` (`DELHI_NCR`) remains a `SearchRegion` joining its 6 member cities across Delhi UT, Haryana, and Uttar Pradesh — never modeled as a State.
- **Zero-ULB Territory Honesty**: Lakshadweep has `0` statutory Urban Local Bodies in LGD. Its `6` official Census of India 2011 Census Towns (`Kavaratti`, `Agatti`, `Amini`, `Andrott`, `Kalpeni`, `Minicoy`), verified from LGD `subdistricts.24Nov2026.csv`, are stored with `settlementType: "CENSUS_TOWN"` and source provenance `"LGD_SUBDISTRICT_2026_CENSUS_2011"`.

## 3. Homonym Disambiguation & Unique Constraints

Indian geography contains both cross-state homonyms (e.g., `Hyderabad` in Telangana vs `Hyderabad` in Unnao District, Uttar Pradesh) and same-state multi-district homonyms (e.g., `Karjat` in Raigad vs Ahilyanagar, Maharashtra; `Mirganj` in Gopalganj vs Purnia, Bihar; `Vijayapura` in Bengaluru Rural vs Vijayapura, Karnataka).

- **City uniqueness**: Legacy unique index `cities.stateId_1_name_1` was dropped and replaced with:
  - `{ slug: 1 }` (`unique: true`) — canonical/popular cities claim clean slugs (`hyderabad`), while homonyms receive deterministic disambiguated slugs (`hyderabad-unnao-up`, `karjat-raigad-mh`, `karjat-ahilyanagar-mh`).
  - `{ lgdCode: 1 }` (`unique: true`, `partialFilterExpression: { lgdCode: { $type: "string" } }`) — guarantees idempotent re-imports while allowing canonical metro umbrellas (`delhi`, `greater-noida`, `bengaluru`) with `lgdCode: null`.
- **District uniqueness**: `{ slug: 1 }` (`unique: true`) and `{ lgdCode: 1 }` (partial unique on string).

## 4. Search & Performance Indexes

| Collection | Indexes | Purpose |
|---|---|---|
| `states` | `{ slug: 1 }`, `{ countryId: 1, code: 1 }`, `{ lgdCode: 1 }`, `{ normalizedName: 1 }`, `{ type: 1, isActive: 1, name: 1 }` | Grouped 28 States / 8 UTs filtering & alias lookup |
| `districts` | `{ slug: 1 }`, `{ lgdCode: 1 }`, `{ stateId: 1, isActive: 1, name: 1 }`, `{ normalizedName: 1, isActive: 1 }` | Fast cascading State → District dropdowns |
| `cities` | `{ slug: 1 }`, `{ lgdCode: 1 }`, `{ stateId: 1, isActive: 1, name: 1 }`, `{ districtId: 1, isActive: 1, name: 1 }`, `{ stateId: 1, districtId: 1, name: 1 }`, `{ normalizedName: 1, isActive: 1 }`, `{ pincodes: 1 }`, `{ isActive: 1, isPopular: 1, displayOrder: 1 }` | Sub-50ms server-side autocomplete, PIN code search, cascading selectors, paginated admin tables |
| `location_alias` | `{ targetType: 1, targetId: 1, normalizedAlias: 1 }`, `{ normalizedAlias: 1, isActive: 1 }`, `{ cityId: 1 }`, `{ districtId: 1 }` | Fast historical/alternate spelling resolution (`Gurgaon`, `Faizabad`, `Allahabad`, `Ahmadabad`, `Bombay`, `Madras`) |
| `location_import_runs` | `{ startedAt: -1 }` | Admin import verification audit trail |

## 5. Legacy Compatibility & SEO Hygiene

- **Reference Preservation**: All `8` pre-existing properties, `12` canonical metro cities, `27` localities, `16` pre-existing aliases, and the `DELHI_NCR` region retained their exact primary IDs (`0` broken references).
- **No Thin SEO Doorway Pages**: `/cities` renders featured/popular markets alongside live server-backed Pan-India search instead of dumping 5,055 cards into the DOM. Individual `/cities/[citySlug]` routes dynamically emit `robots: { index: false, follow: true }` when a town has zero active listings/projects and no explicit CMS/SEO metadata, while remaining 100% browsable by users.
