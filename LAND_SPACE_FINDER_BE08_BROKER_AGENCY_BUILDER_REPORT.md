# LAND SPACE FINDER — BE-08 OF 14 IMPLEMENTATION & VERIFICATION REPORT

**Milestone**: BE-08 OF 14 — Enterprise Broker, Real Estate Agency & Builder Ecosystem, Multi-Agent CRM, Role-Based Team Management, Property Inventory, Lead Assignment, Sales Pipelines, Follow-Ups, Site Visits, Builder Projects, Towers, Unit Configurations, Audit Logging, MongoDB Integration, Feature-Gated Implementation & End-to-End Testing  
**Official Brand**: Land Space Finder  
**Date**: 2026-11-26  
**Active Launch Mode**: `PUBLIC_LAUNCH_MODE=true` (Two-Surface Public Website + Super Admin — **100% Preserved**)  
**Feature-Lock Delta**: **ZERO** (`git diff --stat src/modules/features/` = 0 bytes changed; MongoDB `platform_feature_flags` byte-for-byte identical BEFORE & AFTER)

---

## Status Classification Key

Every module and subsystem in this report is classified using strict factual status tags:
- **`ALREADY COMPLETE`**: Present, wired to MongoDB Atlas, and verified prior to BE-08.
- **`REUSED`**: Existing domain models, services, validation schemas, auth/RBAC, or UI components reused directly without rebuilding.
- **`IMPLEMENTED DURING BE-08`**: Newly built or hardened during BE-08.
- **`TESTED IN ISOLATION`**: Executed and verified under isolated test-only configuration (`PUBLIC_LAUNCH_MODE=false` or Vitest test store) without altering production flags.
- **`INTENTIONALLY LOCKED`**: Gated behind feature flags and `PUBLIC_LAUNCH_MODE=true` in the active launch release (returns HTTP `404` for pages / `401` or `403` for APIs).
- **`BLOCKED BY DEPENDENCY` / `REQUIRES APPROVED DATA` / `REQUIRES EXTERNAL CONFIGURATION`**: Explicit operational prerequisites before future controlled activation.
- **`PRODUCTION-READY`**: Code, security boundaries, build, and automated tests verified ready for controlled rollout once external credentials and Super Admin feature activation are performed.

---

## 1. Existing Repository Audit

Full codebase audit conducted prior to any edits confirmed:
- **Broker & Agency Foundation**: Highly mature (`ALREADY COMPLETE` / `REUSED` with targeted security & feature-gate gaps fixed in BE-08). Included 16 App Router dashboard routes under `src/app/dashboard/broker/**`, 17 API routes under `src/app/api/broker/**`, 3 Admin Agency API routes under `src/app/api/admin/agencies/**`, 12 UI components under `src/components/broker/**`, plus `src/modules/agency/service.ts`, `src/modules/broker/service.ts`, `src/modules/broker/admin-service.ts`, and `src/modules/crm/lead-crm-service.ts`.
- **BE-04 Project Engine Dependency**: **`ALREADY COMPLETE`** and **`REUSED`**. Verified live Mongoose models (`ProjectModel`, `TowerModel`, `UnitModel`, `ProjectPhaseModel`, `UnitConfigurationModel`, `ProjectMediaItemModel`, `ProjectConstructionUpdateModel`) and pure domain validation (`src/lib/projects/domain-validation.ts`).
- **Builder Portal Foundation**: **`PARTIAL` / `MISSING`** prior to BE-08 — only 2 pages existed (`src/app/dashboard/builder/page.tsx` rendering generic `<RoleDashboard>` and `src/app/dashboard/builder/properties/page.tsx` lacking a feature-lock check and containing stale `"PostgreSQL"` / `"Phase 2"` copy), **zero** files under `src/modules/builder/`, **zero** routes under `src/app/api/builder/`, and **zero** components under `src/components/builder/`.
- **Critical Gaps Identified & Closed During BE-08**:
  1. 15 of 16 Broker sub-pages and `src/app/dashboard/builder/properties/page.tsx` lacked page/layout-level `isFeatureEnabledServer(...) -> notFound()` and `robots: { index: false, follow: false }`.
  2. `src/modules/agency/service.ts` had duplicate `assertFeatureEnabledServer` calls, omitted feature gates on `listIncomingInvitationsForActor` / `acceptAgencyInvitation`, lacked `organization.type === "BROKER_AGENCY"` enforcement on invitation acceptance, and did not unassign/transfer `lead.assignedAgentId` when suspending/revoking a member.
  3. `src/modules/crm/lead-crm-service.ts` allowed a removed agent with a stale `lead.assignedAgentId` to bypass agency tenancy boundary, lacked Broker-initiated site visit creation, lacked bulk lead assignment, lacked a configurable lead distribution rule engine, and lacked `AuditLog` entries on follow-up mutations.
  4. `src/modules/broker/service.ts` exposed `row.owner.fullName` to assigned non-owner agents, did not verify `bp.verifiedAt !== null` on public broker profiles, and omitted live `openFollowUps`, `scheduledSiteVisits`, and `activePipelineLeads` KPIs on overview.
  5. Complete Builder service layer, 18 Builder API routes, and 7-route Builder Portal UI were missing and implemented cleanly reusing BE-04.

---

## 2. Existing Broker Dashboard Status

| Subsystem | Pre-BE-08 Status | Post-BE-08 Status |
| :--- | :--- | :--- |
| Broker Overview (`/dashboard/broker`) | `ALREADY COMPLETE` | `REUSED` + `IMPLEMENTED DURING BE-08` (live follow-up/visit KPIs) + `INTENTIONALLY LOCKED` |
| Brokerage Property Inventory (`/dashboard/broker/properties/**`) | `ALREADY COMPLETE` | `REUSED` + `IMPLEMENTED DURING BE-08` (owner privacy + org-member check + layout lock) + `INTENTIONALLY LOCKED` |
| Leads & CRM Pipeline (`/dashboard/broker/leads/**`) | `IMPLEMENTED BUT PARTIAL` | `REUSED` + `IMPLEMENTED DURING BE-08` (org isolation, `advanced_crm_modules` lock, site visit scheduling, bulk assign) + `INTENTIONALLY LOCKED` |
| Agency Profile, Team, Invitations, Assignments (`/dashboard/broker/agency/**`) | `ALREADY COMPLETE` | `REUSED` + `IMPLEMENTED DURING BE-08` (member transfer + org-type guard + layout lock) + `INTENTIONALLY LOCKED` |
| Broker Analytics, Profile, Settings, Notifications | `ALREADY COMPLETE` | `REUSED` + `IMPLEMENTED DURING BE-08` (`layout.tsx` feature lock + `noindex`) + `INTENTIONALLY LOCKED` |

---

## 3. Existing Agency System Status

- **Model**: Reuses `Organization` (`type: "BROKER_AGENCY"`), `OrganizationMembership`, `OrganizationInvitation`, `PropertyAssignment`, `EnquiryAssignment`.
- **Live Seeded Record**: `Malhotra Prime Realty LLP` (`id: cmwlo9q1l002lscpvmfycz23f`, `status: VERIFIED`, RERA `A51900024810`, 2 active members: Vikram Malhotra `OWNER`, Rohan Kapoor `AGENT`).
- **Classification**: `ALREADY COMPLETE`, `REUSED`, `IMPLEMENTED DURING BE-08` (hardening & lead transfer), `TESTED IN ISOLATION`, `INTENTIONALLY LOCKED`.

