// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { deliverTransactionalEmail } from "@/modules/auth/email-provider";
import { deliverAgencyInvitationEmail, deliverAuthEmail, deliverCrmNotificationEmail, getEmailConfigurationStatus } from "@/modules/auth/email";
import { getNotificationProvidersHealth } from "@/modules/notifications/providers";

const email = {
  to: "team@property25.in", subject: "New Property25 ₹25 Offer Registration",
  text: "Name: Test Claimant\nMobile: +919876543218", html: "<p>Test Claimant</p>",
};

describe("Brevo transactional email transport", () => {
  beforeEach(() => {
    vi.stubEnv("EMAIL_PROVIDER", "brevo");
    vi.stubEnv("BREVO_API_KEY", "test-brevo-key");
    vi.stubEnv("EMAIL_FROM", "Property25 <claims@property25.in>");
    vi.stubEnv("EMAIL_REPLY_TO", "Support <support@property25.in>");
    vi.stubEnv("AUTH_DEV_MAIL_CAPTURE", "false");
    vi.stubEnv("NEXT_PUBLIC_APP_URL", "http://localhost:3100");
    vi.stubGlobal("fetch", vi.fn().mockImplementation(async () => new Response(JSON.stringify({ messageId: "<claim-123@brevo>" }), { status: 201 })));
  });

  afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

  it("sends full claim content through Brevo and records its message ID", async () => {
    const result = await deliverCrmNotificationEmail({
      to: email.to, subject: email.subject, heading: email.subject, body: email.text,
      actionUrl: "http://localhost:3100/admin/leads/early-access", actionLabel: "Open Early Access Leads",
    });
    expect(result).toEqual({ status: "sent", providerMessageId: "<claim-123@brevo>", error: null });
    const [url, request] = vi.mocked(fetch).mock.calls[0]!;
    expect(url).toBe("https://api.brevo.com/v3/smtp/email");
    expect(request?.headers).toMatchObject({ "api-key": "test-brevo-key" });
    expect(request?.headers).not.toHaveProperty("Authorization");
    expect(request?.redirect).toBe("error");
    const body = JSON.parse(String(request?.body));
    expect(body).toMatchObject({
      sender: { name: "Property25", email: "claims@property25.in" },
      to: [{ email: email.to }], subject: email.subject,
      replyTo: { name: "Support", email: "support@property25.in" },
    });
    expect(body.textContent).toContain(email.text);
    expect(body.textContent).toContain("/admin/leads/early-access");
    expect(body.htmlContent).toContain("Test Claimant");
    expect(body).not.toHaveProperty("from");
  });

  it("supports plain sender email addresses without a display name", async () => {
    vi.stubEnv("EMAIL_FROM", "claims@property25.in");
    await deliverTransactionalEmail(email);
    expect(JSON.parse(String(vi.mocked(fetch).mock.calls[0]![1]?.body)).sender).toEqual({ email: "claims@property25.in" });
  });

  it("supports Brevo for verification and agency emails when it is the selected provider", async () => {
    await expect(deliverAuthEmail({
      to: email.to, displayName: "Test Admin", subject: "Verify email", actionLabel: "Verify",
      actionUrl: "http://localhost:3100/verify-email?token=test-only-token", purpose: "verify",
    })).resolves.toBe("sent");
    await expect(deliverAgencyInvitationEmail({
      to: email.to, agencyName: "Test Agency", inviterName: "Test Admin", roleLabel: "Agent",
      acceptUrl: "http://localhost:3100/invitation/test-only-token",
    })).resolves.toBe("sent");
    expect(fetch).toHaveBeenCalledTimes(2);
    for (const [url] of vi.mocked(fetch).mock.calls) expect(url).toBe("https://api.brevo.com/v3/smtp/email");
  });

  it("reports Brevo in provider health without exposing its API key", () => {
    expect(getEmailConfigurationStatus()).toEqual({ configured: true, provider: "brevo" });
    const health = getNotificationProvidersHealth();
    expect(health.email).toMatchObject({ status: "CONFIGURED", providerName: "Brevo Transactional Email" });
    expect(JSON.stringify(health)).not.toContain("test-brevo-key");
  });

  it.each(["BREVO_API_KEY", "EMAIL_FROM"])("does not send or switch providers when %s is missing", async (key) => {
    vi.stubEnv(key, "");
    vi.stubEnv("RESEND_API_KEY", "test-other-provider-key");
    expect(getEmailConfigurationStatus().configured).toBe(false);
    await expect(deliverTransactionalEmail(email)).resolves.toMatchObject({ status: "not_configured" });
    expect(fetch).not.toHaveBeenCalled();
  });

  it("rejects invalid sender addresses before contacting Brevo", async () => {
    vi.stubEnv("EMAIL_FROM", "Invalid <not-an-email>");
    await expect(deliverTransactionalEmail(email)).resolves.toMatchObject({ status: "not_configured" });
    expect(fetch).not.toHaveBeenCalled();
  });

  it("retains a failed delivery for retry without storing the provider response", async () => {
    vi.mocked(fetch).mockResolvedValueOnce(new Response("private-provider-response-test-brevo-key", { status: 401 }));
    const result = await deliverTransactionalEmail(email);
    expect(result).toEqual({ status: "failed", providerMessageId: null, error: "brevo rejected email (HTTP 401)." });
    expect(JSON.stringify(result)).not.toContain("test-brevo-key");
  });

  it("requires a Brevo message ID before reporting a successful send", async () => {
    vi.mocked(fetch).mockResolvedValueOnce(new Response("{}", { status: 201 }));
    await expect(deliverTransactionalEmail(email)).resolves.toMatchObject({ status: "failed", providerMessageId: null });
  });

  it("handles network errors without leaking request details", async () => {
    vi.mocked(fetch).mockRejectedValueOnce(new Error("network failure containing test-brevo-key"));
    const result = await deliverTransactionalEmail(email);
    expect(result.status).toBe("failed");
    expect(result.error).not.toContain("test-brevo-key");
  });

  it("retains support for an explicitly configured Resend deployment", async () => {
    vi.stubEnv("EMAIL_PROVIDER", "resend");
    vi.stubEnv("RESEND_API_KEY", "test-resend-key");
    vi.mocked(fetch).mockResolvedValueOnce(new Response(JSON.stringify({ id: "resend-123" }), { status: 200 }));
    await expect(deliverTransactionalEmail(email)).resolves.toMatchObject({ status: "sent", providerMessageId: "resend-123" });
    expect(vi.mocked(fetch).mock.calls[0]![0]).toBe("https://api.resend.com/emails");
    expect(vi.mocked(fetch).mock.calls[0]![1]?.headers).toMatchObject({ Authorization: "Bearer test-resend-key" });
  });
});
