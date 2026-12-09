// @vitest-environment jsdom
import React from "react";
import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { GlobalNotificationBell } from "@/components/notifications/global-notification-bell";
import { NotificationCenterWorkspace } from "@/components/notifications/notification-center-workspace";
import { NotificationPreferencesConsole } from "@/components/notifications/notification-preferences-console";
import { AdminNotificationsWorkspace } from "@/components/admin/admin-notifications-workspace";
import {
  DEFAULT_NOTIFICATIONS_CMS_CONFIG,
  type NotificationItemDto,
} from "@/modules/notifications/service";

const sampleNotifications: NotificationItemDto[] = [
  {
    id: "notif_prop_approved_1",
    type: "LISTING_MODERATION",
    eventKey: "PROPERTY_APPROVED",
    category: "PROPERTIES",
    priority: "HIGH",
    title: "Approved & Published: Worli Sea-Facing 3 BHK",
    body: "Your listing BHM-MUM-101 passed moderation review and is now live.",
    actionUrl: "/property/worli-sea-facing-3-bhk",
    relatedEntityType: "Property",
    relatedEntityId: "prop_101",
    isDemo: false,
    metadata: null,
    readAt: null,
    archivedAt: null,
    createdAt: new Date().toISOString(),
  },
  {
    id: "notif_visit_confirmed_2",
    type: "SITE_VISIT_UPDATE",
    eventKey: "SITE_VISIT_CONFIRMED",
    category: "SITE_VISITS",
    priority: "HIGH",
    title: "Site Visit Confirmed: Bandra West Penthouse",
    body: "Your site visit is confirmed for 25 Nov 2026 at 11:00 AM IST.",
    actionUrl: "/dashboard/buyer/enquiries",
    relatedEntityType: "SiteVisit",
    relatedEntityId: "visit_202",
    isDemo: true,
    metadata: null,
    readAt: new Date().toISOString(),
    archivedAt: null,
    createdAt: new Date().toISOString(),
  },
];

