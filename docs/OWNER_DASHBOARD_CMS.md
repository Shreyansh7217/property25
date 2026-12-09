# Owner Dashboard CMS Architecture

## Page Record & Schema
- CMS Page Slug: `owner-dashboard` (seeded idempotently in `prisma/seed.ts` as `PUBLISHED`)
- Section Types: `OWNER_DASHBOARD_CONFIG` (`CmsSectionType`) + `FAQ`
- Zod Schema: `src/validations/cms.ts` (`OWNER_DASHBOARD_CONFIG`), defaults in `src/validations/owner-dashboard.ts` (`DEFAULT_OWNER_DASHBOARD_CMS_CONFIG`)
- Runtime Loader: `getPublishedOwnerDashboardCmsConfig()` in `src/modules/cms/service.ts`

## Configurable Elements
Administrators edit Owner Dashboard CMS via either `/admin/website/owner-dashboard` or the **Owner Dashboard** tab inside `/admin/cms`:
- Welcome eyebrow, heading, and subtitle
- Empty-inventory onboarding heading, copy, and CTA label
- Module visibility toggles (`showAnalyticsCards`, `showPerformanceWidget`, `showEnquiryPreview`, `showPendingActions`)
- Analytics disclaimer & Enquiry Prompt 13 notice
- Quick action cards, owner best-practice tips, and Owner FAQ accordion items
- Draft / Preview / Publish workflow, revision history restore, and automatic Next.js `revalidatePath("/dashboard/owner")` invalidation
