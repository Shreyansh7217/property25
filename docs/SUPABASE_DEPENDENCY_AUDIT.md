# BhumiSetu — Supabase & PostgreSQL Dependency Audit (`SUPABASE_DEPENDENCY_AUDIT.md`)

## 1. Repository Audit Findings

Before executing the MongoDB Atlas migration, the entire repository (`package.json`, `src/`, `scripts/`, `prisma/`, `tests/`) was audited for Supabase and PostgreSQL dependencies:

| Dependency Category | Pre-Migration Status | Post-Migration Status |
|---|---|---|
| **Supabase JS SDK (`@supabase/supabase-js`)** | Not present in repository | None |
| **Supabase Auth (`supabase.auth`)** | Not used (uses custom HTTP-only cookie session + `scrypt` password hashing in `src/lib/auth/`) | Migrated persistence to MongoDB `users`, `authentication_sessions`, `auth_tokens`, `auth_rate_limit_buckets` |
| **Supabase Storage** | Not used (uses Cloudinary CDN + local dev storage adapter in `src/modules/media/`) | Preserved Cloudinary CDN; migrated metadata to MongoDB `cms_assets`, `media_folders`, `media_references` |
| **Supabase Realtime** | Not used | None |
| **Supabase Row Level Security (RLS)** | Not used (all RBAC & ownership checks enforced server-side in Next.js services) | Server-side RBAC, ownership validation, and Feature Lock checks preserved 100% |
| **Prisma Client (`@prisma/client` & `prisma`)** | Used in 52 files + `src/lib/db/client.ts` | Replaced with Mongoose ODM (`src/models/`, `src/lib/db/mongodb.ts`, `src/lib/db/mongoose-adapter.ts`, `src/lib/db/types.ts`); removed from `package.json` runtime & build scripts |
| **Raw SQL (`$queryRaw` / `$executeRaw`)** | Used in 2 files: `src/lib/db/health.ts` (`SELECT 1`) and `src/modules/auth/rate-limit.ts` (`INSERT INTO "AuthRateLimitBucket" ... ON CONFLICT`) | Replaced with native MongoDB `db.admin().ping()` in `src/lib/db/health.ts` and native Mongoose document operations in `src/modules/auth/rate-limit.ts` |
