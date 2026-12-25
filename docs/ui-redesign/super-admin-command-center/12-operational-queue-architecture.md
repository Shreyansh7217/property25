# 12 — Operational Queue Architecture

## Design Philosophy
Executive overview queues exist to surface actionable backlog and route administrators cleanly into dedicated authorized review consoles — **never** to execute one-click destructive approvals, rejections, suspensions, or refunds directly from a summary preview card.

## Implemented Operational Queues on `/admin`

### 1. Operational Attention Center (`data-testid="admin-attention-center"`)
- Dynamically evaluates 6 real backlog dimensions (`Moderation`, `Verifications`, `Support`, `Enquiries`, `Projects`, `Payments`) strictly gated by the signed-in administrator's permissions.
- Uses restrained amber urgency framing for high-priority operational queues (pending moderation, pending verifications, open support tickets, failed payments) and neutral Ivory framing for standard workflow queues.
- Responsive layout: `2` columns on `md`–`xl` (`1024px`–`1440px`), `3` columns on `2xl+` (`1920px`), and full-width vertically stacked wrapping cards on `<640px` mobile (Pass 3 fix resolved all `320px`/`390px` clipping).
- Zero-backlog state collapses gracefully to a clean single-row emerald confirmation notice.

### 2. Property Moderation Queue (`Properties Requiring Review`)
- Uses the reusable `AdminDataTable<ExecutiveModerationPreviewItem>` (`5` crisp columns: `Property & Location` with thumbnail & ref code, `Submitted By` & IST date, right-aligned `Price`, semantic `AdminFamilyStatusBadge family="moderation"`, and `Review` button linking to `/admin/properties/[id]`).
- Full queue link routes to `/admin/properties/pending` (detailed moderation console redesign scheduled for Prompt 43).
- Privacy hygiene: exposes only submitter display name — never raw owner/broker phone numbers or emails.

### 3. Business Verification Queue (`Business Verification Queue`)
- Rendered strictly when `permissions.canReviewVerifications === true` (hidden for `MODERATOR`).
- Displays applicant name, verification type (`BROKER` / `BUILDER`), submission date (IST), and `Review` action linking to `/admin/verifications` (detailed user/verification redesign scheduled for Prompt 42).
- Privacy hygiene: **zero** Aadhaar numbers, PAN details, or uploaded document links appear on the Executive Dashboard.

### 4. Enquiries & Lead Operations Summary (`Enquiries & Lead Operations`)
- Explicitly splits **Customer Enquiries** (`totalEnquiries`, `newEnquiries`, `listingRequests`) from **CRM Leads** (`totalLeads`, `assignedLeads`, `convertedLeads`) in side-by-side summary tiles, followed by a compact recent enquiry list (`senderLabel`, property title, enquiry type, `AdminFamilyStatusBadge family="lead"`) linking to `/admin/enquiries` (detailed CRM redesign scheduled for Prompt 44).
- Privacy hygiene: **zero** protected buyer phone numbers or email addresses displayed in overview rows.
