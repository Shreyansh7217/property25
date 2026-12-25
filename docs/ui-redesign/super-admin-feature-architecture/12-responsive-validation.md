# 12 — Responsive Layout Validation (All 11 Viewports)

## 1. Automated Playwright 11-Viewport Matrix (Pass 3 Verified)

Tested in headless Chromium against the live rendered `AdminShell` architecture with zero console errors (`[]`), zero uncaught page errors (`[]`), and **`0px` horizontal overflow** across all 11 standard desktop, laptop, tablet, and narrow mobile breakpoints:

| Viewport | Device Class | Sidebar / Drawer Mode | Horizontal Overflow | Verified Status |
|---|---|---|---:|---|
| `1920 × 1080` | Large Desktop | Persistent `264px` sidebar / collapsible `80px` icon rail | `0px` | PASS |
| `1440 × 900` | Standard Desktop | Persistent `264px` sidebar + Popover rail + Registry Sheet | `0px` | PASS |
| `1366 × 768` | Mainstream Laptop | Persistent `264px` sidebar with sticky scroll | `0px` | PASS |
| `1280 × 800` | Compact Laptop | Persistent `264px` sidebar with clean topbar alignment | `0px` | PASS |
| `1024 × 768` | Tablet Landscape | Persistent `264px` sidebar (`lg:block`) | `0px` | PASS |
| `820 × 1180` | Tablet Portrait (iPad Air) | Slide-out `w-72` Radix `Sheet` drawer | `0px` | PASS |
| `768 × 1024` | Tablet Portrait (iPad) | Slide-out `w-72` Radix `Sheet` drawer | `0px` | PASS |
| `430 × 932` | Large Mobile (iPhone Pro Max) | Mobile drawer + full-width Coming Soon modal | `0px` | PASS |
| `390 × 844` | Standard Mobile (iPhone 14/15) | Mobile drawer + modal (all actions visible above fold) | `0px` | PASS |
| `360 × 800` | Compact Android Mobile | Mobile drawer + modal with safe scroll | `0px` | PASS |
| `320 × 740` | Narrowest Mobile (SE) | Mobile drawer + Partial Coming Soon modal (`Got it` visible above fold) | `0px` | PASS |

## 2. Mobile Drawer -> Modal Coordination

- Clicking any `COMING_SOON` or `PARTIAL` item inside the mobile `Sheet` drawer executes `setMobileOpen(false)` before setting `comingSoonOpen(true)` so **two modal overlays never stack simultaneously**.
- Clicking `Explore Registry (174)` inside the mobile drawer closes the navigation drawer cleanly before mounting the right-side `AdminFeatureRegistrySheet`.
- Safe-area bottom padding (`pb-[max(1rem,env(safe-area-inset-bottom))]`) and `overscroll-contain` protect long mobile category lists from background scroll chaining.
