# 01 — Existing Property Management Audit

**Phase:** Super Master Prompt 32/50 — Broker Property Management  
**Audited Date:** 2026-12-16  
**Scope:** All broker property inventory, detail, editor, media, preview, approval, analytics, and status-lifecycle routes and APIs.

---

## 1. Existing Routes Audited

| Route | Implementation File | Role & Pre-Phase 32 Findings |
|---|---|---|
| `/dashboard/broker/properties` | `src/app/dashboard/broker/properties/page.tsx` → `src/components/broker/broker-listings-workspace.tsx` | Previously used legacy `#6B1D2F` inline hex styling and a stacked card list without an enterprise desktop data table, column controls, server sort selector, active filter chips, or confirmation dialogs for destructive/visibility status mutations. |
| `/dashboard/broker/properties/new` | `src/app/dashboard/broker/properties/new/page.tsx` | Wraps Prompt 24 `PostPropertyPage` (`PropertyPostingWizard`) inside broker dashboard shell. Preserves category-specific validation, media uploader, live preview, and draft save. |
| `/dashboard/broker/properties/[id]` | `src/app/dashboard/broker/properties/[id]/page.tsx` → `src/components/broker/broker-property-cockpit.tsx` | Previously rendered flat summary blocks with raw moderation arrays and direct status buttons without confirmation modals, completeness checklist, full media gallery with lightbox, or tabbed operational views. |
| `/dashboard/broker/properties/[id]/edit` | `src/app/dashboard/broker/properties/[id]/edit/page.tsx` | Wraps Prompt 24 `EditPropertyPage` → `PropertyPostingWizard` (`src/components/posting/property-posting-wizard.tsx`) with optimistic version concurrency, unsaved-changes guard, and `MediaUploadManager`. |
| `/dashboard/broker/properties/[id]/preview` | `src/app/dashboard/broker/properties/[id]/preview/page.tsx` | Wraps `PrivatePropertyPreviewPage` (`allowDraftPreview: true`, `robots: noindex`) showing private owner/broker rendering of drafts, pending, paused, or rejected listings. |
| `/dashboard/broker/properties/[id]/analytics` | `src/app/dashboard/broker/properties/[id]/analytics/page.tsx` | Renders `OwnerPropertyAnalyticsView` displaying persisted view and engagement trends for an authorized property. |
| `/dashboard/broker/pending-approvals` | `src/app/dashboard/broker/pending-approvals/page.tsx` | Dedicated route rendering `BrokerListingsWorkspace` scoped by default to `PENDING_APPROVAL`. Upgraded to pass contextual heading, description, and `defaultStatus="PENDING_APPROVAL"`. |
| `/dashboard/broker/views` | `src/app/dashboard/broker/views/page.tsx` | Portfolio-wide property views summary linked directly from sidebar and inventory metrics. |

---

## 2. Existing API Contracts Audited

| Endpoint | Backing Service | Capabilities Verified |
|---|---|---|
| `GET /api/broker/properties` | `brokerInventory()` → `listManagedProperties()` (`src/modules/listing-payments/inventory.ts`, `src/modules/properties/posting-service.ts`) | Supports `status` (`ALL`, `DRAFT`, `PENDING_PAYMENT`, `PAYMENT_FAILED`, `PAYMENT_COMPLETED`, `PENDING_APPROVAL`, `APPROVED`, `PUBLISHED`, `REJECTED`, `CHANGES_REQUESTED`, `PAUSED`, `EXPIRED`, `SOLD`, `RENTED`, `ARCHIVED`), `eligible=true`, `q` (title & `referenceCode`), `sort` (`updated_desc`, `created_desc`, `price_asc`, `price_desc`, `views_desc`), `page` (`pageSize: 20`). Returns `items`, `totalCount`, global `statusCounts` (`prisma.property.groupBy`), `page`, `pageSize`, `totalPages`. |
| `GET /api/broker/properties/[id]` | `getBrokerPropertyDetail()` (`src/modules/broker/service.ts`) | Returns authorized `BrokerPropertyDetail` including specs, `media[]`, `moderationHistory[]`, `analytics` (`viewsTotal`, `uniqueViewsTotal`, `enquiryCount`, `favoriteCount`), `activeAssignment`, `assignmentHistory[]`, `canEdit`, `canReassign`, and privacy-masked `legalOwnerName`. |
| `PATCH /api/account/properties/[id]/status` | `transitionManagedPropertyStatus()` | Optimistic concurrency (`expectedVersion`) supporting `SUBMIT`, `RESUBMIT`, `PAUSE`, `RESUME`, `MARK_SOLD`, `MARK_RENTED`, `REOPEN_DRAFT`, `ARCHIVE`. |
| `GET/PUT /api/broker/properties/[id]/documentation` | `ListingDocumentationEditor` | Private ownership & verification document management with explicit disclosure that payment does not verify property ownership. |
| `POST /api/broker/agency/assignments` | Agency assignment service | Assigns or unassigns authorized agency members with handover note and audit trail; enforced strictly for Agency Owners/Managers (`canReassign`). |

---

## 3. Unsupported Capabilities Explicitly Confirmed Absent

The repository audit confirmed the following endpoints **do not exist** and therefore were **not fabricated**:
- Bulk property status mutation or bulk delete API
- CSV / spreadsheet property import or export endpoint
- Property duplication/clone endpoint
- Permanent hard-delete endpoint (lifecycle uses `ARCHIVE` to preserve CRM leads and payment receipts)
- Server-forwarded `category`, `city`, `priceMin`, `priceMax`, `dateFrom`, `dateTo`, or `transactionType` filters on `GET /api/broker/properties`
- Paid featured/boost/spotlight promotion packages (only ₹25/listing initial broker pack [min 5 = ₹125, 30 days] and ₹49/listing 30-day renewal exist)
- AI-computed listing quality scores or predicted approval ETAs
