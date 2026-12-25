# 02 — Competitor Property Media & Fullscreen Viewer Research

**Phase:** Super Master Prompt 17/50
**Research Sources:** Audited live UX patterns and technical architecture documentation across Indian and international real estate portals (`search_web` verified December 15, 2026) combined with Phase 01 & Phase 16 research baselines.

---

## 1. Cross-Market Gallery & Lightbox Pattern Synthesis

| Platform | Reference URL | Core Media Patterns Studied | Adopted / Adapted in Property25 |
|---|---|---|---|
| **Airbnb** | `https://www.airbnb.com/` | Frameless asymmetric desktop mosaic (`60/40`), crisp white `View all N photos` button bottom-right, full-viewport dark photo viewer with room-category filtering, synchronized Save/Share in viewer toolbar, Complete Photo Grid browsing. | Adopted crisp white `View all N photos` button, full-viewport Deep Slate viewer, Complete Photo Grid ↔ Focused Viewer toggle with category filters, and synchronized Save/Share controls inside the viewer. |
| **Zillow & Redfin** | `https://www.zillow.com/`, `https://www.redfin.com/` | Immediate jump to clicked photo index (`3 / N`), multi-modal keyboard/swipe/thumbnail navigation, tabbed switch between Photos, Floor Plans, and Tours without leaving property context. | Adopted exact clicked-index opening, keyboard (`ArrowLeft`/`ArrowRight`/`+`/`-`/`0`/`Escape`) + touch swipe + auto-centering filmstrip, and clean media stream tabs shown only when real media exists. |
| **Compass & Property Finder** | `https://www.compass.com/`, `https://www.propertyfinder.ae/` | Architectural restraint, zero tinted photo overlays, `object-contain` full-proportion viewing for portrait/landscape/panoramic photography, clear verification signal restraint. | Adopted Deep Slate (`#131B24`) viewing canvas with zero photo tinting, strict `object-contain` in focused viewer & floor plan viewer, and subtle top-left verified/RERA pill on hero photo. |
| **99acres, Housing.com, Bayut & Rightmove** | `https://www.99acres.com/`, `https://housing.com/`, `https://www.bayut.com/`, `https://www.rightmove.co.uk/` | Dedicated blueprint floor plan viewer with zoom/pan and area measurement labels (`sq.ft.`), click-to-load property walkthrough videos, safe external tour launch, and practical mobile swipe counters. | Adopted `PropertyFloorPlanViewer` (light drafting background, 1x–2.5x zoom, drag/touch pan, layout switcher), poster-first `PropertyVideoPlayer` with error recovery, and `PropertyVirtualTour` launch cards. |

---

## 2. Anti-Bot / Access Disclosure

Direct headless scraping of individual listing pages on several portals (Zillow, Redfin, Magicbricks, Bayut) is protected by Cloudflare/anti-bot verification. Per strict non-bypass policy, no anti-bot challenge was bypassed; findings synthesize Phase 01 verified research with accessible architectural UX documentation.
