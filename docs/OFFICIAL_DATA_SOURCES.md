# Official Authoritative Data Sources — Pan-India Location Database

## 1. Primary Authoritative Source

- **Authority**: Local Government Directory (LGD), Ministry of Panchayati Raj, Government of India (`lgdirectory.gov.in`)
- **Open-Access Release Mirror**: `https://github.com/ramSeraph/opendata/releases/tag/lgd-latest`
- **Snapshot Version**: `24Nov2026`
- **Local Verified Archives**: `data/india-lgd/raw/` (`.csv.7z`) and `data/india-lgd/extracted/` (`.csv`)

## 2. Extracted Files & Roles

| File | Records | Role in Land Space Finder |
|---|---|---|
| `states.24Nov2026.csv` | 36 | Official list of 28 States (`S`) and 8 Union Territories (`U`), LGD codes & Census 2011 codes |
| `districts.24Nov2026.csv` | 790 | All official Indian districts mapped to parent LGD State Codes & Census 2011 codes |
| `urban_local_bodies.24Nov2026.csv` | 5,050 | All statutory Indian Urban Local Bodies across all 7 official LGD ULB classifications |
| `statewise_ulbs_coverage.24Nov2026.csv` | 35,414 | Maps each ULB code to its parent LGD District Code(s) (`5,038 / 5,050` direct district links) |
| `pincode_urban.24Nov2026.csv` | 7,307 | Official 6-digit India Post PIN codes & Local Body Type labels (`4,964` cities/towns matched with verified PIN codes) |
| `subdistricts.24Nov2026.csv` | 7,112 | Verified source for Lakshadweep's 6 official Census of India 2011 Census Towns (`Kavaratti`, `Agatti`, `Amini`, `Andrott`, `Kalpeni`, `Minicoy`) |

## 3. Official LGD Urban Local Body Settlement Types Imported

| LGD Type Code | Official Name | Stored `SettlementType` Enum |
|---|---|---|
| `4` | Municipal Corporation | `MUNICIPAL_CORPORATION` |
| `21` | NCT Municipal Council | `NCT_MUNICIPAL_COUNCIL` |
| `5` | Municipality | `MUNICIPALITY` |
| `24` | City Municipal Council | `CITY_MUNICIPAL_COUNCIL` |
| `25` | Town Municipal Council | `TOWN_MUNICIPAL_COUNCIL` |
| `6` | Notified Area Council | `NOTIFIED_AREA_COUNCIL` |
| `7` | Town / Nagar Panchayat | `TOWN_PANCHAYAT` |
| *Census 2011* | Census Town (Lakshadweep islands) | `CENSUS_TOWN` |
| *Canonical* | Industrial Development Authority (`Greater Noida`) | `INDUSTRIAL_TOWNSHIP` |
| *Canonical* | Multi-zone Metro Umbrella (`Delhi`, `Bengaluru`) | `METROPOLITAN_CITY` |

## 4. Honest Scope & Limitations

1. **Urban Settlements vs Villages**: This dataset covers India's complete official State/UT (36), District (790), and statutory Urban Local Body + Lakshadweep Census Town directory (5,055). Rural Gram Panchayats / 640,000+ villages are intentionally out of scope for urban city/town selectors to preserve search relevance and query performance.
2. **District Coverage Edge Cases**: 12 ULBs in LGD `urban_local_bodies.24Nov2026.csv` (1 in Telangana, 6 in Tripura, 5 in Uttarakhand) do not yet have district rows in `statewise_ulbs_coverage.24Nov2026.csv`; they are imported cleanly linked to their exact parent State (`districtId: null`) rather than inventing synthetic districts.
3. **Locality Coverage**: Pre-seeded `Locality` records (27) currently cover the original core metros. To support nationwide property posting across all 5,055 cities/towns without inventing fake localities, the Super Admin Property Editor allows selecting an existing verified locality OR entering a real locality/area name (`customLocalityName`), which persists a clean deduplicated `Locality` record under the selected city.
4. **Coordinates**: No synthetic or random latitude/longitude values were fabricated for imported towns; existing verified coordinates on canonical cities remain untouched.
