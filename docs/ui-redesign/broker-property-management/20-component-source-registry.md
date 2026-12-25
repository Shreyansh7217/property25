# 20 — Component Source Registry

**New npm Dependencies Added in Phase 32:** `0` (zero). All components reuse Property25's existing MIT-licensed Radix UI primitives, `lucide-react`, Tailwind CSS 3.4 tokens, and Phase 29 broker shell primitives.

| Component / Pattern | Production File | Adopted Source Reference URL | License |
|---|---|---|---|
| Data Table & Column Toggle Pattern | `src/components/broker/broker-listings-workspace.tsx` | https://ui.shadcn.com/docs/components/data-table | MIT |
| Radix Popover (Columns Menu) | `src/components/ui/popover.tsx` | https://www.radix-ui.com/primitives/docs/components/popover | MIT |
| Radix Dropdown Menu (Row Actions) | `src/components/ui/dropdown-menu.tsx` | https://www.radix-ui.com/primitives/docs/components/dropdown-menu | MIT |
| Radix Alert Dialog (Status Confirm) | `src/components/ui/alert-dialog.tsx` | https://www.radix-ui.com/primitives/docs/components/alert-dialog | MIT |
| Radix Dialog (Media Lightbox) | `src/components/ui/dialog.tsx` | https://www.radix-ui.com/primitives/docs/components/dialog | MIT |
| Radix Sheet (Mobile Filter Drawer) | `src/components/ui/sheet.tsx` | https://ui.shadcn.com/docs/components/sheet | MIT |
| Shared Property Primitives & Skeletons | `src/components/broker/broker-property-primitives.tsx` | Custom Property25 architecture extending `src/components/broker/broker-dashboard-primitives.tsx` | Internal |
| Property Cockpit Workspace | `src/components/broker/broker-property-cockpit.tsx` | Custom Property25 architecture | Internal |
| Route Loading Boundaries | `src/app/dashboard/broker/properties/loading.tsx`, `src/app/dashboard/broker/properties/[id]/loading.tsx` | Next.js 15 App Router `loading.tsx` convention | MIT |
| Listing Editor & Media Uploader | `src/components/posting/property-posting-wizard.tsx` | Preserved Prompt 24 production implementation | Internal |
