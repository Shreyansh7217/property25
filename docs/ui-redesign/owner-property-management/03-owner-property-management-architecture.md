# 03 — Owner Property Management Architecture

Phase 37 unifies every owner property route seamlessly inside the warm Ivory Creme (`#F8F4EA`) `OwnerDashboardShell` established in Prompt 36.

## 1. End-to-End Owner Property Loop

| Route | Component | Shell Behavior |
| --- | --- | --- |
| `/dashboard/owner/properties` | `OwnerPropertiesWorkspace` | Persistent `OwnerDashboardShell` — photography-first grid, optional compact list, status tabs, search/filter/sort, AlertDialog lifecycle actions |
| `/dashboard/owner/properties/[id]` | `OwnerPropertyCockpit` | Persistent `OwnerDashboardShell` — hero summary, 4-step approval progress strip, moderation feedback / pending revision diff, category-safe specs, separated Photos/Floor Plans + Lightbox, timeline |
| `/dashboard/owner/properties/[id]/edit` | `OwnerPropertyEditPage` → `PropertyPostingWizard` | Persistent `OwnerDashboardShell` (no longer redirects out to legacy `/dashboard/properties/[id]/edit`) |
| `/dashboard/owner/properties/[id]/preview` | `OwnerPropertyPreviewPage` → `PropertyDetailView` | Persistent `OwnerDashboardShell` — private draft/live preview banner (`Lock` badge) + `Continue Editing` / `Open Public URL` |
| `/dashboard/owner/properties/new` | Redirect → `/post-property` | Reuses Prompt 24 guided 9-step creation wizard |

## 2. Shared vs. Owner-Specific Separation
- **Shared Production Reuse:** `PropertyPostingWizard`, `DynamicPropertyFieldsStep`, `PropertyMediaUploader`, `PropertyListingPreview`, `ListingCompletenessIndicator`, `PropertyDetailView`, `PropertyStatusBadge`.
- **Owner-Specific Modules:** `OwnerPropertiesWorkspace`, `OwnerPropertyCard`, `OwnerPropertyCockpit`, `owner-property-lifecycle.ts`, `OwnerRouteSkeleton` — zero broker CRM imports, zero agency assignment columns, zero broker `₹25` batch logic.
