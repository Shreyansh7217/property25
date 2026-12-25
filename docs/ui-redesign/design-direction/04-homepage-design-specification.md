# Property25 — Homepage Design Specification (Phase 03)

> **Visual Reference:** [home-first-viewport-1440.png](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/docs/ui-redesign/design-direction/screenshots/recommended/desktop/home-first-viewport-1440.png) · [home-full-1440.png](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/docs/ui-redesign/design-direction/screenshots/recommended/desktop/home-full-1440.png) · [home-mobile-390.png](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/docs/ui-redesign/design-direction/screenshots/recommended/mobile/home-mobile-390.png)

---

## 1. Exact Section Sequence & Surface Cadence

| # | Section | Surface | Container | Height / Grid | Functional Mapping & Key Rules |
|---|---|---|---|---|---|
| 0 | **Non-Blocking Early Access Strip** *(when waitlist/offer active)* | Ivory Creme `#F8F4EA` | `1280px` | ~`48px` (dismissible) | Communicates honest ₹25 Broker / ₹99 Owner 30-day introductory pricing + `View ₹25 Offer` button + `✕` close control. Zero fake countdown timers. |
| 1 | **Global Sticky Header (H1)** | White `rgba(255,255,255,0.97)` | `1280px` | `68px` desktop / `60px` mobile | Official `property25` mark + wordmark (unclipped `320px–1920px`), `Buy` Mega Menu, `Rent`, `Commercial`, `New Projects`, `Tools`, single `All India` City Popover, Saved counter pill, `Sign In`, Burgundy `+ Post Property` CTA. |
| 2 | **Signature Daylight Hero & 2-Layer Omnibox** | Architectural Photo + Deep Slate Scrim (`0.48 → 0.80`) | `1280px` (`920px` inner) | `430px` min-height desktop | `48px` Manrope H1 (`"Find your next property with clarity."`), detached white floating intent pill rail (`Buy | Rent | New Projects | Commercial | PG / Co-living | Plots / Land`), white `16px`-radius search card: Row 1 multi-chip location autocomplete (`Cities / Localities / Projects`) + Burgundy `Search Properties`; Row 2 max 4 popover triggers (`Property Type`, `Budget ₹`, `BHK`, `Possession`) + Slate Blue `Explore on Map`. |
| 3 | **Quick Property Discovery Rail** | White `#FFFFFF` | `1280px` | `64px` horizontal rail | Monochrome Lucide icon strip (`All Properties`, `Apartments & Homes`, `Commercial Offices`, `Plots & Land`, `Rentals & PG`, `New Projects`). Immediately scannable in the `1440×900` first viewport. |
| 4 | **Featured Inventory** | White `#FFFFFF` | `1280px` | `3-col` desktop (`2-col` tablet, `1-col` mobile) | Variant C1 commercial cards with Zero-Collision overlays, tabular Deep Slate INR prices, category-honest 3-item spec line, lister badge, `Contact` (Slate outline) + `Details` (Burgundy). Includes dimension-matched `16:10` skeletons & concise empty state. |
| 5 | **Featured Residential Projects** | Ivory Creme `#F8F4EA` | `1280px` | `3-col` desktop | Distinct Project cards (`Price Range ₹X – ₹Y Cr`, `Configurations`, `Towers/Acres Scale`, `Possession`, `Builder`, `Explore Project →`). Only displays genuine DB project fields (handles 0-project empty state gracefully when DB has no live projects). |
| 6 | **Browse by Property Category** | White `#FFFFFF` | `1280px` | Balanced `4-col` (`175px` tall) | `Residential Flats`, `Villas & Houses`, `Commercial`, `Plots & Land` using verified `public/images/categories/*` photography. Fixes Baseline's broken 1+5 asymmetric hole. |
| 7 | **Explore Major Cities & Corridors** | Ivory Creme `#F8F4EA` | `1280px` | `4-col` desktop (`2-col` mobile) | Compact horizontal cards (`64×64px` metro photo + City/State label) with Slate Blue architectural pin fallback for unphotographed towns (`Jaipur`). **Zero fabricated listing counts or price trends.** |
| 8 | **Property Planning Calculators** | White `#FFFFFF` | `1280px` | `5-col` desktop (`3-col` laptop, `1-col` mobile) | Direct entry points to existing `/resources/*` tools: Home Loan EMI, Stamp Duty & Buying Cost, Affordability, Land Area Converter, Rental Yield & Compare. |
| 9 | **Owner, Broker & Builder Acquisition Band** | Slate Blue `#2F4A64` | `1280px` | `1.25fr : 0.75fr` split | Left: value copy + Burgundy `Post Your Property` + Ivory `View ₹25 / ₹99 Details`. Right: structured transparent pricing box (`Registered Brokers: ₹25 / listing, 5–100 pack, 30 days` · `Self Owners: ₹99 / listing, 30 days`). |
| 10 | **Marketplace Standards & FAQ** | Ivory Creme `#F8F4EA` | `1280px` | `0.9fr : 1.1fr` split | Left: 3 factual standards (Carpet vs. Super Area, RERA & Lister Attribution, Explicit Consent — zero fake testimonials). Right: accessible Radix/Motion FAQ Accordion. |
| 11 | **Authoritative Global Footer** | Deep Slate `#1E2936` | `1280px` | `1.4fr + 5 cols` | Official dark mark + brand summary + disclosure box + exact 5 Property25 route columns (`Explore`, `Services`, `Company`, `Help`, `Legal`). Zero invented phone numbers or addresses (populated only from verified CMS fields). |

---

## 2. First-Viewport Discipline (`1440×900` Measured)

As verified in [home-first-viewport-1440.png](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/docs/ui-redesign/design-direction/screenshots/recommended/desktop/home-first-viewport-1440.png):
- Header (`68px`) + Hero (`430px`) + Quick Category Rail (`64px`) leaves the **Featured Inventory heading and top row of property cards visible right at the `1440×900` fold** — cutting first-viewport vertical waste dramatically vs. Property25's Baseline `18-pill` hero.
