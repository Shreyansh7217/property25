# property25 — Indian Real Estate Marketplace

<p>
  <img src="public/branding/land-space-finder-logo.svg" alt="property25" width="264" height="48" />
</p>

**Find, buy, sell, and rent property across India.**

property25 is an Indian real estate marketplace for residential and commercial properties, rentals, PG/co-living, plots, and new projects. Built with Next.js and TypeScript, it includes property search, listing tools, financial calculators, account management, and an administration console.

---

## 1. Technology Stack

| Layer | Technology |
| :--- | :--- |
| **Framework** | Next.js 15 (App Router, Server Components, Route Handlers) |
| **Language** | TypeScript 5 (`strict: true`, `noUncheckedIndexedAccess: true`) |
| **Styling & UI** | Tailwind CSS, shadcn/ui (Radix UI Primitives), CSS Custom Properties |
| **Motion & Icons** | `motion` (with `prefers-reduced-motion` support), `lucide-react` |
| **Validation** | Zod |
| **Database & ORM** | PostgreSQL (PostGIS-compatible coordinates), Prisma ORM 6 |
| **Testing** | Vitest, React Testing Library, jsdom |

---

## 2. Quick Start & Installation

### Prerequisites
- **Node.js**: v20.x or newer
- **npm**: v10.x or newer
- **PostgreSQL**: v15+ (with optional PostGIS extension for spatial queries)

### Step-by-Step Setup

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Configure environment variables**
   Copy `.env.example` to `.env`, update `DATABASE_URL`, and set `AUTH_SECRET` to at least 32 random bytes. Choose Resend for real email or enable local capture only for development:
   ```bash
   cp .env.example .env
   openssl rand -base64 32
   ```
   Put the generated value in `.env`; do not commit it.

3. **Generate Prisma Client & Run Migrations**
   ```bash
   npm run db:generate
   npm run db:migrate:deploy
   ```

4. **Optional: Seed Development Reference Taxonomy**
   This repeatable seed adds the standard amenity taxonomy and initial property25 CMS copy. Existing CMS drafts and publications are preserved. Seeding is strictly guarded by `NODE_ENV=development` and `ALLOW_DEV_SEED=true`:
   ```bash
   ALLOW_DEV_SEED=true npm run db:seed
   ```

5. **Provision the first administrator (optional)**
   After migrations, create a SUPER_ADMIN with an interactive hidden-password prompt. There are no default admin credentials:
   ```bash
   ALLOW_SUPER_ADMIN_BOOTSTRAP=true npm run auth:bootstrap-admin
   ```

   For local verification email without an external provider, set `AUTH_DEV_MAIL_CAPTURE=true` in development and use the private `/dev-mail` inbox.

6. **Start the Development Server**
   ```bash
   npm run dev
   ```

---

## 3. Environment Variables

| Variable | Required | Default | Description |
| :--- | :--- | :--- | :--- |
| `NODE_ENV` | Yes | `development` | Execution environment (`development`, `test`, `production`) |
| `NEXT_PUBLIC_APP_NAME` | Yes | `property25` | Public marketplace name |
| `NEXT_PUBLIC_APP_URL` | Yes | `http://localhost:3000` | Canonical base URL for metadata, robots, and sitemap |
| `DATABASE_URL` | For DB | — | PostgreSQL connection URL (`postgresql://user:pass@host:5432/db`) |
| `DIRECT_URL` | Optional | — | Direct PostgreSQL URL for migrations when using connection pooling |
| `ALLOW_DEV_SEED` | Optional | `false` | Must be `"true"` in development to allow `npm run db:seed` |
| `AUTH_SECRET` | For auth | — | At least 32 random bytes for session/token HMACs and rate limits |
| `SESSION_COOKIE_NAME` | Optional | `bhumisetu_session` | Cookie identifier for authenticated sessions |
| `EMAIL_PROVIDER` | For production email | — | Set `resend` to enable real transactional email delivery |
| `RESEND_API_KEY`, `EMAIL_FROM` | For production email | — | Real Resend API credential and verified sender |
| `AUTH_DEV_MAIL_CAPTURE` | Local only | `false` | Set `true` in development to capture messages at `/dev-mail` |
| `AUTH_TRUST_PROXY_HEADERS` | Optional | `false` | Trust forwarded client IP only behind a proxy that overwrites headers |

---

## 4. Development & Verification Commands

```bash
# Type-check entire codebase
npm run typecheck

# Run ESLint with zero warnings allowed
npm run lint

# Run automated unit and smoke tests
npm test

# Build production bundle
npm run build

# Start production server
npm start
```

---

## 5. Current Implemented Scope (Phase 01) vs. Planned Modules

