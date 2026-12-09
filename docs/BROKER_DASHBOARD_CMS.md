# Broker & Agency Dashboard CMS Contract

## Page & Section Definition

- **CMS Page Slug**: `broker-dashboard` (`noIndex: true`)
- **Primary Section Type**: `BROKER_DASHBOARD_CONFIG` (`src/validations/cms.ts`, `DEFAULT_BROKER_DASHBOARD_CMS_CONFIG` in `src/validations/broker-dashboard.ts`)
- **Supporting Section**: `FAQ` (reusing BhumiSetu's standardized `FAQ` section payload)

## Managed Fields (`BROKER_DASHBOARD_CONFIG`)

1. **Workspace Hero & Onboarding Copy**: `welcomeEyebrow`, `welcomeHeading`, `welcomeSubtitle`, `onboardingTitle`, `onboardingDescription`, `onboardingCtaLabel`, `bannerImageUrl`, `bannerImageAlt`.
2. **Module Copy**: `inventoryTitle`, `inventoryIntro`, `inventoryEmptyHeading`, `inventoryEmptyDescription`, `agencyTitle`, `agencyOnboardingDescription`, `teamHeading`, `invitationGuidance`, `roleExplanationCopy`, `crmHeading`, `crmIntro`, `crmEmptyTitle`, `crmEmptyDescription`, `analyticsHeading`, `analyticsMetricsNote`, `analyticsEmptyDescription`, `profileGuidance`, `settingsGuidance`, `verificationNoticeTitle`, `verificationNoticeBody`.
3. **Feature Visibility Flags**: `showAnalyticsWidget`, `showAssignedSection`, `showAgencyActivity`, `showCrmSection`, `showVerificationBanner`.
4. **Action Registry & Metadata**: `quickActions` (`max 6`, validated safe internal/https hrefs), `seoTitle`, `seoDescription`.

## Publishing & Caching

- Managed via **Admin CMS Studio (`Broker Dashboard` tab)** or dedicated route `/admin/website/broker-dashboard` (`BrokerDashboardCmsEditor`).
- Supports full `Save Draft` -> `Save & Publish` -> `Revision History` -> `Restore Draft` workflows with optimistic locking (`expectedVersion`).
- Publishing/unpublishing triggers `revalidatePath("/dashboard/broker")` cleanly.
- If unpublished or omitted, `getPublishedBrokerDashboardCmsConfig()` falls back safely to `DEFAULT_BROKER_DASHBOARD_CMS_CONFIG`.
