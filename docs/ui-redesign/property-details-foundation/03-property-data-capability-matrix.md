# 03 — Property Data Capability Matrix (Live DB & Category Templates)

**Phase:** Super Master Prompt 16/50
**Data Sources Audited:**
- Live MongoDB / Prisma inventory queried via `getPublicPropertyDetailBySlug()` (`src/modules/properties/detail-service.ts`)
- Category-aware demo templates in `src/lib/property/demo-details.ts`
- Core types & field builders in `src/types/property-detail.ts` and `src/lib/property/detail-helpers.ts`

---

## 1. Live Active Inventory Sampled (5 Active Production Records)

| Slug | Transaction / Category | Price (INR) | Area Basis Recorded | Media (Guest vs Authorized) | Highlights | Amenities / Coords |
|---|---|---:|---|---|---|---|
| `dlf-the-camellias-sector-42-golf-course-road-gurgaon` | BUY / Residential Apartment (4 BHK) | ₹62 Cr | 5,800 sq.ft. Carpet | 1 photo in DB (gated to guest via `requiresPhoneVerification: true`) | 8 highlights | 0 amenities / no coords |
| `lodha-world-towers-worli-mumbai` | BUY / Residential Apartment (4 BHK) | ₹14.85 Cr (₹67,500/sq.ft.) | Carpet 2,200 · Built-up 2,640 · Super Built-up 2,950 | 1 photo in DB (gated to guest) | 8 highlights | 0 amenities / no coords |
| `godrej-woods-sector-43-noida` | BUY / Residential Apartment (3 BHK) | ₹3.45 Cr (₹20,499/sq.ft.) | Carpet 1,180 · Built-up 1,450 · Super Built-up 1,683 | 1 photo in DB (gated to guest) | 8 highlights | 0 amenities / no coords |
| `prestige-lakeside-habitat-whitefield-sarjapur-bangalore` | BUY / Residential Apartment (3 BHK) | ₹2.48 Cr | 1,185 sq.ft. Carpet | 1 photo in DB (gated to guest) | 8 highlights | 0 amenities / no coords |
| `sobha-dream-acres-panathur-balagere-bangalore` | BUY / Residential Apartment (2 BHK) | ₹1.42 Cr (₹13,004/sq.ft.) | Carpet 785 · Built-up 940 · Super Built-up 1,092 | 1 photo in DB (gated to guest) | 8 highlights | 0 amenities / no coords |

---

## 2. Category-Specific Field Adaptation Matrix (Implemented Across All Supported Categories)

| Property Category | Primary Price Format | Core Overview & Specification Fields Rendered | Intentionally Omitted (Never Fabricated) |
|---|---|---|---|
| **Residential Apartment / Villa / Independent House / Builder Floor** | Compact INR (`₹1.42 Cr`, `₹14.85 Cr`) + `₹/sq.ft.` + Maintenance + Negotiable | BHK, Bathrooms, Balconies, Carpet / Built-up / Super Built-up Area, Floor of Total Floors, Furnishing, Facing, Parking, Possession, Age, RERA | Plot road width, Commercial workstations, PG meal rules |
| **Residential Plot / Land (`PLOT_LAND`)** | Compact INR (`₹2.1 Cr`) + `₹/sq.ft.` | Plot Area (`sq.ft.` + `sq.yd.` + `sq.m.`), Front Road Width, Ownership Type, Plot Facing, Possession / Availability | Bedrooms, Bathrooms, Floor Level, Furnishing, Property Age |
| **Commercial Office / Shop / Warehouse (`COMMERCIAL`)** | Compact INR (`₹3.85 Lakh` / Lease or Sale) + `₹/sq.ft.` | Property Type, Carpet / Built-up / Leasable Area, Workstations, Private Cabins, Fit-out Condition, Floor Level, Parking | Bedrooms / BHK |
| **Rental / PG / Co-living (`RENT`, `PG_COLIVING`)** | Compact INR `/ month` + Maintenance + Security Deposit | Resident Preference, Sharing/Occupancy, Meals Included, Security Deposit, Move-In Date, Furnishing; swaps EMI Calculator for **Rental Yield Calculator** | Sale-only Stamp Duty / Buying Cost / Down Payment links |

---

## 3. Graceful Missing-Data & Privacy-Gate Rules

- **Empty Amenities (`amenities.length === 0`):** Section and section-nav tab omitted completely (zero empty box).
- **Empty Floor Plans / Videos / 360° Tours:** Media tabs and Floor Plans section omitted completely.
- **Missing Coordinates (`hasCoordinates: false`):** Interactive Leaflet map omitted; privacy-protected locality context rendered honestly (zero fake pin or fabricated coordinates).
- **Guest Phone-Verification Gate (`requiresPhoneVerification: true`):** Renders the dignified Slate Blue + Warm Ivory `property-media-privacy-gate` inside the gallery slot with direct Sign In / Create Free Account / Complete Mobile Details CTAs, never exposing restricted photos or exact street address.
- **Authenticated Listing with Zero Photos (`!requiresPhoneVerification && photos.length === 0`):** Renders `property-media-empty-state` on Warm Ivory with honest copy (`"Architectural photos are pending upload for this listing."`).
- **Single or 2 Photos:** Adapts to full-width primary frame (1 photo) or balanced `7:5` split (2 photos) — never duplicates images to fill empty mosaic slots.
