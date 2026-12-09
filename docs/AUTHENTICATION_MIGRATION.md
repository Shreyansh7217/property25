# BhumiSetu — Authentication Migration (`AUTHENTICATION_MIGRATION.md`)

See [DEPLOYMENT_GUIDE.md](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/docs/DEPLOYMENT_GUIDE.md) Section 1 for full authentication migration details.
- Users, `scrypt` password hashes, role assignments (`SUPER_ADMIN`, `ADMIN`, `OWNER`, `BROKER`, `BUILDER`, `BUYER`, `TENANT`), opaque session tokens (`authentication_sessions`), verification tokens (`auth_tokens`), and rate-limit buckets (`auth_rate_limit_buckets`) are persisted in MongoDB via Mongoose (`src/models/User.ts`, `src/modules/auth/identity-service.ts`, `src/modules/auth/rate-limit.ts`).
