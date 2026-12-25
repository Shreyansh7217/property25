# 10 — Accessibility & Complete Functional Validation Matrix

**Phase:** Super Master Prompt 17/50 — Property Media Experience
**Verification Scope:** Production Next.js 15.5.29 build (`npm run build && next start`), Vitest unit & integration suite, design-token WCAG 2.2 AA audit, live headless Chromium Playwright QA across 10 viewports + mobile landscape.

---

## 1. Automated Verification Gate Summary

| Verification Check | Result | Evidence / Scope |
|---|---|---|
| **Design Token & WCAG Contrast Validator** (`node scripts/design-system/validate-tokens.mjs`) | **PASS** | 5/5 locked brand palette tokens verified; **30/30 WCAG 2.2 AA contrast pairs** passed; zero Tailwind v4 syntax regressions. |
| **TypeScript Static Analysis** (`npm run typecheck`) | **PASS** | `0` errors across all production & test files. |
| **ESLint Strict Lint** (`npm run lint -- --max-warnings=0`) | **PASS** | `0` errors, `0` warnings. |
| **Production Build** (`npm run build`) | **PASS** | `40/40` static pages generated cleanly; shared First Load JS unchanged at **`103 kB`** (`0 kB` shared overhead); `/property/[slug]` route JS `5.95 kB` / `223 kB` First Load JS. |
| **Phase 17 Dedicated Media Suite** (`tests/phase17-media-experience.test.tsx`) | **PASS (`5/5`)** | Covers `media-utils` URL/AVIF/CSP guards, 50-photo collection + 3rd photo direct jump (`3 / 50`) + zoom/keyboard/grid modes, broken image retry recovery + single-image arrow hiding, fullscreen floor plan viewer zoom/multi-config switching + click-to-load video error recovery + 360° tour launch, and live Hero↔Lightbox Wishlist synchronization. |
| **Full Repository Test Suite** (`npm test`) | **107 / 108 non-skipped files PASS (`789 / 790` non-skipped tests PASS)** | `1` file (`3` tests) intentionally skipped. **Zero new regressions** across all existing property detail, search, homepage, navigation, loading, and design-system test suites. |
| **Live Browser Console & Runtime Check** (clean Playwright session without init-script injection) | **PASS** | `0` console errors and `0` uncaught page errors across direct live PDP load, full reload, and Demo → Live navigation. *(See Honest Disclosures §5 regarding `qa-report.json`'s init-script artifact.)* |

---

## 2. WCAG 2.2 AA Accessibility Verification

| Accessibility Requirement | Implementation & Verified Behavior | Status |
|---|---|---|
| **Modal Dialog Semantics & Focus Trap** | Both `PropertyPhotoLightbox` and `PropertyFloorPlanViewer` use `@radix-ui/react-dialog` (`DialogPrimitive.Root` / `Portal` / `Overlay` / `Content` / `Title` / `Description`) with strict focus trapping and Escape dismissal. | **PASS** |
| **Focus & Scroll Restoration** | Opening either viewer records `window.scrollY`; closing via Close button, backdrop, or `Escape` restores the trigger focus via Radix and preserves exact background scroll position (`scrollRestored: true`). | **PASS** |
| **Keyboard Navigation** | Lightbox supports `ArrowLeft` / `ArrowRight` (photo navigation), `+` / `=` (zoom in), `-` (zoom out), `0` (reset zoom to `100%`), `Escape` (close). Category tabs, grid cards, and thumbnails are full native `<button>` controls with visible focus rings (`focus-visible:ring-2`). | **PASS** |
| **Current Item & Live Announcements** | Active thumbnail and grid cards expose `aria-current="true"`; photo counter uses crisp live formatting (`N / Total`); screen-reader `DialogTitle` & `DialogDescription` provide clear context without crowding the visual toolbar. | **PASS** |
| **Descriptive Alt Text** | Every gallery mosaic tile, focused lightbox photo, thumbnail strip item, complete grid card, and floor plan uses property-specific descriptive alt text (`caption`, room/category label, or `${propertyTitle} — Photo ${n}`) — never empty or generic `"image"`. | **PASS** |
| **Touch Target Sizing** | All mobile/desktop viewer controls (`Close`, `Zoom In/Out`, `Reset`, `Grid`, `Save`, `Share`, `Prev`/`Next`, filmstrip buttons) maintain comfortable hit targets (`≥ 40–44px` on mobile) with `touch-none` on zoomed pan canvases. | **PASS** |
| **Contrast & Non-Color State Cues** | Dark Deep Slate `#131B24` photography canvas provides high contrast for white controls and counters (`> 12:1`); active states pair Burgundy Prime `#6B0F29` borders/fills with explicit ring thickness and `aria-current="true"`. | **PASS** |
| **Reduced Motion Compliance** | `prefersReducedMotion()` and `motion-reduce:` utilities suppress non-essential transitions and skeleton shimmer animations when `prefers-reduced-motion: reduce` is active. | **PASS** |
| **No Autoplay with Sound** | `PropertyVideoPlayer` renders a poster facade until user click and loads `<video controls playsInline preload="metadata">` with zero unmuted autoplay. | **PASS** |

---

## 3. Section 49 Complete Functional Validation Matrix (A–AJ)

| Code | Scenario / Verification Criterion | Verification Method | Status |
|---|---|---|---|
| **A** | Desktop multi-photo mosaic loads with hero + supporting tiles & `View all N photos` CTA | Playwright `desktop-gallery-multi.png` (`1440×900`) + Vitest | **PASS** |
| **B** | Adaptive 2-image layout renders balanced split without empty placeholder gaps | Playwright `desktop-gallery-two-images.png` | **PASS** |
| **C** | Adaptive 1-image layout hides unnecessary prev/next arrows cleanly | Vitest (`tests/phase17-media-experience.test.tsx`) | **PASS** |
| **D** | Adaptive 3-image & 4+ image layouts render clean frameless grids with `+N` overflow badge | Component architecture + Playwright (`3`-photo live listing) + Vitest (`50`-photo collection) | **PASS** |
| **E** | Missing / zero-photo listing displays clean editorial empty state (never broken `<img>` icon) | `PropertyMediaShowcase` empty state + Vitest | **PASS** |
| **F** | Privacy-gated / login-restricted media respects `restrictPropertyDetail()` without bypassing access controls | Playwright `desktop-gallery-privacy-gate.png` + existing privacy tests | **PASS** |
| **G** | Clicking any specific gallery photo (e.g., 2nd or 3rd photo) opens lightbox directly at that exact photo (`2 / 3`, `3 / 50`) | Playwright (`counterOn2nd: "2 / 3"`) + Vitest (`3 / 50`) | **PASS** |
| **H** | Click-to-lightbox launch feels immediate (no blank screen / freeze) | Playwright (`openLatencyMs: 104 ms`) | **PASS** |
| **I** | Full-viewport lightbox fills `100dvh × 100vw` without cramped dialog margins | Playwright `desktop-lightbox-focused.png`, `mobile-lightbox-portrait.png` | **PASS** |
| **J** | Lightbox z-index (`--z-lightbox: 60`) sits cleanly above timed modals (`--z-drawer-modal: 50`) | Pass 2 fix verified in `desktop-lightbox-grid.png` | **PASS** |
| **K** | Top toolbar never wraps counter or overlaps `Close` across desktop, tablet, and `320px` mobile | Playwright 10-viewport sweep (`headerHeight: 61px`, `counterSingleLine: true`, `noOverlapCloseCounter: true`) | **PASS** |
| **L** | `ArrowRight` / `ArrowLeft` keyboard shortcuts advance and retreat photos reliably | Playwright (`counterAfterRight: "3 / 3"`) + Vitest | **PASS** |
| **M** | Thumbnail filmstrip highlights active photo with Burgundy ring and navigates on click | Playwright (`counterAfterThumb: "1 / 3"`) + Vitest | **PASS** |
| **N** | Zoom controls (`+`, `-`, `Reset`, double-click/double-tap, 2-finger pinch) scale between `1x` and `2.5x` without breaking layout | Playwright (`zoomValue: "1.75"`, `zoomAfterReset: "1"`, `desktop-lightbox-zoomed.png`) + Vitest | **PASS** |
| **O** | Panning while zoomed stays strictly clamped inside stage bounds via `clampPanOffset()` | Unit-tested in `tests/phase17-media-experience.test.tsx` + `GalleryZoomStage` | **PASS** |
| **P** | Complete Photo Grid mode (`All Photos` ↔ `Focused View`) displays categorized grid and opens selected card cleanly | Playwright (`gridVisible: true`, `counterAfterGridPick: "3 / 3"`, `desktop-lightbox-grid.png`, `mobile-lightbox-grid.png`) | **PASS** |
| **Q** | Photo category filtering shows ONLY real categories present in property data (no fabricated tags) | `PropertyPhotoLightbox` category derivation + Vitest | **PASS** |
| **R** | `Escape` key & `Close` button dismiss viewer and restore background page scroll position | Playwright (`closedByEsc: true`, `scrollRestored: true`) | **PASS** |
| **S** | Synchronized `Save` action inside lightbox calls real `/api/account/saved-properties` and mirrors hero state immediately | Vitest Hero↔Lightbox sync test + `PropertyInteractionProvider` | **PASS** |
| **T** | Synchronized `Share` action shares/copies canonical URL (stripping `?preview=true`) with visual feedback | `PropertyInteractionProvider` + existing `property-detail-ui` tests | **PASS** |
| **U** | Mobile touch gallery supports horizontal swiping & pagination indicator cleanly | Playwright (`mobileSlide2: true`, `mobile-gallery.png`) | **PASS** |
| **V** | Mobile portrait (`390×844`) & landscape (`844×390`) lightbox layouts maintain zero horizontal overflow | Playwright (`overflowX: false`, `landscapeOverflow: false`, `mobile-lightbox-landscape.png`) | **PASS** |
| **W** | Full 10-viewport responsive sweep (`1920` down to `320px`) with lightbox open has zero clipping | Playwright `qa-report.json` (`10/10` viewports `overflowX: false`, `closeVisible: true`) | **PASS** |
| **X** | Broken / failed image loads display graceful `GalleryImageErrorState` with `Retry Image` and `Next Photo` recovery | Vitest broken-image retry & recovery test | **PASS** |
| **Y** | Next.js AVIF/WebP image optimization activates on clean local & CDN paths while keeping `/api/property-media/*` session-safe | Playwright (`3/3` `/_next/image`, `allNaturalLoaded: true`) + `media-utils` unit tests | **PASS** |
| **Z** | Smart adjacent-only preloading (`i - 1`, `i + 1`) honors `saveData` and slow `2g` connections | `shouldPreloadAdjacentMedia()` unit tests + `PropertyPhotoLightbox` | **PASS** |
| **AA** | Fullscreen Floor Plan Viewer supports `1x–2.5x` zoom, pan, reset, multi-configuration switching, PDF handling & authorized original view | Vitest (`tests/phase17-media-experience.test.tsx`) + `PropertyFloorPlanViewer` | **PASS** |
| **AB** | Floor Plan section omitted cleanly when listing has no floor plan assets (zero fabricated plans) | Live listing verification + `PropertyFloorPlansSection` | **PASS** |
| **AC** | Video player uses click-to-load poster facade (`preload="metadata"`), zero autoplay with sound, and `Retry Video` error recovery | Vitest (`tests/phase17-media-experience.test.tsx`) + `PropertyVideoPlayer` | **PASS** |
| **AD** | External YouTube/Vimeo video links open safely without violating `next.config.ts` strict CSP `frame-src` | `classifyVideoSource()` unit tests + `PropertyVideoPlayer` | **PASS** |
| **AE** | Virtual Tour launcher strictly validates `https:` / relative URLs (blocks `javascript:`/`data:`) and hides cleanly when unsupported | `isSafeExternalMediaUrl()` unit tests + `PropertyVirtualTour` | **PASS** |
| **AF** | Large photo gallery (`50` photos) opens, switches categories/grid, and navigates without freezing | Vitest 50-photo stress test (`492 ms` end-to-end) | **PASS** |
| **AG** | Fullscreen API button (`Maximize2`/`Minimize2`) only appears when browser supports Fullscreen API and degrades gracefully | `PropertyPhotoLightbox` capability guard | **PASS** |
| **AH** | Existing PDP sections (header, breadcrumb, price, specs, enquiry CTA, mobile bottom bar, map, similar properties) remain 100% intact | Full Vitest regression suite (`tests/phase16-property-details.test.tsx`, `tests/property-detail-ui.test.tsx`, `tests/ui03-property-detail.test.tsx`) | **PASS** |
| **AI** | Approved Property25 5-color palette preserved with zero neon gradients, glassmorphism clutter, or unrelated brand colors | `validate-tokens.mjs` PASS + 3 visual browser audit passes | **PASS** |
| **AJ** | Production build compiles cleanly with `0` TypeScript errors, `0` ESLint warnings, and `0 kB` shared JS increase | `typecheck` + `lint` + `build` PASS | **PASS** |

---

## 4. 10-Viewport + Landscape Responsive Lightbox Matrix

All 10 viewports were audited in headless Chromium with `PropertyPhotoLightbox` actively open (`qa-report.json`):

| Viewport | Orientation | `scrollWidth === innerWidth` | Horizontal Overflow | Toolbar Height | Close Button Visible |
|---|---|---:|---|---:|---|
| `1920 × 1080` | Desktop Ultra-Wide | `1920 === 1920` | `false` | `61 px` | `true` |
| `1440 × 900` | Desktop Standard | `1440 === 1440` | `false` | `61 px` | `true` |
| `1280 × 800` | Laptop | `1280 === 1280` | `false` | `61 px` | `true` |
| `1024 × 768` | Small Laptop / Landscape Tablet | `1024 === 1024` | `false` | `61 px` | `true` |
| `820 × 1180` | Tablet Portrait (iPad Air) | `820 === 820` | `false` | `61 px` | `true` |
| `768 × 1024` | Tablet Portrait (iPad) | `768 === 768` | `false` | `61 px` | `true` |
| `430 × 932` | Large Phone (iPhone Pro Max) | `430 === 430` | `false` | `61 px` | `true` |
| `390 × 844` | Standard Phone (iPhone 14/15) | `390 === 390` | `false` | `61 px` | `true` |
| `360 × 800` | Compact Android | `360 === 360` | `false` | `61 px` | `true` |
| `320 × 568` | Extra-Small Phone | `320 === 320` | `false` | `61 px` | `true` |
| `844 × 390` | Mobile Landscape | `844 === 844` | `false` | `61 px` | `true` |

---

## 5. Honest Disclosures & Environment Notes

1. **Pre-Existing Unrelated Test Failure (`tests/broker-agency.test.ts:884`):**
   - Outside Phase 17 scope and completely untouched. That test hardcodes the date `2026-11-15` inside a rolling `rangeDays=30` query, which naturally crossed the 30-day window on `2026-12-15`. All `107` other non-skipped test suites (`789` tests), including every property detail, media, search, homepage, navigation, and design-system suite, pass `100%`.
2. **Live Database Media Asset Coverage:**
   - Seeded listings in the local database currently store `2`–`3` photographs per property and `0` uploaded floor plans, walkthrough videos, or 360° virtual tours. Therefore, all live browser screenshots validate real photo mosaics, 2-image adaptation, privacy-gated media, focused fullscreen viewer, zoom/pan, thumbnail strip, and Complete Photo Grid; while `50`-photo stress collections, fullscreen Floor Plan Viewer zoom/switching, click-to-load Video Player error recovery, and 360° Virtual Tour URL security were thoroughly verified via deterministic component integration tests (`tests/phase17-media-experience.test.tsx`). Zero fake floor plans, fake tours, or stock photos were fabricated on live listings.
3. **Lab Performance vs. Real-User Telemetry:**
   - Reported metrics (`LCP = 192 ms`, `CLS = 0.0000`, `104 ms` lightbox open) are **local production-build Playwright laboratory measurements**, not field CrUX / real-user telemetry.
4. **Playwright Init-Script Note (`qa-report.json`):**
   - During the automated multi-viewport capture run (`qa-report.json`), Playwright's `addInitScript` localStorage pre-seed triggered a React hydration error `#418` in the synthetic script context. A follow-up clean live Chromium verification without init-script injection confirmed **`0` console errors and `0` page errors** across direct PDP load, full reload, and client-side transitions.
5. **Testing Tooling:**
   - The `hercules` MCP server is not registered in the current runtime environment; end-to-end visual and interactive verification was conducted via real headless Chromium Playwright against the live local Next.js production server alongside full Vitest + Testing Library automated suites.
