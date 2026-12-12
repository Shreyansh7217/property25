import { z } from "zod";

type EmailProvider = "brevo" | "resend";
export interface EmailTransportResult {
  status: "sent" | "not_configured" | "failed";
  providerMessageId: string | null;
  error: string | null;
}

function parseAddress(value: string | undefined): { email: string; name?: string } | null {
  const text = value?.trim();
  if (!text || /[\r\n]/.test(text)) return null;
  const match = text.match(/^(.*?)\s*<([^<>]+)>$/);
  const email = (match?.[2] ?? text).trim();
  if (!z.string().email().safeParse(email).success) return null;
  const name = match?.[1]?.trim().replace(/^"(.*)"$/, "$1");
  return { email, ...(name ? { name } : {}) };
}

function getConfiguration() {
  const selected = process.env.EMAIL_PROVIDER?.trim().toLowerCase();
  if (selected !== "brevo" && selected !== "resend") return null;
  const provider: EmailProvider = selected;
  const apiKey = (provider === "brevo" ? process.env.BREVO_API_KEY : process.env.RESEND_API_KEY)?.trim();
  const sender = parseAddress(process.env.EMAIL_FROM);
  const replyToValue = process.env.EMAIL_REPLY_TO?.trim();
  const replyTo = parseAddress(replyToValue);
  if (!apiKey || !sender || (replyToValue && !replyTo)) return null;
  return { provider, apiKey, sender, replyTo };
}

export function getConfiguredEmailProvider(): EmailProvider | null {
  return getConfiguration()?.provider ?? null;
}

export async function deliverTransactionalEmail(input: {
  to: string;
  subject: string;
  text: string;
  html: string;
}): Promise<EmailTransportResult> {
  const config = getConfiguration();
  if (!config) {
    return {
      status: "not_configured", providerMessageId: null,
      error: "Configure EMAIL_PROVIDER=brevo, BREVO_API_KEY, and a verified EMAIL_FROM to enable email delivery.",
    };
  }
  const brevo = config.provider === "brevo";
  const headers: Record<string, string> = { "Content-Type": "application/json", Accept: "application/json" };
  if (brevo) headers["api-key"] = config.apiKey;
  else headers.Authorization = `Bearer ${config.apiKey}`;
  const payload = brevo
    ? {
        sender: config.sender, to: [{ email: input.to }], subject: input.subject,
        htmlContent: input.html, textContent: input.text,
        ...(config.replyTo ? { replyTo: config.replyTo } : {}),
      }
    : {
        from: process.env.EMAIL_FROM!.trim(), to: [input.to], subject: input.subject, html: input.html, text: input.text,
        ...(config.replyTo ? { reply_to: config.replyTo.email } : {}),
      };
  try {
    const response = await fetch(brevo ? "https://api.brevo.com/v3/smtp/email" : "https://api.resend.com/emails", {
      method: "POST", headers, body: JSON.stringify(payload), cache: "no-store", redirect: "error",
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) {
      // Provider responses may include contact details or echoed credentials. Persist only the HTTP status.
      return { status: "failed", providerMessageId: null, error: `${config.provider} rejected email (HTTP ${response.status}).` };
    }
    const result = (await response.json().catch(() => ({}))) as { messageId?: unknown; id?: unknown };
    const messageId = brevo ? result.messageId : result.id;
    if (typeof messageId !== "string" || !messageId.trim()) {
      return { status: "failed", providerMessageId: null, error: `${config.provider} did not return an email message ID.` };
    }
    return { status: "sent", providerMessageId: messageId, error: null };
  } catch {
    return { status: "failed", providerMessageId: null, error: `${config.provider} email request failed or timed out.` };
  }
}
