import { getEmailConfigurationStatus } from "@/modules/auth/email";
import {
  getWhatsappConfigStatus,
  sendWhatsappTemplateMessage,
} from "@/modules/crm/whatsapp";

/**
 * Server-enforced demo contact safeguard (Prompt 17 Section 26).
 * Prevents sending real external emails, SMS, or WhatsApp messages to seeded/demo contacts.
 */
export function isDemoOrReservedRecipient(params: {
  email?: string | null;
  phone?: string | null;
  isDemoFlag?: boolean;
}): boolean {
  if (params.isDemoFlag) return true;

  if (params.email) {
    const lower = params.email.trim().toLowerCase();
    if (
      lower.endsWith("@avenueindia.local") ||
      lower.endsWith("@bhumisetu.local") ||
      lower.endsWith("@landspacefinder.local") ||
      lower.endsWith("@example.com") ||
      lower.endsWith("@demo.bhumisetu.in") ||
      lower.startsWith("demo-")
    ) {
      return true;
    }
  }

  if (params.phone) {
    const digits = params.phone.replace(/\D/g, "");
    // Seeded demo numbers use 900000xxxx / 980000xxxx / 99999000xx patterns
    if (
      digits.startsWith("91900000") ||
      digits.startsWith("900000") ||
      digits.startsWith("9199999000") ||
      digits.startsWith("99999000")
    ) {
      return true;
    }
  }

  return false;
}

export function maskRecipientIdentifier(value: string | null | undefined): string {
  if (!value) return "—";
  const trimmed = value.trim();
  if (trimmed.includes("@")) {
    const [local, domain] = trimmed.split("@");
    if (!local || !domain) return "***@***";
    const visible = local.slice(0, Math.min(2, local.length));
    return `${visible}***@${domain}`;
  }
  const digits = trimmed.replace(/\D/g, "");
  if (digits.length >= 6) {
    return `******${digits.slice(-4)}`;
  }
  return "***";
}

export interface ProviderStatusSummary {
  channel: "EMAIL" | "SMS" | "WHATSAPP";
  providerName: string;
  status: "CONFIGURED" | "DEV_CAPTURE" | "NOT_CONFIGURED";
  senderLabel: string | null;
  details: string;
}

export function getNotificationProvidersHealth(): {
  email: ProviderStatusSummary;
  sms: ProviderStatusSummary;
  whatsapp: ProviderStatusSummary;
} {
  const emailConfiguration = getEmailConfigurationStatus();
  const liveProvider = emailConfiguration.provider === "brevo" || emailConfiguration.provider === "resend"
    ? emailConfiguration.provider : null;
  const devMail = emailConfiguration.provider === "development-capture";

  const email: ProviderStatusSummary = liveProvider
    ? {
        channel: "EMAIL",
        providerName: liveProvider === "brevo" ? "Brevo Transactional Email" : "Resend Transactional Email",
        status: "CONFIGURED",
        senderLabel: process.env.EMAIL_FROM?.trim() ?? null,
        details: `${liveProvider === "brevo" ? "Brevo" : "Resend"} API key and sender address are configured.`,
      }
    : devMail
      ? {
          channel: "EMAIL",
          providerName: "Local Development Mail Capture (.local-mail)",
          status: "DEV_CAPTURE",
          senderLabel: "noreply@landspacefinder.local",
          details:
            "Emails are captured locally in .local-mail for development inspection.",
        }
      : {
          channel: "EMAIL",
          providerName: "Transactional Email (Not Configured)",
          status: "NOT_CONFIGURED",
          senderLabel: null,
          details:
            "Set EMAIL_PROVIDER=brevo, BREVO_API_KEY, and a verified EMAIL_FROM in .env to enable live email delivery.",
        };

  const msg91Configured =
    Boolean(process.env.MSG91_AUTH_KEY?.trim()) &&
    Boolean(process.env.MSG91_SENDER_ID?.trim());
  const twilioConfigured =
    Boolean(process.env.TWILIO_ACCOUNT_SID?.trim()) &&
    Boolean(process.env.TWILIO_AUTH_TOKEN?.trim()) &&
    Boolean(process.env.TWILIO_FROM_NUMBER?.trim());

  const sms: ProviderStatusSummary = msg91Configured
    ? {
        channel: "SMS",
        providerName: "MSG91 (India DLT)",
        status: "CONFIGURED",
        senderLabel: process.env.MSG91_SENDER_ID?.trim() ?? null,
        details: "MSG91 auth key and DLT sender ID are configured.",
      }
    : twilioConfigured
      ? {
          channel: "SMS",
          providerName: "Twilio SMS",
          status: "CONFIGURED",
          senderLabel: process.env.TWILIO_FROM_NUMBER?.trim() ?? null,
          details: "Twilio Account SID and sender number are configured.",
        }
      : {
          channel: "SMS",
          providerName: "SMS Adapter (MSG91 / Twilio — Not Configured)",
          status: "NOT_CONFIGURED",
          senderLabel: null,
          details:
            "Set MSG91_AUTH_KEY + MSG91_SENDER_ID (or TWILIO_ACCOUNT_SID + TWILIO_AUTH_TOKEN + TWILIO_FROM_NUMBER) to enable live SMS.",
        };

  const waStatus = getWhatsappConfigStatus();
  const whatsapp: ProviderStatusSummary = waStatus.configured
    ? {
        channel: "WHATSAPP",
        providerName: "Meta WhatsApp Cloud API",
        status: "CONFIGURED",
        senderLabel: process.env.WHATSAPP_PHONE_NUMBER_ID?.trim() ?? null,
        details: "Meta WhatsApp Cloud API access token and phone number ID are configured.",
      }
    : {
        channel: "WHATSAPP",
        providerName: "Meta WhatsApp Cloud API (Not Configured)",
        status: "NOT_CONFIGURED",
        senderLabel: null,
        details:
          "Set WHATSAPP_CLOUD_ACCESS_TOKEN and WHATSAPP_PHONE_NUMBER_ID in .env to enable live WhatsApp template dispatch.",
      };

  return { email, sms, whatsapp };
}

