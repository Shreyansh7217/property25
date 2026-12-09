# BhumiSetu — Database Cutover & Rollback Plan (`DATABASE_ROLLBACK_PLAN.md`)

See [DEPLOYMENT_GUIDE.md](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/docs/DEPLOYMENT_GUIDE.md) Section 4 for the step-by-step cutover and rollback procedure.
- Full pre-cutover PostgreSQL export snapshot is stored at `storage/migration-backups/postgres-backup.json` (`2,632` records across `95` models).
- The original PostgreSQL database remains untouched and preserved as a protected recovery source.
