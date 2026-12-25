# 01 — Property25 Brand Foundation & WCAG 2.2 AA Contrast Verification

**Phase:** 04 / 50 — Production Brand Design System  
**Single Source of Truth:** [`src/design-system/tokens/primitives.ts`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/design-system/tokens/primitives.ts) · [`src/design-system/styles/primitives.css`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/design-system/styles/primitives.css)  
**Validator:** [`scripts/design-system/validate-tokens.mjs`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/scripts/design-system/validate-tokens.mjs)

---

## 1. Permanently Approved Brand Palette (Non-Negotiable)

Every interface across Property25 (public marketplace, customer account, Broker, Property Owner, and Super Admin dashboards) derives exclusively from these five locked base colors plus functional white (`#FFFFFF`), controlled tonal scales, and WCAG-verified semantic status colors.

| Brand Color | Locked Hex | HSL Channels (Tailwind 3) | Brand Guidance Role | Allowed Usage | Prohibited Usage |
|---|---|---|---|---|---|
| **Burgundy Prime** | `#6B0F29` | `343.0435 75.4098% 23.9216%` | ~40% brand emphasis | Primary CTAs, active transaction tabs, selected chips/filters, wishlist active heart, primary focus ring, hero accent bands | Flooding full pages, body paragraphs, every card border, every heading, glowing colored shadows |
| **Slate Blue** | `#2F4A64` | `209.4340 36.0544% 28.8235%` | ~25% secondary brand | Secondary CTAs, text links, category eyebrows, supporting icons, informational badges, seller/partner accent surfaces | Replacing Burgundy on the primary conversion CTA |
| **Soft Gray** | `#D5D9DD` | `210.0000 10.2564% 85.2941%` | ~15% structural neutral | Card hairline borders, section dividers, horizontal rules, skeleton shimmer bases, subtle neutral surfaces | **NEVER** for readable body copy, labels, or placeholders on light surfaces (fails WCAG AA at `1.41:1` on White) |
| **Ivory Creme** | `#F8F4EA` | `42.8571 50.0000% 94.5098%` | ~15% warm editorial | Alternating homepage discovery bands, card header tints, warm editorial & guidance callout surfaces, input prefix slots (`+91`) | Turning every page uniformly beige without crisp `#FFFFFF` card separation |
| **Deep Slate** | `#1E2936` | `212.5000 28.5714% 16.4706%` | ~5% dark + primary ink | 100% of primary headings, INR prices, titles, primary body text, dark hero/footer surfaces | Pure black (`#000000`) body ink or dark-mode-only marketplace defaults |

**Brand Mark Preservation:** The official Property25 emblem ([`public/branding/property25-mark.png`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/public/branding/property25-mark.png)) and `property25` lowercase wordmark remain permanently preserved. No metallic gold gradients, neon accents, purple SaaS hues, or luxury-hotel motifs are permitted.

---

## 2. Controlled Tonal Scales (50–950)

Generated systematically so the approved brand base colors remain exact anchors (`700` for Burgundy and Slate Blue; `200` and `900` for Neutral; `100` for Ivory).

### Burgundy Prime Scale (`--burgundy-*`)
| Stop | Hex | Intended Role |
|---|---|---|
| `50` | `#FDF5F7` | Ultra-subtle hover wash |
| `100` | `#F7ECEF` | Selected filter chip / active tab pill background |
| `200` | `#ECD1D9` | Selected state border accent |
| `300` | `#D9A4B4` | Decorative muted line / active track highlight |
| `400` | `#BC6983` | Secondary data-viz accent |
| `500` | `#9B3455` | Elevated Burgundy highlight on dark surfaces |
| `600` | `#811A3A` | Bright Burgundy hover variant |
| `700` | **`#6B0F29`** | **Exact Approved Burgundy Prime (Primary CTA)** |
| `800` | `#560C21` | Primary CTA hover state (`14.28:1` with White) |
| `900` | `#430A19` | Primary CTA active/pressed state (`16.20:1` with White) |
| `950` | `#2B050F` | Deepest Burgundy contrast accent |

### Slate Blue Scale (`--slate-blue-*`)
| Stop | Hex | Intended Role |
|---|---|---|
| `50` | `#F3F6F9` | Subtle informational surface wash |
| `100` | `#E8EEF3` | Info badge background (`--status-info-background`) |
| `200` | `#CEDAE5` | Informational border |
| `300` | `#A7BDD0` | Chart secondary series |
| `400` | `#7A99B5` | Muted dark-mode link accent |
| `500` | `#547797` | Mid Slate accent |
| `600` | `#3E5E7C` | Interactive Slate tint |
| `700` | **`#2F4A64`** | **Exact Approved Slate Blue (Secondary CTA & Links)** |
| `800` | `#243A4F` | Secondary CTA hover state (`11.71:1` with White) |
| `900` | `#1C2E40` | Secondary CTA pressed state |
| `950` | `#111D29` | Deepest Slate Blue surface |

