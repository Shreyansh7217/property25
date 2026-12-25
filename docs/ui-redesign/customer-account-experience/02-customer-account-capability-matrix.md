# 02 — Customer Account Capability Matrix (Phase 28)

## Supported vs. Unsupported Capabilities (Verified From Codebase)

| Capability | Backend Status | Route / Component | API / Data Source | Phase 28 Status |
| --- | --- | --- | --- | --- |
| Customer Account Overview | **Supported** | `/dashboard/tenant`, `RoleDashboard` → `CustomerAccountOverview` | `getOwnAccount`, `listUserSavedProperties`, `prisma.savedSearch`, `listBuyerEnquiriesAndVisits`, `prisma.notification.count` | Upgraded & verified |
| Saved Properties & Wishlist | **Supported** | `/dashboard/buyer/saved-properties` (`SavedPropertiesView`), Header `SavedPropertiesControl` | `GET/POST /api/account/saved-properties`, `DELETE /api/account/saved-properties/[propertyId]` | Upgraded (purpose/category/city filters, sort, undo, unavailable handling) |
| Unavailable Saved Properties | **Supported** | `SavedPropertiesView` | `UnavailableSavedPropertyItem` (`statusLabel`, `savedAt`) | Upgraded with warm warning styling, remove action & `Explore similar properties` (no active enquiry CTA) |
| Saved Searches & Alerts | **Supported** | `SavedSearchesManager` (embedded in Overview & Saved Properties), `SavedSearchesControl` | `GET/POST /api/account/saved-searches`, `PATCH/DELETE /api/account/saved-searches/[id]` | Upgraded with human-readable criterion chips, inline edit & alert cadence (`OFF`, `INSTANT`, `DAILY`, `WEEKLY`) |
| Browser-Local Recent Searches | **Supported (Local)** | `ContinueBrowserSearchCard`, `SavedSearchAction` | `src/lib/search/recent-searches.ts` (`localStorage`) | Integrated into Overview & Saved Properties with explicit local-device disclosure & clear control |
| Property Comparison | **Supported** | `/compare` (`CompareWorkspace`), `/localities/compare` | `GET /api/properties/compare` | Verified intact & linked from Customer Account nav, Overview, Saved Properties & Header Shortlist |
| Property Enquiry History & Site Visits | **Supported** | `/dashboard/buyer/enquiries` (`BuyerEnquiriesView`) | `GET /api/buyer/enquiries`, `PATCH /api/buyer/site-visits/[visitId]` | Upgraded with property thumbnails, status filters, customer-safe `Details` dialog & site visit cancellation |
| Notification Center | **Supported** | `/dashboard/notifications` (`NotificationCenterWorkspace`) | `GET/PATCH /api/notifications`, `PATCH /api/notifications/[id]` | Migrated to Property25 tokens, chronological date grouping (`Today`/`Yesterday`/`This week`/`Earlier`), URL safety validation & live bell sync |
| Header Notification Dropdown | **Supported** | `GlobalNotificationBell` | `GET /api/notifications/bell`, `PATCH /api/notifications*` | Migrated to Property25 tokens & real-time same-window sync via `property25:notifications-sync` |
| Account Settings Integration | **Supported** | `/dashboard/profile`, `/settings`, `/sessions`, `/settings/notifications` | Prompt 27 Account Settings suite | Seamlessly linked via unified `CustomerAccountLayout` nav & Overview footer |
| Named Property Collections / Multiple Wishlists | **Not supported** | Single `SavedProperty` model only | — | Honestly omitted; no fake folders created |
| Server-Side Recently Viewed Properties | **Not supported** | No `recentlyViewed` table or API | — | Honestly omitted; no unauthorized browsing surveillance added |
| Historical Price Drop Tracking on Saved Items | **Not supported** | No price-history table | — | Displays current real asking price only; zero fabricated price-drop badges |
| Customer-to-Advertiser Real-Time Chat | **Not supported** | Enquiries & Site Visits are the communication workflow | — | Honestly omitted; no fake chat inbox |
| AI-Personalized Recommendations / Match Scores | **Not supported** | No AI scoring backend | — | Honestly omitted; neutral `Explore properties` CTAs used |