---

## 4. Existing Builder Dashboard Status

- **Pre-BE-08**: Only 2 placeholder/partial pages (`/dashboard/builder`, `/dashboard/builder/properties`); zero Builder APIs; zero Builder service module; zero Builder sidebar navigation.
- **Post-BE-08**: Complete feature-gated Builder Portal (`src/modules/builder/service.ts`, 18 `/api/builder/**` endpoints, 6 UI consoles under `src/components/builder/**`, 7 App Router pages + `layout.tsx` under `src/app/dashboard/builder/**`, and integrated `builderNav` in `DashboardFrame`).
- **Classification**: `IMPLEMENTED DURING BE-08`, `REUSED` (BE-04 Project Engine), `TESTED IN ISOLATION`, `INTENTIONALLY LOCKED`, `PRODUCTION-READY` (code).

---

## 5. Actual Database Collections

Verified via read-only MongoDB Atlas inspection (`landspacefinder`) — **0 schema resets, 0 deleted documents, BEFORE = AFTER**:

| Collection | BEFORE Count | AFTER Count | Indexes Verified | Role in BE-08 |
| :--- | :---: | :---: | :---: | :--- |
| `users` | 8 | 8 | Yes | Multi-role accounts (`broker@bhumisetu.in`, `agent@bhumisetu.in`, `builder@bhumisetu.in`, `pending.broker@bhumisetu.in`) |
| `role_assignments` | 17 | 17 | 5 (`userId+role` unique) | Platform RBAC role bindings (0 orphans) |
| `organizations` | 2 | 2 | 6 (`slug`, `publicIdentifier`, `type+status+deletedAt`) | `Malhotra Prime Realty LLP` (`BROKER_AGENCY`) & `Singhania Skyline Developers` (`BUILDER_DEVELOPER`) |
| `organization_memberships` | 3 | 3 | 5 (`userId+organizationId` unique) | Multi-tenant user-to-org roles |
| `organization_invitations` | 1 | 1 | Yes | Expiring SHA-256 hashed invitation links |
| `broker_profiles` | 3 | 3 | 4 (`userId`, `publicIdentifier` unique) | Verified & pending broker profiles |
| `builder_profiles` | 1 | 1 | 3 (`userId` unique) | `Singhania Skyline Developers` corporate profile |
| `projects` | 1 | 1 | 7 (`slug` unique, `organizationId`, `2dsphere`) | `Singhania Horizon Greens` (`organizationId: cmwloacwv002tscr2n1g6lfxz`) |
| `project_phases` | 0 | 0 | 5 (`projectId+deletedAt+displayOrder`, `projectId+phaseName` partial unique) | BE-04 reused phase records |
| `towers` | 0 | 0 | Yes | BE-04 reused vertical tower records |
| `project_unit_configurations` | 0 | 0 | 5 (`projectId+deletedAt+displayOrder`, `projectId+towerId`, `projectId+phaseId`) | BE-04 reused BHK/plot/commercial configurations |
| `units` | 0 | 0 | Yes | Tracked individual unit availability |
| `project_media_items` | 0 | 0 | 4 (`projectId+mediaKind+visibility+displayOrder`, `configurationId`) | Floor plans, brochures, gallery, RERA docs |
| `project_construction_updates` | 0 | 0 | 3 (`projectId+publicationStatus+observationDate`) | Draft/approved site progress logs |
| `properties` | 8 | 8 | 19 (`organizationId`, `status+deletedAt+...`, `2dsphere`) | Shared Property Engine inventory |
| `property_assignments` | 2 | 2 | Yes | Agency-to-agent listing assignments |
| `enquiries` | 5 | 5 | Yes | Inbound property/project enquiries |
| `enquiry_assignments` | 1 | 1 | Yes | Agent lead routing records |
| `leads` | 5 | 5 | Yes | Single canonical CRM lead pipeline (no duplicate CRM collection) |
| `lead_notes` | 1 | 1 | Yes | Private internal brokerage notes |
| `lead_activities` | 4 | 4 | Yes | Immutable lead activity timeline |
| `lead_follow_ups` | 1 | 1 | 5 (`assignedToUserId+status+dueAt`, `leadId+dueAt`, `status+dueAt+reminderSentAt`) | IST/UTC scheduled follow-ups |
| `site_visits` | 2 | 2 | 7 (`assignedAgentId+scheduledAt`, `leadId+scheduledAt`, `propertyId+status`) | Property/project visit requests & confirmations |
| `audit_logs` | 234 | 234 | 6 (`entityType+entityId`, `actorId+createdAt`, `organizationId+createdAt`) | Immutable tenant-scoped audit trail |
| `platform_feature_flags` | 2 | 2 | Yes | **Byte-for-byte unchanged BEFORE & AFTER** |

---

## 6. Components and APIs Reused

- **Auth, Sessions & CSRF**: `src/lib/auth/session.ts`, `src/lib/auth/rbac.ts`, `src/lib/auth/csrf.ts` (`assertSameOrigin`), `src/lib/auth/http.ts` (`readJsonBody`), `src/lib/auth/crypto.ts` (`hashOpaqueToken`).
- **Feature Governance**: `src/modules/features/registry.ts` (untouched), `src/modules/features/service.ts` (`isFeatureEnabledServer`, `assertFeatureEnabledServer`).
- **BE-04 Project Engine**: `src/models/Property.ts`, `src/models/ProjectEngine.ts`, `src/lib/projects/domain-validation.ts` (`PROJECT_TYPES`, `POSSESSION_STATUSES`, `PRICING_MODES`, `projectPhaseCreateSchema`, `projectTowerCreateSchema`, `unitConfigurationCreateSchema`, `projectUnitCreateSchema`, `projectMediaCreateSchema`, `constructionUpdateCreateSchema`, `projectReraRecordSchema`, `validateProjectForPublication`, `projectTypeSupportsTowers`).
- **Existing Broker & Agency Portal**: All 16 routes in `src/app/dashboard/broker/**`, all 17 routes in `src/app/api/broker/**`, all 12 components in `src/components/broker/**`, `SellerPropertiesManager`, `DashboardFrame`, and `src/modules/properties/posting-service.ts`.
- **Notifications & Outbox**: `src/modules/notifications/service.ts`, `src/modules/notifications/scheduler.ts`, `src/modules/notifications/providers.ts`, `src/modules/crm/notifications-outbox.ts`.

---

## 7. Files Modified & Created

### New Files Created (36 files)
- **Lead Distribution Engine**:
  - `src/lib/crm/lead-distribution.ts`
- **Builder Validation & Domain Service**:
  - `src/validations/builder-dashboard.ts`
  - `src/modules/builder/service.ts`
- **New Broker CRM API Routes**:
  - `src/app/api/broker/leads/[id]/site-visits/route.ts`
  - `src/app/api/broker/leads/bulk-assign/route.ts`