### Neutral Scale (`--neutral-*`) & Ivory Creme Scale (`--ivory-*`)
| Stop | Hex | Intended Role |
|---|---|---|
| `0` | `#FFFFFF` | Primary functional card, modal, and input surface |
| `50` | `#F8F9FA` | Hover table row & light neutral wash |
| `100` | `#F0F2F4` | Spec boxes, secondary pill fills, muted containers |
| `200` | **`#D5D9DD`** | **Exact Approved Soft Gray (Default border, dividers, skeleton base)** |
| `300` | `#B8C0C9` | Emphasized divider / disabled icon |
| `400` | `#94A0AD` | Decorative non-essential glyph |
| `500` | `#738190` | **WCAG 1.4.11 Accessible Input Boundary (`3.98:1` on White, `3.63:1` on Ivory)** |
| `600` | `#546373` | **Muted captions, placeholders & metadata (`6.16:1` on White, `5.61:1` on Ivory)** |
| `700` | `#3E4D5D` | **Secondary body text (`8.66:1` on White, `7.89:1` on Ivory)** |
| `800` | `#2B3846` | Sub-heading / elevated dark card surface |
| `900` | **`#1E2936`** | **Exact Approved Deep Slate (Primary ink, INR prices, footer surface)** |
| `950` | `#121A23` | Deepest header/scrim anchor |
| `ivory-50` | `#FCFBF7` | Subtle ivory tint |
| `ivory-100` | **`#F8F4EA`** | **Exact Approved Ivory Creme (Warm editorial surface)** |
| `ivory-200` | `#EFE8D6` | Warm hover/divider tone |
| `ivory-300` | `#E3D8BC` | Warm border accent |

---

## 3. WCAG 2.2 AA Mathematical Contrast Audit (30 / 30 Passed)

Verified via `node scripts/design-system/validate-tokens.mjs` using WCAG 2.x relative luminance (`L1 + 0.05 / L2 + 0.05`).

| # | Pair Description | Foreground | Background | Ratio | Threshold | Result |
|---|---|---|---|---:|---:|---|
| 1 | Primary text / INR prices on White | `#1E2936` | `#FFFFFF` | `14.73:1` | `4.5:1` | PASS |
| 2 | Primary text / headings on Ivory Creme | `#1E2936` | `#F8F4EA` | `13.41:1` | `4.5:1` | PASS |
| 3 | Primary text on Muted Neutral | `#1E2936` | `#F0F2F4` | `13.13:1` | `4.5:1` | PASS |
| 4 | Secondary body copy on White | `#3E4D5D` | `#FFFFFF` | `8.66:1` | `4.5:1` | PASS |
| 5 | Secondary body copy on Ivory Creme | `#3E4D5D` | `#F8F4EA` | `7.89:1` | `4.5:1` | PASS |
| 6 | Muted captions / placeholders on White | `#546373` | `#FFFFFF` | `6.16:1` | `4.5:1` | PASS |
| 7 | Muted captions on Ivory Creme | `#546373` | `#F8F4EA` | `5.61:1` | `4.5:1` | PASS |
| 8 | Muted labels on Spec Box | `#546373` | `#F0F2F4` | `5.49:1` | `4.5:1` | PASS |
| 9 | Slate Blue link on White | `#2F4A64` | `#FFFFFF` | `9.19:1` | `4.5:1` | PASS |
| 10 | Burgundy link hover on White | `#6B0F29` | `#FFFFFF` | `12.17:1` | `4.5:1` | PASS |
| 11 | Primary Button (White on Burgundy) | `#FFFFFF` | `#6B0F29` | `12.17:1` | `4.5:1` | PASS |
| 12 | Primary Button Hover | `#FFFFFF` | `#560C21` | `14.28:1` | `4.5:1` | PASS |
| 13 | Primary Button Pressed | `#FFFFFF` | `#430A19` | `16.20:1` | `4.5:1` | PASS |
| 14 | Secondary Button (White on Slate Blue) | `#FFFFFF` | `#2F4A64` | `9.19:1` | `4.5:1` | PASS |
| 15 | Secondary Button Hover | `#FFFFFF` | `#243A4F` | `11.71:1` | `4.5:1` | PASS |
| 16 | Outline Button text on White | `#1E2936` | `#FFFFFF` | `14.73:1` | `4.5:1` | PASS |
| 17 | Disabled Button label on Soft Gray | `#3E4D5D` | `#D5D9DD` | `6.10:1` | `4.5:1` | PASS |
| 18 | Selected tab/chip Burgundy on Burgundy Tint | `#6B0F29` | `#F7ECEF` | `10.55:1` | `4.5:1` | PASS |
| 19 | Footer White text on Deep Slate | `#FFFFFF` | `#1E2936` | `14.73:1` | `4.5:1` | PASS |
| 20 | Footer Soft Gray text on Deep Slate | `#D5D9DD` | `#1E2936` | `10.38:1` | `4.5:1` | PASS |
| 21 | Success badge text on Success tint | `#18794E` | `#E7F5EE` | `4.81:1` | `4.5:1` | PASS |
| 22 | Success text on White | `#18794E` | `#FFFFFF` | `5.41:1` | `4.5:1` | PASS |
| 23 | Warning badge text on Warning tint | `#935500` | `#FEF4E6` | `5.45:1` | `4.5:1` | PASS |
| 24 | Error badge / inline error on Error tint | `#B42318` | `#FDECEB` | `5.75:1` | `4.5:1` | PASS |
| 25 | Error message text on White | `#B42318` | `#FFFFFF` | `6.57:1` | `4.5:1` | PASS |
| 26 | Info badge text on Info tint | `#2F4A64` | `#E8EEF3` | `7.86:1` | `4.5:1` | PASS |
| 27 | Input boundary on White (WCAG 1.4.11) | `#738190` | `#FFFFFF` | `3.98:1` | `3.0:1` | PASS |
| 28 | Input boundary on Ivory (WCAG 1.4.11) | `#738190` | `#F8F4EA` | `3.63:1` | `3.0:1` | PASS |
| 29 | Focus indicator on White (WCAG 2.4.13) | `#6B0F29` | `#FFFFFF` | `12.17:1` | `3.0:1` | PASS |
| 30 | Focus indicator on Ivory (WCAG 2.4.13) | `#6B0F29` | `#F8F4EA` | `11.08:1` | `3.0:1` | PASS |
