# User Notification Preferences (`/dashboard/settings/notifications`)

## 1. Multi-Channel Preference Matrix

Managed via `NotificationPreferencesConsole` (`src/components/notifications/notification-preferences-console.tsx`) and persisted in `UserNotificationPreference` (`src/modules/notifications/service.ts`):

| Activity Category | In-App | Email | SMS (DLT) | WhatsApp | Default |
| --- | --- | --- | --- | --- | --- |
| Property Listing Activity | `inAppProperties` | `emailProperties` | `smsProperties` | `whatsappProperties` | In-App + Email ON |
| Enquiries & Lead Assignments | `inAppEnquiriesLeads` | `emailEnquiries` | `smsEnquiriesLeads` | `whatsappEnquiriesLeads` | In-App + Email + WhatsApp ON |
| Site Visits & Appointments | `inAppSiteVisits` | `emailSiteVisits` | `smsSiteVisits` | `whatsappSiteVisits` | In-App + Email + WhatsApp ON |
| CRM Follow-Up Reminders | `inAppFollowUps` | `emailFollowUps` | `smsFollowUps` | `whatsappFollowUps` | In-App + Email ON |
| Saved-Search Alerts | `inAppSavedSearches` | `emailSavedSearches` | `smsSavedSearches` | `whatsappSavedSearches` | In-App + Email ON (`DAILY` digest) |
| Agency & Team Membership | `inAppAgency` | `emailAgency` | — | — | In-App + Email ON |
| Support Ticket Updates | `inAppSupport` | `emailSupport` | — | — | In-App + Email ON |
| Account Security & Verification | Locked ON | Locked ON | Locked ON | — | Mandatory (`securityAlerts: true`) |

## 2. Digest, Quiet Hours & Separate Marketing Consent

- **Digest Frequency (`digestFrequency`)**: `INSTANT`, `DAILY`, `WEEKLY`, or `OFF`.
- **Quiet Hours (`quietHoursEnabled`)**: Configurable window (default `22:00` to `08:00` in `Asia/Kolkata`) for non-urgent SMS/WhatsApp reminders.
- **Preferred Locale (`preferredLocale`)**: `en-IN` or `hi-IN`.
- **Separate Marketing Consent (`marketingOptIn`)**: Strictly separated from transactional property/enquiry/visit messages.
- **Two-Stage Enforcement**: Preferences are checked both when a notification event is dispatched (`dispatchNotificationEvent`) and again immediately before the outbox worker dispatches an external job (`processNotificationOutboxBatch`).