- **New Dedicated Builder API Routes (18 routes)**:
  - `src/app/api/builder/overview/route.ts`
  - `src/app/api/builder/profile/route.ts`
  - `src/app/api/builder/projects/route.ts`
  - `src/app/api/builder/projects/[id]/route.ts`
  - `src/app/api/builder/projects/[id]/submit-review/route.ts`
  - `src/app/api/builder/projects/[id]/phases/route.ts`
  - `src/app/api/builder/projects/[id]/towers/route.ts`
  - `src/app/api/builder/projects/[id]/configurations/route.ts`
  - `src/app/api/builder/projects/[id]/units/route.ts`
  - `src/app/api/builder/projects/[id]/media/route.ts`
  - `src/app/api/builder/projects/[id]/rera/route.ts`
  - `src/app/api/builder/projects/[id]/construction-updates/route.ts`
  - `src/app/api/builder/leads/route.ts`
  - `src/app/api/builder/team/route.ts`
  - `src/app/api/builder/team/invitations/route.ts`
  - `src/app/api/builder/team/invitations/[invitationId]/route.ts`
  - `src/app/api/builder/team/invitations/accept/route.ts`
  - `src/app/api/builder/team/members/[memberId]/route.ts`
- **Portal Feature-Lock Layouts & Builder Pages**:
  - `src/app/dashboard/broker/layout.tsx`
  - `src/app/dashboard/builder/layout.tsx`
  - `src/app/dashboard/builder/projects/page.tsx`
  - `src/app/dashboard/builder/projects/[id]/page.tsx`
  - `src/app/dashboard/builder/leads/page.tsx`
  - `src/app/dashboard/builder/team/page.tsx`
  - `src/app/dashboard/builder/profile/page.tsx`
- **Builder Portal UI Components**:
  - `src/components/builder/builder-overview-view.tsx`
  - `src/components/builder/builder-projects-console.tsx`
  - `src/components/builder/builder-project-workspace.tsx`
  - `src/components/builder/builder-leads-console.tsx`
  - `src/components/builder/builder-team-console.tsx`
  - `src/components/builder/builder-profile-console.tsx`
- **Automated Test Suites**:
  - `tests/be08-broker-agency-builder-unit.test.ts`
  - `tests/be08-api-integration-and-locks.test.ts`
  - `e2e/broker-agency-builder-and-locks.spec.ts`

### Existing Files Hardened / Updated (12 files)
- `src/modules/agency/service.ts`
- `src/modules/broker/service.ts`
- `src/modules/crm/lead-crm-service.ts`
- `src/validations/broker-dashboard.ts`
- `src/validations/crm.ts`
- `src/types/broker-dashboard.ts`
- `src/app/dashboard/layout.tsx`
- `src/components/dashboard/dashboard-frame.tsx`
- `src/components/broker/broker-overview-view.tsx`
- `src/components/broker/broker-lead-detail-workspace.tsx`
- `src/app/dashboard/broker/leads/page.tsx`
- `src/app/dashboard/broker/leads/[id]/page.tsx`
- `src/app/dashboard/builder/page.tsx`
- `src/app/dashboard/builder/properties/page.tsx`

---

## 8. Broker Profile Management

- **Status**: `REUSED` + `IMPLEMENTED DURING BE-08` + `INTENTIONALLY LOCKED`.
- Supports independent brokers (`mode: "INDEPENDENT"`) and agency-affiliated brokers (`mode: "AGENCY"`).
- Editing compliance fields (`agencyName`, `businessEmail`, `businessPhone`, `city`, `reraRegistrationNo`) automatically revokes `BROKER` role verification and triggers re-review (`NOT_SUBMITTED`).
- **BE-08 Hardening**: `getPublicBrokerProfile` now checks `bp.verifiedAt !== null` in addition to `roles.includes("BROKER")` so unverified brokers never expose a verified badge or unverified RERA registration number.

---

## 9. Agency Organization Management

- **Status**: `REUSED` + `IMPLEMENTED DURING BE-08` + `INTENTIONALLY LOCKED`.
- Reuses `Organization` (`type: "BROKER_AGENCY"`) with optimistic concurrency (`expectedVersion`), compliance re-verification trigger on legal/RERA/GSTIN edits, and suspended-organization mutation lockouts.
- Independent brokers remain fully supported without mandatory agency creation.

---

## 10. Membership and Team Roles

- **Status**: `REUSED` + `IMPLEMENTED DURING BE-08` + `INTENTIONALLY LOCKED`.
- Roles: `OWNER` (Agency Owner), `ADMIN` (Agency Admin), `MANAGER` (Agency Manager), `AGENT` (Real Estate Agent), `STAFF` (Read-Only Viewer).
- **BE-08 Enhancements**:
  - `listIncomingInvitationsForActor` & `acceptAgencyInvitation` now enforce `assertFeatureEnabledServer("broker_agency_dashboard")` and strictly check `organization.type === "BROKER_AGENCY"`.
  - `updateAgencyMember` now supports optional `transferToUserId` when suspending or revoking a member: validates target holds an active non-viewer membership inside the exact same agency, transfers active `propertyAssignment`, `enquiryAssignment`, and `lead.assignedAgentId` (or unassigns cleanly to `null`), and logs `revokedAssignments` + `transferredToUserId` to `AuditLog`.
  - Self-promotion, Manager-to-Admin escalation, and Principal Owner demotion remain rejected with `403 FORBIDDEN`.

---

## 11. Organization Data Isolation

- **Status**: `IMPLEMENTED DURING BE-08` + `TESTED IN ISOLATION`.
- **Agency Isolation**:
  - `requireLeadAccess` and `resolveBrokerScopeWhere` enforce that any lead with `lead.organizationId` requires active membership in that exact organization (`isSameOrg`) — even if a stale `assignedAgentId` remained after removal/transfer.
  - `getBrokerPropertyDetail` enforces `(!row.organizationId || isOrgMember)` on `isAssignedToCaller`.
  - `bulkAssignBrokerLeads` verifies every requested lead ID belongs to the caller's agency before updating any record.
- **Builder Isolation**:
  - `requireOrgScopedProject` enforces `String(project.organizationId) === organization.id` across every read and mutation (`GET`, `PATCH`, `submit-review`, phases, towers, configurations, units, media, RERA, construction updates).
  - `createBuilderProjectDraft` uses a `.strict()` schema without `organizationId` — rejecting forged org IDs and always binding to the server-verified developer organization.
  - `listBuilderProjectLeads` rejects filtering by any `projectId` outside the caller's developer organization with `403 FORBIDDEN`.

---

## 12. Lead CRM Integration

- **Status**: `REUSED` + `IMPLEMENTED DURING BE-08` + `INTENTIONALLY LOCKED`.
- Reuses canonical `enquiries` and `leads` collections without creating duplicate CRM tables or mutating original enquiry records.
- Both `/dashboard/broker/leads` and `/dashboard/broker/leads/[id]` now enforce `isFeatureEnabledServer("advanced_crm_modules")` on top of the `broker_agency_dashboard` layout lock.

---

## 13. Lead Assignment

- **Status**: `REUSED` + `IMPLEMENTED DURING BE-08` + `TESTED IN ISOLATION`.
- Single lead assign/reassign/unassign (`PATCH /api/broker/leads/[id]` with `action: "ASSIGN"`), bulk lead assign/unassign (`POST /api/broker/leads/bulk-assign`), and pure deterministic lead distribution planner (`src/lib/crm/lead-distribution.ts` supporting `MANUAL`, `ROUND_ROBIN`, `WORKLOAD_BALANCED`, `CITY_SPECIALIST`).
- Automatic distribution defaults to **`autoDistributionEnabled: false`** and **`strategy: "MANUAL"`**; existing manual assignments are preserved by default.

