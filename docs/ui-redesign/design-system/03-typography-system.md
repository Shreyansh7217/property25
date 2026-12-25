# 03 — Typography & Indian Real Estate Currency System

**Font Assets:** [`src/app/fonts/Manrope-Variable.ttf`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/app/fonts/Manrope-Variable.ttf) (`161 KB`, SIL OFL) · [`src/app/fonts/Inter-Variable.ttf`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/app/fonts/Inter-Variable.ttf) (`856 KB`, SIL OFL)  
**CSS Rules:** [`src/design-system/styles/typography.css`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/design-system/styles/typography.css) · **Next.js Loader:** [`src/app/layout.tsx`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/app/layout.tsx)  
**INR Formatting Utilities (Preserved Untouched):** [`src/lib/utils/format.ts`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/lib/utils/format.ts)

---

## 1. Locked Dual-Family Font System

Validated in Phase 03 typography trials and wired via `next/font/local` with `display: "swap"` and zero external font CDN calls:

1. **Display & Prices (`--font-display` → `Manrope`):** High-clarity geometric humanist sans-serif with crisp Indian Rupee (`₹`) glyph proportions, strong heavy weights (`700–800`), and tight display tracking (`-0.02em` to `-0.03em`). Used for hero headlines, page/section headings, and property price readouts.
2. **UI, Navigation & Body (`--font-sans` → `Inter`):** Unmatched legibility at `12px–16px` for property specs, locality addresses, filter chips, table cells, and mobile forms, with crisp built-in `tabular-nums` (`font-variant-numeric: tabular-nums`).

**Legacy Serif Cleanup:** `tailwind.config.ts` previously carried a legacy `Georgia, serif` fallback on `fontFamily.display`. Phase 04 updated the fallback chain cleanly to `["var(--font-display)", "Manrope", "Inter", "ui-sans-serif", "system-ui", "sans-serif"]` to prevent editorial-serif flash on fallback environments.

---

## 2. Semantic Typography Scale (`typography.css` & `TYPOGRAPHY_TOKENS`)

Every text role uses responsive `clamp()` sizing so desktop headlines scale proportionally to mobile (`320px–430px`) without cramped wrapping, while enforcing a strict **`12px` floor** for meaningful marketplace metadata.

| Utility Class | Font Family | Desktop Size | Mobile Size | Line Height | Weight | Tracking | Primary Use |
|---|---|---|---|---:|---:|---|---|
| `.p25-display-xl` | Manrope | `56px` | `34px` | `1.10` | `800` | `-0.03em` | Brand-led flagship hero headline |
| `.p25-display-l` | Manrope | `48px` | `30px` | `1.14` | `800` | `-0.025em` | Primary homepage hero headline |
| `.p25-h1` | Manrope | `36px` | `26px` | `1.20` | `800` | `-0.02em` | PDP / SRP / City primary `<h1>` |
| `.p25-h2` | Manrope | `30px` | `22px` | `1.24` | `700` | `-0.02em` | Homepage & PDP major section headings |
| `.p25-h3` | Manrope | `22px` | `19px` | `1.30` | `700` | `-0.015em` | Subsection headings, filter group headers |
| `.p25-h4` | Manrope | `18px` | `16px` | `1.38` | `700` | `-0.01em` | Property card titles, project titles |
| `.p25-body-lg` | Inter | `17px` | `15px` | `1.60` | `400` | `0` | Lead introductions, editorial summaries |
| `.p25-body` | Inter | `15px` | `14px` | `1.55` | `400` | `0` | Default marketplace descriptions & prose |
| `.p25-body-sm` | Inter | `13px` | `13px` | `1.48` | `400` | `0` | Locality addresses, card specs, form helpers |
| `.p25-caption` | Inter | `12px` | `12px` | `1.42` | `500` | `0` | Timestamps, per-sq.ft. secondary metrics |
| `.p25-eyebrow` | Inter | `12px` | `12px` | `1.35` | `700` | `+0.10em` | Uppercase Slate Blue section labels |
| `.p25-price` | Manrope | `26px` | `21px` | `1.18` | `800` | `-0.02em` | Card INR prices (`tabular-nums`) |
| `.p25-price-lg` | Manrope | `30px` | `24px` | `1.15` | `800` | `-0.025em` | PDP primary headline price (`tabular-nums`) |
| `.p25-nav-label` | Inter | `14px` | `14px` | `1.30` | `600` | `0` | Header links, tabs, form field labels |
| `.p25-btn-label` | Inter | `14px` | `14px` | `1.20` | `600` | `0` | Button labels across all variants |

---

## 3. Indian Real Estate Price & Numerical Alignment Standards

Property25 preserves the existing production formatting helpers in [`src/lib/utils/format.ts`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/lib/utils/format.ts) (`formatIndianPrice`, `formatPricePerSqft`, `formatAreaSqft`, `Intl.NumberFormat("en-IN")`) without altering any underlying price calculations or rounding rules.

### Presentation Conventions
- **Mandatory Tabular Numerals:** Apply `.p25-tnum` (`font-variant-numeric: tabular-nums`) on all prices, `₹/sq.ft.` rates, carpet/super-built-up areas, EMI calculators, OTP boxes, phone inputs, comparison tables, and future dashboard KPI/billing columns.
- **Canonical Indian Display Patterns:**
  - Sale (Crores): `₹1.25 Cr`, `₹2.75 Cr`
  - Sale (Lakhs): `₹45 L`, `₹85 L`
  - Project Range: `₹1.35 – ₹2.95 Cr`
  - Monthly Rent / PG: `₹25,000/mo` (or existing `/month` formatter output)
  - Rate per Area: `₹6,500 / sq.ft.`
  - Carpet Area: `1,185 sq.ft. Carpet`
- **No Text Animations on Numbers:** Prices, rates, and availability counts MUST NEVER use scramble, decrypt, blur-text, or continuous animation effects.
