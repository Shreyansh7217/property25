# 02 — Property Data & Category Capability Matrix

**Phase:** Super Master Prompt 18/50

---

## 1. Complete Property Data Field Matrix

| Field | Type | Source | Display Label | Applicable Categories | Unit | Missing Value Behavior | Access Restriction |
|---|---|---|---|---|---|---|---|
| `title` | `string` | `Property.title` | Page H1 | All | — | Required | Public |
| `description` | `string` | `Property.description` | Property Overview | All | — | Honest neutral fallback note | Public |
| `transactionType` / `listingPurposeCode` | Enum | `Property` | Purpose / Intent | All | — | Derived via helper | Public |
| `category` / `propertyType` | Enum + Taxonomy | `Property` + definitions | Property Type | All | — | Resolved classification | Public |
| `price` | `number` | `Property.price` | Asking Price / Monthly Rent | All | INR (`₹`) | `Price on Request` | Public |
| `pricePerSqft` | `number \| null` | `Property.pricePerSqft` | Rate per Sq.Ft. (`Area basis`) | Sale / Plot / Commercial | `₹ / sq.ft.` | Derived per area basis | Public |
| `securityDeposit` | `number \| null` | `Property.securityDeposit` | Security Deposit (Refundable) | Rent / PG / Lease | INR (`₹`) | Omitted (never shown as ₹0) | Public |
| `maintenanceMonthly` | `number \| null` | `Property.maintenanceMonthly` | Maintenance (Monthly) | All | `₹ / mo` | Omitted (never shown as ₹0) | Public |
| `bedrooms` / `bathrooms` / `balconies` | `number \| null` | `Property` | Bedrooms / Bathrooms (Washrooms on Commercial) / Balconies | Residential (Washrooms on Commercial) | Count | Omitted; never rendered on Plots | Public |
| `carpetAreaSqft` / `builtUpAreaSqft` / `superBuiltUpAreaSqft` / `plotAreaSqft` | `number \| null` | `Property` | Carpet / Built-up / Super Built-up / Plot Area | Category-specific | `sq.ft.` (+ exact `sq.yd.`, `sq.m.`, `acres` on plots ≥ 4,356 sq.ft.) | Omitted individually | Public |
| `floorNumber` / `totalFloors` | `number \| null` | `Property` | Floor | Non-Plot | Floor index | Omitted | Public |
| `furnishingStatus` | Enum \| null | `Property` | Furnishing / Fit-out Status | Non-Plot | — | Omitted | Public |
| `facing` | Enum \| null | `Property` | Facing / Plot Facing | All | Compass | Omitted | Public |
| `coveredParkingCount` / `openParkingCount` | `number` | `Property` | Parking | Non-Plot | Count | Omitted when total = 0 | Public |
| `possessionStatus` / `availableFrom` / `propertyAgeYears` | Enum / Date / Number | `Property` | Availability / Available From / Property Age | All (Age omitted on Plots) | Years / Date | Omitted when null | Public |
| `reraRegistrationNo` | `string \| null` | `Property` / `Project` | RERA Registration Disclosure | All | Alphanumeric | Omitted when absent | Public |
| `dynamicAttributeSections` | `Section[]` | `Property.dynamicAttributes` + Taxonomy | Grouped dynamic specs | Category-specific | Per field | Filtered & deduplicated | Privacy-filtered for guests |
| `amenities` | `PropertyAmenityItem[]` | `Property.amenities` | Amenities & Features | All | Count | Section & nav tab omitted when 0 | Public |
| `project` | `PropertyProjectContext \| null` | `Property.project` + `Organization` | About the Project | Linked Project listings | Towers / Units / Acres | Section & nav tab omitted when null | Public |
| `location` | `PropertyDetailLocation` | `Property.location` | Location & Connectivity | All | WGS84 | Coordinates/address gated when `requiresPhoneVerification` | Gated by `restrictPropertyDetail()` |
| `referenceCode` / `publishedAt` / `updatedAt` / `isVerified` | Metadata | `Property` | Additional Listing Information | All | Date / Code | Omitted individually if null | Public (no DB UUIDs) |

---

## 2. Category Adaptation Matrix

- **Residential Apartments / Villas / Houses / Builder Floors:** Shows Bedrooms (BHK), Bathrooms, Balconies, Carpet/Built-up/Super Built-up areas, Floor, Furnishing, Facing, Parking, Property Age, Possession, RERA, Inline EMI Calculator (Sale), Buying Cost, Down Payment, Area Converter.
- **Residential Plots / Land:** Shows Plot Area (`sq.ft.`, `sq.yd.`, `sq.m.`, `acres` when ≥ 4,356 sq.ft.), Plot Facing, Front Road Width, Ownership Type, RERA, Area Converter, Buying Cost — **strictly omits** Bedrooms, Bathrooms, Balconies, Floor, Furnishing, Parking, and Property Age.
- **Commercial Offices / Shops / Warehouses:** Shows Carpet / Super Built-up Area, **Washrooms** (instead of Bathrooms), Floor, Fit-out Status, Workstations, Private Cabins, Parking, Commercial Readiness taxonomy specs — **strictly omits** Bedrooms and Balconies.
- **Rental & PG / Co-living:** Shows Monthly Rent, Refundable Security Deposit, Monthly Maintenance, Availability Date, PG Preferences (`Resident Preference`, `Sharing Occupancy`, `Meals / Dining`), Rental Yield Calculator — **strictly omits** Inline EMI Calculator, Buying Cost, and Down Payment.
