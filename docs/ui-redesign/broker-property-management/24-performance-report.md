# 24 — Performance Report

## 1. Production Bundle Footprint (`next build` — Next.js 15.5.29)

All Phase 32 routes compiled cleanly with **0 new npm dependencies** and **103 kB** shared First Load JS:

| Route | Route Size | First Load JS | Notes |
|---|---|---|---|
| `/dashboard/broker/properties` | `181 B` | `196 kB` | Enterprise Table + Grid + Mobile Cards + Filter Sheet + Confirm Dialogs |
| `/dashboard/broker/pending-approvals` | `181 B` | `196 kB` | Reuses shared `BrokerListingsWorkspace` chunk (`0 B` duplicate UI bloat) |
| `/dashboard/broker/properties/[id]` | `8.22 kB` | `197 kB` | 5-tab `BrokerPropertyCockpit` + Media Gallery + Lightbox + Timeline |
| `/dashboard/broker/properties/[id]/analytics` | `1.73 kB` | `124 kB` | Preserved property analytics view |
| `/dashboard/broker/properties/[id]/edit` | `190 B` | `241 kB` | Preserved Prompt 24 `PropertyPostingWizard` + `MediaUploadManager` |
| `/dashboard/broker/properties/[id]/preview` | `198 B` | `261 kB` | Preserved private draft preview |
| `/dashboard/broker/properties/new` | `193 B` | `254 kB` | Preserved Prompt 24 new listing wizard |

---

## 2. Runtime Rendering & Network Optimizations

- **Zero-Duplicate Mobile DOM:** `window.matchMedia("(max-width: 767px)")` unmounts the desktop table on `< 768px` instead of hiding duplicate rows via CSS `hidden`, keeping mobile DOM node counts lean.
- **Debounced Race-Safe Search (`300ms` + `AbortController` + Sequence Counter):** Prevents redundant network chatter on rapid typing and cancels superseded `/api/broker/properties` requests cleanly.
- **Immediate Route Loading Skeletons:** Dedicated `loading.tsx` boundaries at `/dashboard/broker/properties/loading.tsx` and `/dashboard/broker/properties/[id]/loading.tsx` stream layout-matched `PropertyInventorySkeleton` and `PropertyCockpitSkeleton` immediately on navigation with zero layout shift.
- **Optimized Image Sizing:** All `next/image` components specify explicit `sizes` (`80px` thumbnails, `260px` cockpit gallery, `420px` grid cards, `720px` lightbox) with fixed aspect-ratio containers (`16:10`, `4:3`, `80×56px`) eliminating CLS.
