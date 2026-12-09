import { createHmac, timingSafeEqual } from "node:crypto";

export interface WhatsappConfigStatus {
  configured: boolean;
  hasAccessToken: boolean;
  hasPhoneNumberId: boolean;
  hasVerifyToken: boolean;
  hasAppSecret: boolean;
}

export function getWhatsappConfigStatus(): WhatsappConfigStatus {
  const hasAccessToken = Boolean(process.env.WHATSAPP_CLOUD_ACCESS_TOKEN?.trim());
  const hasPhoneNumberId = Boolean(process.env.WHATSAPP_PHONE_NUMBER_ID?.trim());
  const hasVerifyToken = Boolean(process.env.WHATSAPP_WEBHOOK_VERIFY_TOKEN?.trim());
  const hasAppSecret = Boolean(process.env.WHATSAPP_APP_SECRET?.trim());

  return {
    configured: hasAccessToken && hasPhoneNumberId,
    hasAccessToken,
    hasPhoneNumberId,
    hasVerifyToken,
    hasAppSecret,
  };
}

export function normalizeWhatsappE164Digits(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.length === 10) return `91${digits}`;
  return digits;
}

export async function sendWhatsappTemplateMessage(input: {
  toPhone: string;
  templateName: string;
  bodyParams: string[];
  languageCode?: string;
}): Promise<{
  status: "SENT" | "NOT_CONFIGURED" | "FAILED";
  providerMessageId: string | null;
  providerResponse: Record<string, unknown> | null;
  error: string | null;
}> {
  const token = process.env.WHATSAPP_CLOUD_ACCESS_TOKEN?.trim();
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID?.trim();

  if (!token || !phoneNumberId) {
    return {
      status: "NOT_CONFIGURED",
      providerMessageId: null,
      providerResponse: null,
      error:
        "Meta WhatsApp Cloud API credentials (WHATSAPP_CLOUD_ACCESS_TOKEN and WHATSAPP_PHONE_NUMBER_ID) are not configured.",
    };
  }

  const recipientDigits = normalizeWhatsappE164Digits(input.toPhone);
  if (recipientDigits.length < 10) {
    return {
      status: "FAILED",
      providerMessageId: null,
      providerResponse: null,
      error: "Invalid WhatsApp recipient phone format.",
    };
  }

  const apiVersion = process.env.WHATSAPP_GRAPH_VERSION?.trim() || "v21.0";
  const endpoint = `https://graph.facebook.com/${apiVersion}/${encodeURIComponent(phoneNumberId)}/messages`;

  const requestBody = {
    messaging_product: "whatsapp",
    recipient_type: "individual",
    to: recipientDigits,
    type: "template",
    template: {
      name: input.templateName,
      language: { code: input.languageCode ?? "en" },
      components:
        input.bodyParams.length > 0
          ? [
              {
                type: "body",
                parameters: input.bodyParams.map((text) => ({
                  type: "text",
                  text: text.slice(0, 500),
                })),
              },
            ]
          : undefined,
    },
  };

  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(requestBody),
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });

    const parsed = (await response.json().catch(() => ({}))) as {
      messages?: Array<{ id?: string }>;
      error?: { message?: string };
    };

    if (!response.ok) {
      return {
        status: "FAILED",
        providerMessageId: null,
        providerResponse: parsed as unknown as Record<string, unknown>,
        error: parsed.error?.message ?? `WhatsApp Graph API returned HTTP ${response.status}`,
      };
    }

    return {
      status: "SENT",
      providerMessageId: parsed.messages?.[0]?.id ?? null,
      providerResponse: parsed as unknown as Record<string, unknown>,
      error: null,
    };
  } catch (err) {
    return {
      status: "FAILED",
      providerMessageId: null,
      providerResponse: null,
      error: err instanceof Error ? err.message : "Network error sending WhatsApp template.",
    };
  }
}

export function verifyWhatsappWebhookSignature(
  rawBody: string,
  signatureHeader: string | null
): boolean {
  const appSecret = process.env.WHATSAPP_APP_SECRET?.trim();
  if (!appSecret || !signatureHeader || !signatureHeader.startsWith("sha256=")) {
    return false;
  }

  const providedHex = signatureHeader.slice("sha256=".length);
  const expectedHex = createHmac("sha256", appSecret).update(rawBody, "utf8").digest("hex");

  try {
    const a = Buffer.from(providedHex, "hex");
    const b = Buffer.from(expectedHex, "hex");
    return a.length === b.length && timingSafeEqual(a, b);
  } catch {
    return false;
  }
}
