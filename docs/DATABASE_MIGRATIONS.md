# Database Migration Safety

## Authentication migration

`prisma/migrations/20261115170000_add_multi_role_auth/migration.sql` adds the `ADMIN` platform role and authentication/profile/role-verification tables. It preserves existing users and compatibility role arrays, then backfills role assignments and account profiles. Existing broker and builder grants are marked pending review, so the migration does not silently approve professional accounts. No reset or destructive DDL is part of this migration.

## Current migration

`prisma/migrations/20261115000000_add_cms_engine/migration.sql` is additive. It creates five CMS enum types and six new tables (`CmsPage`, `CmsSection`, `CmsRevision`, `CmsSiteSettings`, `CmsNavigationMenu`, `CmsAsset`) with indexes and foreign keys. It does not alter or delete existing users, organizations, properties, enquiries, or financial records.

The migration intentionally has no default content DML. Initial BhumiSetu CMS content is inserted by the existing development-only seed after migration; the seed creates no user or listing records and never overwrites an existing CMS row.

## Apply procedure

```bash
npx prisma validate
npx prisma migrate status
npm run db:migrate:deploy
npm run db:generate
```

Do not use `prisma migrate reset`, `db push --force-reset`, or SQL `DROP`/`TRUNCATE` for routine setup. Review `DATABASE_URL` locally without copying it into logs. For production, take the normal database backup and run the same committed migration through the deployment process.

## Local apply status

At implementation time, read-only `npx prisma migrate status` identified the configured target `bhumisetu_dev` on localhost but failed in Prisma's schema engine with an empty engine error. No migration was applied and no database reset was attempted. Re-run the read-only status command and inspect the local PostgreSQL/Prisma setup, then deploy the committed migration. The application build and `prisma generate` do not apply migrations.

---

## Prompt 05 Migration

- **Migration**: `prisma/migrations/20261116000000_add_taxonomy_fields_locations/migration.sql`
- **Changes**: Additive creation of 6 enums, 17 taxonomy/field/location tables, `CmsSectionType` enum extensions (`CATEGORY_SHOWCASE`, `LOCATION_SHOWCASE`, `CATEGORY_BROWSE_CONFIG`), and nullable normalized foreign keys/indexes on `Property` and `Location`. Zero destructive table/column drops.
- **Database Status**: Verified applied against local PostgreSQL (`bhumisetu_dev` at `localhost:5432`) via `npx prisma migrate status` (`9 migrations found`, `Database schema is up to date!`) including `20261116230000_add_owner_dashboard_analytics_revisions` (OwnerProfile public fields, Property `pendingRevision*`/`viewsTotal`/`uniqueViewsTotal`, `PropertyPostingSettings` owner flags, `PropertyAnalyticsDaily`, `PropertyViewDeduplication`, and `OWNER_DASHBOARD_CONFIG` enum value).
