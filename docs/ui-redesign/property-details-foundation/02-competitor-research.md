# 02 — Competitor Property Details Intelligence & Pattern Synthesis

**Phase:** Super Master Prompt 16/50
**Research Basis:** Phase 01 baseline competitor audit (`docs/ui-redesign/research/02-indian-competitor-analysis.md`, `03-international-competitor-analysis.md`) supplemented with targeted Phase 16 PDP layout & UX benchmarking (`search_web` verified December 15, 2026).

---

## 1. Marketplace PDP Patterns Analyzed

### Indian Real Estate Marketplaces
| Platform | Reference URL | Key PDP Patterns Studied | Adopted / Adapted for Property25 |
|---|---|---|---|
| **99acres** | `https://www.99acres.com/` | Dense Indian regulatory & technical specs (RERA ID, carpet vs super built-up area, facing, floor level, society amenities, persistent right contact card, sticky bottom mobile bar). | Adopted RERA/area-basis distinction, Indian INR notation (`Cr`/`L`/`/sq.ft.`), sticky desktop rail, and mobile bottom bar — refined with cleaner hairline typography instead of cluttered boxed banners. |
| **Housing.com** | `https://housing.com/` | Strong visual photography lead, clear verification badges, locality guide links, sticky section tabs (`Overview`, `Details`, `Amenities`, `Locality`). | Adopted compact sticky `PropertySectionNavigation` with `IntersectionObserver`, locality guide links, and photography-first mobile sequence. |
| **Magicbricks / Square Yards / NoBroker / PropTiger** | `https://www.magicbricks.com/`, `https://www.squareyards.com/`, `https://www.nobroker.in/`, `https://www.proptiger.com/` | Direct EMI / Stamp Duty calculator entry points next to price, category-specific specs (plots vs commercial vs rentals), owner vs broker role clarity. | Adopted inline prefilled `Estimate EMI` / `Stamp Duty & Buying Cost` / `Estimate Rental Yield` links and explicit Advertiser Role identity without fake ratings or popups. |

### International Real Estate & Hospitality Marketplaces
| Platform | Reference URL | Key PDP Patterns Studied | Adopted / Adapted for Property25 |
|---|---|---|---|
| **Airbnb** | `https://www.airbnb.com/` | Frameless asymmetric photo mosaic (`60/40` split), subtle `View All N Photos` dark pill, clean white canvas, hairline section dividers, elevated right sticky conversion card starting immediately alongside the title. | Adopted the frameless `1+2` / `1+4` photo mosaic, clean white primary canvas, hairline section dividers, and immediate two-column split directly below the gallery. |
| **Property Finder & Bayut** | `https://www.propertyfinder.ae/`, `https://www.bayut.com/` | Commercial trust maturity, prominent verified badges next to title, structured spec grids, clear agency RERA/permit disclosure, calm high-contrast right conversion card. | Adopted calm Slate Blue + Deep Slate trust presentation, explicit RERA/verification rows (only when backed by real DB records), and single dominant Burgundy conversion CTA. |
| **Zillow & Redfin & Realtor.com** | `https://www.zillow.com/`, `https://www.redfin.com/`, `https://www.realtor.com/` | Immediate price + beds/baths/sqft decision strip directly below photography, embedded financial estimator links, clear map & similar homes continuation. | Adopted the Warm Ivory Key Decision Facts strip immediately under Identity/Price and seamless full-width Similar Properties continuation band. |
| **Compass & Rightmove** | `https://www.compass.com/`, `https://www.rightmove.co.uk/` | Editorial restraint, architectural photography dominance, spacious margins, disciplined 2-column label/value technical tables with clean horizontal rules. | Adopted 2-column hairline `dl` specification tables (`border-b border-border/75`) and generous Deep Slate display typography (`32px` desktop / `22px` mobile). |

---

## 2. Accessibility & Anti-Bot Research Limitations (Honest Disclosure)

Direct automated scraping of several live competitor listing URLs (including Magicbricks, Zillow, Redfin, Realtor.com, and Bayut) is protected by Cloudflare/anti-bot verification gates. Per non-bypass policy, no anti-bot or CAPTCHA gates were bypassed; PDP UX synthesis relies on Phase 01's documented research artifacts plus web-indexed architectural documentation from accessible sources.
