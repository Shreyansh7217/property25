# 01 — Existing Submission Workflow Audit (Phase 24)

## Scope & Inspected Architecture
Audit performed prior to Phase 24 edits across the production Property25 repository (`/Users/sumitthakur/Desktop/99 Acres Replica`).

### Verified Public & Account Routes
- **Public Entry & Guided Wizard Route:** `src/app/(public)/post-property/page.tsx` (`force-dynamic`) + `src/app/(public)/post-property/loading.tsx`.
- **Role Registration & Sign-In Entry Points:** `src/app/(public)/register/page.tsx` and `src/components/auth/auth-screen.tsx`, natively supporting `?accountType=OWNER`, `?accountType=BROKER`, and `?redirectTo=%2Fpost-property`.
- **Broker Onboarding Route:** `/broker/onboarding` (preserves RBAC & agency verification onboarding).
- **Dashboard Management Routes:** `/dashboard/owner/properties`, `/dashboard/broker/properties`, `/dashboard/builder/properties`, `/admin/properties`.
- **Listing Checkout Routes:** `/dashboard/owner/listing-checkout?batch=...` and `/dashboard/broker/listing-checkout?batch=...` (Razorpay checkout via `src/components/broker/listing-checkout.tsx`).

### Verified Backend API Contracts (Preserved Unchanged)
| Endpoint | Purpose |
|---|---|
| `POST /api/account/properties` | Create initial property draft or submit authorized admin/builder listing |
| `PATCH /api/account/properties/[id]` | Update draft with optimistic locking (`expectedVersion`) or submit paid listing |
| `GET /api/account/properties/[id]/listing-entitlement` | Verify Owner/Broker listing payment entitlement and active-listing limits |
| `POST / PATCH /api/listing-batches` | Build/update Owner single checkout or Broker batch checkout (`min 5 listings`) |
| `POST / DELETE /api/media/upload` | Real multipart media upload (`IMAGE`, `FLOOR_PLAN`, `VIDEO`, `BROCHURE`) with SVG security rejection & unattached asset cleanup |
| `GET /api/taxonomy/fields` | Resolve category & subtype dynamic specifications (`ResolvedPropertyField[]`) |
| `GET /api/locations/states`, `/districts`, `/cities`, `/localities` | Pan-India 36 States/UTs cascading location selector |
| `POST /api/early-access-leads` | ₹25 Early-Access Offer interest registration with explicit unchecked consent |
| `POST /api/public/listing-requests` | Assisted public listing request (active only when `isPublicLaunchMode()` is enabled) |

### Verified Pricing & Business Rules
1. **Self Property Owner (`OWNER`):** `₹99` for a 30-day listing; `₹149` for 30-day renewal; maximum 1 active or pending property at a time.
2. **Real Estate Broker / Agency (`BROKER`, `AGENCY_ADMIN`):** `₹25` per 30-day listing with a minimum batch of 5 listings (`₹125` minimum checkout batch); `₹49` per 30-day renewal.
3. **₹25 Early-Access Offer:** Interest registration campaign only — zero upfront payment collected during registration, displays once per campaign (`repeatFrequencyDays: 0`), requires explicit unchecked `contactConsent` checkbox.
4. **Moderation & Privacy:** Owner and broker submissions enter `PENDING_MODERATION` review; exact street/unit address (`privateAddress`) is never displayed on public pages.

### Baseline UX Deficiencies Identified (Pre-Phase 24)
- Unauthenticated visitors on `/post-property` saw only a small authentication gate card (`Sign in or register as Broker or Self Owner`) with **two visually identical solid Burgundy buttons** side-by-side and zero transparent Owner vs Broker pricing breakdown, zero category showcase, zero How Listing Works walkthrough, and zero ₹25 offer presentation.
- `PropertyPostingWizard` lacked a persistent desktop **Live Property Listing Preview** side panel, lacked a mobile **Preview** dialog, lacked per-section **Edit** buttons on Step 9 Review, lacked live headline/description character counters, used legacy Slate Blue (`variant="accent"`) on primary submit CTAs, and did not strip stale Residential `bedrooms`/`balconies` when switching to Plot/Land in `buildPayload`.
- `PropertyMediaUploader` tracked `progressPct` in state via `XMLHttpRequest.upload.onprogress` without rendering a visible `<div role="progressbar">`, and used legacy `accent-subtle` dropzone styling.
