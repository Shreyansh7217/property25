# 04 — Listing Card Specification (Horizontal & Mobile Variants)

## 1. Component Files
- Card shell & responsive composition: [property-card.tsx](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/components/property/property-card.tsx)
- Price hierarchy & responsive alignment: [price-display.tsx](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/components/property/price-display.tsx)
- Category-aware structured specs: [property-specifications.tsx](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/components/property/property-specifications.tsx)
- Interactive multi-image gallery & fallback: [property-image-gallery.tsx](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/components/property/property-image-gallery.tsx)
- Layout-matched skeleton: [skeleton-patterns.tsx](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/components/ui/skeleton-patterns.tsx)

## 2. Desktop Horizontal Listing Card (`variant="list"`, `md+`)
- **Geometry:** `rounded-xl` (`12px`), `border-border bg-surface shadow-subtle`, grid `md:grid-cols-[248px_minmax(0,1fr)] lg:grid-cols-[244px_minmax(0,1fr)] xl:grid-cols-[288px_minmax(0,1fr)]`. Measured height at `1440px`: **`293px`** (down `-67px` from `360px` baseline) with zero dead vertical space.
- **Left Image Column:**
  - Clickable `<Link>` photo (`min-h-[224px]`, full card height on `md+`) with sibling (never nested) Share & Wishlist `36×36px` circular controls top-right and max `1` priority record-backed badge top-left (`Sold`/`Rented` > `Featured` > `RERA` > `Verified`).
  - Multi-image listings show compact slide dots, `1 / N` counter, prev/next buttons, `ArrowLeft`/`ArrowRight` keyboard navigation, and horizontal touch swipe. Single-image listings omit carousel clutter. Missing/broken images render `MediaFallbackSurface` (`Architectural media pending upload`).
  - `priorityImage={idx === 0}` sets eager/priority loading on Listing #1 only; subsequent cards lazy-load.
- **Main Information Area (`p-4 sm:px-5 sm:py-4`):**
  - **Eyebrow Row:** `{purposeLabel} · {typeLabel}` Slate Blue pill + `PropertyStatusBadge` (`Ready to Move` / `Under Construction`) left; formatted listing date right (`md:inline-flex`).
  - **Split Title / Price Header (`md:flex-row md:justify-between`):**
    - Left (`md:order-1`): 2-line clamped Manrope Bold `<h3>` link (`15px`–`17px`, `text-foreground hover:text-primary`) + `LocationDisplay` + optional `projectName`.
    - Right (`md:order-2 md:text-right`): `PriceDisplay` (`size="list"` `22–24px` tabular Deep Slate, `/ month` for rentals, `Negotiable` warm badge when true, rate/sq.ft. or monthly maintenance below).
  - **Structured Ivory Specification Grid (`bg-warm/65 border-border/80 rounded-lg`):**
    - `grid-cols-2 xl:grid-cols-4` key/value cells (`10px` uppercase Slate Blue micro-label + `12px` bold Deep Slate value), followed by a subtle hairline micro-row for trailing specs (`Floor`, `Facing`, `Parking`).
- **Warm Ivory Footer (`bg-warm/75 border-t border-border/80 px-4 py-2.5 sm:px-5`):**
  - Left: Lister Name (`text-foreground`) + Lister Role (`Direct Owner` / `Channel Partner` / `Builder Direct` in `text-slate-blue-700`).
  - Right: `Compare` (`rounded-lg border-border`), secondary Slate Blue `Contact Advertiser` (or `Quick Specs` when contact callback omitted), and single Burgundy Prime `View Details ↗` CTA.

## 3. Mobile Property Card (`variant="list"`, `< md`)
- Stacks seamlessly into a dedicated full-width vertical card (`aspect-[16/10]` full-bleed photo, Wishlist & Share top-right, Classification + Possession row → **Strong left-aligned Price `22px` ABOVE Title** via responsive order → Title `15px` → Location → `2×2` Ivory Specs → Warm Ivory Footer with comfortable `32px–36px` touch actions).

## 4. Domain-Specific Property Variants Verified
| Asset Class | Primary Spec Cells Rendered | Omitted Irrelevant Fields |
|---|---|---|
| **Residential Buy / Rent** | Configuration (`3 BHK`), Area (`Carpet`/`Built-up`), Bathrooms, Furnishing (+ Floor/Facing/Parking row) | Plot/commercial attributes |
| **Commercial Office / Retail** | Property Type (`Office Space`), Area (`Carpet`), Workstations (`52 Seats`), Furnishing | Bedrooms / BHK |
| **Residential Plot / Land** | Property Type (`Residential Plot`), Plot Area (`2,400 sq.ft. Plot Area`), Road Width (`40 ft Road`), Facing (`East Facing`) | Bedrooms, Bathrooms, Furnishing, Floor |
| **PG / Co-living** | Property Type, Meals (`Meals Included`), Bathrooms, Furnishing | Plot/commercial attributes |