export async function dispatchSmsViaProvider(input: {
  toPhone: string;
  message: string;
  dltTemplateId?: string | null;
  isDemo?: boolean;
  blockDemoExternalDelivery?: boolean;
}): Promise<{
  status: "PROVIDER_ACCEPTED" | "SIMULATED" | "NOT_CONFIGURED" | "FAILED";
  providerName: string;
  providerMessageId: string | null;
  failureCode: string | null;
  error: string | null;
}> {
  if (
    (input.blockDemoExternalDelivery ?? true) &&
    isDemoOrReservedRecipient({ phone: input.toPhone, isDemoFlag: input.isDemo })
  ) {
    return {
      status: "SIMULATED",
      providerName: "demo-sandbox-guard",
      providerMessageId: `sim_sms_${Date.now()}`,
      failureCode: null,
      error: null,
    };
  }

  const msg91Key = process.env.MSG91_AUTH_KEY?.trim();
  const msg91Sender = process.env.MSG91_SENDER_ID?.trim();
  if (msg91Key && msg91Sender) {
    if (!input.dltTemplateId) {
      return {
        status: "FAILED",
        providerName: "msg91",
        providerMessageId: null,
        failureCode: "MISSING_DLT_TEMPLATE_ID",
        error: "Indian DLT template ID is required for MSG91 transactional SMS.",
      };
    }
    try {
      const digits = input.toPhone.replace(/\D/g, "");
      const mobile = digits.length === 10 ? `91${digits}` : digits;
      const res = await fetch("https://control.msg91.com/api/v5/flow/", {
        method: "POST",
        headers: {
          authkey: msg91Key,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          template_id: input.dltTemplateId,
          sender: msg91Sender,
          short_url: "0",
          mobiles: mobile,
          message: input.message,
        }),
        signal: AbortSignal.timeout(10_000),
      });
      const body = (await res.json().catch(() => ({}))) as {
        type?: string;
        message?: string;
        request_id?: string;
      };
      if (!res.ok || body.type === "error") {
        return {
          status: "FAILED",
          providerName: "msg91",
          providerMessageId: null,
          failureCode: `HTTP_${res.status}`,
          error: body.message ?? "MSG91 rejected SMS request.",
        };
      }
      return {
        status: "PROVIDER_ACCEPTED",
        providerName: "msg91",
        providerMessageId: body.request_id ?? `msg91_${Date.now()}`,
        failureCode: null,
        error: null,
      };
    } catch (err) {
      return {
        status: "FAILED",
        providerName: "msg91",
        providerMessageId: null,
        failureCode: "NETWORK_ERROR",
        error: err instanceof Error ? err.message : "MSG91 network error.",
      };
    }
  }

  return {
    status: "NOT_CONFIGURED",
    providerName: "unconfigured-sms",
    providerMessageId: null,
    failureCode: "SMS_NOT_CONFIGURED",
    error: "SMS provider credentials (MSG91_AUTH_KEY / TWILIO_ACCOUNT_SID) are not configured.",
  };
}

export async function dispatchWhatsappViaProvider(input: {
  toPhone: string;
  templateName: string;
  bodyParams: string[];
  hasExplicitOptIn?: boolean;
  isDemo?: boolean;
  blockDemoExternalDelivery?: boolean;
}): Promise<{
  status:
    | "PROVIDER_ACCEPTED"
    | "SIMULATED"
    | "SUPPRESSED"
    | "NOT_CONFIGURED"
    | "FAILED";
  providerName: string;
  providerMessageId: string | null;
  failureCode: string | null;
  error: string | null;
}> {
  if (input.hasExplicitOptIn === false) {
    return {
      status: "SUPPRESSED",
      providerName: "consent-policy-guard",
      providerMessageId: null,
      failureCode: "WHATSAPP_OPT_IN_REQUIRED",
      error: "Recipient has not opted in to WhatsApp notifications.",
    };
  }

  if (
    (input.blockDemoExternalDelivery ?? true) &&
    isDemoOrReservedRecipient({ phone: input.toPhone, isDemoFlag: input.isDemo })
  ) {
    return {
      status: "SIMULATED",
      providerName: "demo-sandbox-guard",
      providerMessageId: `sim_wa_${Date.now()}`,
      failureCode: null,
      error: null,
    };
  }

  const res = await sendWhatsappTemplateMessage({
    toPhone: input.toPhone,
    templateName: input.templateName,
    bodyParams: input.bodyParams,
  });

  if (res.status === "SENT") {
    return {
      status: "PROVIDER_ACCEPTED",
      providerName: "meta-whatsapp-cloud",
      providerMessageId: res.providerMessageId,
      failureCode: null,
      error: null,
    };
  }
  if (res.status === "NOT_CONFIGURED") {
    return {
      status: "NOT_CONFIGURED",
      providerName: "meta-whatsapp-cloud",
      providerMessageId: null,
      failureCode: "WHATSAPP_NOT_CONFIGURED",
      error: res.error,
    };
  }
  return {
    status: "FAILED",
    providerName: "meta-whatsapp-cloud",
    providerMessageId: null,
    failureCode: "WHATSAPP_API_ERROR",
    error: res.error,
  };
}
