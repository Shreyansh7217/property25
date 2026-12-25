# 19 — Component Source Registry & Reuse Matrix (Phase 37)

Zero new npm dependencies were introduced. Every Phase 37 interface composes Property25's existing Radix-backed shadcn/ui primitives, Lucide icons, and Prompt 24/36 production components.

| Component / Primitive | Origin / Reference | Usage in Phase 37 | License |
| --- | --- | --- | --- |
| `AlertDialog`, `Dialog`, `Sheet`, `Popover`, `Select`, `Input`, `Button`, `Badge`, `Card` | Property25 UI (`https://ui.shadcn.com/`) | Lifecycle confirmation modals, fullscreen photo lightbox, mobile filter sheet, contextual card menus, status tabs | MIT |
| `lucide-react` | `https://lucide.dev/` | Consistent iconography across inventory, cockpit, approval stages, and media previews | ISC |
| `PropertyPostingWizard`, `DynamicPropertyFieldsStep`, `PropertyMediaUploader`, `PropertyListingPreview`, `ListingCompletenessIndicator` | Prompt 24 (`src/components/posting/*`) | Reused for owner creation, editing, media upload, and live preview | Internal |
| `PropertyDetailView`, `PropertyStatusBadge` | Prompt 16 / Prompt 08 | Reused for private owner preview and semantic status badges | Internal |
| `OwnerDashboardShell`, `OwnerPropertyCard`, `OwnerRouteSkeleton` | Prompt 36 (`src/components/owner/*`) | Extended cleanly for inventory, cockpit, edit, and preview routes | Internal |
| `OwnerPropertiesWorkspace`, `owner-property-lifecycle.ts`, upgraded `OwnerPropertyCockpit` | New / Upgraded in Phase 37 | Photography-first owner property management foundation | Internal |
