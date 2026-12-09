# BhumiSetu — Data Validation & Reference Reconciliation Report (`DATA_VALIDATION_REPORT.md`)

## 1. Automated Validation Results (`scripts/migration/validate-migration.ts`)

- **Models Verified**: `95 / 95`
- **PostgreSQL Total Records**: `2,632`
- **MongoDB Total Documents**: `2,632`
- **Count Mismatches**: `0`
- **Property Slug Parity**: `PASS (8/8 public & draft property slugs identical)`
- **Property Price Parity**: `PASS (8/8 property prices identical)`
- **GeoJSON Spatial Enrichment**: `PASS (8/8 properties enriched with locationPoint: { type: "Point", coordinates: [lng, lat] })`
- **Super Admin Account Integrity**: `PASS (admin@bhumisetu.in preserved with SUPER_ADMIN role & scrypt password hash)`
- **CMS Pages, Sections & Revisions Parity**: `PASS (33 pages, 62 sections, 34 revisions)`
- **Media Assets & References Parity**: `PASS (28 assets, 14 folders, 39 media references)`

## 2. Foreign Reference Reconciliation (`scripts/migration/reconcile-references.ts`)

- **Total Cross-Collection References Audited**: `2,688`
- **Broken or Orphaned References**: `0`
- **Report Artifact**: `storage/migration-backups/reference-reconciliation.json`