describe("Super Prompt 17 — Notification Bell, Center, Preferences & Admin Studio UI", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("renders GlobalNotificationBell with unread count, opens dropdown, and marks all read", async () => {
    global.fetch = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.includes("/api/notifications/bell")) {
        return new Response(
          JSON.stringify({
            data: {
              unreadCount: 1,
              latestItems: sampleNotifications,
              serverTimestamp: new Date().toISOString(),
            },
          }),
          { status: 200 }
        );
      }
      if (url.includes("/api/notifications") && init?.method === "PATCH") {
        return new Response(
          JSON.stringify({ data: { updatedCount: 1 } }),
          { status: 200 }
        );
      }
      return new Response(JSON.stringify({}), { status: 200 });
    }) as unknown as typeof fetch;

    render(<GlobalNotificationBell initialUnreadCount={1} pollIntervalMs={60_000} />);

    const bellBtn = screen.getByRole("button", { name: /Notifications \(1 unread\)/i });
    expect(bellBtn).toBeTruthy();

    fireEvent.click(bellBtn);

    await waitFor(() => {
      expect(
        screen.getByText("Approved & Published: Worli Sea-Facing 3 BHK")
      ).toBeTruthy();
    });

    expect(screen.getByRole("link", { name: /View All Notifications/i })).toBeTruthy();

    const markAllBtn = screen.getByRole("button", { name: /Mark all read/i });
    fireEvent.click(markAllBtn);

    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: /^Notifications$/i })
      ).toBeTruthy();
    });
  });

  it("renders NotificationCenterWorkspace with category chips, search, and read/archive controls", () => {
    render(
      <NotificationCenterWorkspace
        initialData={{
          items: sampleNotifications,
          totalCount: 2,
          unreadCount: 1,
          page: 1,
          pageSize: 20,
          totalPages: 1,
        }}
        cmsConfig={DEFAULT_NOTIFICATIONS_CMS_CONFIG}
      />
    );

    expect(
      screen.getByText(/Notification & Communication Center/i)
    ).toBeTruthy();
    expect(
      screen.getByText("Approved & Published: Worli Sea-Facing 3 BHK")
    ).toBeTruthy();
    expect(
      screen.getByText("Site Visit Confirmed: Bandra West Penthouse")
    ).toBeTruthy();
    expect(screen.getByRole("button", { name: /Site Visits/i })).toBeTruthy();
    expect(screen.getByRole("button", { name: /Follow-Ups/i })).toBeTruthy();
  });

  it("renders NotificationPreferencesConsole with mandatory security lock and saves preferences", async () => {
    global.fetch = vi.fn(async () => {
      return new Response(
        JSON.stringify({
          data: {
            emailEnquiries: true,
            emailSavedSearches: true,
            productUpdates: false,
            securityAlerts: true,
            inAppProperties: true,
            emailProperties: false,
            smsProperties: false,
            whatsappProperties: false,
            inAppEnquiriesLeads: true,
            smsEnquiriesLeads: false,
            whatsappEnquiriesLeads: true,
            inAppSiteVisits: true,
            emailSiteVisits: true,
            smsSiteVisits: false,
            whatsappSiteVisits: true,
            inAppFollowUps: true,
            emailFollowUps: true,
            smsFollowUps: false,
            whatsappFollowUps: false,
            inAppSavedSearches: true,
            smsSavedSearches: false,
            whatsappSavedSearches: false,
            inAppSupport: true,
            emailSupport: true,
            inAppAgency: true,
            emailAgency: true,
            digestFrequency: "DAILY",
            quietHoursEnabled: true,
            quietHoursStart: "22:00",
            quietHoursEnd: "08:00",
            timezone: "Asia/Kolkata",
            preferredLocale: "en-IN",
            marketingOptIn: false,
          },
        }),
        { status: 200 }
      );
    }) as unknown as typeof fetch;

    render(
      <NotificationPreferencesConsole
        initialPreferences={{
          emailEnquiries: true,
          emailSavedSearches: true,
          productUpdates: false,
          securityAlerts: true,
          inAppProperties: true,
          emailProperties: true,
          smsProperties: false,
          whatsappProperties: false,
          inAppEnquiriesLeads: true,
          smsEnquiriesLeads: false,
          whatsappEnquiriesLeads: true,
          inAppSiteVisits: true,
          emailSiteVisits: true,
          smsSiteVisits: false,
          whatsappSiteVisits: true,
          inAppFollowUps: true,
          emailFollowUps: true,
          smsFollowUps: false,
          whatsappFollowUps: false,
          inAppSavedSearches: true,
          smsSavedSearches: false,
          whatsappSavedSearches: false,
          inAppSupport: true,
          emailSupport: true,
          inAppAgency: true,
          emailAgency: true,
          digestFrequency: "DAILY",
          quietHoursEnabled: false,
          quietHoursStart: "22:00",
          quietHoursEnd: "08:00",
          timezone: "Asia/Kolkata",
          preferredLocale: "en-IN",
          marketingOptIn: false,
        }}
        cmsConfig={DEFAULT_NOTIFICATIONS_CMS_CONFIG}
      />
    );

    expect(screen.getByText(/Always Active/i)).toBeTruthy();
    expect(screen.getByText("Property Listing Activity")).toBeTruthy();

    const saveBtn = screen.getByRole("button", {
      name: /Save Notification Preferences/i,
    });
    fireEvent.click(saveBtn);

    await waitFor(() => {
      expect(
        screen.getByText(/Your notification & communication preferences have been saved/i)
      ).toBeTruthy();
    });
  });

  it("renders AdminNotificationsWorkspace across Overview, Templates, Delivery Logs, Queue, Settings, and CMS tabs", async () => {
    global.fetch = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes("/api/admin/notifications/overview")) {
        return new Response(
          JSON.stringify({
            data: {
              providersHealth: {
                email: {
                  channel: "EMAIL",
                  providerName: "Local Development Mail Capture (.local-mail)",
                  status: "DEV_CAPTURE",
                  senderLabel: "noreply@bhumisetu.local",
                  details: "Captured locally in .local-mail",
                },
              },
              metrics: {
                totalInAppNotifications: 12,
                unreadInAppNotifications: 5,
                demoInAppNotifications: 10,
                totalOutboxEvents: 6,
                deliveredOrAcceptedCount: 2,
                devCapturedOrSimulatedCount: 4,
                pendingQueueCount: 0,
                failedOrDeadLetterCount: 0,
                suppressedCount: 0,
                scheduledRemindersCount: 2,
              },
              byChannel: [{ channel: "EMAIL", count: 4 }],
              byStatus: [{ status: "SIMULATED", count: 4 }],
            },
          }),
          { status: 200 }
        );
      }
      if (url.includes("/api/admin/notifications/templates")) {
        return new Response(
          JSON.stringify({
            data: {
              items: [
                {
                  id: "tmpl_1",
                  templateKey: "property_approved",
                  channel: "EMAIL",
                  locale: "en-IN",
                  name: "5. Property Approved & Published",
                  category: "PROPERTIES",
                  eventKey: "PROPERTY_APPROVED",
                  subject: "Approved: {{propertyTitle}}",
                  heading: "Your Property is Live",
                  bodyTemplate: "Hello {{recipientName}}, {{propertyTitle}} is live.",
                  ctaLabel: "View Property",
                  ctaUrlTemplate: "{{actionUrl}}",
                  supportedVariables: ["recipientName", "propertyTitle"],
                  externalTemplateName: null,
                  externalApprovalStatus: "LOCAL_ONLY",
                  status: "PUBLISHED",
                  version: 1,
                  publishedVersion: 1,
                  publishedAt: new Date().toISOString(),
                  revisions: [],
                },
              ],
              allowedVariables: ["recipientName", "propertyTitle", "siteVisitDate"],
            },
          }),
          { status: 200 }
        );
      }
      if (url.includes("/api/admin/notifications/delivery-logs")) {
        return new Response(
          JSON.stringify({
            data: {
              items: [
                {
                  id: "log_1",
                  channel: "EMAIL",
                  category: "PROPERTIES",
                  eventType: "PROPERTY_APPROVED",
                  maskedRecipient: "ow***@avenueindia.local",
                  templateCode: "property_approved",
                  templateVersion: 1,
                  status: "SIMULATED",
                  attemptCount: 1,
                  maxAttempts: 3,
                  providerName: "demo-sandbox-guard",
                  providerMessageId: "sim_demo_email",
                  failureCode: null,
                  lastError: null,
                  isDemo: true,
                  createdAt: new Date().toISOString(),
                },
              ],
            },
          }),
          { status: 200 }
        );
      }
      if (url.includes("/api/admin/notifications/queue")) {
        return new Response(
          JSON.stringify({
            data: { outboxQueue: [], scheduledReminders: [] },
          }),
          { status: 200 }
        );
      }
      return new Response(JSON.stringify({}), { status: 200 });
    }) as unknown as typeof fetch;

    render(<AdminNotificationsWorkspace initialTab="OVERVIEW" />);

    await waitFor(() => {
      expect(
        screen.getByText(/Local Development Mail Capture/i)
      ).toBeTruthy();
    });

    // Switch to Templates tab
    fireEvent.click(screen.getByRole("button", { name: /Templates \(20\+\)/i }));
    await waitFor(() => {
      expect(
        screen.getAllByText("5. Property Approved & Published").length
      ).toBeGreaterThanOrEqual(1);
    });

    // Switch to Delivery Logs tab
    fireEvent.click(screen.getByRole("button", { name: /Delivery Logs/i }));
    await waitFor(() => {
      expect(screen.getByText("ow***@avenueindia.local")).toBeTruthy();
    });
  });
});
