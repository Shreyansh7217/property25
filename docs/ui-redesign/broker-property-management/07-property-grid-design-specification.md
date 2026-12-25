# 07 — Property Grid Design Specification

## 1. Visual Card Architecture (`ManagedPropertyGridCard`)

Designed in `src/components/broker/broker-property-primitives.tsx` to serve both desktop visual browsing (`grid-cols-1 sm:grid-cols-2 xl:grid-cols-3`) and mobile inventory operations (`grid-cols-1` with `44px` touch buttons):

1. **16:10 Architectural Media Header:** Full-bleed `object-cover` real cover image or an honest centered architectural `Building2` + `"No cover photograph"` placeholder on `#F8F4EA` warm surface.
2. **Separated Top-Left Status & Entitlement Overlay Pills:** High-contrast white-translucent pill housing `BrokerStatusBadge` alongside a separate `paymentBadge` (`Paid`, `Payment Pending`, `Payment Failed`).
3. **Bottom-Right High-Contrast Photo Count:** Deep Slate (`bg-[#1E2936]/85 text-white`) badge showing exact `mediaCount`.
4. **Structured Operational Body:**
   - Meta header row: `categoryName · propertyTypeName · purposeCode` (Burgundy Prime) + mono `referenceCode`
   - Two-line clamped display title linking to `/dashboard/broker/properties/[id]`
   - Locality & city with `MapPin` icon
   - Bold tabular asking price (`₹5.4 Cr` / `₹78,000 / mo` / `Price pending`)
   - 3-column performance micro-bar (`views`, `enq`, `saves`)
   - Conditional `PropertyExpiryBadge` (`Renew ₹49`) and conditional amber `moderationReason` callout
   - Footer metadata row (`Updated <IST date>` + `assignedToName`)
5. **Action Footer Rail:** Equal-width `Edit` (outline) and `Manage` (Burgundy Prime primary) buttons (`h-9` desktop / `h-11` mobile) paired with `PropertyRowActionMenu` (`32px` desktop / `44px` mobile).
