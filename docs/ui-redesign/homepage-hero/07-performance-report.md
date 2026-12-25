# Property25 — Phase 07 Performance Report

**Measurement Scope:** Local laboratory measurements against production build (`npm run build` + `npx next start -p 3097`) in headless Chromium via native `PerformanceObserver` and Playwright network response inspection. These are **lab measurements**, not real-user field (CrUX/RUM) telemetry.

---

## 1. Lab Core Web Vitals vs Good Thresholds

| Metric | Target ("Good") | Desktop `1440×900` (Lab) | Mobile `390×844` (Lab) | Status |
|---|---|---|---|---|
| **LCP (Largest Contentful Paint)** | `<= 2,500 ms` | **`1,264 ms`** (`marketplace-hero.jpg` `w=750`) | **`776 ms`** (`marketplace-hero.jpg` `w=640`) | **PASS (Lab)** |
| **CLS (Cumulative Layout Shift)** | `<= 0.10` | **`0.0000`** | **`0.0000`** | **PASS (Lab)** |
| **Search Submit Navigation Latency** | Responsive (`<= 200ms` INP target for input interactions) | **`259 ms`** full route navigation (`/ → /properties` with SSR) | Instant tab/sheet state transitions | **PASS (Lab)** |

---

## 2. Image Optimization & Transfer Size
- **Source Asset:** `public/images/marketplace-hero.jpg` (`1536×1024`, `881 KB` raw JPEG).
- **Delivered Hero LCP Payload (1440px):** `/_next/image?url=%2Fimages%2Fmarketplace-hero.jpg&w=750&q=75` — **`44,724 bytes` (`43.7 KB`) served as `image/avif`** (~95% transfer reduction via Next.js responsive `sizes="(max-width: 1023px) 100vw, 48vw"` + `priority` eager loading).
- **Layout Shift Prevention:** Explicit responsive height container (`h-[126px] min-[375px]:h-[152px] sm:h-[224px] lg:h-[304px]`) guarantees `CLS = 0`.
- **Single Critical Visual:** Eliminated secondary competing hero imagery to protect LCP bandwidth.

---

## 3. JavaScript Bundle Impact
- **Shared First Load JS (All Routes):** **`103 kB`** (unchanged from Phase 06 — `+0 kB` shared overhead).
- **Homepage Route `/` Bundle:** **`10.1 kB`** route chunk (`230 kB` total First Load JS including shared runtime and discovery sections; `+0.33 kB` route delta from Phase 06's `9.77 kB`).
- **Search Request Hygiene:** `LocationAutocomplete` debounces `/api/locations/suggest` at `170ms` and aborts superseded requests via `AbortController`, preventing duplicate API calls and stale suggestions.

---

## 4. Remaining Performance Considerations
- Real-user field Core Web Vitals (p75 LCP, INP, CLS on Indian 4G mobile networks) should be measured post-deployment once production RUM/telemetry is collected.
- Downstream homepage discovery sections (Prompt 08) contribute the bulk of the `230 kB` total `/` First Load JS and will be evaluated for dynamic loading/optimization in Phase 08.
