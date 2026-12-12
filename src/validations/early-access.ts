import { z } from "zod";
import {
  EARLY_ACCESS_ANALYTICS_EVENTS,
  EARLY_ACCESS_LEAD_STATUSES,
  EARLY_ACCESS_PROFESSIONS,
  EARLY_ACCESS_PROPERTY_COUNT_OPTIONS,
} from "@/lib/constants/launch-waitlist";

function cleanText(value: string): string {
  return value
    .replace(/[\u0000-\u001f\u007f]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function cleanUtm(value: string | undefined): string | undefined {
  if (!value) return undefined;
  const digits = value.replace(/\D/g, "");
  if (value.includes("@") || digits.length >= 10) return undefined;
  const cleaned = cleanText(value).replace(/[^\p{L}\p{N} ._-]/gu, "").slice(0, 120);
  return cleaned || undefined;
}

const utmValueSchema = z.string().trim().max(120).optional().transform(cleanUtm);

const cleanOptionalText = z.preprocess(
  (value) => typeof value === "string" ? cleanText(value) : value,
  z.string().max(100).optional().transform((value) => value || undefined),
);

const mobileNumberSchema = z
  .string()
  .trim()
  .min(10, "Enter a valid Indian mobile number.")
  .max(24, "Enter a valid Indian mobile number.")
  .transform((value) => {
    let digits = value.replace(/\D/g, "");
    if (digits.length === 12 && digits.startsWith("91")) digits = digits.slice(2);
    if (digits.length === 11 && digits.startsWith("0")) digits = digits.slice(1);
    return digits;
  })
  .refine((digits) => /^[6-9]\d{9}$/.test(digits), "Enter a valid 10-digit Indian mobile number.")
  .transform((digits) => `+91${digits}`);

export const earlyAccessRegistrationSchema = z.object({
  name: z.string().transform(cleanText).pipe(z.string().min(2, "Enter your full name.").max(100)),
  phone: mobileNumberSchema,
  countryCode: z.literal("+91"),
  propertiesCount: z.enum(EARLY_ACCESS_PROPERTY_COUNT_OPTIONS, {
    errorMap: () => ({ message: "Choose how many properties you plan to list." }),
  }),
  profession: z.preprocess(
    (value) => typeof value === "string" ? cleanText(value) || undefined : value,
    z.enum(EARLY_ACCESS_PROFESSIONS).optional(),
  ),
  city: cleanOptionalText,
  contactConsent: z.literal(true, {
    errorMap: () => ({ message: "Please provide consent before submitting." }),
  }),
  landingPage: z.string().trim().max(300).optional().default("/").transform((value) => {
    const path = value.split(/[?#]/, 1)[0] || "/";
    return path.startsWith("/") && !path.startsWith("//") && !path.includes("..") ? path : "/";
  }),
  utmSource: utmValueSchema,
  utmMedium: utmValueSchema,
  utmCampaign: utmValueSchema,
  website: z.string().max(200).optional().default(""),
}).strict();

export const earlyAccessAnalyticsSchema = z.object({
  event: z.enum(EARLY_ACCESS_ANALYTICS_EVENTS),
  sessionId: z.string().regex(/^[A-Za-z0-9_-]{24,64}$/),
  campaignId: z.string().trim().min(1).max(80),
  landingPage: z.string().trim().max(300).optional().default("/"),
  utmSource: utmValueSchema,
  utmMedium: utmValueSchema,
  utmCampaign: utmValueSchema,
}).strict();

export const earlyAccessLeadStatusSchema = z.enum(EARLY_ACCESS_LEAD_STATUSES);

export const earlyAccessLeadUpdateSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("status"), leadStatus: earlyAccessLeadStatusSchema }).strict(),
  z.object({ action: z.literal("follow_up"), followUpAt: z.string().datetime() }).strict(),
  z.object({ action: z.literal("note"), note: z.string().transform(cleanText).pipe(z.string().min(1).max(2000)) }).strict(),
]);

const settingsDateSchema = z.preprocess(
  (value) => value === "" || value === undefined ? null : value,
  z.string().datetime({ offset: true }).nullable(),
);

export const earlyAccessCampaignSettingsSchema = z.object({
  enabled: z.boolean(),
  displayDelayMs: z.number().int().min(0).max(15_000),
  repeatFrequencyDays: z.number().int().min(0).max(90),
  headline: z.string().transform(cleanText).pipe(z.string().min(8).max(180)),
  offerPrice: z.number().int().min(1).max(100_000),
  ctaText: z.string().transform(cleanText).pipe(z.string().min(2).max(48)),
  campaignId: z.string().trim().min(3).max(80).regex(/^[a-z0-9][a-z0-9_-]*$/i),
  startsAt: settingsDateSchema,
  endsAt: settingsDateSchema,
}).strict().refine(
  (value) => !value.startsAt || !value.endsAt || new Date(value.startsAt) <= new Date(value.endsAt),
  { message: "Campaign end must be after its start date.", path: ["endsAt"] },
);
