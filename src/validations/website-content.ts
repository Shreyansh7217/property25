import { z } from "zod";

const UNSAFE_HTML_PATTERN =
  /<\s*\/?\s*(script|iframe|object|embed|applet|meta|link|style|form|input|button)\b[^>]*>|on[a-z]+\s*=|javascript\s*:|vbscript\s*:|data\s*:\s*text\/html/gi;

export function sanitizeEditorialText(input: string): string {
  return input
    .replace(/\u0000/g, "")
    .replace(UNSAFE_HTML_PATTERN, "")
    .trim();
}

export function isSafeInternalOrHttpsUrl(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith("/") && !trimmed.startsWith("//") && !trimmed.includes("..")) {
    return !/^\/(javascript|data|vbscript):/i.test(trimmed);
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export const safeEditorialHrefSchema = z
  .string()
  .trim()
  .min(1)
  .max(500)
  .refine(
    isSafeInternalOrHttpsUrl,
    "Links must be a safe internal path starting with / or an https:// URL."
  );

export const safeEditorialImageSchema = z
  .string()
  .trim()
  .min(1)
  .max(500)
  .refine(
    (v) =>
      ((v.startsWith("/images/") || v.startsWith("/api/media/file/")) &&
        !v.startsWith("//") &&
        !v.includes("..")) ||
      /^https:\/\//i.test(v),
    "Images must reference a curated /images/ or /api/media/file/ asset or https:// URL."
  );

const cleanString = (min: number, max: number) =>
  z
    .string()
    .trim()
    .transform(sanitizeEditorialText)
    .pipe(z.string().min(min).max(max));

export const editorialBlockSchema = z.discriminatedUnion("type", [
  z
    .object({
      id: z.string().trim().min(1).max(80),
      type: z.literal("paragraph"),
      text: cleanString(1, 5000),
    })
    .strict(),
  z
    .object({
      id: z.string().trim().min(1).max(80),
      type: z.literal("heading"),
      level: z.union([z.literal(2), z.literal(3)]).default(2),
      text: cleanString(1, 220),
      anchorId: z
        .string()
        .trim()
        .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
        .max(100)
        .optional(),
    })
    .strict(),
  z
    .object({
      id: z.string().trim().min(1).max(80),
      type: z.literal("list"),
      style: z.enum(["bullet", "numbered"]).default("bullet"),
      items: z.array(cleanString(1, 600)).min(1).max(30),
    })
    .strict(),
  z
    .object({
      id: z.string().trim().min(1).max(80),
      type: z.literal("quote"),
      quote: cleanString(1, 1200),
      attribution: cleanString(1, 160).optional(),
    })
    .strict(),
  z
    .object({
      id: z.string().trim().min(1).max(80),
      type: z.literal("callout"),
      tone: z.enum(["info", "tip", "warning", "disclaimer"]).default("info"),
      title: cleanString(1, 180),
      body: cleanString(1, 2000),
    })
    .strict(),
  z
    .object({
      id: z.string().trim().min(1).max(80),
      type: z.literal("checklist"),
      title: cleanString(1, 180),
      items: z.array(cleanString(1, 500)).min(1).max(25),
    })
    .strict(),
  z
    .object({
      id: z.string().trim().min(1).max(80),
      type: z.literal("table"),
      caption: cleanString(1, 200).optional(),
      headers: z.array(cleanString(1, 120)).min(1).max(8),
      rows: z.array(z.array(cleanString(1, 300)).min(1).max(8)).min(1).max(30),
    })
    .strict(),
  z
    .object({
      id: z.string().trim().min(1).max(80),
      type: z.literal("image"),
      url: safeEditorialImageSchema,
      alt: cleanString(1, 240),
      caption: cleanString(1, 300).optional(),
    })
    .strict(),
  z
    .object({
      id: z.string().trim().min(1).max(80),
      type: z.literal("cta"),
      heading: cleanString(1, 180),
      description: cleanString(1, 600),
      buttonLabel: cleanString(1, 80),
      buttonHref: safeEditorialHrefSchema,
    })
    .strict(),
]);

export type EditorialBlockInput = z.infer<typeof editorialBlockSchema>;

export const EDITORIAL_CONTENT_TYPES = ["BLOG", "GUIDE", "HELP"] as const;
export type EditorialContentTypeValue = (typeof EDITORIAL_CONTENT_TYPES)[number];

export const EDITORIAL_STATUSES = ["DRAFT", "PUBLISHED", "ARCHIVED"] as const;
export type EditorialStatusValue = (typeof EDITORIAL_STATUSES)[number];

export const contentCategoryInputSchema = z
  .object({
    contentType: z.enum(EDITORIAL_CONTENT_TYPES),
    name: cleanString(2, 100),
    slug: z
      .string()
      .trim()
      .min(2)
      .max(100)
      .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Slug must be lowercase hyphenated."),
    description: cleanString(1, 400).optional().nullable(),
    icon: cleanString(1, 60).optional().nullable(),
    displayOrder: z.coerce.number().int().min(0).max(500).default(0),
    isVisible: z.boolean().default(true),
  })
  .strict();

export const contentTagInputSchema = z
  .object({
    name: cleanString(2, 60),
    slug: z
      .string()
      .trim()
      .min(2)
      .max(80)
      .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  })
  .strict();

export const editorialArticleInputSchema = z
  .object({
    contentType: z.enum(EDITORIAL_CONTENT_TYPES),
    slug: z
      .string()
      .trim()
      .min(2)
      .max(140)
      .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Slug must use lowercase letters, numbers, and hyphens."),
    title: cleanString(4, 200),
    excerpt: cleanString(10, 500),
    summary: cleanString(10, 800).optional().nullable(),
    structuredBlocks: z.array(editorialBlockSchema).min(1).max(60),
    coverImageUrl: safeEditorialImageSchema.optional().nullable(),
    coverImageAlt: cleanString(2, 240).optional().nullable(),
    coverAssetId: z.string().trim().min(1).max(120).optional().nullable(),
    readingTimeMinutes: z.coerce.number().int().min(1).max(60).default(4),
    categoryId: z.string().cuid("Select a valid content category."),
    tagIds: z.array(z.string().cuid()).max(15).optional().default([]),
    authorName: cleanString(2, 100).optional().nullable(),
    authorRole: cleanString(2, 100).optional().nullable(),
    status: z.enum(EDITORIAL_STATUSES).default("DRAFT"),
    isFeatured: z.boolean().default(false),
    isDemoContent: z.boolean().default(false),
    seoTitle: cleanString(2, 180).optional().nullable(),
    seoDescription: cleanString(10, 320).optional().nullable(),
    canonicalUrl: z.string().url().startsWith("https://").optional().nullable(),
    ogImageUrl: safeEditorialImageSchema.optional().nullable(),
    noIndex: z.boolean().default(false),
    expectedVersion: z.coerce.number().int().positive().optional(),
  })
  .strict();

export type EditorialArticleInput = z.infer<typeof editorialArticleInputSchema>;

export const editorialListQuerySchema = z.object({
  contentType: z.enum(EDITORIAL_CONTENT_TYPES).optional(),
  categorySlug: z.string().trim().max(100).optional(),
  tagSlug: z.string().trim().max(100).optional(),
  q: z.string().trim().max(120).optional(),
  status: z.enum(["ALL", ...EDITORIAL_STATUSES]).default("PUBLISHED"),
  featuredOnly: z.coerce.boolean().optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(12),
});

export const faqCategoryInputSchema = z
  .object({
    slug: z
      .string()
      .trim()
      .min(2)
      .max(80)
      .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
    name: cleanString(2, 100),
    description: cleanString(2, 300).optional().nullable(),
    displayOrder: z.coerce.number().int().min(0).max(200).default(0),
    isVisible: z.boolean().default(true),
  })
  .strict();

export const faqItemInputSchema = z
  .object({
    categoryId: z.string().cuid(),
    question: cleanString(5, 280),
    answer: cleanString(10, 3000),
    displayOrder: z.coerce.number().int().min(0).max(500).default(0),
    isPublished: z.boolean().default(true),
    isFeatured: z.boolean().default(false),
    pageScopes: z
      .array(z.string().trim().min(1).max(60))
      .min(1)
      .max(12)
      .default(["faq"]),
  })
  .strict();

export const SUPPORT_TICKET_CATEGORIES = [
  "GENERAL_ENQUIRY",
  "TECHNICAL_SUPPORT",
  "PROPERTY_LISTING_HELP",
  "ACCOUNT_SUPPORT",
  "BROKER_AGENCY_SUPPORT",
  "BUILDER_SUPPORT",
  "BUSINESS_PARTNERSHIP",
  "REPORT_LISTING",
] as const;

export type SupportTicketCategoryValue = (typeof SUPPORT_TICKET_CATEGORIES)[number];

export const SUPPORT_TICKET_STATUSES = [
  "OPEN",
  "IN_PROGRESS",
  "WAITING_FOR_CUSTOMER",
  "RESOLVED",
  "CLOSED",
] as const;

export type SupportTicketStatusValue = (typeof SUPPORT_TICKET_STATUSES)[number];

export const SUPPORT_TICKET_PRIORITIES = ["LOW", "MEDIUM", "HIGH", "URGENT"] as const;
export type SupportTicketPriorityValue = (typeof SUPPORT_TICKET_PRIORITIES)[number];

export const supportTicketCreateSchema = z
  .object({
    name: cleanString(2, 100),
    email: z.string().trim().toLowerCase().email("Enter a valid email address.").max(140),
    phone: z
      .string()
      .trim()
      .max(20)
      .optional()
      .nullable()
      .refine(
        (v) => !v || /^(?:\+91[\-\s]?)?[6-9]\d{9}$/.test(v),
        "Enter a valid 10-digit Indian phone number or leave blank."
      ),
    category: z.enum(SUPPORT_TICKET_CATEGORIES).default("GENERAL_ENQUIRY"),
    subject: cleanString(4, 180),
    message: cleanString(10, 3000),
    reportedPropertyRef: cleanString(2, 60).optional().nullable(),
    consentAccepted: z
      .boolean()
      .refine((v) => v === true, "Consent acknowledgement is required to submit a support request."),
  })
  .strict();

export type SupportTicketCreateInput = z.infer<typeof supportTicketCreateSchema>;

export const SUPPORT_REPLY_VISIBILITIES = ["PUBLIC_THREAD", "INTERNAL_ADMIN_NOTE"] as const;
export type SupportReplyVisibilityValue = (typeof SUPPORT_REPLY_VISIBILITIES)[number];

export const supportTicketReplyCreateSchema = z
  .object({
    message: cleanString(2, 3000),
    visibility: z.enum(SUPPORT_REPLY_VISIBILITIES).default("PUBLIC_THREAD"),
  })
  .strict();

export const adminSupportTicketUpdateSchema = z
  .object({
    status: z.enum(SUPPORT_TICKET_STATUSES).optional(),
    priority: z.enum(SUPPORT_TICKET_PRIORITIES).optional(),
    assignedAdminId: z.string().cuid().optional().nullable(),
  })
  .strict();

const PROTECTED_REDIRECT_PREFIXES = [
  "/api",
  "/admin",
  "/dashboard",
  "/login",
  "/register",
  "/forgot-password",
  "/reset-password",
  "/verify-email",
  "/search",
  "/property",
  "/post-property",
  "/_next",
] as const;

export const cmsRedirectInputSchema = z
  .object({
    sourcePath: z
      .string()
      .trim()
      .min(2)
      .max(240)
      .regex(/^\/[a-z0-9][a-z0-9\-\/]*$/, "Source path must start with / and use lowercase URL segments."),
    destinationPath: z
      .string()
      .trim()
      .min(1)
      .max(240)
      .refine(
        (v) => v.startsWith("/") && !v.startsWith("//") && !v.includes(".."),
        "Destination path must be a valid internal route starting with /."
      ),
    statusCode: z.union([z.literal(307), z.literal(308)]).default(308),
    isActive: z.boolean().default(true),
    reason: cleanString(2, 240).optional().nullable(),
  })
  .strict()
  .superRefine((val, ctx) => {
    if (val.sourcePath === val.destinationPath) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Source path and destination path cannot be identical (redirect loop).",
        path: ["destinationPath"],
      });
    }
    if (
      PROTECTED_REDIRECT_PREFIXES.some(
        (prefix) => val.sourcePath === prefix || val.sourcePath.startsWith(`${prefix}/`)
      )
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `Source path "${val.sourcePath}" is a protected application namespace and cannot be redirected.`,
        path: ["sourcePath"],
      });
    }
  });

export type CmsRedirectInput = z.infer<typeof cmsRedirectInputSchema>;
