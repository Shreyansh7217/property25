# 05 — Coming Soon Dialog Specification

**Shared Primitive:** `src/components/shared/feature-coming-soon-dialog.tsx` (`FeatureComingSoonDialog`)  
**Owner Binding:** `src/components/owner/owner-coming-soon-dialog.tsx` (`OwnerComingSoonDialog`, `data-testid="owner-coming-soon-dialog"`).

## 1. Visual & Layout Specification

- **Surface & Dimensions:** White primary surface (`bg-surface`), `max-w-[508px]` desktop, `w-[calc(100vw-24px)]` mobile with `max-h-[90dvh] overflow-y-auto overscroll-contain`, `rounded-2xl sm:rounded-[18px]`, `p-5 sm:p-7`, `1px` Soft Gray border (`border-border`), restrained `shadow-modal`.
- **Header Composition:** `56px`/`64px` subtle Ivory Creme icon container (`bg-background border-primary/15`) holding a `28px` Burgundy Prime feature icon, small `COMING SOON` badge with `Lock` icon + Slate Blue category subtitle, crisp editorial `DialogTitle` (`22px` mobile / `26px` desktop), and top-right accessible close button (`X`).
- **Body Structure:**
  1. Feature-specific `DialogDescription` (`14–15px`).
  2. For `partial` capabilities only: emerald `"Available today in your workspace"` notice card explaining existing live functionality.
  3. Ivory Creme `"PLANNED CAPABILITIES"` card with Burgundy Prime checkmark bullets (`13.5px`).
  4. Exact required supporting notice: `"This feature is not available yet. It is part of our planned Property25 owner tools."`
- **Footer Actions:**
  - Primary button: full-width on mobile (`h-11`), Burgundy Prime **`Got it`**.
  - Secondary button: for `partial` features, links directly to the live operational workspace (e.g., `Open Buyer Enquiries ↗`); for purely upcoming features, opens the compact `Browse all upcoming tools` Discovery Sheet.

## 2. Honesty & Non-Interference Guarantees

- Zero release date promises, zero free-access promises, zero guaranteed-benefit claims, zero fake waitlists, and zero nonfunctional `Notify Me` buttons.
- Zero network requests, zero route changes, zero history pushes, and 100% preservation of unsaved form inputs and scroll position on the active owner page.
