import type {
  NotificationCategory,
  NotificationPriority,
  NotificationType,
  PrismaClient,
} from "@/lib/db/types";
import { ensureDefaultNotificationTemplatesSeeded } from "@/modules/notifications/admin-service";
import { DEFAULT_NOTIFICATIONS_CMS_CONFIG } from "@/modules/notifications/service";

export async function seedNotificationCommunicationEngine(prisma: PrismaClient) {
  // 1. Seed default NotificationPlatformSettings
  await prisma.notificationPlatformSettings.upsert({
    where: { id: "default" },
    update: {},
    create: { id: "default" },
  });

  // 2. Seed all 22 default communication templates
  await ensureDefaultNotificationTemplatesSeeded();

  // 3. Seed canonical CMS page for /admin/website/notifications (slug: "notifications")
  const notifCmsPayload = DEFAULT_NOTIFICATIONS_CMS_CONFIG;
  const existingNotifPage = await prisma.cmsPage.findUnique({
    where: { slug: "notifications" },
  });

  if (!existingNotifPage) {
    await prisma.cmsPage.create({
      data: {
        slug: "notifications",
        publishedSlug: "notifications",
        title: "Notification & Communication Center CMS",
        summary:
          "Editorial copy, preferences guidance, and email branding configuration for the property25 notification engine.",
        status: "PUBLISHED",
        noIndex: true,
        draftVersion: 1,
        publishedVersion: 1,
        publishedAt: new Date(),
        publishedContent: {
          slug: "notifications",
          title: "Notification & Communication Center CMS",
          sections: [
            {
              key: "notifications-config-main",
              type: "NOTIFICATIONS_CONFIG",
              heading: "Notification Center & Email Branding Configuration",
              sortOrder: 0,
              isEnabled: true,
              payload: notifCmsPayload,
            },
          ],
        },
        sections: {
          create: [
            {
              key: "notifications-config-main",
              type: "NOTIFICATIONS_CONFIG",
              heading: "Notification Center & Email Branding Configuration",
              sortOrder: 0,
              isEnabled: true,
              payload: notifCmsPayload,
            },
          ],
        },
      },
    });
  }

  // 4. Resolve seeded role users and sample property/lead entities
  const users = await prisma.user.findMany({
    where: { deletedAt: null },
    select: { id: true, email: true, fullName: true, roles: true },
  });

  const findUserByRole = (role: string) =>
    users.find((u) => (u.roles as string[]).includes(role)) ?? users[0];

  const buyerUser = findUserByRole("BUYER");
  const tenantUser = findUserByRole("TENANT") ?? buyerUser;
  const ownerUser = findUserByRole("OWNER") ?? buyerUser;
  const brokerUser = findUserByRole("BROKER") ?? ownerUser;
  const agencyAdminUser = findUserByRole("AGENCY_ADMIN") ?? brokerUser;
  const builderUser = findUserByRole("BUILDER") ?? ownerUser;
  const superAdminUser = findUserByRole("SUPER_ADMIN") ?? users[0];

  const sampleProperty = await prisma.property.findFirst({
    where: { deletedAt: null },
    select: { id: true, slug: true, title: true, referenceCode: true },
  });
  const sampleLead = await prisma.lead.findFirst({
    select: { id: true, enquiryId: true },
  });

  const propTitle = sampleProperty?.title ?? "Sea-Facing 3 BHK Residence in Worli";
  const propRef = sampleProperty?.referenceCode ?? "BHM-DEMO-101";
  const propSlug = sampleProperty?.slug ?? "";

  const demoNotifications: Array<{
    idempotencyKey: string;
    userId: string | undefined;
    type: NotificationType;
    eventKey: string;
    category: NotificationCategory;
    priority: NotificationPriority;
    title: string;
    body: string;
    actionUrl: string;
    relatedEntityType: string;
    relatedEntityId: string;
    isRead: boolean;
  }> = [
    {
      idempotencyKey: "demo-seed:buyer-enquiry-ack",
      userId: buyerUser?.id,
      type: "ENQUIRY_RECEIVED",
      eventKey: "ENQUIRY_ACKNOWLEDGED",
      category: "ENQUIRIES",
      priority: "NORMAL",
      title: `Enquiry Confirmed: ${propTitle}`,
      body: `Your enquiry for "${propTitle}" (${propRef}) has been shared with the verified advertiser.`,
      actionUrl: "/dashboard/buyer/enquiries",
      relatedEntityType: "Property",
      relatedEntityId: sampleProperty?.id ?? "demo_prop_1",
      isRead: false,
    },
    {
      idempotencyKey: "demo-seed:buyer-visit-confirmed",
      userId: buyerUser?.id,
      type: "SITE_VISIT_UPDATE",
      eventKey: "SITE_VISIT_CONFIRMED",
      category: "SITE_VISITS",
      priority: "HIGH",
      title: `Site Visit Confirmed: ${propTitle}`,
      body: `Your site visit appointment for "${propTitle}" is confirmed. Check your schedule for visit instructions.`,
      actionUrl: "/dashboard/buyer/enquiries",
      relatedEntityType: "Property",
      relatedEntityId: sampleProperty?.id ?? "demo_prop_1",
      isRead: false,
    },
    {
      idempotencyKey: "demo-seed:tenant-saved-search-match",
      userId: tenantUser?.id,
      type: "SAVED_SEARCH_ALERT",
      eventKey: "SAVED_SEARCH_DIGEST",
      category: "SAVED_SEARCHES",
      priority: "NORMAL",
      title: "3 New Listings Match Your Saved Search",
      body: "3 newly verified residential rental listings match your saved search criteria on property25.",
      actionUrl: "/search?intent=rent",
      relatedEntityType: "SavedSearch",
      relatedEntityId: "demo_search_1",
      isRead: true,
    },
    {
      idempotencyKey: "demo-seed:owner-property-approved",
      userId: ownerUser?.id,
      type: "LISTING_MODERATION",
      eventKey: "PROPERTY_APPROVED",
      category: "PROPERTIES",
      priority: "HIGH",
      title: `Approved & Published: ${propTitle}`,
      body: `Your property listing "${propTitle}" (${propRef}) passed moderation review and is now live.`,
      actionUrl: propSlug ? `/property/${propSlug}` : "/dashboard/owner/properties",
      relatedEntityType: "Property",
      relatedEntityId: sampleProperty?.id ?? "demo_prop_1",
      isRead: false,
    },
    {
      idempotencyKey: "demo-seed:owner-new-enquiry",
      userId: ownerUser?.id,
      type: "ENQUIRY_RECEIVED",
      eventKey: "ENQUIRY_RECEIVED",
      category: "ENQUIRIES",
      priority: "HIGH",
      title: `New Buyer Enquiry on ${propTitle}`,
      body: `A verified buyer submitted an enquiry for "${propTitle}" (${propRef}). Open your Owner Enquiry Inbox to respond.`,
      actionUrl: "/dashboard/owner/enquiries",
      relatedEntityType: "Property",
      relatedEntityId: sampleProperty?.id ?? "demo_prop_1",
      isRead: true,
    },
    {
      idempotencyKey: "demo-seed:broker-lead-assigned",
      userId: brokerUser?.id,
      type: "LEAD_ASSIGNED",
      eventKey: "LEAD_ASSIGNED",
      category: "LEADS",
      priority: "HIGH",
      title: `Lead Assigned: ${propTitle}`,
      body: `A high-intent buyer lead for "${propTitle}" has been assigned to your brokerage CRM queue.`,
      actionUrl: sampleLead ? `/dashboard/broker/leads/${sampleLead.id}` : "/dashboard/broker/leads",
      relatedEntityType: "Lead",
      relatedEntityId: sampleLead?.id ?? "demo_lead_1",
      isRead: false,
    },
    {
      idempotencyKey: "demo-seed:broker-followup-due",
      userId: brokerUser?.id,
      type: "FOLLOW_UP_REMINDER",
      eventKey: "FOLLOW_UP_DUE",
      category: "FOLLOW_UPS",
      priority: "HIGH",
      title: `Follow-Up Due: ${propTitle}`,
      body: `Scheduled callback follow-up for "${propTitle}" (${propRef}) is due today in IST.`,
      actionUrl: "/dashboard/broker/leads",
      relatedEntityType: "Lead",
      relatedEntityId: sampleLead?.id ?? "demo_lead_1",
      isRead: false,
    },
    {
      idempotencyKey: "demo-seed:agency-invitation-accepted",
      userId: agencyAdminUser?.id,
      type: "AGENCY_UPDATE",
      eventKey: "AGENCY_MEMBERSHIP_ACCEPTED",
      category: "AGENCY",
      priority: "NORMAL",
      title: "Agency Team Member Joined",
      body: "An invited portfolio agent accepted your agency invitation and is now active in Team Members.",
      actionUrl: "/dashboard/broker/agency/team",
      relatedEntityType: "Organization",
      relatedEntityId: "demo_agency_1",
      isRead: true,
    },
    {
      idempotencyKey: "demo-seed:builder-listing-published",
      userId: builderUser?.id,
      type: "LISTING_MODERATION",
      eventKey: "PROPERTY_PUBLISHED",
      category: "PROPERTIES",
      priority: "NORMAL",
      title: `Builder Inventory Active: ${propTitle}`,
      body: `Your builder inventory listing "${propTitle}" (${propRef}) is active in marketplace search.`,
      actionUrl: "/dashboard/builder/properties",
      relatedEntityType: "Property",
      relatedEntityId: sampleProperty?.id ?? "demo_prop_1",
      isRead: true,
    },
    {
      idempotencyKey: "demo-seed:admin-moderation-queue",
      userId: superAdminUser?.id,
      type: "LISTING_MODERATION",
      eventKey: "ADMIN_MODERATION_REQUEST",
      category: "SYSTEM",
      priority: "HIGH",
      title: "Moderation Queue: Listing & Verification Activity",
      body: "Review pending property submissions, business verifications, and communication delivery health from the Admin Workspace.",
      actionUrl: "/admin/notifications",
      relatedEntityType: "System",
      relatedEntityId: "admin_overview",
      isRead: false,
    },
  ];

  for (const item of demoNotifications) {
    if (!item.userId) continue;
    await prisma.notification.upsert({
      where: { idempotencyKey: item.idempotencyKey },
      update: {},
      create: {
        userId: item.userId,
        type: item.type,
        eventKey: item.eventKey,
        category: item.category,
        priority: item.priority,
        title: item.title,
        body: item.body,
        actionUrl: item.actionUrl,
        relatedEntityType: item.relatedEntityType,
        relatedEntityId: item.relatedEntityId,
        idempotencyKey: item.idempotencyKey,
        isDemo: true,
        readAt: item.isRead ? new Date() : null,
      },
    });
  }

  // 5. Seed explicitly labeled SIMULATED demo delivery logs (never dispatches real external messages)
  const demoOutboxLogs: Array<{
    idempotencyKey: string;
    channel: "EMAIL" | "SMS" | "WHATSAPP";
    category: NotificationCategory;
    eventType: string;
    recipientEmail: string | null;
    recipientPhone: string | null;
    recipientUserId: string | undefined;
    templateCode: string;
  }> = [
    {
      idempotencyKey: "demo-outbox:email:property-approved",
      channel: "EMAIL",
      category: "PROPERTIES",
      eventType: "PROPERTY_APPROVED",
      recipientEmail: ownerUser?.email ?? "owner@avenueindia.local",
      recipientPhone: null,
      recipientUserId: ownerUser?.id,
      templateCode: "property_approved",
    },
    {
      idempotencyKey: "demo-outbox:email:enquiry-received",
      channel: "EMAIL",
      category: "ENQUIRIES",
      eventType: "ENQUIRY_RECEIVED",
      recipientEmail: brokerUser?.email ?? "broker@avenueindia.local",
      recipientPhone: null,
      recipientUserId: brokerUser?.id,
      templateCode: "new_enquiry_received",
    },
    {
      idempotencyKey: "demo-outbox:whatsapp:visit-confirmed",
      channel: "WHATSAPP",
      category: "SITE_VISITS",
      eventType: "SITE_VISIT_CONFIRMED",
      recipientEmail: null,
      recipientPhone: "+919000000101",
      recipientUserId: buyerUser?.id,
      templateCode: "site_visit_confirmed",
    },
    {
      idempotencyKey: "demo-outbox:sms:visit-reminder",
      channel: "SMS",
      category: "SITE_VISITS",
      eventType: "SITE_VISIT_REMINDER",
      recipientEmail: null,
      recipientPhone: "+919000000102",
      recipientUserId: buyerUser?.id,
      templateCode: "site_visit_reminder",
    },
  ];

  for (const log of demoOutboxLogs) {
    await prisma.notificationOutboxEvent.upsert({
      where: { idempotencyKey: log.idempotencyKey },
      update: {},
      create: {
        idempotencyKey: log.idempotencyKey,
        channel: log.channel,
        category: log.category,
        priority: "NORMAL",
        eventType: log.eventType,
        recipientEmail: log.recipientEmail,
        recipientPhone: log.recipientPhone,
        recipientUserId: log.recipientUserId ?? null,
        entityType: "Property",
        entityId: sampleProperty?.id ?? "demo_prop_1",
        templateCode: log.templateCode,
        templateVersion: 1,
        status: "SIMULATED",
        attemptCount: 1,
        maxAttempts: 3,
        providerName: "demo-sandbox-guard",
        providerMessageId: `sim_demo_${log.channel.toLowerCase()}`,
        sentAt: new Date(),
        processedAt: new Date(),
        isDemo: true,
        payload: {
          subject: `[DEMO SIMULATED] ${log.eventType}`,
          heading: `Simulated ${log.channel} Dispatch`,
          body: "Demonstration delivery log record (no external message sent).",
        },
      },
    });
  }
}
