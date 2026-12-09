import { z } from "zod";

const emailSchema = z.string().trim().email().max(254).transform((value) => value.toLowerCase());
const optionalEmailSchema = z.preprocess((value) => value === "" ? undefined : value, emailSchema.optional());
export const phoneSchema = z.string().trim().min(8).max(20).regex(/^\+?[1-9\d ()-]{7,18}$/).refine((value) => /^\+[1-9]\d{7,14}$/.test(normalizePhoneNumber(value)), "Enter a valid international phone number.");
const passwordSchema = z.string().min(12, "Use at least 12 characters.").max(128, "Password is too long.").refine((value) => value.trim().length >= 12, "Use at least 12 non-space characters.");

export const accountTypeSchema = z.enum(["BUYER", "TENANT", "OWNER", "BROKER", "BUILDER"]);
export type AccountTypeInput = z.infer<typeof accountTypeSchema>;

export const registrationSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  email: emailSchema,
  phone: phoneSchema,
  password: passwordSchema,
  confirmPassword: z.string().max(128),
  accountType: accountTypeSchema,
  accountIntent: z.enum(["VIEWER", "LISTER"]).optional(),
  redirectTo: z.string().max(500).optional(),
  preferredCity: z.string().trim().max(100).optional().default(""),
  agencyName: z.string().trim().max(160).optional().default(""),
  brokerCity: z.string().trim().max(100).optional().default(""),
  businessEmail: optionalEmailSchema,
  businessPhone: phoneSchema.optional(),
  reraRegistrationNo: z.string().trim().max(80).optional().default(""),
  companyName: z.string().trim().max(180).optional().default(""),
  authorizedRepresentative: z.string().trim().max(120).optional().default(""),
  registeredBusinessName: z.string().trim().max(180).optional().default(""),
  operatingCities: z.array(z.string().trim().min(2).max(100)).max(20).optional().default([]),
  termsAccepted: z.literal(true),
}).strict().superRefine((value, context) => {
  if (value.password !== value.confirmPassword) {
    context.addIssue({ code: "custom", path: ["confirmPassword"], message: "Passwords do not match." });
  }
  if (value.accountType === "BROKER" && !value.brokerCity) {
    context.addIssue({ code: "custom", path: ["brokerCity"], message: "Add the city where you work." });
  }
  if (value.accountType === "BUILDER") {
    if (!value.companyName) context.addIssue({ code: "custom", path: ["companyName"], message: "Company name is required." });
    if (!value.authorizedRepresentative) context.addIssue({ code: "custom", path: ["authorizedRepresentative"], message: "Representative name is required." });
    if (!value.businessEmail) context.addIssue({ code: "custom", path: ["businessEmail"], message: "Company email is required." });
    if (!value.businessPhone) context.addIssue({ code: "custom", path: ["businessPhone"], message: "Business phone is required." });
    if (!value.registeredBusinessName) context.addIssue({ code: "custom", path: ["registeredBusinessName"], message: "Registered business name is required." });
    if (!value.operatingCities.length) context.addIssue({ code: "custom", path: ["operatingCities"], message: "Add at least one operating city." });
  }
});
export type RegistrationInput = z.infer<typeof registrationSchema>;

export const loginSchema = z.object({
  phone: phoneSchema.optional(),
  accountIntent: z.enum(["VIEWER", "LISTER"]).optional(),
  email: emailSchema,
  password: z.string().min(1).max(128),
  rememberMe: z.boolean().default(false),
  redirectTo: z.string().max(500).optional(),
}).strict().refine(value => value.accountIntent !== "VIEWER" || Boolean(value.phone),{message:"Add your mobile number to sign in as Property Viewer.",path:["phone"]});

export const emailRequestSchema = z.object({ email: emailSchema }).strict();
export const tokenRequestSchema = z.object({ token: z.string().regex(/^[A-Za-z0-9_-]{40,60}$/) }).strict();
export const resetPasswordSchema = z.object({
  token: z.string().regex(/^[A-Za-z0-9_-]{40,60}$/),
  password: passwordSchema,
  confirmPassword: z.string().max(128),
}).strict().refine((value) => value.password === value.confirmPassword, {
  path: ["confirmPassword"], message: "Passwords do not match.",
});

