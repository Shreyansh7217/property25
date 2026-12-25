# 04 — Desktop Gallery Specification (`1024px–1920px`)

**Phase:** Super Master Prompt 17/50
**Visual Proof:**
- [desktop-gallery-multi.png](./screenshots/final/desktop-gallery-multi.png)
- [desktop-gallery-two-images.png](./screenshots/final/desktop-gallery-two-images.png)
- [desktop-gallery-privacy-gate.png](./screenshots/final/desktop-gallery-privacy-gate.png)

---

## 1. Adaptive Desktop Composition (Zero Photo Duplication)

- **Container:** Full width of the `max-w-[1360px]` main container, `rounded-2xl`, `8px` (`gap-2`) architectural gutters, height `lg:h-[364px] xl:h-[382px]` (keeps Title, Price, EMI tools, and Sticky Burgundy `Contact Advertiser` CTA cleanly above the `1440×900` fold).
- **1 Photograph:** Full-width (`lg:col-span-12`) primary architectural frame with bottom-right `View Photo` action; zero empty supporting slots.
- **2 Photographs:** Balanced `7:5` (`lg:col-span-7` + `lg:col-span-5`) two-photo showcase + crisp white `View all 2 photos` button bottom-right.
- **3 Photographs:** `lg:col-span-7` (~58–60%) primary photograph + `lg:col-span-5` two equal stacked supporting frames (`grid-rows-[minmax(0,1fr)_minmax(0,1fr)]`) + `View all 3 photos` button.
- **4+ Photographs:** `lg:col-span-7` primary + `lg:col-span-5` balanced 2×2 supporting grid with `+N more photos` overlay on the final tile when `> 5` photos exist + `View all N photos` button (opens directly into Complete Photo Grid mode for 4+ photos!).
- **0 Photographs (`requiresPhoneVerification === true`):** Split 7:5 Slate Blue (`#2F4A64`) + Warm Ivory (`#F8F4EA`) Privacy-Protected Media & Street Location Gate.
- **0 Photographs (`!requiresPhoneVerification`):** Clean Warm Ivory (`bg-warm/45`) `MediaFallbackSurface` with honest copy.

---

## 2. Exact Click Indexing & Keyboard Triggering

- Every visible gallery tile is a real semantic `<button type="button">` (zero clickable `<div>` anti-patterns) with `focus-visible:ring-2 focus-visible:ring-inset`.
- Clicking the primary photo opens `PropertyPhotoLightbox` at `safeSlideIndex`; clicking supporting photo #2 or #3 opens the viewer directly at index `1` (`2 / N`) or index `2` (`3 / N`) — verified in Playwright (`counterOn2nd: "2 / 3"`) and Vitest (`3 / 50`).
