import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { randomUUID } from "node:crypto";
import { BRAND_ASSETS, BRAND_COLORS, BRAND_NAME } from "@/lib/constants/brand";

export type EmailDeliveryStatus = "sent" | "dev_capture" | "not_configured" | "failed";
export type CapturedAuthEmail = {
  id: string;
  to: string;
  subject: string;
  text: string;
  html?: string;
  actionUrl: string;
  createdAt: string;
};

export function isDevMailCaptureEnabled() {
  return process.env.NODE_ENV === "development" && process.env.AUTH_DEV_MAIL_CAPTURE === "true";
}

export function getEmailConfigurationStatus() {
  const resendReady =
    process.env.EMAIL_PROVIDER === "resend" &&
    Boolean(process.env.RESEND_API_KEY?.trim()) &&
    Boolean(process.env.EMAIL_FROM?.trim());
  const devCapture = isDevMailCaptureEnabled();
  return {
    configured: resendReady || devCapture,
    provider: devCapture ? "development-capture" : resendReady ? "resend" : null,
  };
}

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[character] ?? character);
}

/**
 * Renders a consistent, table-safe transactional HTML email branded for property25.
 */
export function renderBrandedEmailHtml(input: {
  heading: string;
  bodyHtml: string;
  actionLabel?: string;
  actionUrl?: string;
  footerNote?: string;
  baseUrl?: string;
}): string {
  const siteUrl = (input.baseUrl || getAuthBaseUrl()).replace(/\/+$/, "");
  const logoImgUrl = `${siteUrl}${BRAND_ASSETS.icon192}`;
  const currentYear = new Date().getFullYear();
  const safeHeading = escapeHtml(input.heading);
  const safeActionLabel = input.actionLabel ? escapeHtml(input.actionLabel) : null;
  const safeActionUrl = input.actionUrl ? escapeHtml(input.actionUrl) : null;
  const safeFooterNote = input.footerNote
    ? escapeHtml(input.footerNote)
    : `You received this message from ${BRAND_NAME}.`;

  return `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8" /><title>${safeHeading}</title></head>
<body style="margin:0;padding:0;background-color:${BRAND_COLORS.softBackground};font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:${BRAND_COLORS.primaryNavy};">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:${BRAND_COLORS.softBackground};padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;background-color:${BRAND_COLORS.white};border:1px solid #E2E8F0;border-radius:16px;overflow:hidden;">
          <tr>
            <td style="background-color:${BRAND_COLORS.primaryNavy};padding:22px 28px;">
              <table role="presentation" cellspacing="0" cellpadding="0">
                <tr>
                  <td style="vertical-align:middle;padding-right:12px;">
                    <img src="${escapeHtml(logoImgUrl)}" alt="${BRAND_NAME}" width="32" height="32" style="display:block;border-radius:7px;" />
                  </td>
                  <td style="vertical-align:middle;">
                    <span style="font-size:18px;font-weight:800;letter-spacing:-0.02em;color:#FFFFFF;">Land Space <span style="color:#60A5FA;">Finder</span></span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding:28px;">
              <h1 style="margin:0 0 14px 0;font-size:20px;line-height:1.35;color:${BRAND_COLORS.primaryNavy};">${safeHeading}</h1>
              <div style="font-size:14px;line-height:1.65;color:#334155;">${input.bodyHtml}</div>
              ${
                safeActionLabel && safeActionUrl
                  ? `<p style="margin:24px 0 8px 0;"><a href="${safeActionUrl}" style="display:inline-block;padding:12px 22px;border-radius:10px;background-color:${BRAND_COLORS.velvetMerlot};color:#FAF6F0;text-decoration:none;font-weight:600;font-size:14px;">${safeActionLabel}</a></p>`
                  : ""
              }
            </td>
          </tr>
          <tr>
            <td style="padding:18px 28px;background-color:#F8FAFC;border-top:1px solid #E2E8F0;font-size:12px;line-height:1.5;color:${BRAND_COLORS.slate};">
              <p style="margin:0 0 6px 0;">${safeFooterNote}</p>
              <p style="margin:0;">© ${currentYear} ${BRAND_NAME}. All rights reserved. · <a href="${escapeHtml(siteUrl)}" style="color:${BRAND_COLORS.velvetMerlot};text-decoration:none;">${escapeHtml(siteUrl)}</a></p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

function mailCaptureDirectory() {
  return join(process.cwd(), ".local-mail");
}

async function captureEmail(message: CapturedAuthEmail): Promise<EmailDeliveryStatus> {
  const directory = mailCaptureDirectory();
  await mkdir(directory, { recursive: true, mode: 0o700 });
  const filename = `${Date.now()}-${randomUUID()}.json`;
  await writeFile(join(directory, filename), JSON.stringify(message, null, 2), {
    encoding: "utf8",
    mode: 0o600,
    flag: "wx",
  });
  return "dev_capture";
}

export async function deliverAuthEmail(input: {
  to: string;
  displayName: string;
  subject: string;
  actionLabel: string;
  actionUrl: string;
  purpose: "verify" | "reset" | "change-email";
}): Promise<EmailDeliveryStatus> {
  const purposeText =
    input.purpose === "verify"
      ? "Verify your email address"
      : input.purpose === "reset"
        ? "Reset your password"
        : "Confirm your new email address";
  const text = `Hello ${input.displayName},\n\n${purposeText} for your ${BRAND_NAME} account:\n${input.actionUrl}\n\nThis link expires soon and can be used once. If you did not request this, you can ignore this message.\n\n— ${BRAND_NAME}`;
  const safeName = escapeHtml(input.displayName);
  const html = renderBrandedEmailHtml({
    heading: input.subject,
    bodyHtml: `<p style="margin:0 0 12px 0;">Hello ${safeName},</p><p style="margin:0 0 12px 0;">${escapeHtml(purposeText)} on <strong>${BRAND_NAME}</strong> using the button below.</p><p style="margin:0;color:#64748B;font-size:13px;">This link expires soon and can be used once. Ignore this message if you did not request it.</p>`,
    actionLabel: input.actionLabel,
    actionUrl: input.actionUrl,
  });

  const message: CapturedAuthEmail = {
    id: randomUUID(),
    to: input.to,
    subject: input.subject,
    text,
    html,
    actionUrl: input.actionUrl,
    createdAt: new Date().toISOString(),
  };

  if (isDevMailCaptureEnabled()) {
    try {
      return await captureEmail(message);
    } catch {
      return "failed";
    }
  }

  const apiKey = process.env.RESEND_API_KEY?.trim();
  const from = process.env.EMAIL_FROM?.trim();
  if (process.env.EMAIL_PROVIDER !== "resend" || !apiKey || !from) return "not_configured";

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from,
        to: [input.to],
        subject: input.subject,
        text,
        html,
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });
    return response.ok ? "sent" : "failed";
  } catch {
    return "failed";
  }
}

export async function deliverAgencyInvitationEmail(input: {
  to: string;
  agencyName: string;
  inviterName: string;
  roleLabel: string;
  acceptUrl: string;
}): Promise<EmailDeliveryStatus> {
  const subject = `You are invited to join ${input.agencyName} on ${BRAND_NAME}`;
  const text = `Hello,\n\n${input.inviterName} has invited you to join the real estate agency "${input.agencyName}" as ${input.roleLabel} on ${BRAND_NAME}.\n\nSign in with this email address (${input.to}) and accept the invitation here:\n${input.acceptUrl}\n\nThis invitation expires in a few days and can be used once.\n\n— ${BRAND_NAME}`;
  const safeAgency = escapeHtml(input.agencyName);
  const safeInviter = escapeHtml(input.inviterName);
  const safeRole = escapeHtml(input.roleLabel);
  const html = renderBrandedEmailHtml({
    heading: `Agency Invitation — ${input.agencyName}`,
    bodyHtml: `<p style="margin:0 0 12px 0;"><strong>${safeInviter}</strong> invited you to join <strong>${safeAgency}</strong> as <strong>${safeRole}</strong> on <strong>${BRAND_NAME}</strong>.</p><p style="margin:0;color:#64748B;font-size:13px;">Sign in with your invited email address before accepting. Ignore this email if you did not expect it.</p>`,
    actionLabel: "Accept Agency Invitation",
    actionUrl: input.acceptUrl,
  });

  const message: CapturedAuthEmail = {
    id: randomUUID(),
    to: input.to,
    subject,
    text,
    html,
    actionUrl: input.acceptUrl,
    createdAt: new Date().toISOString(),
  };

  if (isDevMailCaptureEnabled()) {
    try {
      return await captureEmail(message);
    } catch {
      return "failed";
    }
  }

  const apiKey = process.env.RESEND_API_KEY?.trim();
  const from = process.env.EMAIL_FROM?.trim();
  if (process.env.EMAIL_PROVIDER !== "resend" || !apiKey || !from) return "not_configured";

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from,
        to: [input.to],
        subject,
        text,
        html,
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });
    return response.ok ? "sent" : "failed";
  } catch {
    return "failed";
  }
}

export async function listCapturedAuthEmails(): Promise<CapturedAuthEmail[]> {
  if (!isDevMailCaptureEnabled()) return [];
  let names: string[];
  try {
    names = await readdir(mailCaptureDirectory());
  } catch {
    return [];
  }
  const records = await Promise.all(
    names
      .filter((name) => /^[0-9]+-[0-9a-f-]+\.json$/i.test(name))
      .slice(-50)
      .map(async (name) => {
        try {
          const value = JSON.parse(
            await readFile(join(mailCaptureDirectory(), name), "utf8")
          ) as CapturedAuthEmail;
          if (
            typeof value.id !== "string" ||
            typeof value.actionUrl !== "string" ||
            typeof value.to !== "string"
          ) {
            return null;
          }
          return value;
        } catch {
          return null;
        }
      })
  );
  return records
    .filter((record): record is CapturedAuthEmail => record !== null)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function getAuthBaseUrl(requestOrigin?: string) {
  const configured = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (isDevMailCaptureEnabled() && requestOrigin) return new URL(requestOrigin).origin;
  const base = configured ?? "http://localhost:3000";
  const url = new URL(base);
  const isLocalHost =
    url.hostname === "localhost" || url.hostname === "127.0.0.1";
  const isProdTier =
    process.env.NEXT_PUBLIC_APP_ENV?.trim().toLowerCase() === "production" ||
    process.env.VERCEL_ENV?.trim().toLowerCase() === "production";
  if (
    process.env.NODE_ENV === "production" &&
    url.protocol !== "https:" &&
    (!isLocalHost || isProdTier)
  ) {
    throw new Error("NEXT_PUBLIC_APP_URL must use HTTPS in production.");
  }
  return url.origin;
}

export async function deliverCrmNotificationEmail(input: {
  to: string;
  subject: string;
  heading: string;
  body: string;
  actionUrl?: string | null;
  actionLabel?: string | null;
}): Promise<{
  status: EmailDeliveryStatus;
  providerMessageId: string | null;
  error: string | null;
}> {
  const actionUrl = input.actionUrl?.trim() || getAuthBaseUrl();
  const actionLabel = input.actionLabel?.trim() || `View on ${BRAND_NAME}`;
  const text = `${input.heading}\n\n${input.body}\n\n${actionLabel}: ${actionUrl}\n\n— ${BRAND_NAME}`;
  const safeBody = escapeHtml(input.body).replace(/\n/g, "<br/>");
  const html = renderBrandedEmailHtml({
    heading: input.heading,
    bodyHtml: `<p style="margin:0;">${safeBody}</p>`,
    actionLabel,
    actionUrl,
  });

  const message: CapturedAuthEmail = {
    id: randomUUID(),
    to: input.to,
    subject: input.subject,
    text,
    html,
    actionUrl,
    createdAt: new Date().toISOString(),
  };

  if (isDevMailCaptureEnabled()) {
    try {
      await captureEmail(message);
      return { status: "dev_capture", providerMessageId: message.id, error: null };
    } catch (err) {
      return {
        status: "failed",
        providerMessageId: null,
        error: err instanceof Error ? err.message : "Failed writing dev capture email.",
      };
    }
  }

  const apiKey = process.env.RESEND_API_KEY?.trim();
  const from = process.env.EMAIL_FROM?.trim();
  const replyTo = process.env.EMAIL_REPLY_TO?.trim();
  if (process.env.EMAIL_PROVIDER !== "resend" || !apiKey || !from) {
    return {
      status: "not_configured",
      providerMessageId: null,
      error: "Email provider is not configured (set EMAIL_PROVIDER=resend, RESEND_API_KEY, EMAIL_FROM).",
    };
  }

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from,
        ...(replyTo ? { reply_to: replyTo } : {}),
        to: [input.to],
        subject: input.subject,
        text,
        html,
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });

    if (!response.ok) {
      const errText = await response.text().catch(() => "Resend API rejected request");
      return { status: "failed", providerMessageId: null, error: errText.slice(0, 300) };
    }

    const bodyJson = (await response.json().catch(() => ({}))) as { id?: string };
    return { status: "sent", providerMessageId: bodyJson.id ?? null, error: null };
  } catch (err) {
    return {
      status: "failed",
      providerMessageId: null,
      error: err instanceof Error ? err.message : "Resend network error",
    };
  }
}
