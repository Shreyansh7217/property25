# 11 — Property Comparison Experience (Phase 28)

## Capability Audit & Verification

Property25 already includes a production-grade, server-backed Property Comparison workspace at `/compare` (`src/app/(public)/compare/page.tsx` → `CompareWorkspace`, backed by `GET /api/properties/compare` and `src/lib/compare/comparison-engine.ts`), alongside Locality Comparison at `/localities/compare`.

## Verified Production Capabilities Preserved

- **Comparison Engine Accuracy (`tests/ui13-property-comparison.test.tsx`: 11/11 PASS):**
  - Supports 2–4 properties (`MIN_COMPARE_PROPERTIES = 2`, `MAX_COMPARE_PROPERTIES = 4`).
  - Enforces transaction-type compatibility warnings (distinguishing Sale prices from Monthly Rent rather than comparing them as equivalent).
  - Supports unit conversion (`sq.ft.`, `sq.m.`, `sq.yd.`) with explicit carpet / built-up / super built-up / plot area labels.
  - Displays `"Not available"` for missing specifications rather than treating missing values as zero or declaring artificial "winner" badges.
  - Handles unavailable/removed property identifiers cleanly without leaking private data.
- **Customer Account Integration Added in Phase 28:**
  - Added `Compare` directly into `CustomerAccountLayout` navigation (desktop & 2-col mobile grid).
  - Added `Compare` shortcut buttons to `CustomerAccountOverview` shortlist header, `SavedPropertiesView` header, and the public header `SavedPropertiesControl` shortlist modal.
- **Responsive & Visual Verification:**
  - Verified `/compare` in production build (`next start -p 3091`) across all **10 viewports (`1920px–320px`)** with **`0px` horizontal overflow** and captured desktop (`screenshots/desktop/compare-desktop.png`) and mobile (`screenshots/mobile/compare-mobile.png`) evidence.
