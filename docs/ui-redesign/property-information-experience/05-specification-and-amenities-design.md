# 05 — Property Specifications, Area Accuracy & Amenities Design

**Phase:** Super Master Prompt 18/50

---

## 1. Grouped Specification Architecture (`src/components/property/detail/property-specifications-section.tsx`)

- **Reusable Sub-Components:** `PropertySpecificationGroup`, `PropertySpecificationRow`, `PropertyRegulatoryInformation`.
- **Semantic Grouping:**
  1. **Property Details:** Property Type, Configuration (`Bedrooms`), `Bathrooms` (`Washrooms` on commercial), `Balconies`, distinct `Carpet Area`, `Built-up Area`, `Super Built-up Area`, `Plot Area`, `Facing`, `Front Road Width`.
  2. **Interior & Building Details:** Floor, Furnishing / Fit-out Status, Parking (`Covered · Open`), Commercial Workstations & Private Cabins, PG Preferences.
  3. **Construction & Ownership:** Availability / Status, Available From (formatted deterministically in `Asia/Kolkata`), Property Age, Ownership Type.
  4. **Dynamic Taxonomy Groups:** Real schema-resolved sections with automatic deduplication against core rows and strict null/undefined/NaN filtering.
- **Typography & Spacing:** Labels `13px` Slate Blue (`#2F4A64`), values `14.5px` bold Deep Slate (`#1E2936`) with `tabular-nums`, row height `42px` on desktop, clean wrapping on `320px` mobile without overflow.

---

## 2. Area Measurement Accuracy (`src/lib/property/detail-helpers.ts`)

- `buildAreaBreakdown()` strictly distinguishes `Carpet Area`, `Built-up Area`, `Super Built-up Area`, and `Plot / Land Area` — never equating them.
- Every derived price-per-sq.ft. calculation explicitly displays its measurement basis (`₹67,500 / sq.ft. · Carpet basis`, `₹56,250 / sq.ft. · Built-up basis`, `₹50,339 / sq.ft. · Super Built-up basis`).
- Only mathematically exact SI/Imperial conversions are computed (`1 sq.yd. = 9 sq.ft.`, `1 sq.m. = 10.7639 sq.ft.`, `1 acre = 43,560 sq.ft.` shown for plots ≥ 4,356 sq.ft.). Ambiguous regional units (bigha, marla, guntha) are never silently converted.

---

## 3. Consistent Amenity Icon System & `AllAmenitiesDialog` (`src/components/property/detail/property-amenity-icon.tsx`)

- **22 Semantic Lucide 20px Stroke Icons:** Maps actual `iconName`, `code`, and normalized `name` across pools (`Waves`), gyms (`Dumbbell`), clubhouses (`Building2`), elevators (`ArrowUpDown`), power backup (`Zap`), security (`ShieldCheck`), CCTV (`Cctv`), fire safety (`Flame`), parks/gardens (`Trees`), parking/EV (`Car`), play areas (`Smile`), jogging (`Footprints`), sports (`Trophy`), water (`Droplets`), Wi-Fi (`Wifi`), solar (`Sun`), HVAC (`Wind`), intercom (`PhoneCall`), piped gas (`Fuel`), dining (`Utensils`), meeting rooms (`Briefcase`), and neutral fallback (`CheckCircle2`).
- **Pass 2 Regex Precision Fix:** Separated `\bpark\b` (gardens/parks → `Trees`) from `parking|car|ev|charging` (`Car`) so *Landscaped Central Green* renders `Trees` while *EV Charging Bays* renders `Car`.
- **Responsive Layout & Progressive Disclosure:**
  - When `amenities.length <= 9` and categories form clusters (`>= 2` items in at least one category), displays grouped category columns; otherwise renders a clean 1/2/3-column hairline grid with subtle category subtitles.
  - When `amenities.length > 9`, displays `View all N amenities` opening accessible Radix **`AllAmenitiesDialog`** (centered modal on desktop, `85dvh` bottom sheet on mobile) grouped by actual database category with focus trap and Escape dismissal.
