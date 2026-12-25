# 16 — Notification Integration

## Existing Notification Architecture Preserved
- **Owner Top Bar Bell (`OwnerDashboardShell`):** Reuses `GlobalNotificationBell` pointing to `/dashboard/owner/notifications` (unread badge synced from server `listUserNotifications`) and `/dashboard/owner/settings`.
- **Inbound Owner Notifications (`src/modules/crm/enquiry-service.ts`):**
  - New buyer enquiry (`ENQUIRY_RECEIVED`) and new site visit request (`SITE_VISIT_REQUESTED`) create persistent `UserNotification` rows with `actionUrl: "/dashboard/owner/enquiries"`.
  - Buyer site visit cancellation (`SITE_VISIT_UPDATE`) notifies the property owner with `actionUrl: "/dashboard/owner/enquiries"`.
- **Outbound Buyer Notifications (`executeOwnerEnquiryAction`):**
  - When an owner runs `RESPOND_VISIT` (`CONFIRM`, `RESCHEDULE_REQUEST`, `DECLINE`, `COMPLETE`), the backend atomically creates a buyer `UserNotification` (`type: "SITE_VISIT_UPDATE"`, `actionUrl: "/dashboard/buyer/enquiries"`) when `enquiry.senderId` exists.
  - UI confirmation dialogs honestly state that an in-app Property25 account update is sent — never claiming SMS or WhatsApp delivery confirmation.
- **Cache Revalidation:** `PATCH /api/owner/enquiries/[id]` calls `revalidatePath("/dashboard/owner/enquiries")` and `revalidatePath("/dashboard/buyer/enquiries")`, keeping both owner and buyer workspaces synchronized.
- **Scope Boundary:** Granular owner notification preferences remain scheduled for Prompt 40 (`/dashboard/owner/settings` & `/dashboard/owner/notifications`).