---

## 14. Lead Pipeline

- **Status**: `ALREADY COMPLETE` + `REUSED` + `TESTED IN ISOLATION`.
- Canonical stages (`NEW`, `CONTACTED`, `QUALIFIED`, `INTERESTED`, `SITE_VISIT_SCHEDULED`, `SITE_VISIT_COMPLETED`, `NEGOTIATION`, `CLOSED_WON`, `CLOSED_LOST`, `NOT_INTERESTED`, `SPAM`) enforced via `ALLOWED_LEAD_STATUS_TRANSITIONS`, optimistic version checks (`expectedVersion`), mandatory close reasons for `CLOSED_LOST` / `NOT_INTERESTED` / `SPAM`, and buyer-safe status label mapping (`BUYER_SAFE_STATUS_LABELS`).

---

## 15. Activity Timeline

- **Status**: `ALREADY COMPLETE` + `REUSED`.
- Records `LeadActivity` entries on status change, priority change, manual qualification update, assignment/reassignment/unassignment (including bulk), internal note add/edit (`isBuyerVisible: false`), follow-up schedule/complete/reschedule/cancel, and site visit schedule/confirm/reschedule/complete/decline/no-show. Internal notes are never exposed publicly or to buyers.

---

## 16. Follow-Ups

- **Status**: `REUSED` + `IMPLEMENTED DURING BE-08` + `TESTED IN ISOLATION`.
- Supports create, complete, reschedule, and cancel with UTC persistence formatted in `Asia/Kolkata` (IST).
- **BE-08 Enhancement**: Added `AuditLog` persistence (`crm.followup.create`, `crm.followup.complete`, `crm.followup.reschedule`, `crm.followup.cancel`) and verified integration with idempotent `ScheduledReminder` cancellation on completion/cancellation. Automatic reminder dispatch remains inactive in testing and guarded against historic backlogs (`OUTBOX_MAX_AGE_HOURS = 72`).

---

## 17. Site Visits

- **Status**: `REUSED` + `IMPLEMENTED DURING BE-08` + `TESTED IN ISOLATION`.
- **BE-08 Enhancement**: Added Broker-initiated site visit scheduling (`createBrokerSiteVisit` + `POST /api/broker/leads/[id]/site-visits` + inline form in `BrokerLeadDetailWorkspace`).
- Enforces honest confirmation semantics: defaults to `PENDING_CONFIRMATION` and rejects `buyerConfirmed: true` unless an explicit `confirmationNote` (>= 5 characters) is provided. Validates that assigned agent belongs to the same active agency.

---

## 18. Broker Property Inventory

- **Status**: `ALREADY COMPLETE` + `REUSED` + `IMPLEMENTED DURING BE-08`.
- Reuses `Property` and `listManagedProperties` across personal, assigned, and agency-wide scopes.
- **BE-08 Privacy Hardening**: `getBrokerPropertyDetail` now masks `legalOwnerName` as `"Property Owner (Private)"` for non-owner assigned agents and read-only `STAFF`, while keeping real owner attribution visible to the owner/lister, agency managers, and Super Admin.

---

## 19. Broker Listing Permissions

- **Status**: `ALREADY COMPLETE` + `REUSED`.
- Brokers reuse `/post-property` (9-step guided posting wizard). Listings submit to `PENDING_MODERATION` for Super Admin review; Brokers cannot self-approve publication or bypass `PUBLIC_LAUNCH_MODE`.

---

## 20. Builder Profile

- **Status**: `IMPLEMENTED DURING BE-08` + `TESTED IN ISOLATION` + `INTENTIONALLY LOCKED`.
- `getBuilderProfileAndOrganization` & `updateBuilderProfile` (`GET/PATCH /api/builder/profile`, `/dashboard/builder/profile`) synchronize `BuilderProfile` and `Organization` (`type: "BUILDER_DEVELOPER"`).
- Changes to `registeredBusinessName` or `reraRegistrationNo` on a verified developer automatically reset status to `PENDING_VERIFICATION` and clear `verifiedAt`, preventing self-verification.

---

## 21. Developer Organization Association

- **Status**: `IMPLEMENTED DURING BE-08` + `TESTED IN ISOLATION`.
- Enforced server-side via `requireBuilderOrganizationMembership` querying active `OrganizationMembership` joined to `Organization` where `type === "BUILDER_DEVELOPER"` and `deletedAt === null`.
- Live verified association: `builder@bhumisetu.in` (`Ananya Singhania`) -> `Singhania Skyline Developers` (`id: cmwloacwv002tscr2n1g6lfxz`, `role: OWNER`, `status: VERIFIED`).

---

## 22. Builder Project CRUD

- **Status**: `IMPLEMENTED DURING BE-08` + `TESTED IN ISOLATION` + `INTENTIONALLY LOCKED`.
- `listBuilderProjects`, `getBuilderProjectDetail`, `createBuilderProjectDraft`, `updateBuilderProject`, `submitBuilderProjectForReview`.
- Newly created projects ALWAYS start as `status: "DRAFT"`, `reviewStatus: "DRAFT"`, `isVerified: false`, `isFeatured: false`.
- Attempting direct publication (`action: "PUBLISH_DIRECT"`) is explicitly rejected server-side with HTTP `403 FORBIDDEN`.

---

## 23. Project / Tower / Unit Integration

- **Status**: `REUSED` (BE-04) + `IMPLEMENTED DURING BE-08` + `TESTED IN ISOLATION`.
- Phases (`POST/PATCH /api/builder/projects/[id]/phases`), Towers (`POST/PATCH /api/builder/projects/[id]/towers`), Configurations (`POST/PATCH /api/builder/projects/[id]/configurations`), and Individual Units (`POST/PATCH /api/builder/projects/[id]/units`).
- Enforces `projectTypeSupportsTowers` (rejecting vertical towers on `PLOTTED_DEVELOPMENT` and `INDUSTRIAL_PARK`), parent project ownership of `phaseId`/`towerId`, and BE-04 area/pricing semantics.

---

## 24. Builder Inventory Management

- **Status**: `IMPLEMENTED DURING BE-08` + `TESTED IN ISOLATION`.
- Supports genuine individual unit state transitions (`AVAILABLE`, `RESERVED`, `BOOKED`, `SOLD`, `BLOCKED`) with `inventorySource` attribution, `updatedAt` timestamp, and immutable `AuditLog`.
- Dashboard and project summaries aggregate strictly from tracked `UnitModel` rows — zero fabricated availability or inferred sold counts (`Singhania Horizon Greens` honestly shows `0 tracked units` until units are recorded).

---

## 25. Floor Plan and Media Integration

- **Status**: `REUSED` (BE-04 Media & URL validation) + `IMPLEMENTED DURING BE-08` + `TESTED IN ISOLATION`.
- `POST/DELETE /api/builder/projects/[id]/media` validates approved URLs via `validateApprovedMediaUrl`, blocks architectural renderings mislabeled as `CONSTRUCTION_PHOTO`, forces Builder uploads to `visibility: "INTERNAL_PRIVATE"` pending approval, optionally links floor plans to a verified `UnitConfiguration`, and soft-unlinks without deleting underlying shared `CmsAsset` documents.