### Implemented in Phase 01
- **Modular Monolith Structure**: Clean separation across `src/app`, `src/components`, `src/modules`, `src/lib`, `src/validations`, and `prisma`.
- **Database Schema & Initial Migration**: 18 core models (`User`, `Organization`, `OrganizationMembership`, `Property`, `PropertyMedia`, `PropertyAmenity`, `Location`, `Project`, `Tower`, `Unit`, `Enquiry`, `SiteVisit`, `SavedProperty`, `SavedSearch`, `Subscription`, `Payment`, `Notification`, `AuditLog`) with initial SQL DDL in `prisma/migrations/20261108000000_init_foundation/migration.sql`.
- **Design System**: 21 UI primitives (`Button`, `Input`, `Select`, `Checkbox`, `RadioGroup`, `Tabs`, `Dialog`, `Sheet`, `DropdownMenu`, `Card`, `Badge`, `Tooltip`, `Toast`, `Skeleton`, `Table`, `Pagination`, `Breadcrumb`, `Avatar`, `EmptyState`, `ErrorState`, `LoadingState`) and 12 marketplace-specific components (`PropertyCard`, `PropertyImageGallery`, `PriceDisplay`, `LocationDisplay`, `PropertySpecifications`, `PropertyStatusBadge`, `SearchInput`, `BudgetSelector`, `PropertyTypeSelector`, `FilterSection`, `ResponsiveNavigation`, `SectionHeading`).
- **Public Marketplace (`/`, `/search`)**: Responsive sticky navigation with a working city selector; six search intents with database location suggestions, min/max budgets, and contextual filters; database-backed property/project results; category discovery, featured and newest property feeds, residential projects, location discovery, honest service/guide states, seller CTA, and a five-column footer.
- **Security & RBAC Foundation**: Server-side permission matrix supporting 12 platform roles and 5 organization membership roles.

### CMS Foundation (Prompt 02)
- **Additive PostgreSQL schema**: CMS pages, ordered sections, immutable revisions, site settings, header/footer navigation snapshots, and media asset metadata. Migration `20261115000000_add_cms_engine` does not alter or delete marketplace rows.
- **Protected admin surfaces**: `/admin/cms` and `/admin/audit-logs`, with server-side SUPER_ADMIN permission checks, draft editing, section validation, optimistic version conflicts, publication controls, revision restore, and paginated audit inspection.
- **Published public content**: Homepage hero copy, global SEO defaults, header/footer navigation, sitemap entries, and generic CMS pages read published snapshots only. Draft edits do not change public content until publish.
- **Media storage status**: Asset metadata can be listed, while binary upload stays disabled because this repo has no Cloudinary/S3 upload adapter. The API reports the provider setup state and does not accept fake uploads.
- **Authentication and onboarding (Prompt 03)**: Email-verified multi-role registration/login, server-side opaque sessions, recovery, profile/preferences/session management, role dashboards, broker/builder review, admin user controls, and interactive SUPER_ADMIN bootstrap are implemented. Public registration cannot grant admin roles. Email delivery requires Resend or explicitly enabled local capture; phone OTP is unavailable without an SMS provider.
- **Local database status**: The new migration is committed as SQL but was not applied in this workspace because Prisma's read-only migration status check failed in its schema engine without a diagnostic. See [`docs/DATABASE_MIGRATIONS.md`](./docs/DATABASE_MIGRATIONS.md).

### Planned for Subsequent Prompts (04–64)
Property submission, saved-item management, detailed CRM workspaces, organization KYC, and the wider Super Admin suite remain future modules. See [`docs/ROADMAP.md`](./docs/ROADMAP.md) for the complete 101-page plan.

---

## 6. Documentation Index

- [Architecture Guide (`docs/ARCHITECTURE.md`)](./docs/ARCHITECTURE.md)
- [Database & Schema Reference (`docs/DATABASE.md`)](./docs/DATABASE.md)
- [Design System Specification (`docs/DESIGN_SYSTEM.md`)](./docs/DESIGN_SYSTEM.md)
- [101-Page Product Roadmap (`docs/ROADMAP.md`)](./docs/ROADMAP.md)
- [Architectural Decision Records (`docs/DECISIONS.md`)](./docs/DECISIONS.md)
- [Changelog (`docs/CHANGELOG.md`)](./docs/CHANGELOG.md)
- [CMS contracts and editor behavior (`docs/CMS_CONTRACT.md`)](./docs/CMS_CONTRACT.md)
- [Database migration safety (`docs/DATABASE_MIGRATIONS.md`)](./docs/DATABASE_MIGRATIONS.md)
- [API contracts (`docs/API_CONTRACTS.md`)](./docs/API_CONTRACTS.md)
- [Security rules (`docs/SECURITY_RULES.md`)](./docs/SECURITY_RULES.md)
- [Authentication and session flow (`docs/AUTHENTICATION_FLOW.md`)](./docs/AUTHENTICATION_FLOW.md)
- [Role and permission matrix (`docs/ROLE_PERMISSION_MATRIX.md`)](./docs/ROLE_PERMISSION_MATRIX.md)
- [User onboarding flow (`docs/USER_ONBOARDING_FLOW.md`)](./docs/USER_ONBOARDING_FLOW.md)
- [Development rules (`docs/DEVELOPMENT_RULES.md`)](./docs/DEVELOPMENT_RULES.md)
- [Implementation log (`docs/IMPLEMENTATION_LOG.md`)](./docs/IMPLEMENTATION_LOG.md)

