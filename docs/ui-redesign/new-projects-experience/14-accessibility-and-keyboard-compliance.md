# 14 — Accessibility & Keyboard Compliance

## WCAG 2.2 AA Contrast & Token Compliance
- Verified via `node scripts/design-system/validate-tokens.mjs`: **30/30 contrast pairs PASS**, including:
  - Primary text on White (`#1E2936` on `#FFFFFF`): **14.73:1**
  - Primary text on Ivory Creme (`#1E2936` on `#F8F4EA`): **13.41:1**
  - Focus indicator on White (`#6B0F29` on `#FFFFFF`): **12.17:1**
  - Success confirmation text on White (`#18794E` on `#FFFFFF`): **5.41:1**
  - Error text on White (`#B42318` on `#FFFFFF`): **6.57:1**

## Accessible Modal & Drawer Architecture (`@radix-ui/react-dialog`)
All 5 dialogs/sheets across Phase 21 use Radix Dialog primitives ensuring focus trap, background inertness, Escape dismissal, and trigger focus restoration:
1. `ProjectsDirectoryWorkspace` mobile filter sheet (`aria-label="Filter projects"` — verified Escape dismissal in live Playwright).
2. `ProjectGalleryLightbox` fullscreen photo lightbox (`aria-label="${projectName} media gallery"`, `ArrowLeft`/`ArrowRight`/`Escape`).
3. `ProjectGalleryLightbox` video walkthrough dialog (`aria-label="${projectName} walkthrough video"`).
4. `ProjectConfigurationsSection` & `ProjectFloorPlansSection` floor plan viewers (`ArrowLeft`/`ArrowRight`/`Escape`, zoom controls with `disabled` boundaries).
5. `ProjectContactPanel` mobile enquiry bottom sheet (`aria-label="Contact ${builderName} about ${projectName}"`).

## Forms, Landmarks & Reduced Motion
- Every enquiry form control has explicit `<label htmlFor>`, `aria-invalid`, `aria-describedby`, and `role="alert"` error announcements.
- Every loading skeleton uses `aria-busy="true"`, descriptive `aria-label`, and `motion-reduce:animate-none`.
- Every tab bar (`ProjectGalleryLightbox`, `ProjectConfigurationsSection`, `DeveloperProjectInventory`, `ProjectContactPanel`) uses semantic `role="tablist"` / `role="tab"` / `aria-selected`.
