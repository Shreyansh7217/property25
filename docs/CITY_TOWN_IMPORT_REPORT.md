# Pan-India City & Town Import Verification Report

- **Pipeline**: `scripts/locations/import-india-lgd.ts` + `src/modules/locations/india-lgd-dataset.ts`
- **Dataset**: `LGD_INDIA_MINISTRY_OF_PANCHAYATI_RAJ` (`24Nov2026`)
- **Latest Audit Run ID**: `cmmwumlv1f4b143b998c5f`
- **Machine-Readable Summary**: `data/india-lgd/import-report.json`

## 1. Execution & Idempotency Verification

| Stage | Command | Inserted | Preserved / Matched | Duplicates Created | Broken Property Refs | Validation Status |
|---|---|---:|---:|---:|---:|---|
| Dry-Run Preview | `npm run locations:import:dry-run` | 5,927 *(planned)* | 26 *(existing)* | 0 | 0 | PASS |
| Live Import (Run #1) | `npm run locations:import` | 5,927 | 26 | 0 | 0 | PASS |
| Idempotent Repeat (Run #2) | `npm run locations:import` | **0** | **5,953** | **0** | **0** | **PASS** |
| Database Audit | `npm run locations:validate` | — | — | 0 slugs / 0 LGD | **0 / 8 properties** | **PASS** |

## 2. Final Live MongoDB Totals

- **States (`STATE`)**: `28`
- **Union Territories (`UNION_TERRITORY`)**: `8`
- **Districts**: `790` (`0` orphan districts)
- **Cities & Towns**: `5,055` (`4,964` with verified 6-digit PIN codes; `6` Lakshadweep Census Towns; `0` duplicate slugs; `0` duplicate LGD codes)
- **Localities**: `27` (preserved untouched)
- **Search Aliases**: `82` (`16` pre-existing + `66` historical/spelling aliases such as `Faizabad → Ayodhya`, `Allahabad → Prayagraj`, `Ahmadabad → Ahmedabad`, `Gurgaon → Gurugram`, `Bombay → Mumbai`, `Madras → Chennai`, `Calcutta → Kolkata`, `Orissa → Odisha`, `Pondicherry → Puducherry`, `Baroda → Vadodara`, `Trivandrum → Thiruvananthapuram`, `Cochin → Kochi`, `Sri Vijaya Puram → Port Blair`)
- **Search Regions**: `1` (`DELHI_NCR`, all `6` member city links preserved)
- **Existing Properties Verified**: `8 / 8` intact with `0` broken references

## 3. Canonical Marketplace Metro Reconciliation

All 12 pre-existing seeded cities kept their original MongoDB `_id`/`id` values and active property/locality references:

- **Direct LGD-Reconciled (9)**: `Gurugram` (`248576`), `Noida` (`301210`), `Ghaziabad` (`248988`), `Faridabad` (`248585`), `Mumbai` (`251488` / Greater Mumbai), `Pune` (`251530`), `Hyderabad` (`251664`, Telangana — kept distinct from `Hyderabad` LGD `249218` in Unnao, UP), `Chennai` (`252294` / Greater Chennai Corporation), `Ahmedabad` (`251096` / Ahmadabad).
- **Canonical Metro / Industrial Township Umbrellas Preserved (3)**: `Delhi`, `Greater Noida`, `Bengaluru` (coexisting cleanly alongside Delhi's 4 statutory municipal bodies and Bengaluru's 5 LGD 2025/2026 GBA City Corporations).

## 4. Merged LGD Administrative Upgrade Duplicates (4 Flagged)

Only exact same-state + same-district + same-normalized-name ULB upgrade pairs were merged (preferring the higher municipal tier, retaining the superseded LGD code in `alternateLgdCodes`, and preserving Census 2011 codes and PINs):

| State | District | Kept Settlement | Kept LGD | Merged LGD | Merged Type |
|---|---|---|---:|---:|---|
| Arunachal Pradesh | Papum Pare | Itanagar (`MUNICIPAL_CORPORATION`) | `276621` | `249701` | `TOWN_PANCHAYAT` |
| Arunachal Pradesh | East Siang | Pasighat (`MUNICIPALITY`) | `276622` | `249707` | `TOWN_PANCHAYAT` |
| Assam | Dhubri | Chapar Tc (`TOWN_PANCHAYAT`) | `300489` | `300490` | `TOWN_PANCHAYAT` |
| Assam | Cachar | Sonai (`MUNICIPALITY`) | `289552` | `277152` | `TOWN_PANCHAYAT` |

All 24 same-state towns located in **different** districts (e.g., `Karjat` in Raigad vs Ahilyanagar, `Mirganj` in Gopalganj vs Purnia, `Bilaspur` in Rampur vs Gautam Buddha Nagar) were preserved as distinct records with disambiguated slugs.
