# BhumiSetu — Data Migration Report (`DATA_MIGRATION_REPORT.md`)

## 1. Migration Execution Summary

- **Source Database**: `bhumisetu_dev` (PostgreSQL 16)
- **Target Database**: `bhumisetu_dev` (MongoDB 7 / Mongoose 8)
- **Backup File**: `storage/migration-backups/postgres-backup.json` (`export-summary.json`)
- **Transformed File**: `storage/migration-backups/mongodb-transformed.json`
- **Import Checkpoint**: `storage/migration-backups/import-checkpoint.json`
- **Total Domain Models Audited & Migrated**: **95 models**
- **Total Records Exported from PostgreSQL**: **2,632 records**
- **Total Documents Imported into MongoDB**: **2,632 documents**
- **Failed Records**: **0**

## 2. Non-Empty Collection Migration Breakdown

| Model / Collection | PostgreSQL Count | MongoDB Count | Status |
|---|---|---|---|
| `User` (`users`) | 8 | 8 | 100% Migrated |
| `RoleAssignment` (`role_assignments`) | 17 | 17 | 100% Migrated |
| `UserProfile` (`user_profiles`) | 8 | 8 | 100% Migrated |
| `OwnerProfile` (`owner_profiles`) | 1 | 1 | 100% Migrated |
| `BrokerProfile` (`broker_profiles`) | 3 | 3 | 100% Migrated |
| `BuilderProfile` (`builder_profiles`) | 1 | 1 | 100% Migrated |
| `BusinessVerification` (`business_verifications`) | 4 | 4 | 100% Migrated |
| `AuthenticationSession` (`authentication_sessions`) | 70 | 70 | 100% Migrated |
| `AuthRateLimitBucket` (`auth_rate_limit_buckets`) | 1 | 1 | 100% Migrated |
| `UserNotificationPreference` (`user_notification_preferences`) | 8 | 8 | 100% Migrated |
| `Organization` (`organizations`) | 2 | 2 | 100% Migrated |
| `OrganizationMembership` (`organization_memberships`) | 3 | 3 | 100% Migrated |
| `OrganizationInvitation` (`organization_invitations`) | 1 | 1 | 100% Migrated |
| `PropertyAssignment` (`property_assignments`) | 2 | 2 | 100% Migrated |
| `EnquiryAssignment` (`enquiry_assignments`) | 1 | 1 | 100% Migrated |
| `Location` (`locations`) | 7 | 7 | 100% Migrated + GeoJSON |
| `Project` (`projects`) | 1 | 1 | 100% Migrated + GeoJSON |
| `Property` (`properties`) | 8 | 8 | 100% Migrated + GeoJSON |
| `PropertyMedia` (`property_medias`) | 13 | 13 | 100% Migrated |
| `PropertyModerationHistory` (`property_moderation_histories`) | 4 | 4 | 100% Migrated |
| `PropertyStatusHistory` (`property_status_histories`) | 4 | 4 | 100% Migrated |
| `PropertyPostingSettings` (`property_posting_settings`) | 1 | 1 | 100% Migrated |
| `PropertyAnalyticsDaily` (`property_analytics_dailies`) | 88 | 88 | 100% Migrated |
| `PropertyViewDeduplication` (`property_view_deduplications`) | 15 | 15 | 100% Migrated |
| `PropertyAmenity` (`property_amenities`) | 10 | 10 | 100% Migrated |
| `Enquiry` (`enquiries`) | 5 | 5 | 100% Migrated |
| `SiteVisit` (`site_visits`) | 2 | 2 | 100% Migrated |
| `Lead` (`leads`) | 5 | 5 | 100% Migrated |
| `LeadActivity` (`lead_activities`) | 4 | 4 | 100% Migrated |
| `LeadNote` (`lead_notes`) | 1 | 1 | 100% Migrated |
| `LeadFollowUp` (`lead_follow_ups`) | 1 | 1 | 100% Migrated |
| `NotificationOutboxEvent` (`notification_outbox_events`) | 42 | 42 | 100% Migrated |
| `CrmPlatformSettings` (`crm_platform_settings`) | 1 | 1 | 100% Migrated |
| `SavedProperty` (`saved_properties`) | 4 | 4 | 100% Migrated |
| `SavedSearch` (`saved_searches`) | 4 | 4 | 100% Migrated |
| `Notification` (`notifications`) | 38 | 38 | 100% Migrated |
| `NotificationTemplate` (`notification_templates`) | 22 | 22 | 100% Migrated |
| `SavedSearchAlertMatch` (`saved_search_alert_matches`) | 4 | 4 | 100% Migrated |
| `NotificationPlatformSettings` (`notification_platform_settings`) | 1 | 1 | 100% Migrated |
| `AuditLog` (`audit_logs`) | 148 | 148 | 100% Migrated |
| `CmsPage` (`cms_pages`) | 33 | 33 | 100% Migrated |
| `CmsSection` (`cms_sections`) | 62 | 62 | 100% Migrated |
| `CmsRevision` (`cms_revisions`) | 34 | 34 | 100% Migrated |
| `CmsSiteSettings` (`cms_site_settings`) | 1 | 1 | 100% Migrated |
| `CmsNavigationMenu` (`cms_navigation_menus`) | 2 | 2 | 100% Migrated |
| `CmsAsset` (`cms_assets`) | 28 | 28 | 100% Migrated |
| `MediaFolder` (`media_folders`) | 14 | 14 | 100% Migrated |
| `MediaTag` (`media_tags`) | 15 | 15 | 100% Migrated |
| `MediaAssetTag` (`media_asset_tags`) | 33 | 33 | 100% Migrated |
| `MediaReference` (`media_references`) | 39 | 39 | 100% Migrated |
| `MediaPlatformSettings` (`media_platform_settings`) | 1 | 1 | 100% Migrated |
| `BrandingConfiguration` (`branding_configurations`) | 1 | 1 | 100% Migrated |
| `ListingPurpose` (`listing_purposes`) | 3 | 3 | 100% Migrated |
| `PropertyCategoryDefinition` (`property_category_definitions`) | 6 | 6 | 100% Migrated |
| `PropertyCategoryPurpose` (`property_category_purposes`) | 13 | 13 | 100% Migrated |
| `PropertyTypeDefinition` (`property_type_definitions`) | 43 | 43 | 100% Migrated |
| `PropertyTypeCategoryContext` (`property_type_category_contexts`) | 4 | 4 | 100% Migrated |
| `PropertyTypePurpose` (`property_type_purposes`) | 89 | 89 | 100% Migrated |
| `PropertyFieldDefinition` (`property_field_definitions`) | 52 | 52 | 100% Migrated |
| `PropertyFieldOption` (`property_field_options`) | 66 | 66 | 100% Migrated |
| `PropertyTypeField` (`property_type_fields`) | 627 | 627 | 100% Migrated |
| `Country` (`countries`) | 1 | 1 | 100% Migrated |
| `State` (`states`) | 8 | 8 | 100% Migrated |
| `City` (`cities`) | 12 | 12 | 100% Migrated + GeoJSON |
| `Locality` (`localities`) | 27 | 27 | 100% Migrated + GeoJSON |
| `SubLocality` (`sub_localities`) | 9 | 9 | 100% Migrated + GeoJSON |
| `SearchRegion` (`search_regions`) | 1 | 1 | 100% Migrated |
| `SearchRegionCity` (`search_region_cities`) | 6 | 6 | 100% Migrated |
| `LocationAlias` (`location_aliases`) | 16 | 16 | 100% Migrated |
| `SearchPreset` (`search_presets`) | 8 | 8 | 100% Migrated |
| `ContentCategory` (`content_categories`) | 15 | 15 | 100% Migrated |
| `ContentTag` (`content_tags`) | 10 | 10 | 100% Migrated |
| `EditorialArticle` (`editorial_articles`) | 26 | 26 | 100% Migrated |
| `EditorialArticleTag` (`editorial_article_tags`) | 45 | 45 | 100% Migrated |
| `EditorialRevision` (`editorial_revisions`) | 26 | 26 | 100% Migrated |
| `FaqCategory` (`faq_categories`) | 9 | 9 | 100% Migrated |
| `FaqItem` (`faq_items`) | 20 | 20 | 100% Migrated |
| `CmsRedirect` (`cms_redirects`) | 5 | 5 | 100% Migrated |
| `SeoGlobalConfig` (`seo_global_configs`) | 1 | 1 | 100% Migrated |
| `SeoLocationMetadata` (`seo_location_metadatas`) | 6 | 6 | 100% Migrated |
| `SystemTelemetryEvent` (`system_telemetry_events`) | 652 | 652 | 100% Migrated |
