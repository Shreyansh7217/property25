# 04 — High-Fidelity Design Concept Comparison & Selected Architecture

**Phase:** Super Master Prompt 16/50
**Reference Visual Direction:** Phase 03 approved PDP creative direction (`docs/ui-redesign/design-direction/screenshots/recommended/desktop/pdp-desktop-1440.png` & `gallery-guest-gate-1440.png`)

---

## 1. Three Evaluated Architectural Directions

| Evaluation Dimension | Concept A — Dense Indian Marketplace (99acres-heavy) | Concept B — Minimalist International (Compass / Airbnb-only) | Concept C — **Signature Property25 (Selected)** |
|---|---|---|---|
| **Page Canvas** | Warm gray/beige with every section inside bordered cards | Pure white with wide editorial whitespace | **Clean white (`#FFFFFF`) primary workspace + intentional Warm Ivory Creme (`#F8F4EA`) summary/continuation bands** |
| **First Viewport (`1440×900`)** | Heavy top hero banner pushes gallery down; multiple competing buttons | Large photography first, but hides Indian pricing/RERA details below fold | **Compact breadcrumb → frameless `382px` asymmetric photo mosaic → immediate 2-column split showing Title, Location, Deep Slate Price, EMI pill, AND Burgundy `Contact Advertiser` CTA all above `900px`!** |
| **Brand Palette Discipline** | Risk of red/burgundy clutter across borders & data labels | Risk of looking generic/monochrome without Indian marketplace warmth | **Strict brand hierarchy:** Deep Slate (`#1E2936`) primary typography & prices, Slate Blue (`#2F4A64`) icons/links/privacy gate, Soft Gray (`#D5D9DD`) hairline rules, Ivory Creme (`#F8F4EA`) Key Facts & Similar band, Burgundy Prime (`#6B0F29`) strictly for primary CTAs & active states. |
| **Indian Real Estate Utility** | Strong (area conversions, RERA, EMI, callback/visit) | Weak (omits `sq.yd.`, carpet vs super built-up, Indian privacy gate) | **Complete:** Multi-unit Indian conversions (`sq.ft./sq.yd./sq.m.`), RERA disclosures, prefilled EMI/Buying Cost/Rental Yield links, and dignified Slate Blue Privacy-Protected Media Gate. |
| **Mobile Experience (`390×844`)** | Stacked cards bury photos & price | Clean photos, weak conversion clarity | **Mobile-First:** `← Back` + compact breadcrumb → full-width swipeable photo gallery (or compact privacy gate) → Deep Slate Price → Title → Location → Safe-area Sticky Bottom Bar (`44px+` touch targets). |

---

## 2. Decision Summary

**Concept C — Signature Property25** was selected and implemented directly in production across all `/property/[slug]` and `/property/demo/[slug]` routes, preserving `config.layoutVariant === "classic"` compatibility when explicitly configured in CMS while delivering `"gallery-top"` as the flagship default.
