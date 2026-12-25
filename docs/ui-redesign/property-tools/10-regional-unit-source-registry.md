# 10 — Regional Indian Land Unit Source Registry

Property25 **never assumes a single nationwide Bigha, Biswa, Katha, or Marla**. Every regional unit in `EXTENDED_AREA_UNITS_CATALOG` (`src/lib/calculators/area-and-yield-engine.ts`) carries an explicit regional identifier, state scope, exact sq.ft. definition, and mandatory UI disclaimer (`Regional Land Unit Notice`).

| Code | Label Shown in UI | Exact Sq.Ft. Basis | Applicable State / Revenue Convention |
|---|---|---:|---|
| `GUNTHA` | Guntha (Maharashtra / Karnataka) | `1,089` | Maharashtra, Karnataka, AP & Telangana (`1/40 Acre = 33 ft × 33 ft`) |
| `GROUND` | Ground (Tamil Nadu / Chennai) | `2,400` | Tamil Nadu urban / Chennai metro (`2,400 sq.ft.`) |
| `CENT` | Cent (Kerala / Tamil Nadu) | `435.6` | Kerala, Tamil Nadu & Coastal Karnataka (`1/100 Acre`) |
| `MARLA_PUNJAB_HARYANA` | Marla (Punjab / Haryana — 272.25 sq.ft) | `272.25` | Punjab, Haryana & HP revenue settlement (`1/160 Acre`; notes 225 sq.ft. urban layout variance) |
| `KANAL_PUNJAB_HARYANA` | Kanal (Punjab / Haryana — 5,445 sq.ft) | `5,445` | Punjab, Haryana & J&K (`20 Marla = 1/8 Acre`) |
| `KATHA_WEST_BENGAL` | Katha (West Bengal — 720 sq.ft) | `720` | West Bengal (`1/20 Bengal Bigha`) |
| `KATHA_BIHAR_PATNA` | Katha (Bihar / Patna — 1,361 sq.ft) | `1,361` | Bihar Patna standard (notes rural Laggi variance) |
| `BISWA_UP_PUCCA` | Pucca Biswa (Western UP / NCR — 1,361.25 sq.ft) | `1,361.25` | Western UP & NCR (`1/20 Pucca Bigha`) |
| `BIGHA_UP_NCR_PUCCA` | Pucca Bigha (Western UP / NCR — 27,225 sq.ft) | `27,225` | Western UP & NCR (`165 ft × 165 ft`) |
| `BIGHA_RAJASTHAN_PUCCA` | Pucca Bigha (Rajasthan — 27,225 sq.ft) | `27,225` | Rajasthan Pucca standard (notes Kucha Bigha variance) |
| `BIGHA_WEST_BENGAL` | Bigha (West Bengal / Assam — 14,400 sq.ft) | `14,400` | West Bengal & Assam (`20 Bengal Katha`) |
| `BIGHA_HIMACHAL_UTTARAKHAND` | Bigha (Himachal / Uttarakhand — 8,712 sq.ft) | `8,712` | Himachal Pradesh & Uttarakhand (`1/5 Acre`) |

## Unsupported Regional Unit Handling
- Any unlisted or unrecognized unit code throws `"Unsupported or unverified property area unit."` inside `convertExtendedPropertyArea()` (tested in `tests/phase23-property-tools.test.tsx`) rather than returning a fabricated conversion.
- Users are advised on every regional conversion to confirm official conveyance deeds and state revenue records (`7/12`, `Jamabandi`, `Khatauni`, `RTC`).
