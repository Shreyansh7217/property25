# 01 — Existing Owner Property Capability Audit

Audited directly from `src/app/dashboard/owner/properties/*`, `src/app/dashboard/properties/*`, `src/app/api/account/properties/*`, `src/components/posting/*`, and `src/modules/properties/posting-service.ts`.

## 1. Route & Capability Matrix

| Capability / Route | Authoritative Implementation | Classification | Notes |
| --- | --- | :---: | --- |
| Owner Property Inventory (`/dashboard/owner/properties`) | `OwnerPropertiesWorkspace` + `listManagedProperties()` + `GET /api/account/properties` | **Operational** | Upgraded in Phase 37 to photography-first grid + optional compact list |
| Property Details & Lifecycle Cockpit (`/dashboard/owner/properties/[id]`) | `OwnerPropertyCockpit` + `getOwnerPropertyDetail()` + `PATCH /api/account/properties/[id]/status` | **Operational** | Upgraded with approval progression strip, lightbox & AlertDialog confirmations |
| Owner-Scoped Property Editor (`/dashboard/owner/properties/[id]/edit`) | `PropertyPostingWizard` + `getEditablePropertyDraft()` + `POST /api/account/properties` | **Operational** | Upgraded in Phase 37 to render directly inside `OwnerDashboardShell` |
| Owner-Scoped Private Preview (`/dashboard/owner/properties/[id]/preview`) | `PropertyDetailView (isDraftPreview)` + `getPublicPropertyDetailBySlug({ allowDraftPreview: true })` | **Operational** | Added in Phase 37 inside `OwnerDashboardShell` |
| Property Creation (`/post-property`, `/dashboard/owner/properties/new`) | 9-step `PropertyPostingWizard` (`Phase 24`) | **Operational** | Reused cleanly without duplicate creation workflow |
| Media Upload, Cover Selection, Reordering & Preview | `PropertyMediaUploader` + `POST /api/media/upload` (XHR progress) | **Operational** | Enhanced with fullscreen preview lightbox & `object-contain` floor plans |
| Self-Owner 30-Day Listing Plan (`₹99` new / `₹149` renewal) | `ownerEntitlementState()`, `assertOwnerSubmission()`, `releaseOwnerEntitlement()` | **Operational** | Strictly separated from Broker `₹25` batch packs |
| Optimistic Concurrency (`expectedVersion`) | `PropertyConflictError (409)` in `executeOwnerPropertyStatusAction()` | **Operational** | Surfaced with one-click `Refresh Latest Version` recovery |
| Permanent Hard Delete (`DELETE`) | Not exposed for owner records (`ARCHIVE` preserves enquiry & audit history) | **Unavailable / Intentionally Archived** | Archiving hides public visibility & releases owner slot without destroying history |
| Property Duplication | Not implemented on backend | **Unavailable** | Omitted from contextual menus (zero fake actions) |
| Autosave to Server | Manual `Save Draft` + `isDirty` / `beforeunload` warning | **Manual Save Only** | No fake autosave badge rendered |
| Property Document Vault, Tenant/Rent Collection, AI Descriptions, PDF Brochures | Locked or unbuilt (`isRentalManagementModuleEnabled = false`, `isPrivateKycDocumentUploadEnabled = false`) | **Restricted / Unavailable** | Evaluated in Section 96 handoff (`27-owner-enquiry-management-handoff.md`) |
