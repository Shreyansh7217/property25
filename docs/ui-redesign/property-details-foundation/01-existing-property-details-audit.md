# 01 — Existing Property Details Architecture & Baseline Visual Audit

**Phase:** Super Master Prompt 16/50 — Phase 4: Premium Property Details Experience
**Audit Date:** December 15, 2026
**Routes Inspected:**
- `src/app/(public)/property/[slug]/page.tsx` (Primary live SSR/streaming PDP route)
- `src/app/(public)/property/[slug]/loading.tsx` (Route loading skeleton)
- `src/app/(public)/property/[slug]/error.tsx` (Route error boundary)
- `src/app/(public)/property/[slug]/not-found.tsx` (404 unavailable property page)
- `src/app/(public)/property/demo/[slug]/page.tsx` (Category preview templates: Apartment, Villa, Independent House, Commercial Office, Residential Plot, PG/Co-living)

---

## 1. Existing Component Inventory Inspected

| File | Role Before Phase 16 |
|---|---|
| `src/components/property/detail/property-detail-view.tsx` | Master page layout (`bg-section`, full-width hero + gallery stacked above 2-column grid) |
| `src/components/property/detail/property-breadcrumbs.tsx` | Desktop/mobile breadcrumb trail without mobile back button |
| `src/components/property/detail/property-detail-hero.tsx` | Boxed `.lsf-surface-architectural` card with title, price, and utility buttons |
| `src/components/property/detail/property-media-showcase.tsx` | Photo mosaic wrapped inside bordered white container; fell back to "pending upload" even for phone-gated guest views |
| `src/components/property/detail/property-highlights-and-overview.tsx` | 4-col highlight icon boxes + overview card with Burgundy (`text-primary`) data values |
| `src/components/property/detail/property-price-area-breakdown.tsx` | Nested cards with Burgundy (`text-primary`) INR/area data values |
| `src/components/property/detail/property-specifications-section.tsx` | Core specs + triple-nested dynamic attribute cards + amenities + floor plans |
| `src/components/property/detail/property-location-section.tsx` | Location metadata + project card + map + privacy notice |
| `src/components/property/detail/property-advertiser-sidebar.tsx` | Sticky right sidebar + mobile sticky bottom bar + `PropertyContactModal` |
| `src/components/property/detail/property-related-and-faq.tsx` | 3-column Similar Properties grid (producing an orphan 4th card) + FAQs + compliance note |

---

## 2. Seven Concrete Baseline Design Defects Identified

Verified against actual baseline captures in `./screenshots/baseline/`:
- [original-desktop-live-first-viewport.png](./screenshots/baseline/original-desktop-live-first-viewport.png)
- [original-desktop-demo-first-viewport.png](./screenshots/baseline/original-desktop-demo-first-viewport.png)
- [original-desktop-demo-full.png](./screenshots/baseline/original-desktop-demo-full.png)
- [original-mobile-live-first-viewport.png](./screenshots/baseline/original-mobile-live-first-viewport.png)
- [original-mobile-demo-first-viewport.png](./screenshots/baseline/original-mobile-demo-first-viewport.png)

1. **Systemic Burgundy Text Misuse on Data Values:** After Prompt 04 remapped `--primary` to Burgundy Prime (`#6B0F29`), legacy `text-primary` classes rendered highlight values, INR price tables, area conversions, dynamic specification cells, amenities, location values, and sidebar prices in Burgundy instead of Deep Slate (`#1E2936`).
2. **Awkward Floating Privacy Box + Misleading "Pending Upload" Gray Box on Live Guest Listings:** Anonymous viewers saw a floating card above breadcrumbs (`Explore the complete property`) followed by a giant empty gray box claiming `"Architectural photos are pending upload"` even when photos existed behind the phone-verification gate (`restrictPropertyDetail`).
3. **First Viewport Pushed Title & Price Below the 900px Fold:** On multi-photo listings (`1440×900`), the top media tab bar + bordered gallery container (~540px) + demo notice pushed the Property Title and `₹2.45 Cr` price completely off the first viewport.
4. **Triple-Nested Card Clutter:** Beige canvas (`bg-section`) → white bordered `Card` → beige bordered inner panel → white bordered inner sub-cards created dashboard-like visual noise instead of clean architectural hierarchy.
5. **Competing Burgundy Outlined Buttons:** Utility actions (`Save`, `Share`, `Add to Compare`, `EMI Calculator`, `Request Callback`) used Burgundy outlines, diluting visual hierarchy against the single primary conversion action (`Contact Advertiser`).
6. **Truncated Key Highlights:** Bulky square icon containers inside small 4-column boxes caused values like `3 BHK · 3 Baths...` and `9th Floor of 22 F...` to clip mid-word.
7. **Orphan Card Row in Similar Properties:** Displaying 4 similar listings in a 3-column grid created a lonely single card on row 2 at desktop widths.

---

## 3. Preserved Functional & Security Contracts

All backend services, privacy boundaries, SEO structured data (`buildPropertyListingJsonLd`), CMS configuration (`PropertyDetailCmsBundle`), CRM modal (`PropertyContactModal`), report listing (`/api/support/tickets`), saved properties (`/api/account/saved-properties`), compare context, and phone-verification access control (`src/modules/property-access/service.ts`) were audited and preserved intact.
