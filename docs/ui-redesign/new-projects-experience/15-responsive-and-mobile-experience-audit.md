# 15 — Responsive & Mobile Experience Audit

## 10-Viewport Automated Zero-Overflow Sweep (20/20 Passed)
Verified on isolated production server (`http://localhost:3098`) across `/projects` and `/developers` (`qa-report.json` Pass 3):

| Viewport Width | Height | `/projects` Overflow | `/developers` Overflow |
|---:|---:|:---:|:---:|
| 1920px | 900px | 0px (PASS) | 0px (PASS) |
| 1440px | 900px | 0px (PASS) | 0px (PASS) |
| 1366px | 900px | 0px (PASS) | 0px (PASS) |
| 1280px | 900px | 0px (PASS) | 0px (PASS) |
| 1024px | 900px | 0px (PASS) | 0px (PASS) |
| 900px | 900px | 0px (PASS) | 0px (PASS) |
| 768px | 900px | 0px (PASS) | 0px (PASS) |
| 430px | 844px | 0px (PASS) | 0px (PASS) |
| 390px | 844px | 0px (PASS) | 0px (PASS) |
| 320px | 844px | 0px (PASS) | 0px (PASS) |

## Mobile-First UX Enhancements
- **Mobile Filter Bottom Sheet (`/projects`):** Top grabber bar, `86dvh` scrollable body, Deep Slate typography, custom-chevron selects, BHK tap grid, and sticky `env(safe-area-inset-bottom)` Reset + Apply Filters footer.
- **Mobile Configurations & Floor Plans (`/projects/[slug]`):** Automatic switch from desktop table to stacked configuration cards (`md:hidden`) with full-width tap actions.
- **Auto-Hiding Mobile Conversion Bar (`/projects/[slug]`):** Fixed bottom bar (`pb-[max(0.625rem,env(safe-area-inset-bottom))]`) with `Site Visit` + `Enquire` triggers that cleanly unmounts while the Radix mobile enquiry sheet is open (`pb-24 lg:pb-0` page bottom clearance).
