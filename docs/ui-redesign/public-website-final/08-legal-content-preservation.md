# 08 — Legal Content Preservation & Presentation Audit

**Routes Audited & Upgraded:**
- `/privacy-policy`
- `/terms-and-conditions`
- `/cookie-policy`
- `/disclaimer`
- `/listing-policy`
- `/grievance-redressal`

**Files Modified:**
- `src/app/(public)/[slug]/page.tsx`
- `src/components/cms/cms-sections.tsx`
- `src/components/website/editorial-primitives.tsx`

## 1. 100% Verbatim Legal Copy Preservation

- Zero legal clauses, obligations, data-handling statements, liability limitations, grievance descriptions, or consent texts were edited, shortened, or rewritten.
- Every legal page retains its explicit `Operational Policy Draft — Pending Formal Legal Review` disclosure banner with exact version (`v1.0-draft`), effective date, and updated date metadata from `SEED_CORPORATE_AND_POLICY_CMS_PAGES` (or CMS database override).
- On `/privacy-policy`, all **5 verbatim paragraphs** of the `"Account verification and property activity"` supplemental disclosure (covering Viewer phone requirement without OTP, internal potential-lead profiles, launch update consent storage, strict non-sharing of contact details on property views, and profile/support rights) are preserved word-for-word.

## 2. Structural & Readability Improvements

1. **Resolved Critical Duplicate `<h1>` Bug on `/privacy-policy`:**
   - *Before (`baseline-privacy-1440.png`):* `src/app/(public)/[slug]/page.tsx` rendered an unstyled white `<section>` containing a separate `<h1>` *above* `CmsDynamicPageRenderer`'s `EditorialPageHero`, creating two `<h1>` elements and a broken visual stack.
   - *After (`after-privacy-1440.png`):* Passed `supplementalNotice` into `CmsDynamicPageRenderer`, rendering the 5 verbatim paragraphs cleanly inside a white reading card with a Burgundy left accent border (`border-l-4 border-l-primary`) and an `<h2>` heading immediately beneath the single `<h1>` legal hero.
2. **Reading Comfort & Typography:**
   - All legal section headings corrected from legacy Burgundy `text-primary` to crisp Deep Slate `text-foreground` (`14.73:1` contrast ratio on white).
   - Constrained prose measure to `max-w-[72ch]` with generous `leading-7` line height (`1.75`) and clear visual clause separators.
   - Sticky left `Policy Sections` TOC uses subtle Burgundy active state and exact anchor navigation.
3. **Cross-Policy Navigation:**
   - Added a `Related Property25 Policies & Disclosures` footer card across all 6 legal documents linking between Privacy Policy, Terms & Conditions, Cookie Policy, Disclaimer, Listing & Moderation Policy, and Grievance Redressal (with `aria-current="page"` on the active document) plus a direct link to `/contact`.

## 3. Formal Legal Sign-Off Status

All 6 policies remain transparently labeled as operational drafts pending formal legal counsel review prior to commercial production launch (tracked in `22-content-approval-requirements.md`).
