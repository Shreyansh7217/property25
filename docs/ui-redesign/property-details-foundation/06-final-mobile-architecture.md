# 06 — Final Mobile-First Property Details Architecture (`320px–768px`)

**Phase:** Super Master Prompt 16/50
**Final Mobile Evidence:**
- [final-mobile-live-first-viewport.png](./screenshots/final/final-mobile-live-first-viewport.png)
- [final-mobile-demo-first-viewport.png](./screenshots/final/final-mobile-demo-first-viewport.png)
- [final-mobile-demo-full.png](./screenshots/final/final-mobile-demo-full.png)
- [closeup-mobile-conversion-bar.png](./screenshots/final/closeup-mobile-conversion-bar.png)

---

## 1. Intentional Mobile Content Sequence (`390×844` Primary Target)

Instead of compressing the desktop two-column layout, the mobile PDP delivers a dedicated touch-first reading and conversion flow:

1. **Compact Global Mobile Header** (`60px`, menu + Property25 logo + location selector + `+ Post`).
2. **Mobile Back Trigger + Compact Breadcrumb Row (`PropertyBreadcrumbs`):** Dedicated `← Back` pill linking to the parent city/locality search route alongside horizontally scrollable breadcrumb trail (`overflow-x-auto`, zero page overflow).
3. **Full-Width Swipeable Mobile Property Gallery (`PropertyMediaShowcase`):**
   - `aspect-[16/10]` stable photography canvas (`touch-pan-y` swipe detection distinguishing horizontal swipe from vertical scroll, zero autoplay).
   - Crisp top-right `1 / N` tabular counter, `44×44px` Prev/Next touch buttons, and `View All (N)` lightbox trigger.
   - Redundant desktop `"N Property Photos"` label hidden on `< sm`.
   - On phone-gated live guest listings, renders a compact single-panel Slate Blue Privacy Gate (`p-4`, side-by-side `Sign In to View Photos` and `Create Free Account` buttons) so Price and Title stay immediately visible above the fold.
4. **Price-First Mobile Identity (`PropertyDetailHero`):**
   - Eyebrow + real trust badges (`property25 Verified`, `Featured`, `Ready to Move`).
   - **Prominent Deep Slate Price (`24px` tabular) directly above the `22px` H1 Title** (`sm:hidden` mobile ordering), followed by Location, neutral `Save` / `Share` buttons, and prefilled `Estimate EMI` / `Stamp Duty & Buying Cost` pills.
5. **Warm Ivory 2-Column Key Highlights Strip** (`grid-cols-2`, non-truncating values).
6. **Horizontally Scrollable Sticky Section Tabs** (`Overview · Price & Area · Details · Amenities · Location · Similar Properties`).
7. **Single-Column Editorial Sections** (`16px` horizontal padding, clean `border-t` dividers, single-column hairline specification rows).
8. **Similar Properties Stack & Deep Slate Footer** (with `pb-28` bottom article clearance so the sticky conversion bar never obscures footer links).
9. **Safe-Area Sticky Bottom Conversion Bar (`data-testid="mobile-sticky-contact-bar"`):**
   - Fixed bottom bar respecting `env(safe-area-inset-bottom)`.
   - Left: Deep Slate tabular price (`₹14.85 Cr` / `₹2.45 Cr`) + truncated advertiser name.
   - Right: `44×44px` neutral Callback icon button + `44px`-tall Burgundy Prime `Contact Advertiser` primary CTA.
   - Automatically unmounts whenever `PropertyContactModal` opens (`enquiryModalMode !== null`) so modals and keyboard inputs are never overlapped.

---

## 2. Verified 10-Viewport Responsive Sweep (`1920px → 320px`)

Every single required viewport passed with **zero horizontal page overflow (`overflowX: false`)**:

| Viewport | `scrollWidth` | `innerWidth` | Horizontal Overflow | Computed `h1` Font Size |
|---|---:|---:|---|---:|
| `1920 × 1080` | 1920 | 1920 | **None (`false`)** | 32 px |
| `1440 × 900` | 1440 | 1440 | **None (`false`)** | 32 px |
| `1280 × 800` | 1280 | 1280 | **None (`false`)** | 32 px |
| `1024 × 768` | 1024 | 1024 | **None (`false`)** | 32 px |
| `820 × 1180` | 820 | 820 | **None (`false`)** | 28 px |
| `768 × 1024` | 768 | 768 | **None (`false`)** | 28 px |
| `430 × 932` | 430 | 430 | **None (`false`)** | 22 px |
| `390 × 844` | 390 | 390 | **None (`false`)** | 22 px |
| `360 × 800` | 360 | 360 | **None (`false`)** | 22 px |
| `320 × 568` | 320 | 320 | **None (`false`)** | 22 px |
