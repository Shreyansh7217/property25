# Architectural Decision Records (ADRs)

## ADR-001: Modular Monolith in Next.js App Router
- **Context**: The platform encompasses 101 planned pages across 8 distinct personas (Public, Auth, Buyer, Wizard, Owner, Broker, Builder, Super Admin).
- **Decision**: Organize the application as a strict modular monolith (`src/modules/*` for domain services, `src/validations/*` for Zod schemas, `src/lib/*` for shared infrastructure, and `src/components/*` for UI).
- **Consequences**: Prevents business logic leakage into React components while avoiding premature microservice operational overhead. Domain modules can later be extracted if independent scaling is required.

## ADR-002: Multi-Role User & Multi-Organization Membership Model
- **Context**: In the Indian real estate market, an individual user is often simultaneously a Buyer/Tenant, a Property Owner of a personal flat, and an Agent/Admin within a Broker Agency or Builder organization.
- **Decision**: Preserve `User.roles` for compatibility, add normalized `RoleAssignment` records as the server authorization source, and retain `OrganizationMembership` for organization scope. Session role switching selects only a role already active for that user.
- **Consequences**: Enables context switching without multiple identities while keeping grant status, review status and revocation auditable. Existing broker/builder grants are backfilled pending business review.

## ADR-003: Honest Database-Backed Discovery & Zero Fabricated Listings
- **Context**: Marketplace prototypes often hardcode fictional properties or fake trust counters ("10L+ Verified Listings"), which obscure database integration bugs and violate commercial integrity.
- **Decision**: Connect all homepage discovery feeds (`Featured`, `Newly Listed`, `Recommended`, `Popular Localities`, `New Projects`) and `/api/properties/search` directly to Prisma queries. When PostgreSQL has 0 records or is unreachable, render informative `EmptyState` components detailing the live database status.
- **Consequences**: Guarantees 100% truthfulness in UI state and ensures the transition from empty database to seeded/production inventory requires zero frontend refactoring.

## ADR-004: Direct Account Entry Points and Honest Listing Availability
- **Context**: Authentication and account registration are implemented, while property creation remains a future module.
- **Decision**: Header login links directly to `/login`; seller account calls route to `/register`. The seller CTA explains that property submissions are not open yet.
- **Consequences**: Users can access the implemented account flows without implying that the listing wizard is already available.

## ADR-005: Opaque Server-Side Sessions
- **Context**: Long-lived role-bearing browser tokens create avoidable exposure and make immediate revocation difficult.
- **Decision**: Use random opaque cookies and persist only an HMAC digest in `AuthenticationSession`. Reload account, status, role assignments and organization scope from PostgreSQL on protected requests.
- **Consequences**: Sessions can be revoked centrally and role changes take effect without waiting for a signed token to expire. PostgreSQL availability is required for authenticated requests.


---

## Prompt 05 Architectural Decisions

- **Separate Relational Table Names from Existing Legacy Enums**: PostgreSQL shares the `pg_type` namespace across tables and enums; existing `PropertyCategory` and `PropertyType` enums on `Property` prevented naming tables identically. Named relational definitions `PropertyCategoryDefinition` and `PropertyTypeDefinition` while bridging `legacyCategory` / `legacyPropertyType` + nullable FKs on `Property`.
- **Single Canonical Subtype + Context Join Table**: Rather than duplicating subtypes like `RESIDENTIAL_PLOT` or `COMMERCIAL_PLOT` under two categories, kept a single canonical row in `PropertyTypeDefinition` linked into multiple browse categories via `PropertyTypeCategoryContext`.
- **Zero Code Execution for Conditional Fields**: Represented visibility rules via strict Zod-validated AST structures (`fieldVisibilityConditionSchema`) evaluated identically on server and client, avoiding any form of DB-stored executable scripts.
- **Composite `SearchRegion` Table**: Modeled metropolitan aggregations such as `Delhi NCR` through `SearchRegion` + `SearchRegionCity` rather than conflating multi-city regions with single `City` rows.
