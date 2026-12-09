import { describe, expect, it, vi, afterEach } from "vitest";
import {
  DEFAULT_NOTIFICATION_TEMPLATES,
  interpolateTemplateSafe,
  NOTIFICATION_EVENT_REGISTRY,
  renderBrandedNotificationEmail,
} from "@/modules/notifications/event-registry";
import {
  dispatchSmsViaProvider,
  dispatchWhatsappViaProvider,
  getNotificationProvidersHealth,
  isDemoOrReservedRecipient,
  maskRecipientIdentifier,
} from "@/modules/notifications/providers";
import {
  createUserNotification,
  isCategoryChannelEnabledForUser,
} from "@/modules/notifications/service";
import {
  isSafeNotificationActionUrl,
  notificationPreferenceUpdateSchema,
  notificationTemplateDraftSchema,
  sanitizeNotificationText,
} from "@/validations/notifications";

describe("Super Prompt 17 — Notification & Communication Engine", () => {
  const origEnv = { ...process.env };

  afterEach(() => {
    process.env = { ...origEnv };
    vi.restoreAllMocks();
  });

  describe("Test A & J — Event Registry, 20+ Templates & Safe Variable Interpolation", () => {
    it("registers all core marketplace events and at least 20 default templates", () => {
      expect(Object.keys(NOTIFICATION_EVENT_REGISTRY).length).toBeGreaterThanOrEqual(25);
      expect(DEFAULT_NOTIFICATION_TEMPLATES.length).toBeGreaterThanOrEqual(20);

      const emailTemplates = DEFAULT_NOTIFICATION_TEMPLATES.filter(
        (t) => t.channel === "EMAIL"
      );
      expect(emailTemplates.length).toBe(20);
    });

    it("interpolates only whitelisted variables, strips unknown placeholders, and escapes HTML", () => {
      const template =
        "Hello {{recipientName}}, enquiry on {{propertyTitle}} — secret: {{passwordHash}} {{apiSecret}}";
      const renderedPlain = interpolateTemplateSafe(template, {
        recipientName: "Aarav <script>alert(1)</script>",
        propertyTitle: "Worli Sea-Face 4 BHK",
        passwordHash: "SHOULD_NEVER_RENDER",
        apiSecret: "SHOULD_NEVER_RENDER",
      });

      // Unknown placeholders must be stripped completely
      expect(renderedPlain).not.toContain("SHOULD_NEVER_RENDER");
      expect(renderedPlain).toContain("Worli Sea-Face 4 BHK");

      const renderedEscaped = interpolateTemplateSafe(
        template,
        {
          recipientName: "Aarav <script>alert(1)</script>",
          propertyTitle: "Worli & Bandra",
        },
        { escapeHtml: true }
      );
      expect(renderedEscaped).toContain("&lt;script&gt;alert(1)&lt;/script&gt;");
      expect(renderedEscaped).toContain("Worli &amp; Bandra");
    });

    it("renders branded HTML and plain-text emails and sanitizes unsafe CTA URLs", () => {
      process.env.NEXT_PUBLIC_APP_URL = "http://localhost:3000";
      const email = renderBrandedNotificationEmail({
        subjectTemplate: "Site Visit Confirmed: {{propertyTitle}}",
        headingTemplate: "Visit Confirmed for {{recipientName}}",
        bodyTemplate: "Your visit is scheduled on {{siteVisitDate}} at {{siteVisitTime}} IST.",
        ctaLabel: "View Visit Details",
        ctaUrl: "javascript:alert('xss')", // Unsafe URL must fall back to /dashboard
        variables: {
          recipientName: "Priya Sharma",
          propertyTitle: "Skyline Residency Gurugram",
          siteVisitDate: "25 Nov 2026",
          siteVisitTime: "11:00 AM",
        },
      });

      expect(email.subject).toBe("Site Visit Confirmed: Skyline Residency Gurugram");
      expect(email.actionUrl).toBe("http://localhost:3000/dashboard");
      expect(email.html).toContain("Skyline Residency Gurugram");
      expect(email.html).toContain("Notification Preferences");
      expect(email.text).toContain("25 Nov 2026");
    });

    it("strips script/iframe markup in template drafts and rejects unsafe CTA URL templates", () => {
      const parsed = notificationTemplateDraftSchema.parse({
        name: "Property Approved <script>evil()</script>",
        subject: "Approved: {{propertyTitle}}",
        heading: "Your Property is Live",
        bodyTemplate: "Hello {{recipientName}}, <iframe src='evil'></iframe> your listing is live.",
        ctaLabel: "Open Listing",
        ctaUrlTemplate: "{{actionUrl}}",
      });

      expect(parsed.name).not.toContain("<script>");
      expect(parsed.bodyTemplate).not.toContain("<iframe");

      expect(() =>
        notificationTemplateDraftSchema.parse({
          name: "Bad Template",
          bodyTemplate: "Valid body text",
          ctaUrlTemplate: "//evil.example.com/phish",
        })
      ).toThrow(/safe internal path/i);
    });
  });

  describe("Test C & L — Recipient Security, Agency Isolation & Action URL Validation", () => {
    it("blocks unsafe action URLs (javascript:, data:, protocol-relative //, path traversal)", () => {
      expect(isSafeNotificationActionUrl("/dashboard/owner/properties")).toBe(true);
      expect(isSafeNotificationActionUrl("/property/worli-sea-face-3bhk")).toBe(true);
      expect(isSafeNotificationActionUrl("javascript:alert(1)")).toBe(false);
      expect(isSafeNotificationActionUrl("data:text/html,<script>alert(1)</script>")).toBe(
        false
      );
      expect(isSafeNotificationActionUrl("//evil.com/phish")).toBe(false);
      expect(isSafeNotificationActionUrl("/dashboard/../../etc/passwd")).toBe(false);
      expect(sanitizeNotificationText("Hello <script>evil()</script> World")).not.toContain(
        "<script>"
      );
    });

    it("refuses to create in-app notifications for suspended or revoked agency members", async () => {
      const mockTx = {
        organizationMembership: {
          findUnique: vi.fn(async () => ({ status: "SUSPENDED" })),
        },
        userNotificationPreference: {
          findUnique: vi.fn(async () => null),
        },
        notification: {
          create: vi.fn(),
        },
      };

      const res = await createUserNotification({
        userId: "usr_suspended_agent",
        organizationId: "org_agency_1",
        type: "LEAD_ASSIGNED",
        title: "Lead Assigned",
        body: "Private agency lead details",
        tx: mockTx as never,
      });

      expect(res).toBeNull();
      expect(mockTx.notification.create).not.toHaveBeenCalled();
    });
  });

  describe("Test F, G & K — Demo Outbound Protection, Provider Truthfulness & Privacy Masking", () => {
    it("identifies demo contacts and simulates external SMS/WhatsApp without live network dispatch", async () => {
      expect(
        isDemoOrReservedRecipient({ email: "owner@avenueindia.local" })
      ).toBe(true);
      expect(
        isDemoOrReservedRecipient({ email: "buyer@example.com" })
      ).toBe(true);
      expect(isDemoOrReservedRecipient({ phone: "+919000000101" })).toBe(true);
      expect(
        isDemoOrReservedRecipient({ email: "real.user@gmail.com", phone: "+919820123456" })
      ).toBe(false);

      const smsSim = await dispatchSmsViaProvider({
        toPhone: "+919000000101",
        message: "Test SMS to demo phone",
        dltTemplateId: "DLT_1007168900001",
      });
      expect(smsSim.status).toBe("SIMULATED");
      expect(smsSim.providerName).toBe("demo-sandbox-guard");

      const waSim = await dispatchWhatsappViaProvider({
        toPhone: "+919000000101",
        templateName: "bhumisetu_visit_confirmed",
        bodyParams: ["Aarav", "Worli 3 BHK"],
        hasExplicitOptIn: true,
      });
      expect(waSim.status).toBe("SIMULATED");
    });

    it("suppresses WhatsApp delivery when recipient has not opted in", async () => {
      const waOptOut = await dispatchWhatsappViaProvider({
        toPhone: "+919820123456",
        templateName: "bhumisetu_visit_confirmed",
        bodyParams: ["Aarav"],
        hasExplicitOptIn: false,
      });
      expect(waOptOut.status).toBe("SUPPRESSED");
      expect(waOptOut.failureCode).toBe("WHATSAPP_OPT_IN_REQUIRED");
    });

    it("reports provider configuration status truthfully and never exposes API keys", () => {
      process.env.EMAIL_PROVIDER = "resend";
      process.env.RESEND_API_KEY = "re_secret_do_not_expose_999";
      process.env.EMAIL_FROM = "notifications@bhumisetu.in";
      delete process.env.MSG91_AUTH_KEY;
      delete process.env.TWILIO_ACCOUNT_SID;
      delete process.env.WHATSAPP_CLOUD_ACCESS_TOKEN;

      const health = getNotificationProvidersHealth();
      expect(health.email.status).toBe("CONFIGURED");
      expect(health.sms.status).toBe("NOT_CONFIGURED");
      expect(health.whatsapp.status).toBe("NOT_CONFIGURED");
      expect(JSON.stringify(health)).not.toContain("re_secret_do_not_expose_999");
    });

    it("masks recipient emails and phone numbers for admin delivery logs", () => {
      expect(maskRecipientIdentifier("sumit.thakur@bhumisetu.in")).toBe(
        "su***@bhumisetu.in"
      );
      expect(maskRecipientIdentifier("+91 98201 23456")).toBe("******3456");
    });
  });

  describe("Test I — User Notification Preferences & Mandatory Security Alerts", () => {
    it("enforces user channel preferences per category while keeping ACCOUNT security alerts locked ON", async () => {
      const mockDb = {
        userNotificationPreference: {
          findUnique: vi.fn(async () => ({
            inAppProperties: true,
            emailProperties: false,
            smsProperties: false,
            whatsappProperties: false,
            inAppSavedSearches: true,
            emailSavedSearches: true,
            digestFrequency: "OFF",
          })),
        },
      };

      // Email for PROPERTIES was disabled by user
      const propEmailAllowed = await isCategoryChannelEnabledForUser({
        userId: "usr_1",
        category: "PROPERTIES",
        channel: "EMAIL",
        db: mockDb as never,
      });
      expect(propEmailAllowed).toBe(false);

      // Saved search digest set to OFF suppresses SAVED_SEARCHES
      const savedSearchAllowed = await isCategoryChannelEnabledForUser({
        userId: "usr_1",
        category: "SAVED_SEARCHES",
        channel: "EMAIL",
        db: mockDb as never,
      });
      expect(savedSearchAllowed).toBe(false);

      // Essential security & ACCOUNT category always remain enabled
      const securityAllowed = await isCategoryChannelEnabledForUser({
        userId: "usr_1",
        category: "ACCOUNT",
        channel: "EMAIL",
        isEssentialSecurity: true,
        db: mockDb as never,
      });
      expect(securityAllowed).toBe(true);

      // Schema rejects setting securityAlerts to false
      expect(() =>
        notificationPreferenceUpdateSchema.parse({
          securityAlerts: false,
        })
      ).toThrow();
    });
  });
});
