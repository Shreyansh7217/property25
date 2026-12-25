# 01 — Existing Project & Developer Data Audit

## Live Database Inventory (Verified 2026-12-15 via Prisma)
| Model / Entity | Verified Live Count | Notes |
|---|---:|---|
| `Project` (total) | 0 | Schema & admin/builder services active; zero published projects seeded yet |
| `Project` (`ACTIVE` / `UPCOMING`) | 0 | Public queries enforce `status IN ("ACTIVE","UPCOMING")`, `deletedAt: null`, verified org |
| `Organization` (total) | 0 | Supports `BUILDER_DEVELOPER` type with verification workflow |
| `Organization` (`BUILDER_DEVELOPER`, `VERIFIED`) | 0 | Zero verified developer orgs published yet |
| `ProjectMediaItem` | 0 | Supports elevations, site photos, floor plans, videos, brochures |
| `Unit` (configurations) | 0 | Supports BHK config, carpet/built-up/super-built-up area, facing, floor, availability |

## Public Data Integrity Rules Preserved
- **Zero Fabrication Guarantee:** Production routes never invent projects, developer profiles, RERA numbers, floor plans, brochures, ratings, or completion percentages.
- **Database Schema & API Preservation:** `prisma/schema.prisma`, `src/modules/projects/service.ts`, `src/modules/discovery/service.ts`, `/api/projects`, `/api/projects/[slug]`, `/api/developers`, `/api/developers/[slug]`, and `POST /api/enquiries` remain 100% intact.
- **Public Visibility Guard:** `buildPublicActiveProjectWhere()` strictly filters to `status IN ["ACTIVE", "UPCOMING"]`, `deletedAt: null`, and `organization.status === "VERIFIED"`.

## Baseline Visual & Functional Deficiencies Identified
1. Legacy `text-primary` on normal form controls, labels, BHK toggles, and headings rendered bright Burgundy (`#6B0F29`) across inputs and drawer controls instead of Deep Slate (`#1E2936`).
2. Native unstyled `<select>` elements displayed browser-native dropdown arrows inside pill-like rounded inputs.
3. Mobile filter drawer, gallery lightbox, video walkthrough modal, floor plan viewers, and mobile enquiry sheet used raw `<div role="dialog">` elements without `@radix-ui/react-dialog` focus trapping or focus restoration.
4. Zero-inventory `/projects` and `/developers` states displayed `"match your filters"` even when zero filters were active.
5. Project details page lacked inline Home Loan EMI estimation, a canonical Share button, duplicate `PropertyStatusBadge` deduplication, and Prompt 19 enquiry UX (inline field validation, synchronous duplicate-submit lock, IST quick visit slots, and auto-hiding mobile sticky bar).
