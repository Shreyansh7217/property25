# 20 — Visual Refinement Report (3-Pass Visual QA Loop) (Prompt 30 / Phase 7)

## Structured 3-Pass Visual QA Audit
Every desktop, tablet, and mobile CRM state was rendered in real Playwright Chromium across 3 structured passes and inspected directly from actual PNG screenshots.

## Pass 1 Concrete Visual Defects → Pass 2 Fixes → Pass 3 Verification

| # | Pass 1 Visual Defect Observed | Root Cause | Pass 2 Concrete Code Fix | Pass 3 Verified Outcome |
| :-: | :--- | :--- | :--- | :--- |
| 1 | **9th column (`Actions` — `Inspect` & `Open`) clipped off right edge of table at `1440px` & `1280px`** (`desktop/01-crm-table-1440.png`) | All 9 columns rendered simultaneously with wide `px-4` padding and default `activity: true` | Compacted cell padding to `px-3 py-3`, defaulted `activity: false` (opt-in via Columns menu), gated `Source` to `xl:table-cell`, and pinned `Actions` with `sticky right-0` + subtle left shadow | **Resolved** — ALL columns including `Actions` fit 100% visible without horizontal scrolling at `1440px`; pinned right on `1280px` & `1024px` |
| 2 | **Filter toolbar wrapped awkwardly across `1024px`–`1440px`** (`01-crm-1024.png`, `03-crm-table-1280.png`) | Single flex row mixed Search + 3 selects + More Filters + Sort + Columns + View toggle | Split cleanly into a **Two-Tier Attio Toolbar**: Row 1 (`Search` + `Sort / Columns / Table|Kanban`), Row 2 (`Priority / Agent / Follow-Up / More Filters`) | **Resolved** — razor-aligned horizontal symmetry across `1024px`, `1280px`, `1440px`, `1920px` |
| 3 | **Raw buyer phone number (`+919811223344`) displayed directly in table row subtitle** | Passed `lead.contactPhone` into `LeadIdentityCell` table subtitle | Replaced table row subtitle with `preferredCallbackTime` / `"Inspect for contact"` (and `"Contact protected"` for Staff); kept full Copy/Call/WhatsApp controls cleanly inside Drawer & Detail page | **Resolved** — cleaner table density + strong brokerage screen-share privacy |
| 4 | **`Source` badges split onto two lines (`Property\nPage`)** | Missing `whitespace-nowrap` on `LeadSourceBadge` | Added `whitespace-nowrap` to `LeadSourceBadge` | **Resolved** — crisp single-line badges verified in Pass 3 PNG |
| 5 | **Slight 5% opacity text bleed behind sticky right `Actions` cell at `1280px`** | Used translucent `bg-surface/95` on sticky `<td>` | Switched sticky header & cell backgrounds to 100% opaque `bg-warm` / `bg-surface` / `bg-primary-subtle` with crisp `border-l` | **Resolved** — solid sticky column with zero visual bleed |
