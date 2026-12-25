# Property25 — Operational User Guide (Super Admin, Broker & Property Owner)

> **Audience:** Property25 Super Administrators, Operations Staff, Registered Brokers/Agencies, and Individual Property Owners
> **Last Updated:** 17 December 2026
> **Scope Notice:** Covers operational features verified in the current release. Modules marked **Locked / Coming Soon** display an informational preview modal and are intentionally non-operational until enabled in future phases.

---

## 1. Super Admin Command Center (`/admin`)

### Accessing Super Admin
1. Navigate to `/login` and sign in with an authorized `SUPER_ADMIN` or `ADMIN` account (note: initial Super Admin creation uses `npm run auth:bootstrap-admin` once during initial setup, after which `ALLOW_SUPER_ADMIN_BOOTSTRAP` must be reset to `"false"`).
2. Successful sign-in opens the **Executive Dashboard** (`/admin`) displaying live platform KPIs, moderation queues, user verification alerts, and system status.
3. Use the left enterprise sidebar (`23` structured categories covering `174` registered panels: `48` live, `25` partial, `101` locked Coming Soon) or the global search bar to jump to operational workspaces.

### Daily Super Admin Operational Workflows
1. **Property Moderation & Approvals (`/admin/properties`, `/admin/properties/pending`):**
   - Review newly submitted Owner and Broker listings (photos, INR price formatting, exact-address privacy masking, location hierarchy, specifications).
   - Approve listings to publish immediately to `/properties` and trigger public marketplace cache invalidation (`PUBLIC_CACHE_TAGS.PUBLIC_PROPERTIES`), or reject/request revisions with a clear reason.
   - Manage featured flags, listing status, and reported listings (`/admin/properties/moderation`).
2. **User, Broker, Owner & Builder Management (`/admin/users`, `/admin/brokers`, `/admin/owners`, `/admin/builders`, `/admin/verifications`):**
   - Inspect user accounts, verification documents, RERA/agency details, and account statuses.
   - Approve/reject verification requests or suspend/reactivate accounts (all role/status mutations take effect immediately because `AUTHORIZATION_MODELS` bypass cross-request caching).
3. **Central CRM, Enquiries & ₹25 Campaign Leads (`/admin/crm`, `/admin/leads`, `/admin/enquiries`, `/admin/early-access`):**
   - Monitor incoming buyer/tenant enquiries, site visit requests, and ₹25 Early-Access registration leads (with recorded opt-in consent timestamps).
   - Assign leads to verified brokers/teams and track pipeline stages and conversion status.
4. **Monetization, Listing Pricing & Payments (`/admin/monetization`, `/admin/payments`, `/admin/settings/listing-pricing`):**
   - Review transaction history, Razorpay verification records, and listing pricing rules (default Self Owner `₹99 / 30 days`, Broker `₹25 / listing · min 5`).
   - Use `/admin/settings/listing-pricing` or `PROPERTY25_LISTING_PAYMENTS_PAUSED="true"` to pause new listing checkouts if required.
5. **Website CMS, Media Library, Blog, FAQs & Support (`/admin/cms`, `/admin/media`, `/admin/blog`, `/admin/faqs`, `/admin/banners`, `/admin/support`):**
   - Update homepage banners, promotional copy, editorial blog posts, FAQs, and media assets cleanly without code changes.
   - Respond to customer support tickets and listing reports via `/admin/support`.
6. **Security, Feature Flags & Audit Logs (`/admin/security`, `/admin/audit-logs`, `/admin/settings`, `/admin/features`):**
   - Review administrative `AuditLog` entries for governance accountability.
   - Manage platform feature locks via `/admin/features` (core protected modules cannot be accidentally broken; unavailable future modules remain locked).

---

## 2. Broker Business Workspace (`/dashboard/broker`)

1. **Overview & Quick Navigation (`/dashboard/broker`):** Review active listings, incoming leads, conversion metrics, and use `⌘K` command search.
2. **Lead CRM & Pipeline (`/dashboard/broker/leads`, `/dashboard/broker/pipeline`, `/dashboard/broker/follow-ups`):**
   - Filter leads by budget, location, and status; open the Lead Detail drawer for protected contact access and interaction history.
   - Move active deals across Kanban pipeline stages and schedule follow-up reminders.
3. **Property Inventory & Batch Posting (`/dashboard/broker/properties`, `/post-property`):**
   - Prepare multiple property drafts free of charge via the 9-step category-adapted wizard (Residential, Commercial, Plots/Land, PG/Co-living).
   - Submit client listings via batch checkout (`₹25/listing`, minimum `5` listings per batch, `₹49` per 30-day renewal) and track moderation approvals.
4. **Payments, Analytics & Agency Team (`/dashboard/broker/payments`, `/dashboard/broker/analytics`, `/dashboard/broker/team`):**
   - Track transaction history and conversion funnels; agency principals can invite brokers and manage team permissions.
5. **Upcoming Broker OS Modules:** Sidebar entries showing a lock badge (`18` Coming Soon + `6` partially implemented items in `BROKER_FUTURE_FEATURE_REGISTRY`) open a clean roadmap preview without exposing broken forms.

---

## 3. Property Owner Dashboard (`/dashboard/owner`)

1. **Portfolio Overview (`/dashboard/owner`):** View photography-first summaries of your active, pending, or draft properties and 30-day enquiry performance.
2. **Post & Manage Your Property (`/post-property`, `/dashboard/owner/properties`):**
   - Complete the guided 9-step wizard (draft saving included, exact flat/unit street address kept private publicly, cover photo & floor-plan upload, live card preview).
   - Self Owner plan: `₹99` per 30-day listing (`₹149` renewal, 1 active or pending property at a time), reviewed by moderation before going live.
3. **Buyer Enquiries & Site Visits (`/dashboard/owner/enquiries`, `/dashboard/owner/visits`):**
   - Respond directly to verified buyer/tenant enquiries and track scheduled property visits.
4. **Analytics & Payments (`/dashboard/owner/analytics`, `/dashboard/owner/payments`):**
   - Monitor listing views, enquiry trends, renewals, and payment receipts.
5. **Upcoming Owner Tools:** Locked items (`30` Coming Soon + `8` partial items in `OWNER_FUTURE_FEATURE_REGISTRY`) remain safely gated behind informational previews.
