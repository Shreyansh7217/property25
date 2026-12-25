# 08 — Locality Data & Truthful Market Insights

**Phase:** Super Master Prompt 18/50

---

## 1. Server-Grounded Locality Context (`getPropertyLocalityContextSummary`)

- Added a lightweight parallel server helper in `src/modules/properties/detail-service.ts` called cleanly inside `src/app/(public)/property/[slug]/page.tsx`.
- Queries strictly active published properties matching `(city, locality)`, the canonical `Locality` record (`slug`, `district`, `pincode`), and active project count in that locality, then delegates metric aggregation to Property25's existing deterministic `buildLocalityMarketIntelligence()` engine (`src/lib/locality/intelligence-engine.ts`).

---

## 2. Anti-Fabrication & Sample Sufficiency Guardrails (`LocalityInformationSection`)

- **Minimum Sample Guard (Applied in Pass 2):**
  - Displays `Median Asking Rate` **ONLY when `saleSampleCount >= 2`** (and `Median Asking Rent` **ONLY when `rentSampleCount >= 2`**).
  - When a locality currently has only `1` active listing (as observed on `Worli, Mumbai` in Pass 1), displays the genuine active count (`1 Property`) alongside an explicit disclosure: *"More active published listings in Worli are needed before locality asking-rate medians are calculated."*
- **Explicit Source & Type Labeling:**
  - Clearly distinguishes **Active Published Asking Listings** from closed transaction prices or government circle/registration rates.
  - Displays explicit area measurement basis (e.g., `Carpet Area`) and exact listing sample count whenever asking-rate medians are shown.
- **Discovery Links:** Links directly to `/cities/[citySlug]/[localitySlug]` (`Full Locality Intelligence`) and `/localities/compare?a=citySlug/localitySlug` (`Compare Localities`) when canonical slugs exist.
- **Price History Omission:** Because no multi-month historical listing price snapshots are populated for live listings yet, a decorative or fabricated price history chart is deliberately omitted.