export const profileUpdateSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  preferredCity: z.string().trim().max(100).optional().nullable(),
  ownershipType: z.string().trim().max(80).optional().nullable(),
  agencyName: z.string().trim().max(160).optional().nullable(),
  businessEmail: optionalEmailSchema.nullable().optional(),
  businessPhone: z.preprocess((value) => value === "" ? undefined : value, phoneSchema.optional()).nullable().optional(),
  brokerCity: z.string().trim().max(100).optional().nullable(),
  reraRegistrationNo: z.string().trim().max(80).optional().nullable(),
  companyName: z.string().trim().max(180).optional().nullable(),
  authorizedRepresentative: z.string().trim().max(120).optional().nullable(),
  registeredBusinessName: z.string().trim().max(180).optional().nullable(),
  operatingCities: z.array(z.string().trim().min(2).max(100)).max(20).optional(),
}).strict();

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1).max(128),
  newPassword: passwordSchema,
  confirmPassword: z.string().max(128),
}).strict().refine((value) => value.newPassword === value.confirmPassword, {
  path: ["confirmPassword"], message: "Passwords do not match.",
});

export const notificationPreferenceSchema = z.object({
  emailEnquiries: z.boolean(),
  emailSavedSearches: z.boolean(),
  productUpdates: z.boolean(),
}).strict();

export const emailChangeSchema = z.object({ email: emailSchema }).strict();
export const submitBusinessVerificationSchema = z.object({}).strict();
export const verificationDecisionSchema = z.object({
  decision: z.enum(["VERIFIED", "REJECTED", "SUSPENDED"]),
  reason: z.string().trim().max(1000).optional().default(""),
}).strict().superRefine((value, context) => {
  if (value.decision !== "VERIFIED" && value.reason.length < 8) {
    context.addIssue({ code: "custom", path: ["reason"], message: "Add a clear reason for this decision." });
  }
});

export const accountStatusSchema = z.object({ status: z.enum(["ACTIVE", "SUSPENDED"]) }).strict();
export const roleAssignmentSchema = z.object({
  role: z.enum(["BUYER", "TENANT", "OWNER", "BROKER", "ADMIN", "AGENCY_ADMIN", "BUILDER", "BUILDER_STAFF", "SUPPORT_STAFF", "MODERATOR", "SUPER_ADMIN"]),
  assigned: z.boolean(),
}).strict();

export const adminUserQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
  query: z.string().trim().max(120).optional(),
  role: z.enum(["BUYER", "TENANT", "OWNER", "BROKER", "ADMIN", "AGENCY_ADMIN", "BUILDER", "BUILDER_STAFF", "SUPPORT_STAFF", "MODERATOR", "SUPER_ADMIN"]).optional(),
  status: z.enum(["ACTIVE", "PENDING_VERIFICATION", "SUSPENDED", "DEACTIVATED"]).optional(),
  verificationStatus: z.enum(["NOT_SUBMITTED", "PENDING_REVIEW", "VERIFIED", "REJECTED", "SUSPENDED"]).optional(),
}).strict();
export type AdminUserQueryInput = z.infer<typeof adminUserQuerySchema>;

export function normalizePhoneNumber(value: string) {
  const compact = value.replace(/[\s()-]/g, "");
  if (/^[6-9]\d{9}$/.test(compact)) return `+91${compact}`;
  if (/^91[6-9]\d{9}$/.test(compact)) return `+${compact}`;
  return compact.startsWith("+") ? compact : `+${compact}`;
}

export function safeRedirectPath(value: string | undefined, fallback = "/dashboard") {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.includes("\\") || /%2f|%5c/i.test(value)) return fallback;
  try {
    const url = new URL(value, "https://bhumisetu.invalid");
    return url.origin === "https://bhumisetu.invalid" ? `${url.pathname}${url.search}${url.hash}` : fallback;
  } catch { return fallback; }
}

export const publicListingRegistrationSchema = registrationSchema.refine(data =>
  data.accountType === "BUYER" ? data.accountIntent === "VIEWER" :
  (data.accountType === "BROKER" || data.accountType === "OWNER") && data.accountIntent !== "VIEWER",
  { message: "Choose Property Viewer, or Property Lister with Broker or Self Owner.", path: ["accountType"] });
