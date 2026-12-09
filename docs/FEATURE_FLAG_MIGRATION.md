# BhumiSetu — Feature Flag Migration (`FEATURE_FLAG_MIGRATION.md`)

See [DEPLOYMENT_GUIDE.md](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/docs/DEPLOYMENT_GUIDE.md) Section 2 for full Feature Flag migration details.
- Feature lock/unlock states are persisted in MongoDB collection `platform_feature_flags` via `PlatformFeatureFlagModel` ([src/models/FeatureFlag.ts](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/models/FeatureFlag.ts)) and governed by [src/modules/features/service.ts](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/modules/features/service.ts) with environment isolation (`environment` key) and immutable `audit_logs` records.
