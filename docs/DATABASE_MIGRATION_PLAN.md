# BhumiSetu — Database Migration Plan & Execution Log (`DATABASE_MIGRATION_PLAN.md` & `IMPLEMENTATION_LOG.md`)

## 1. Migration Plan Executed

1. **Phase 1 (Audit)**: Audited all 95 database models, 59 enums, 52 service/route files importing `@prisma/client`, and 2 raw SQL queries (`src/lib/db/health.ts` and `src/modules/auth/rate-limit.ts`).
2. **Phase 2 (MongoDB Atlas Connection)**: Implemented [src/lib/db/mongodb.ts](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/lib/db/mongodb.ts) with Mongoose connection pooling, hot-reload singleton caching, failure cooldown protection, and `checkMongoDatabaseHealth()`.
3. **Phase 3 & 4 (Mongoose Schema & Model Architecture)**: Implemented [src/models/registry.ts](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/models/registry.ts) and domain model files under `src/models/` with string `_id`/`id` preservation, unique constraints, compound indexes, and `2dsphere` GeoJSON indexes (`[longitude, latitude]`).
4. **Phase 5 (Safe Existing Data Migration)**:
   - Exported all **2,632 records** across **95 models** from PostgreSQL (`bhumisetu_dev`) to `storage/migration-backups/postgres-backup.json` via [scripts/migration/export-postgres.ts](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/scripts/migration/export-postgres.ts).
   - Transformed all 2,632 records with GeoJSON `locationPoint` enrichment via [scripts/migration/transform-data.ts](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/scripts/migration/transform-data.ts).
   - Validated dry-run and imported all 2,632 documents into MongoDB (`bhumisetu_dev`) with 0 failures via [scripts/migration/import-mongodb.ts](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/scripts/migration/import-mongodb.ts).
   - Verified 100% count, slug, price, and foreign-reference parity (`2,688` references checked, `0` broken) via [scripts/migration/validate-migration.ts](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/scripts/migration/validate-migration.ts) and [scripts/migration/reconcile-references.ts](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/scripts/migration/reconcile-references.ts).
5. **Phase 6–19 (Active Runtime Cutover to Mongoose)**:
   - Replaced `src/lib/db/client.ts` with the Mongoose relational/transactional engine ([src/lib/db/mongoose-adapter.ts](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/lib/db/mongoose-adapter.ts)) and native TypeScript domain types ([src/lib/db/types.ts](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/lib/db/types.ts)).
   - Replaced all 52 `@prisma/client` imports with `@/lib/db/types` and removed `@prisma/client` and `prisma` from `package.json`.
   - Stopped the PostgreSQL container (`docker stop bhumisetu-postgres`) and verified the full production build (`npm run build`) and live production server (`npm run start`) running 100% on MongoDB + Mongoose.
