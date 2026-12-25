# Phase 12 — Budget & Area Range Validation Specification

**Source Modules:**
- `src/components/search/budget-range-filter.tsx`
- `src/components/search/area-range-filter.tsx`
- `src/components/ui/slider.tsx`
- `src/validations/search-config.ts` (`AREA_TO_SQFT_MULTIPLIER`)

---

## 1. Indian Real Estate Budget Scales (Non-Linear Discrete Stops)

Linear sliders break down on Indian property markets because `₹10 L–₹2 Cr` requires high resolution while luxury residences reach `₹50 Cr+`. Property25 uses separate discrete milestone scales mapped to exact integer INR values:

- **Purchase (`SALE_BUDGET_STOPS`, 22 stops):** `undefined (Any)`, `₹10 L`, `₹20 L`, `₹30 L`, `₹40 L`, `₹50 L`, `₹60 L`, `₹75 L`, `₹1 Cr`, `₹1.25 Cr`, `₹1.5 Cr`, `₹2 Cr`, `₹2.5 Cr`, `₹3 Cr`, `₹4 Cr`, `₹5 Cr`, `₹7.5 Cr`, `₹10 Cr`, `₹15 Cr`, `₹25 Cr`, `₹50 Cr`, `undefined (₹50 Cr+ open max)`.
- **Rental / Lease / PG (`RENT_BUDGET_STOPS`, 15 stops):** `undefined (Any)`, `₹5K`, `₹10K`, `₹15K`, `₹20K`, `₹25K`, `₹35K`, `₹50K`, `₹75K`, `₹1 L`, `₹1.5 L`, `₹2 L`, `₹3 L`, `₹5 L`, `undefined (₹5 L+ open max)`.
- **Open-Ended Maximum Guarantee:** When the upper thumb rests on the rightmost stop, `maxPrice` is emitted as `undefined`—ensuring high-value listings above `₹50 Cr` (or `₹5 L/mo`) are never silently excluded.

---

## 2. Budget Validation & Synchronization Rules

1. **Zero Mid-Drag Requests:** Radix Slider updates local preview state via `onValueChange` (live summary pill + synchronized Min/Max text inputs) and fires `onChange({ minPrice, maxPrice })` **exclusively via `onValueCommit`** (pointer release or keyboard adjustment).
2. **Exact INR Numeric Inputs:** Spinner-free `inputMode="numeric"` inputs accept custom values (e.g., `13500000` → displays live Slate Blue helper `₹1.35 Cr`), debounced at `360ms` before emitting.
3. **Validation Guards (`role="alert"`):**
   - Negative or non-numeric input → `"Budget must be a non-negative number in INR."`
   - `maxPrice < minPrice` (inverted range, e.g., `min = 50000000`, `max = 10000000`) → `"Maximum budget must be greater than or equal to minimum budget."`
   - While invalid: user input is preserved (never forcibly overwritten mid-typing), `aria-invalid="true"` is set on both inputs, the top summary pill displays `"Invalid budget range"` in semantic error styling, quick preset active highlights pause, and **no invalid query parameter is emitted to URL or API**.
4. **Reset Safety:** Clicking `"Clear"` or `"Reset Purchase Budget (INR)"` cancels pending debounce timers, clears both drafts, resets slider thumbs to `[0, maxStopIdx]`, and clears `minPrice`/`maxPrice`.

---

## 3. Area Basis, Unit Conversion & Validation Rules

- **Measurement Basis (`areaMetric`):** `carpet` (Carpet Area), `built_up` (Built-up Area), `super_built_up` (Super Built-up), or locked `plot` (`Plot Area`) for Land/Plots categories.
- **Supported Units (`areaUnit`) & Exact Backend Multipliers (`AREA_TO_SQFT_MULTIPLIER`):**
  - `SQFT`: `× 1`
  - `SQYD`: `× 9`
  - `SQMT`: `× 10.7639104`
  - `ACRE`: `× 43,560`
  - `HECTARE`: `× 107,639.104` (exposed exclusively for Plot/Land categories)
- **Transparent Conversion Readout:** Whenever `areaUnit !== "SQFT"` and a valid bound is entered (e.g., `Min = 150 Sq. Yd.`), an Ivory Creme banner displays the exact backend equivalent (`Equivalent: 1,350 – Any sq.ft.`), accompanied by the disclosure note `"Matches strictly against recorded <Basis> converted to Sq. Ft."`.
- **Sq. Ft. Slider:** Available in `SQFT` mode (`BUILDING_AREA_STOPS_SQFT` `400`–`10,000+ sq.ft.` vs `PLOT_AREA_STOPS_SQFT` `500`–`25,000+ sq.ft.`), committing exclusively via `onValueCommit`.
- **Validation Guards (`role="alert"`):** Non-positive (`<= 0`) input shows `"Area must be a positive number."`; `maxArea < minArea` shows `"Maximum area must be greater than or equal to minimum area."` and blocks invalid API emissions.