---

## 26. RERA Data Governance

- **Status**: `REUSED` (BE-04 RERA schema) + `IMPLEMENTED DURING BE-08` + `TESTED IN ISOLATION`.
- `PUT /api/builder/projects/[id]/rera` and project/phase creation explicitly reject any Builder payload setting `verificationStatus: "VERIFIED"` / `reraVerificationStatus: "VERIFIED"` with HTTP `403 FORBIDDEN`. Builder submissions are recorded as `NOT_CHECKED` or `NEEDS_REVIEW` awaiting official Super Admin verification.

---

## 27. Builder Lead Access

- **Status**: `IMPLEMENTED DURING BE-08` + `TESTED IN ISOLATION` + `INTENTIONALLY LOCKED`.
- `GET /api/builder/leads` and `/dashboard/builder/leads` strictly scope enquiries to the Builder's organization and owned project IDs, mask buyer phone/email when `role === "STAFF"` or `consentAccepted !== true`, and do NOT unlock Admin Enquiries or Global CRM.

---

## 28. Builder Team Permissions

- **Status**: `IMPLEMENTED DURING BE-08` + `TESTED IN ISOLATION` + `INTENTIONALLY LOCKED`.
- Supports `OWNER`, `ADMIN`, `MANAGER`, `AGENT`, `STAFF` within `OrganizationMembership` (`type: "BUILDER_DEVELOPER"`).
- Invitations use single-use SHA-256 hashed expiring tokens, restrict `acceptBuilderTeamInvitation` strictly to `BUILDER_DEVELOPER` organizations and exact email match, prevent Principal Owner demotion, prevent self-promotion, and prevent Managers from inviting/editing Admins or Managers.

---

## 29. Audit Logging

- **Status**: `REUSED` + `IMPLEMENTED DURING BE-08`.
- Immutable `AuditLog` records with `actorId`, `organizationId`, `action`, `entityType`, `entityId`, `previousState`, `nextState` across:
  - Agency: `agency.create`, `agency.profile.update`, `agency.invitation.create`, `agency.invitation.accept`, `agency.invitation.revoke`, `agency.member.update`, `agency.property.assign/unassign`, `agency.enquiry.assign/unassign`.
  - CRM: `crm.lead.status_change`, `crm.lead.assign/unassign`, `crm.lead.bulk_assign/bulk_unassign`, `crm.followup.create/complete/reschedule/cancel`, `crm.visit.schedule/confirm/reschedule/complete/cancel/decline/no_show`.
  - Builder: `builder.profile.update`, `builder.project.create_draft`, `builder.project.update`, `builder.project.submit_for_review`, `builder.project_phase.create/update`, `builder.project_tower.create/update`, `builder.project_configuration.create/update`, `builder.project_unit.create/inventory_update`, `builder.project_media.attach/unlink`, `builder.project_rera.submit`, `builder.project_construction_update.create_draft`, `builder.team.invite/member_update/invitation_revoke/invitation_accept`.

---

## 30. API Inventory

### Broker & Agency APIs (`broker_agency_dashboard` + `advanced_crm_modules`)
- `GET /api/broker/overview` (`REUSED`)
- `GET, PUT /api/broker/profile` (`REUSED`)
- `GET, PATCH /api/broker/settings` (`REUSED`)
- `GET /api/broker/properties/[id]` (`REUSED` + hardened)
- `GET, PATCH /api/broker/leads` (`REUSED`)
- `POST /api/broker/leads/bulk-assign` (`IMPLEMENTED DURING BE-08`)
- `GET, PATCH /api/broker/leads/[id]` (`REUSED` + hardened)
- `POST, PATCH /api/broker/leads/[id]/notes` (`REUSED`)
- `POST /api/broker/leads/[id]/follow-ups` & `PATCH /api/broker/leads/[id]/follow-ups/[followUpId]` (`REUSED` + audited)
- `POST /api/broker/leads/[id]/site-visits` (`IMPLEMENTED DURING BE-08`)
- `PATCH /api/broker/site-visits/[visitId]` (`REUSED`)
- `GET /api/broker/follow-ups`, `GET /api/broker/analytics`, `GET /api/broker/crm-analytics` (`REUSED`)
- `GET, POST, PATCH /api/broker/agency`, `GET /api/broker/agency/team`, `GET, POST /api/broker/agency/invitations`, `DELETE /api/broker/agency/invitations/[invitationId]`, `POST /api/broker/agency/invitations/accept`, `PATCH /api/broker/agency/members/[memberId]`, `GET, POST /api/broker/agency/assignments` (`REUSED` + hardened)

### Builder / Developer APIs (`builder_dashboard` — ALL `IMPLEMENTED DURING BE-08`, `INTENTIONALLY LOCKED`)
- `GET /api/builder/overview`
- `GET, PATCH /api/builder/profile`
- `GET, POST /api/builder/projects`
- `GET, PATCH /api/builder/projects/[id]`
- `POST /api/builder/projects/[id]/submit-review`
- `POST, PATCH /api/builder/projects/[id]/phases`
- `POST, PATCH /api/builder/projects/[id]/towers`
- `POST, PATCH /api/builder/projects/[id]/configurations`
- `POST, PATCH /api/builder/projects/[id]/units`
- `POST, DELETE /api/builder/projects/[id]/media`
- `PUT /api/builder/projects/[id]/rera`
- `POST /api/builder/projects/[id]/construction-updates`
- `GET /api/builder/leads`
- `GET /api/builder/team`
- `POST /api/builder/team/invitations`, `DELETE /api/builder/team/invitations/[invitationId]`, `POST /api/builder/team/invitations/accept`
- `PATCH /api/builder/team/members/[memberId]`

---

## 31. Security Test Results

| Security Vector | Verification Method | Result |
| :--- | :--- | :---: |
| Unauthenticated access to Broker & Builder APIs | Vitest API integration + Playwright port `3005` | **PASS (HTTP 401)** |
| Locked feature access under `PUBLIC_LAUNCH_MODE=true` | Vitest (`TEST_PUBLIC_LAUNCH_MODE=true`) + Playwright port `3005` | **PASS (Pages 404 / APIs 403)** |
| Cross-Origin CSRF on Builder/Broker mutations | Vitest API integration + Playwright port `3005` | **PASS (HTTP 403)** |
| Cross-Agency lead access (incl. stale `assignedAgentId`) | Vitest unit (`tests/be08-broker-agency-builder-unit.test.ts`) | **PASS (HTTP 403)** |
| Cross-Agency bulk lead assignment | Vitest unit | **PASS (HTTP 403)** |
| Cross-Org-Type invitation acceptance (Builder invite on Broker API) | Vitest unit | **PASS (HTTP 403)** |
| Cross-Builder project read & mutation | Vitest unit + API integration | **PASS (HTTP 403)** |
| Broker accessing Builder API (cross-portal) | Real Chromium Playwright E2E (port `3006`) | **PASS (HTTP 403)** |
| Builder direct publish attempt (`PUBLISH_DIRECT`) | Vitest unit + API integration + Chromium E2E (port `3006`) | **PASS (HTTP 403)** |
| Builder RERA self-verification attempt | Vitest unit (project draft, phase, RERA PUT) | **PASS (HTTP 403)** |
| Builder auto-publish construction update attempt | Vitest unit | **PASS (HTTP 403)** |
| Manager -> Admin role escalation & Owner demotion | Vitest unit (Agency & Builder) | **PASS (HTTP 403)** |
| Read-only `STAFF` buyer PII masking & property owner privacy | Vitest unit | **PASS (`null` PII / `"Property Owner (Private)"`)** |

