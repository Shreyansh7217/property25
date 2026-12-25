# 21 — Property Management Handoff (Prompt 37 Blueprint) & Future Owner Feature Gap Evaluation

## 1. Handoff Inventory for Prompt 37 (Owner Property Management)

Audited directly from existing routes and components — preserved without breaking edits during Phase 36:

| Route | Existing Component(s) | Backend Service / API | Prompt 37 Scope |
| --- | --- | --- | --- |
| `/dashboard/owner/properties` | `SellerPropertiesManager (role="OWNER")` | `listManagedProperties()` | Upgrade into dedicated owner-first portfolio manager with status tabs (`All`, `Published`, `Under Review`, `Changes Requested`, `Draft`, `Paused`, `Sold / Rented`), `OwnerPropertyCard` grid/list switch, search & sort |
| `/dashboard/owner/properties/[id]` | `OwnerPropertyCockpit` | `getOwnerPropertyDetail()`, `PATCH /api/account/properties/[id]/status` | Upgrade property detail cockpit, live moderation timeline, pending revision diff viewer, and status lifecycle actions (`SUBMIT`, `RESUBMIT`, `PAUSE`, `RESUME`, `MARK_SOLD`, `MARK_RENTED`, `REOPEN_DRAFT`, `ARCHIVE`) with confirmation dialogs |
| `/dashboard/owner/properties/[id]/edit` | Redirects to `/dashboard/properties/[id]/edit` | `saveOrSubmitPropertyListing()` | Refine owner editing ergonomics & media management (cover image selection, reordering, photo readiness checks) while preserving live-listing pending-revision safety |
| `/dashboard/owner/properties/new` | Redirects to `/post-property` | 9-step Post Property wizard | Keep unified with Phase 24 public wizard and Self-Owner `₹99` draft-then-pay flow |

### Key Owner vs. Broker Property Management Differences to Preserve in Prompt 37
1. **Single Active Slot Rule:** Self-Owners hold `1` active/pending paid 30-day slot (`₹99` new / `₹149` renewal); marking a listing `SOLD`, `RENTED`, `ARCHIVED`, `REJECTED`, or `CHANGES_REQUESTED` releases the slot automatically via `releaseOwnerEntitlement()`.
2. **No Agency Assignment Columns:** Omit broker sub-agent assignment and agency scope selectors from Owner inventory views.
3. **Reusable Foundations Ready Now:** `OwnerDashboardShell`, `OwnerPropertyCard`, `PropertyStatusBadge`, `OwnerListingPlanBanner`, and `OwnerRouteSkeleton`.

---

## 2. Future Owner Feature Gap Evaluation (Section 68 — For Product Owner Approval Before Prompt 40)

None of the following features were implemented or added as fake nav items in Phase 36:

| Candidate Feature | Current Repo Status | Missing Backend / Governance Requirements | Security / Commercial Considerations |
| --- | --- | --- | --- |
| **Tenant & Rental Agreement Management** | Codebase contains gated BE-12 module (`/dashboard/owner/rentals`, `src/modules/rentals/rollout-gate.ts`), hard-locked (`false`) in production | Legal e-sign/stamp verification, encrypted document vault (`isPrivateKycDocumentUploadEnabled = false`), state tenancy compliance | High PII / DPDP compliance requirements (KYC IDs, lease contracts) |
| **Rental Income Tracking & Rent Reminders** | Hard-locked (`isLiveRentCollectionEnabled = false`, `isLateFeeAutoEnforcementEnabled = false`) | Payment settlement provider / RBI compliance, automated notification queue, tax/receipt accounting | Financial reconciliation & unauthorized late-fee liability |
| **Maintenance Requests** | Part of locked BE-12 rentals scope | Tenant portal pairing & ticket workflow rollout | Requires active tenancy linkage |
| **Property Document Vault** | Unavailable (hard-locked) | Private encrypted object storage, malware scanning, retention automation | Sensitive title deed / KYC exposure risk |
| **Property Valuation Estimator** | Unavailable | Verified locality price index dataset & valuation disclaimers | Must never claim legally binding appraisal accuracy |
| **AI Listing Description Assistance** | Unavailable | Authorized LLM provider integration, moderation guardrails, usage limits | Must prevent fabricated carpet area / RERA claims |
| **Property Brochures & Advanced Sharing** | Unavailable | Server PDF rendering pipeline & share-link telemetry | Must strip private owner phone/address unless consented |
| **Advanced Listing Insights (Impressions / Locality Benchmarks)** | Unavailable (`viewsTotal` & `uniqueViewsTotal` only exist today) | Search impression event pipeline & cohort aggregation | Avoid fabricated CTR or synthetic peer comparisons |
