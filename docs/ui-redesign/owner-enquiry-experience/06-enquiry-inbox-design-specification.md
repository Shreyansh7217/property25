# 06 — Enquiry Inbox Design Specification

## Layout & Surface System
- **Canvas:** Ivory Creme `#F8F4EA` (`.property25-owner-shell`) framing crisp pure white `#FFFFFF` (`bg-surface`) containers with Soft Gray `#D5D9DD` (`border-border`) hairlines and `rounded-2xl` (`16px`) outer geometry.
- **Desktop (`>= 1280px` / `xl`):** Two-column grid `xl:grid-cols-[minmax(320px,368px)_minmax(0,1fr)]` with `gap-5` (`20px`). Left enquiry list scrolls independently (`xl:max-h-[760px] xl:overflow-y-auto`) without trapping outer page scroll.
- **Tablet & Mobile (`< 1280px`):** Single-column full-width enquiry list; selecting any enquiry opens the accessible `OwnerEnquiryDetailPanel` inside a full-height Radix `Sheet` preserving the owner's list scroll position on dismiss.

## Page Header & Summary Metrics
- **Title:** `Buyer enquiries` (`26px` mobile / `32px` desktop `font-display`, single `<h1>`).
- **4-Card Summary Grid:** `grid-cols-2 lg:grid-cols-4`, `p-4 sm:p-5`, tabular numerals (`26–30px`):
  1. `Total Enquiries` (authoritative server total across all owned properties)
  2. `New Enquiries` (authoritative server count of `NEW` enquiries)
  3. `Responded` (authoritative server count of `CONTACTED` enquiries)
  4. `Visit Scheduled` (authoritative server count of `SITE_VISIT_SCHEDULED` enquiries + real pending request note)
- Multi-page integrity: `src/app/dashboard/owner/enquiries/page.tsx` fetches authoritative counts across all pages via parallel `listOwnerEnquiriesEnhanced(..., { pageSize: 1 })` queries — never summing partial paginated slices.

## Enquiry List Row Anatomy
Each list button (`p-4`, `min-h-[96px]`) displays:
1. Active left `4px` Burgundy Prime (`#6B0F29`) selection bar + `bg-primary/[0.045]` surface tint.
2. `40px` Buyer initials avatar (Burgundy Prime tint for `NEW`, Slate Blue tint for handled records — never fabricated photos).
3. Authorized buyer display name + IST date (`tabular-nums`, e.g., `16 Dec`).
4. Related property title in `text-slate-blue-700` (`#2F4A64`).
5. Two-line clamped message preview (`line-clamp-2`).
6. Plain-language status pill (dot + text label — never color alone) + optional site visit status chip + optional follow-up reminder indicator.
7. **Privacy Rule:** Private buyer phone numbers and emails are intentionally omitted from list rows.
8. **Keyboard Navigation:** `ArrowDown` and `ArrowUp` traverse enquiries smoothly across the list.