---

## 32. Database Query Performance

- All multi-tenant queries filter directly on indexed tenant keys (`organizationId`, `projectId`, `assignedAgentId`, `userId+organizationId` unique, `projectId+deletedAt+displayOrder`, `assignedToUserId+status+dueAt`).
- Bounded pagination (`pageSize <= 50`) enforced across `listBuilderProjects`, `listBuilderProjectLeads`, `listBrokerCrmLeads`, and `listBrokerLeads`; `UnitModel.find` bounded to `limit(300)` per project detail view.
- Parallel MongoDB `aggregate` pipelines compute tower, phase, configuration, and unit counts per page slice without N+1 queries.
- No redundant indexes were added.

---

## 33. Unit Test Results

- Command: `npm run deploy:check` (`vitest run`)
- **Total Suite**: **74 / 74 test files · 508 / 508 tests passed · 0 failed · 0 skipped**
- **New BE-08 Unit Suite** ([be08-broker-agency-builder-unit.test.ts](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/tests/be08-broker-agency-builder-unit.test.ts)): **20 / 20 passed** covering Broker profiles, property owner privacy, invitation org-type boundaries, member suspension with lead/property transfer, cross-agency lead isolation, bulk assignment, lead distribution strategies, pipeline transitions, follow-up audit logs, broker site visits, Manager escalation blocks, cross-builder project isolation, forged orgId rejection, direct-publish block, plotted-development tower restriction, configuration/unit inventory updates, media authenticity & safe unlink, RERA non-self-verification, construction-update draft-only rule, Builder team & PII masking, and locked-mode enforcement.

---

## 34. Integration Test Results

- **New BE-08 API Integration & Feature-Lock Suite** ([be08-api-integration-and-locks.test.ts](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/tests/be08-api-integration-and-locks.test.ts)): **5 / 5 passed** verifying unauthenticated `401`, cross-origin CSRF `403`, cross-builder org isolation `403`, `PUBLIC_LAUNCH_MODE=true` feature locks `403`, and exact 27-feature registry lock preservation.
- Existing `tests/broker-agency.test.ts`, `tests/broker-agency-ui.test.tsx`, `tests/crm-enquiry.test.ts`, `tests/crm-ui.test.tsx`, `tests/be04-project-engine-unit.test.ts`, `tests/be04-project-api-and-locks.test.ts`, `tests/rbac.test.ts`, and `tests/feature-lock-management.test.tsx`: **ALL PASSED (0 regressions)**.

---

## 35. Playwright Results

- **Locked Production Launch Mode (`http://localhost:3005`, `PUBLIC_LAUNCH_MODE=true`)**:
  - `e2e/broker-agency-builder-and-locks.spec.ts` (Desktop `1440×900` + Mobile `390×844`): **6 / 6 passed** — verified all 16 Broker/Agency/CRM/Builder routes return HTTP `404`, all 11 protected Broker/Builder APIs return `401`/`403`, CSRF POST returns `403`, and Public Website (`/`, `/projects`) renders cleanly with zero regression.
- **Isolated Multi-Role Chromium Verification (temporary `http://localhost:3006`, `PUBLIC_LAUNCH_MODE=false`, server cleanly terminated afterward)**:
  - `e2e/broker-agency-builder-and-locks.spec.ts` (`E2E_ISOLATED_PORTALS=1`): **2 / 2 passed** — verified real Chromium authentication & navigation for Agency Admin (`broker@bhumisetu.in` -> Malhotra Prime Realty LLP overview, Lead Pipeline, Team Members with Rohan Kapoor, Assignments, and `403` cross-portal denial on `/api/builder/projects`) and Builder Principal (`builder@bhumisetu.in` -> Singhania Skyline Developers overview, My Projects with Singhania Horizon Greens, 6-tab Project Workspace with Publication Governance, `403` direct-publish block, Project Leads, Developer Team, Developer Profile).

---

## 36. Mobile and Responsive QA

Verified in real headless Chromium across **Desktop (`1440×900`)**, **Mobile (`390×844`)**, and **Small Mobile (`320×568`)**:
- Measured `Math.max(0, document.documentElement.scrollWidth - document.documentElement.clientWidth)` on all 28 captured screens.
- **Result**: **`0px` horizontal overflow across all 28 / 28 captures**, including `320px` small mobile screens for both Broker Leads (`15-broker-leads-mobile-320.png`) and Builder Project Workspace (`28-builder-project-mobile-320.png`).

---

## 37. Actual Screenshots

All **28 real Chromium screenshots** were generated and inspected in `/Users/sumitthakur/.gemini/antigravity/brain/674a511f-af5a-4916-9a0c-d0d0a99939fc/scratch/be08-screenshots/`:

