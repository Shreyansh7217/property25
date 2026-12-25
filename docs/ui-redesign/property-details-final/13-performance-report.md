# 13 — Performance & Bundle Impact Report (Prompt 19)

## Build & JavaScript Payload Impact
Measured via `npm run build` (`Next.js` production output):
- **Shared First Load JS across all routes:** `103 kB` (**0 kB net increase** from Phase 18 — zero new npm packages installed; reused existing `@radix-ui/react-dialog` and `lucide-react`).
- **Property Details Route (`/property/[slug]`):** `4.88 kB` route-specific JS (`254 kB` total First Load JS including shared chunks and full PDP interactive stack).
- **Static & Dynamic Build Verification:** `40/40` static routes compiled cleanly with zero build warnings or hydration mismatches.

## Lab Runtime Metrics (Local Production Server — Playwright)
Measured against `next start` on `http://localhost:3099` (`docs/ui-redesign/property-details-final/screenshots/final/qa-report.json`):
- **First Contentful Paint (FCP — Lab):** `216 ms`
- **Largest Contentful Paint (LCP — Lab):** `216 ms`
- **Cumulative Layout Shift (CLS — Lab):** `0.0000` (sticky desktop rail, mobile bar, modal header/footer, and inline error slots reserve clean geometry with zero reflow shift).
- **Desktop Enquiry Dialog Open Latency:** `101 ms`
- **Mobile Bottom Sheet Open Latency (`390×844`):** `148 ms`

> **Lab vs. Field Disclosure:** The metrics above are **controlled local lab measurements** against the production Next.js server with warm local PostgreSQL data. Real-user field metrics (CrUX / Real User Monitoring over 4G Indian mobile networks) are not available in a local workspace environment and should be monitored post-deployment.

## Client Runtime Efficiency Practices Implemented
- Non-blocking `trackAccountInterest()` telemetry decoupled from user-facing form open and submit latencies.
- Stable `idempotencyKey` and synchronous `submitLockRef` prevent wasted duplicate network round-trips under rapid clicks.
- Conditional rendering of `PropertyContactModal` internals via Radix Dialog portal avoids mounting hidden form trees for every card/page state until invoked.
