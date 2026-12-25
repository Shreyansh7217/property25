# Property25 — Visual Architecture Specification (Phase 03)

> **Status:** Production visual contract for Phases 04–20. Every measurement below is verified against the rendered Recommended Prototype ([recommended.css](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/docs/ui-redesign/research/design-studio/recommended/recommended.css)).

---

## 1. Locked Typography System (`Manrope` + `Inter`)

Evaluated live across 6 candidates (`Manrope + Inter`, `Inter`, `Plus Jakarta Sans`, `DM Sans`, `Geist`, `Urbanist`) in [studio-hub-typography-1440.png](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/docs/ui-redesign/design-direction/screenshots/studio-hub-typography-1440.png).

- **Display & Prices (`--font-display`):** `Manrope` — locally bundled (`src/app/fonts/Manrope-Variable.ttf`, `161 KB`, SIL OFL). Weights `700`, `800`.
- **UI, Specs, Navigation & Body (`--font-sans`):** `Inter` — locally bundled (`src/app/fonts/Inter-Variable.ttf`, `856 KB`, SIL OFL). Weights `400`, `500`, `600`, `700`.
- **Mandatory Numeric Rule:** Apply `font-variant-numeric: tabular-nums` (`.tnum`) on ALL INR prices (`₹45 L`, `₹85 L`, `₹1.25 Cr`, `₹2.48 Cr`, `₹25,000 / mo`), sq.ft./sq.yd. areas, rates per sq.ft., EMI figures, OTP inputs, and result counters.

| Role | Font Family | Desktop Size | Mobile Size | Weight | Line Height | Letter Spacing |
|---|---|---:|---:|---:|---:|---:|
| Hero H1 | Manrope | `48px` (`clamp(28px,3.8vw,48px)`) | `28–34px` | `800` | `1.10` | `-0.03em` |
| Page H1 (PDP / SRP) | Manrope | `30–32px` | `24px` | `800` | `1.18` | `-0.025em` |
| Section H2 | Manrope | `26–30px` | `22px` | `800` | `1.18` | `-0.025em` |
| PDP Asking Price | Manrope (`tnum`) | `30px` | `24px` | `800` | `1.10` | `-0.02em` |
| Card Price | Manrope (`tnum`) | `22–23px` | `21px` | `800` | `1.15` | `-0.02em` |
| Card Property Title | Manrope | `16–17.5px` | `16px` | `700` | `1.32` | `-0.01em` |
| Navigation & Buttons | Inter | `14px` | `13–14px` | `600–700` | `1.20` | `0` |
| Body & Descriptions | Inter | `14.5–15.5px` | `14px` | `400` | `1.65` | `0` |
| Specs, Metadata & Eyebrows | Inter | `11–13px` | `11.5–12.5px` | `600–800` | `1.35` | `+0.06–0.13em` (eyebrows) |

---

## 2. Layout & Responsive Grid Architecture

- **Standard Content Container (`.container`):** `max-width: 1280px`, `24px` desktop horizontal padding (`16px` at `<= 768px`) — used on Homepage, PDP, Auth, Account, Tools, and Footer.
- **Wide Functional Container (`.container-wide`):** `max-width: 1400px`, `24px` desktop padding — used on Search Results (`/search`, `/properties`) and Split-Map discovery for maximum horizontal scanning efficiency.
- **Grid Columns:**
  - Desktop (`>= 1025px`): 12-col mental grid (`3-col` standard property/project grids, `4-col` category & city grids, `5-col` planning tools, `270px + 1fr` SRP List/Grid, `1.35fr + 0.85fr` Split-Map with sidebar auto-collapsed, `1.55fr + 0.85fr` PDP).
  - Tablet (`769px–1024px`): `2-col` property/category/city grids, drawer filters, stacked map/PDP panels.
  - Mobile (`<= 768px`, tested down to `320px`): `1-col` property/tool/auth stacks, `2-col` city & spec grids, zero horizontal page overflow.

---

## 3. Spacing, Surface & Border System (4px Scale)

- **Spacing Scale:** `4, 8, 12, 16, 20, 24, 32, 40, 48, 52, 64, 80px`.
  - Homepage section vertical rhythm: `52px` desktop / `36px` mobile.
  - Card internal padding: `16px` body, `12px 16px` footer, `10px 12px` structured spec box.
  - Grid gutters: `20px` standard cards, `16–18px` dense SRP / categories, `14px` city cards.
- **Surface Hierarchy & Color Role Enforcement:**
  - **White (`#FFFFFF`):** Primary functional canvas, property cards, omnibox, filter sidebar, form cards, header.
  - **Ivory Creme (`#F8F4EA`):** Deliberate warm alternating bands (New Projects, City Directory, Trust/FAQ, Customer Account banner, PDP 4-fact summary, `+91` prefix addon, Early Access strip) — never every consecutive section.
  - **Subtle Neutral (`#F4F5F7`):** Spec-box infill, segmented toggle wells, media frame backdrops.
  - **Burgundy Prime (`#6B0F29` · hover `#560C21` · tint `#F7ECEF`):** Primary CTAs (`Search Properties`, `+ Post Property`, `Details`, `Send Enquiry`), active intent pills, active filter chips, saved heart fill. **Never reading prose.**
  - **Slate Blue (`#2F4A64` · hover `#243A4E` · tint `#EBF0F4`):** Secondary actions (`Explore on Map`, `Contact`, `View All`), Seller/Broker acquisition band, section eyebrows, location chips, directory vector fallbacks.
  - **Soft Gray (`#D5D9DD`):** Hairline `1px` borders, dividers, skeletons **only** (never readable text). Input borders step up to `#9AA6B2` for WCAG 1.4.11 non-text contrast (`>= 3:1`).
  - **Deep Slate (`#1E2936` · muted ink `#516070`):** 100% primary headings, titles, prices, dark lightbox modal, authoritative footer.
- **Border Radii & Elevation:**
  - Small tags/badges: `6px` (`999px` only for intent pills, location/active filter chips, trust pills, and map price pins).
  - Inputs & buttons: `9–10px` (`min-height: 44px` standard, `40px` compact).
  - Property cards & filter panels: `14px` (`1px solid #D5D9DD`, `--shadow-xs` resting, `--shadow-md` subtle hover).
  - Search omnibox, modals & auth shells: `16–20px` (`--shadow-lg` overlays only).

---

## 4. Iconography & Photography Rules

- **Single Icon System:** `lucide-react` exclusively (`1.75–2px` stroke, `16–18px` inline/nav/rail, `20px` mobile menu, `24–36px` empty/fallback states). Zero emojis, zero Tabler/Hugeicons mixing.
- **Photography Aspect Ratios:**
  - Standard & Project cards: `16:10` (`object-cover`).
  - Horizontal SRP card media: `310px` fixed width desktop (`min-height: 225px`), `16:10` stacked mobile.
  - PDP Bento gallery: `1.75fr : 1fr` desktop (`410px` height, right column `grid-template-rows: minmax(0, 1fr) minmax(0, 1fr)` with `min-height: 0; overflow: hidden`).
  - Category tiles: `175px` height with bottom Deep Slate gradient (`rgba(30,41,54,0.12) → 0.84`).
  - City thumbnails: `64×64px` square rounded `9px` with Slate Blue pin fallback when unphotographed.
  - **Protected Media Rule:** Never proxy `/images/properties/*` or `/api/property-media/*` through `/_next/image`. Never render third-party watermarked `godrej-woods.jpg`.