| # | Category | Viewport | Overflow | File |
| :-: | :--- | :--- | :-: | :--- |
| 01 | Security (Locked `404`) | `1440×900` | `0px` | [01-locked-broker-404.png](file:///Users/sumitthakur/.gemini/antigravity/brain/674a511f-af5a-4916-9a0c-d0d0a99939fc/scratch/be08-screenshots/01-locked-broker-404.png) |
| 02 | Security (Locked `404`) | `1440×900` | `0px` | [02-locked-builder-404.png](file:///Users/sumitthakur/.gemini/antigravity/brain/674a511f-af5a-4916-9a0c-d0d0a99939fc/scratch/be08-screenshots/02-locked-builder-404.png) |
| 03 | Broker Overview | `1440×900` | `0px` | [03-broker-overview-desktop.png](file:///Users/sumitthakur/.gemini/antigravity/brain/674a511f-af5a-4916-9a0c-d0d0a99939fc/scratch/be08-screenshots/03-broker-overview-desktop.png) |
| 04 | Broker Leads Table | `1440×900` | `0px` | [04-broker-leads-table-desktop.png](file:///Users/sumitthakur/.gemini/antigravity/brain/674a511f-af5a-4916-9a0c-d0d0a99939fc/scratch/be08-screenshots/04-broker-leads-table-desktop.png) |
| 05 | Broker Leads Kanban | `1440×900` | `0px` | [05-broker-leads-kanban-desktop.png](file:///Users/sumitthakur/.gemini/antigravity/brain/674a511f-af5a-4916-9a0c-d0d0a99939fc/scratch/be08-screenshots/05-broker-leads-kanban-desktop.png) |
| 06 | Broker Follow-Ups | `1440×900` | `0px` | [06-broker-followups-desktop.png](file:///Users/sumitthakur/.gemini/antigravity/brain/674a511f-af5a-4916-9a0c-d0d0a99939fc/scratch/be08-screenshots/06-broker-followups-desktop.png) |
| 07 | Broker Lead Detail | `1440×900` | `0px` | [07-broker-lead-detail-desktop.png](file:///Users/sumitthakur/.gemini/antigravity/brain/674a511f-af5a-4916-9a0c-d0d0a99939fc/scratch/be08-screenshots/07-broker-lead-detail-desktop.png) |
| 08 | Broker Properties | `1440×900` | `0px` | [08-broker-properties-desktop.png](file:///Users/sumitthakur/.gemini/antigravity/brain/674a511f-af5a-4916-9a0c-d0d0a99939fc/scratch/be08-screenshots/08-broker-properties-desktop.png) |
| 09 | Agency Profile | `1440×900` | `0px` | [09-agency-profile-desktop.png](file:///Users/sumitthakur/.gemini/antigravity/brain/674a511f-af5a-4916-9a0c-d0d0a99939fc/scratch/be08-screenshots/09-agency-profile-desktop.png) |
| 10 | Agency Team | `1440×900` | `0px` | [10-agency-team-desktop.png](file:///Users/sumitthakur/.gemini/antigravity/brain/674a511f-af5a-4916-9a0c-d0d0a99939fc/scratch/be08-screenshots/10-agency-team-desktop.png) |
| 11 | Agency Invitations | `1440×900` | `0px` | [11-agency-invitations-desktop.png](file:///Users/sumitthakur/.gemini/antigravity/brain/674a511f-af5a-4916-9a0c-d0d0a99939fc/scratch/be08-screenshots/11-agency-invitations-desktop.png) |
| 12 | Agency Assignments | `1440×900` | `0px` | [12-agency-assignments-desktop.png](file:///Users/sumitthakur/.gemini/antigravity/brain/674a511f-af5a-4916-9a0c-d0d0a99939fc/scratch/be08-screenshots/12-agency-assignments-desktop.png) |
| 13 | Broker Analytics | `1440×900` | `0px` | [13-broker-analytics-desktop.png](file:///Users/sumitthakur/.gemini/antigravity/brain/674a511f-af5a-4916-9a0c-d0d0a99939fc/scratch/be08-screenshots/13-broker-analytics-desktop.png) |
| 14 | Broker Mobile | `390×844` | `0px` | [14-broker-overview-mobile-390.png](file:///Users/sumitthakur/.gemini/antigravity/brain/674a511f-af5a-4916-9a0c-d0d0a99939fc/scratch/be08-screenshots/14-broker-overview-mobile-390.png) |
| 15 | Broker Leads Small Mobile | `320×568` | `0px` | [15-broker-leads-mobile-320.png](file:///Users/sumitthakur/.gemini/antigravity/brain/674a511f-af5a-4916-9a0c-d0d0a99939fc/scratch/be08-screenshots/15-broker-leads-mobile-320.png) |
| 16 | Builder Overview | `1440×900` | `0px` | [16-builder-overview-desktop.png](file:///Users/sumitthakur/.gemini/antigravity/brain/674a511f-af5a-4916-9a0c-d0d0a99939fc/scratch/be08-screenshots/16-builder-overview-desktop.png) |
| 17 | Builder Projects | `1440×900` | `0px` | [17-builder-projects-desktop.png](file:///Users/sumitthakur/.gemini/antigravity/brain/674a511f-af5a-4916-9a0c-d0d0a99939fc/scratch/be08-screenshots/17-builder-projects-desktop.png) |
| 18 | Builder Project Overview | `1440×900` | `0px` | [18-builder-project-overview-desktop.png](file:///Users/sumitthakur/.gemini/antigravity/brain/674a511f-af5a-4916-9a0c-d0d0a99939fc/scratch/be08-screenshots/18-builder-project-overview-desktop.png) |
| 19 | Builder Phases & Towers | `1440×900` | `0px` | [19-builder-project-structure-desktop.png](file:///Users/sumitthakur/.gemini/antigravity/brain/674a511f-af5a-4916-9a0c-d0d0a99939fc/scratch/be08-screenshots/19-builder-project-structure-desktop.png) |
| 20 | Builder Inventory & Configs | `1440×900` | `0px` | [20-builder-project-inventory-desktop.png](file:///Users/sumitthakur/.gemini/antigravity/brain/674a511f-af5a-4916-9a0c-d0d0a99939fc/scratch/be08-screenshots/20-builder-project-inventory-desktop.png) |
| 21 | Builder Floor Plans & Media | `1440×900` | `0px` | [21-builder-project-media-desktop.png](file:///Users/sumitthakur/.gemini/antigravity/brain/674a511f-af5a-4916-9a0c-d0d0a99939fc/scratch/be08-screenshots/21-builder-project-media-desktop.png) |
| 22 | Builder RERA Governance | `1440×900` | `0px` | [22-builder-project-rera-desktop.png](file:///Users/sumitthakur/.gemini/antigravity/brain/674a511f-af5a-4916-9a0c-d0d0a99939fc/scratch/be08-screenshots/22-builder-project-rera-desktop.png) |
| 23 | Builder Construction Updates | `1440×900` | `0px` | [23-builder-project-construction-desktop.png](file:///Users/sumitthakur/.gemini/antigravity/brain/674a511f-af5a-4916-9a0c-d0d0a99939fc/scratch/be08-screenshots/23-builder-project-construction-desktop.png) |
| 24 | Builder Project Leads | `1440×900` | `0px` | [24-builder-leads-desktop.png](file:///Users/sumitthakur/.gemini/antigravity/brain/674a511f-af5a-4916-9a0c-d0d0a99939fc/scratch/be08-screenshots/24-builder-leads-desktop.png) |
| 25 | Builder Team | `1440×900` | `0px` | [25-builder-team-desktop.png](file:///Users/sumitthakur/.gemini/antigravity/brain/674a511f-af5a-4916-9a0c-d0d0a99939fc/scratch/be08-screenshots/25-builder-team-desktop.png) |
| 26 | Builder Profile | `1440×900` | `0px` | [26-builder-profile-desktop.png](file:///Users/sumitthakur/.gemini/antigravity/brain/674a511f-af5a-4916-9a0c-d0d0a99939fc/scratch/be08-screenshots/26-builder-profile-desktop.png) |
| 27 | Builder Mobile | `390×844` | `0px` | [27-builder-overview-mobile-390.png](file:///Users/sumitthakur/.gemini/antigravity/brain/674a511f-af5a-4916-9a0c-d0d0a99939fc/scratch/be08-screenshots/27-builder-overview-mobile-390.png) |
| 28 | Builder Project Small Mobile | `320×568` | `0px` | [28-builder-project-mobile-320.png](file:///Users/sumitthakur/.gemini/antigravity/brain/674a511f-af5a-4916-9a0c-d0d0a99939fc/scratch/be08-screenshots/28-builder-project-mobile-320.png) |

---

## 38. Production Build Results

- `node scripts/verify-deployment-env.mjs --target=local`: **11 pass, 4 credential warnings (expected locally), 0 fail**
- `npm run typecheck` (`tsc --noEmit`): **0 errors**
- `npm run lint` (`eslint src tests --max-warnings=0`): **0 errors, 0 warnings**
- `npm test` (`vitest run`): **74 / 74 files · 508 / 508 tests passed**
- `npm run build` (Next.js `15.5.29`): **PASS** — all new Builder pages & 20 new API routes compiled cleanly; live locked server running at `http://localhost:3005`.

---

## 39. Feature Lock Before/After Matrix

| Feature Key | Default State | DB Flag BEFORE | DB Flag AFTER | Launch Mode Effective State | Delta |
| :--- | :---: | :---: | :---: | :---: | :---: |
| `public_website_core` | `ACTIVE` | — | — | `ACTIVE` | **NONE** |
| `admin_dashboard_auth` | `ACTIVE` | — | — | `ACTIVE` | **NONE** |
| `admin_feature_management` | `ACTIVE` | — | — | `ACTIVE` | **NONE** |
| `admin_property_management` | `ACTIVE` | — | — | `ACTIVE` | **NONE** |
| `admin_media_library` | `ACTIVE` | — | — | `ACTIVE` | **NONE** |
| `admin_website_cms` | `ACTIVE` | — | — | `ACTIVE` | **NONE** |
| `admin_enquiries_and_listing_requests` | `LOCKED` | `READY_TO_ENABLE` (`2026-11-24T12:08:44.577Z`) | `READY_TO_ENABLE` (`2026-11-24T12:08:44.577Z`) | `LOCKED` | **NONE** |
| `admin_categories_and_fields` | `LOCKED` | — | — | `LOCKED` | **NONE** |
| `admin_locations` | `LOCKED` | — | — | `LOCKED` | **NONE** |
| `admin_blog_guides_and_faqs` | `LOCKED` | — | — | `LOCKED` | **NONE** |
| `admin_branding_and_seo` | `LOCKED` | — | — | `LOCKED` | **NONE** |
| `admin_contact_and_essential_settings` | `LOCKED` | — | — | `LOCKED` | **NONE** |
| `buyer_dashboard` | `LOCKED` | `ACTIVE` (`2026-11-25T13:03:27.146Z`, pre-existing) | `ACTIVE` (`2026-11-25T13:03:27.146Z`) | `LOCKED` (`404` under `PUBLIC_LAUNCH_MODE=true`) | **NONE** |
| `tenant_dashboard` | `LOCKED` | — | — | `LOCKED` | **NONE** |
| `owner_dashboard` | `LOCKED` | — | — | `LOCKED` | **NONE** |
| `broker_agency_dashboard` | `LOCKED` | — | — | `LOCKED` | **NONE** |
| `builder_dashboard` | `LOCKED` | — | — | `LOCKED` | **NONE** |
| `advanced_crm_modules` | `LOCKED` | — | — | `LOCKED` | **NONE** |
| `public_account_registration` | `LOCKED` | — | — | `LOCKED` | **NONE** |
| `subscriptions_management` | `IN_DEVELOPMENT` | — | — | `IN_DEVELOPMENT` | **NONE** |
| `payments_and_checkout` | `IN_DEVELOPMENT` | — | — | `IN_DEVELOPMENT` | **NONE** |
| `advertisement_management` | `IN_DEVELOPMENT` | — | — | `IN_DEVELOPMENT` | **NONE** |
| `advanced_analytics` | `IN_DEVELOPMENT` | — | — | `IN_DEVELOPMENT` | **NONE** |
| `ai_property_matching` | `IN_DEVELOPMENT` | — | — | `IN_DEVELOPMENT` | **NONE** |
| `ai_chatbot` | `IN_DEVELOPMENT` | — | — | `IN_DEVELOPMENT` | **NONE** |
| `whatsapp_automation` | `IN_DEVELOPMENT` | — | — | `IN_DEVELOPMENT` | **NONE** |
| `ai_voice_calling` | `IN_DEVELOPMENT` | — | — | `IN_DEVELOPMENT` | **NONE** |

**ZERO feature states changed.**

---

## 40. Remaining Incomplete Features (Explicitly Out of BE-08 Scope)

- Subscriptions, Razorpay/Stripe Payments & GST Invoicing (`IN_DEVELOPMENT` — upcoming milestone).
- Advertisement Management & Sponsored Placements (`IN_DEVELOPMENT`).
- Automated outbound WhatsApp Business API & AI Voice Calling workflows (`IN_DEVELOPMENT` — CRM outbox interfaces verified structurally compatible; automation remains strictly disabled).
- AI Property Matching & AI Chatbot (`IN_DEVELOPMENT`).
- Per-project granular Builder staff project-ACL scoping (`BuilderProjectAccess` join table if multi-project enterprise developers later require isolating Project A from Project B within the same developer org).

---

## 41. Production Rollout Dependencies (`REQUIRES EXTERNAL CONFIGURATION`)

Before enabling Broker, Agency, or Builder portals in production via Super Admin Feature Management:
1. Configure transactional email (`EMAIL_PROVIDER=resend`, `RESEND_API_KEY`, verified `EMAIL_FROM`) for team invitation delivery and enquiry/visit updates.
2. Configure production cloud media (`CLOUDINARY_*` or S3) for Broker listing photos and Builder floor plans/brochures on Vercel serverless.
3. Configure `CRON_SECRET` in Vercel for scheduled follow-up & site-visit reminder workers.
4. Keep WhatsApp/SMS/Voice automation disabled until Meta Business & Indian DLT approvals are completed.

---

## 42. BE-09 Readiness & Phase 56 Final Acceptance Checklist

### BROKER
- [x] Existing Broker Dashboard reused.
- [x] Broker Profile correctly linked (and `verifiedAt` checked).
- [x] Real assigned inventory.
- [x] Genuine assigned leads.
- [x] Working pipeline updates.
- [x] Follow-up persistence + `AuditLog`.
- [x] Site Visit persistence (including Broker-initiated `PENDING_CONFIRMATION` scheduling).
- [x] Correct CRM activity timeline.
- [x] No unauthorized publication.
- [x] Responsive UI (`0px` overflow at `1440px`, `390px`, `320px`).

### AGENCY
- [x] Existing Organization model reused.
- [x] Team membership verified (`BROKER_AGENCY` org-type guarded).
- [x] Role permissions enforced.
- [x] Lead assignment & bulk assignment verified.
- [x] Reassignment & member suspension transfer audited.
- [x] Agency property scoping verified.
- [x] No cross-agency data leakage.
- [x] Genuine reporting values.

### BUILDER
- [x] Existing Builder foundation reused & expanded cleanly.
- [x] Developer Organization association enforced (`BUILDER_DEVELOPER`).
- [x] 18 Dedicated Builder APIs implemented.
- [x] Authorized Project management (Draft -> Submit for Review).
- [x] Tower/Phase support reusing BE-04 (respects `projectTypeSupportsTowers`).
- [x] Unit Configuration support reusing BE-04.
- [x] Inventory availability validation (zero fabricated counts).
- [x] Media/Floor Plan integration (`INTERNAL_PRIVATE` default + safe soft-unlink).
- [x] RERA review protection (403 on self-verification).
- [x] Correct team permissions & project-scoped lead visibility.
- [x] No cross-builder data leakage.

### SECURITY & FEATURE LOCKS & QUALITY
- [x] Server-side RBAC, Organization isolation, Object-level authorization, Feature gates, Contact-data privacy, No role escalation, No unauthorized publication, Audit logging.
- [x] Broker Dashboard, Builder Dashboard, Advanced CRM, Enquiries & Leads, Buyer/Tenant/Owner Dashboards, Payments/Subscriptions, AI/WhatsApp/Voice, and all other locked modules remain **100% UNCHANGED**.
- [x] Unit tests (`508/508`), API integration tests, Playwright E2E (locked + isolated), Mobile QA (`0px` overflow across 28 captures), and Production Build (`next build`) ALL PASS.

**Land Space Finder is clean, verified, locked in production launch mode, and ready for BE-09 OF 14.**
