# 32 — Final Property Owner Dashboard Handoff (Prompt 40 Preparation)

**Prepared For:** Super Master Prompt 40 of 50 — *Complete Property Owner Dashboard Finalization, Profile, Settings, Notifications, Verification, Global UI Polish, Cross-Module Integration & Market-Ready Production Audit*.

---

## 1. Completed Owner Modules Ready for Prompt 40 Integration

| Phase | Routes Completed & Verified | Key Components |
| --- | --- | --- |
| **Prompt 36 (Foundation)** | `/dashboard/owner` | `OwnerDashboardShell`, `OwnerOverviewView`, `OwnerListingPlanBanner`, `OwnerPropertyCard`, `owner-navigation-config.ts` |
| **Prompt 37 (Properties)** | `/dashboard/owner/properties`, `/properties/new`, `/properties/[id]`, `/properties/[id]/edit`, `/properties/[id]/preview` | `OwnerPropertiesConsole`, `OwnerPropertyDetailView`, `OwnerPropertyEditView`, `OwnerPropertyPreviewView`, `owner-property-lifecycle.ts` |
| **Prompt 38 (Enquiries & Visits)** | `/dashboard/owner/enquiries` (Enquiries + Site Visits tabs) | `OwnerEnquiriesConsole`, `owner-enquiry-helpers.ts`, `OwnerRecentEnquiriesCard` |
| **Prompt 39 (Analytics, Payments & Tools)** | `/dashboard/owner/analytics`, `/dashboard/owner/properties/[id]/analytics`, `/dashboard/owner/payments`, `/dashboard/owner/payments/[id]`, `/dashboard/owner/listing-checkout`, `/dashboard/owner/payment-success`, `/dashboard/owner/payment-failed`, `/dashboard/owner/tools` | `OwnerPerformanceWorkspace`, `OwnerPropertyAnalyticsView`, `OwnerAnalyticsChart`, `owner-analytics-helpers.ts`, `OwnerToolsHub`, `ListingPaymentHistory (workspace="owner")`, `ListingCheckout (workspace="owner")`, `ListingPaymentDetail (workspace="owner")`, `OwnerRouteSkeleton` |

---

## 2. Exact Target Surfaces Remaining for Prompt 40 Finalization

Inspecting the actual repository confirms these existing owner account routes still use earlier generic wrappers and are the primary focus of Prompt 40:

1. **`src/app/dashboard/owner/profile/page.tsx`:** Uses `OwnerProfileView` (owner display name, ownership type, preferred city, public profile toggle, public contact preference, email verification status). Needs full Prompt 40 polish, cohesive `property25-owner-shell` visual alignment, and verification status clarity.
2. **`src/app/dashboard/owner/settings/page.tsx`:** Account preferences, notification preferences, security/password links, and active sessions shortcut. Needs calm Linear/Airbnb owner settings hierarchy and real-preference verification.
3. **`src/app/dashboard/owner/notifications/page.tsx`:** Owner notification center with live `NOTIFICATION_SYNC_EVENT` badge synchronization into `OwnerDashboardShell` sidebar & header bell. Needs refined filter pills (`All`, `Unread`, `Enquiries`, `Listings`, `Payments`) and calm empty/error states.
4. **Cross-Module Owner Dashboard Consistency Audit:**
   - Verify seamless breadcrumb, active sidebar highlight, and navigation back-links across ALL 14+ `/dashboard/owner/*` routes.
   - Verify consistent `OwnerRouteSkeleton` coverage on `profile`, `settings`, and `notifications` `loading.tsx`.
   - Confirm zero regression on Broker Dashboard (Prompts 29–35 + 18 locked Broker OS features), Customer Account (Prompts 26–28), and Public Marketplace (Prompts 06–25).

---

## 3. Non-Negotiable Constraints to Preserve in Prompt 40

- **Theme & Token Guard:** Keep `.property25-theme.property25-owner-shell`, Burgundy Prime `#6B0F29`, Slate Blue `#2F4A64` (`text-slate-blue-700`, NEVER `text-secondary`), Soft Gray `#D5D9DD`, Ivory Creme `#F8F4EA`.
- **Commercial Isolation:** Preserve Self-Owner `₹99`/`₹149` pricing on `/dashboard/owner/*` and Broker `₹25`/`₹49` offer strictly on `/dashboard/broker/*`.
- **Legacy Test Compatibility:** Keep `"Last 7 Days"` & `"12 / 45"` in `OwnerPropertyAnalyticsView` (`tests/owner-dashboard-ui.test.tsx`), exact breadcrumb arrays (`tests/phase36-owner-dashboard-foundation.test.tsx`), and all 8 tests in `tests/phase33-broker-commercial-workspace.test.tsx`.
- **Pre-Existing Unrelated Test Disclosure:** `tests/broker-agency.test.ts:884` uses a hardcoded `2026-11-15` seed timestamp (>30 days before `2026-12-17`); leave untouched unless explicitly tasked with fixing broker test fixtures.
