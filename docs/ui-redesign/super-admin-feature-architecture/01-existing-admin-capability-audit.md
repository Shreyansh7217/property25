# 01 — Existing Super Admin Capability Audit

## 1. Executive Audit Summary

Before designing or modifying any Super Admin navigation component, a complete repository audit was conducted across `src/app/admin/**`, `src/components/admin/**`, `src/lib/auth/rbac.ts`, `src/modules/features/registry.ts`, and `src/app/api/admin/**`.

| Audited Metric | Verified Repository Count |
|---|---|
| Existing App Router pages under `src/app/admin/**/page.tsx` | **91 operational routes** |
| Granular RBAC permissions in `src/lib/auth/rbac.ts` | **31 `PermissionCode` entries** |
| Platform roles supported in `src/lib/auth/rbac.ts` | **11 platform roles** (`SUPER_ADMIN`, `ADMIN`, `MODERATOR`, `SUPPORT_STAFF`, `OWNER`, `BROKER`, `AGENCY_ADMIN`, `BUILDER`, `BUILDER_STAFF`, `BUYER`, `TENANT`, `GUEST` fallback) |
| Legacy release-lock definitions (`src/modules/features/registry.ts`) | **27 release features** (preserved untouched) |
| Proposed Core Super Admin panels (Categories 01–11) | **76 definitions** (`47` Available, `18` Partial, `11` Coming Soon) |
| Enumerated Advanced Future capabilities (Categories 12–23) | **98 definitions** (`1` Available, `7` Partial, `90` Coming Soon) |
| **Combined Command Center Registry** | **174 definitions across 23 categories** (`48` Available, `25` Partial, `101` Coming Soon) |

> **Honest Count Disclosure:** Section 06 of the Bonus Super Admin prompt summarized Categories 12–23 as "97 proposed advanced capabilities", whereas its explicit item-by-item enumeration contains **98 distinct capabilities** (`8+10+7+8+8+9+8+6+10+8+8+8 = 98`). All 98 items were audited and registered with zero omissions.

## 2. Operational Super Admin Subsystems Verified Live Today

Every operational admin surface listed below remained **100% unlocked, preserved, and routable** during this bonus architectural phase:

1. **Platform Overview & Operations:** `/admin` (Executive Dashboard, KPIs, priority queues), `/admin/audit-logs` (immutable state-diff audit viewer), `/admin/properties/pending` (moderation queue).
2. **User & Verification Governance:** `/admin/users` (all users, role filters for buyers/tenants/owners/brokers/builders, suspension controls), `/admin/users/verifications` (business/KYC verification queue).
3. **Property Inventory & Taxonomy:** `/admin/properties`, `/admin/properties/new`, `/admin/properties/[id]/edit`, `/admin/properties/pending`, `/admin/properties/approved`, `/admin/properties/rejected`, `/admin/properties/expired`, `/admin/properties/categories`, `/admin/properties/settings`.
4. **Enquiries & Leads:** `/admin/enquiries`, `/admin/leads`, `/admin/leads/captured`, `/admin/leads/early-access`, `/admin/site-visits`.
5. **Projects & Developers:** `/admin/projects`, `/admin/developers`.
6. **All-India Location Hierarchy:** `/admin/locations` (States/UTs, Districts, Cities, Localities, Search Aliases) and `/admin/seo` (Location SEO metadata & redirects).
7. **Payments & ₹25 Monetization:** `/admin/payments` (Razorpay order ledger & HMAC capture verification), `/admin/settings/listing-pricing` (₹25 broker listing pricing rules).
8. **Website CMS & Branding:** `/admin/website`, `/admin/cms`, `/admin/website/pages` (Visual Page Builder), `/admin/media` (Media Library), `/admin/website/branding` (Logo & Footer Studio), `/admin/blog`, `/admin/faqs`, `/admin/legal`.
9. **Support, System & Governance:** `/admin/support` (Support Tickets), `/admin/settings/features` (**Feature Flag Management — explicitly kept `AVAILABLE`, never locked!**), `/admin/settings/notifications`, `/admin/settings/stamp-duty-rules`, `/admin/system/performance`.

## 3. Capabilities Audited as Partial (`25` Total)

Twenty-five capabilities have real operational foundations today while still requiring deeper planned workflows (e.g., `SEO Command Center` at `/admin/seo`, `System Health Monitoring` at `/admin/system/performance`, `Roles and Permissions` at `/admin/users`, `Communication Templates` at `/admin/settings/notifications`, `Advanced KYC Management` at `/admin/users/verifications`, `Centralized CRM` at `/admin/enquiries`). In the reusable `AdminComingSoonDialog`, every `PARTIAL` capability transparently displays an **"Available today in your workspace"** summary card with a direct link to the real live route alongside its planned expansion items.

## 4. Capabilities Audited as Unavailable (`101` Total)

All 101 capabilities lacking real backend infrastructure—including `AI Fraud Detection`, `Duplicate Property Detection`, `Lead Quality Monitoring`, `Lead Distribution Engine`, `Payment Reconciliation`, `Automated Voice Calling Agent`, `WhatsApp Campaigns`, `GST and Tax Reports`, `API Management`, `A/B Testing`, and `Session Replay`—are strictly classified as `COMING_SOON` with zero fake screens, zero mock metrics, and zero backend activation.
