# 08 — Owner Property Card Specification (`OwnerPropertyCard`)

Implemented in `src/components/owner/owner-property-card.tsx` with two responsive variants:
- `variant="grid"` — vertical photography-led card for multi-property owners (`1 / 2 / 3` columns).
- `variant="spotlight"` — wide `42% / 58%` horizontal architectural card for single-property owners.

## 1. Five-Layer Card Hierarchy

1. **Layer 1 — Property Photography (`16:10` aspect ratio):** Renders the owner's actual `coverImageUrl` with subtle hover scale (`motion-reduce:transform-none`). When `coverImageUrl` is `null`, renders an honest architectural placeholder (`"No property photos uploaded yet"`) — never substituting stock photography as the owner's actual property. Overlays semantic `PropertyStatusBadge` + `"Revision Pending"` pill and a bottom-right photo count pill (`8 photos`).
2. **Layer 2 — Property Identity & Asking Price:** Purpose pill (`For Sale` / `For Rent` / `For Lease` / `PG / Co-living`), property type, verified indicator (strictly when `isVerified === true`), updated date, clickable title (`<h3><Link>` — zero nested interactive controls), locality + city with `MapPin`, and prominent Indian asking price (`22px`, `tabular-nums`, `/ mo` for rentals).
3. **Layer 3 — Listing Attention Callout (Conditional):** Shown only when `CHANGES_REQUESTED`, `REJECTED`, or `mediaCount === 0`, presenting exact `moderationReason` or missing-photo guidance.
4. **Layer 4 — Real Listing Engagement Strip:** Compact 3-column summary (`Views`, `Enquiries`, `Saved`) sourced strictly from real `viewsTotal`, `enquiryCount`, and `favoriteCount` fields (`tabular-nums`).
5. **Layer 5 — Permitted Management Actions:** Primary `Manage Listing` (`/dashboard/owner/properties/[id]`), secondary `Edit` (`/dashboard/properties/[id]/edit`), and accessible contextual menu (`Popover`) exposing **only permitted actions**:
   - `View Performance` (`/dashboard/owner/properties/[id]/analytics`)
   - `View Public Listing` (`/property/[slug]`, **only** when `status === "ACTIVE"`)
   - `Renew 30 Days (₹149)` (`/dashboard/owner/listing-checkout?renew=...`, **only** when `EXPIRED` or `ACTIVE` with `expiresAt`)
   - `Property Enquiries` (`/dashboard/owner/enquiries`)
