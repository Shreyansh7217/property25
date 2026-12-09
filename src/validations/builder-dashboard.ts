import { z } from "zod";
import {
  POSSESSION_STATUSES,
  PRICING_MODES,
  PROJECT_TYPES,
  projectReraRecordSchema,
} from "@/lib/projects/domain-validation";
import { validateIndiaCoordinates } from "@/lib/locations/normalization";

export const BUILDER_TEAM_ALL_ROLES = [
  "OWNER",
  "ADMIN",
  "MANAGER",
  "AGENT",
  "STAFF",
] as const;
export type BuilderTeamRoleValue = (typeof BUILDER_TEAM_ALL_ROLES)[number];

export const BUILDER_TEAM_INVITABLE_ROLES = [
  "ADMIN",
  "MANAGER",
  "AGENT",
  "STAFF",
] as const;
export type BuilderTeamInvitableRoleValue =
  (typeof BUILDER_TEAM_INVITABLE_ROLES)[number];

export const BUILDER_ROLE_LABELS: Record<
  BuilderTeamRoleValue,
  { label: string; badge: string; description: string }
> = {
  OWNER: {
    label: "Developer Principal",
    badge: "BUILDER_OWNER",
    description:
      "Full authority over developer organization profile, projects, towers, unit inventory, media, and team permissions.",
  },
  ADMIN: {
    label: "Project Admin",
    badge: "BUILDER_ADMIN",
    description:
      "Manages developer projects, phases, towers, configurations, inventory updates, and team members.",
  },
  MANAGER: {
    label: "Project Manager",
    badge: "BUILDER_MANAGER",
    description:
      "Edits authorized project drafts, updates unit inventory, uploads floor plans/construction updates, and views project leads.",
  },
  AGENT: {
    label: "Sales Executive",
    badge: "BUILDER_SALES",
    description:
      "Views authorized projects, checks live unit availability, and follows up on assigned project enquiries.",
  },
  STAFF: {
    label: "Viewer (Read-Only)",
    badge: "BUILDER_VIEWER",
    description:
      "Read-only visibility into developer project structure and non-sensitive inventory counts; contact PII masked.",
  },
};

const optionalSafeUrl = z
  .string()
  .trim()
  .max(500)
  .optional()
  .nullable()
  .transform((v) => (v && v.length > 0 ? v : null))
  .refine(
    (v) => {
      if (!v) return true;
      if (v.startsWith("/images/") || v.startsWith("/uploads/") || v.startsWith("/api/media/file/")) {
        return !v.includes("..");
      }
      try {
        const parsed = new URL(v);
        return parsed.protocol === "https:";
      } catch {
        return false;
      }
    },
    { message: "URL must be a valid HTTPS URL or approved internal media path." }
  );

const optionalIsoDate = z
  .string()
  .trim()
  .optional()
  .nullable()
  .transform((v) => (v && v.length > 0 ? v : null))
  .refine((v) => !v || !Number.isNaN(Date.parse(v)), {
    message: "Date must be a valid ISO-8601 date string.",
  });

export const builderProfileUpdateSchema = z
  .object({
    companyName: z.string().trim().min(2, "Company display name is required.").max(140),
    authorizedRepresentative: z.string().trim().min(2).max(120),
    registeredBusinessName: z.string().trim().min(2).max(180).optional().nullable(),
    companyEmail: z.string().trim().email("Enter a valid business email.").max(160),
    contactPhone: z
      .string()
      .trim()
      .regex(/^\+?[0-9]{10,15}$/, "Enter a valid 10 to 15 digit phone number."),
    headquartersCity: z.string().trim().min(2).max(100).optional().nullable(),
    address: z.string().trim().max(400).optional().nullable(),
    websiteUrl: optionalSafeUrl,
    description: z.string().trim().max(4000).optional().nullable(),
    establishedYear: z.coerce
      .number()
      .int()
      .min(1850)
      .max(new Date().getFullYear())
      .optional()
      .nullable(),
    operatingCities: z.array(z.string().trim().min(2).max(100)).max(50).optional().default([]),
    reraRegistrationNo: z.string().trim().max(120).optional().nullable(),
    expectedVersion: z.coerce.number().int().positive().optional(),
  })
  .strict();

export const builderProjectCreateSchema = z
  .object({
    name: z.string().trim().min(3, "Project name must be at least 3 characters.").max(160),
    slug: z
      .string()
      .trim()
      .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Slug must use lowercase letters, digits, and hyphens.")
      .min(3)
      .max(140)
      .optional(),
    // NOTE: organizationId is NEVER accepted from untrusted client payload; derived strictly server-side.
    projectType: z.enum(PROJECT_TYPES).default("RESIDENTIAL_APARTMENT"),
    propertyCategories: z
      .array(z.string().trim().min(2).max(60))
      .min(1)
      .max(10)
      .default(["RESIDENTIAL"]),
    cityId: z.string().trim().min(4, "Select a valid canonical Indian city.").max(64),
    localityId: z.string().trim().min(4, "Select a valid canonical locality.").max(64),
    subLocality: z.string().trim().max(120).optional().nullable(),
    locationDescription: z.string().trim().max(400).optional().nullable(),
    pincode: z
      .string()
      .trim()
      .regex(/^[1-9][0-9]{5}$/, "Invalid 6-digit Indian PIN code.")
      .optional()
      .nullable()
      .or(z.literal("").transform(() => null)),
    latitude: z.number().finite().optional().nullable(),
    longitude: z.number().finite().optional().nullable(),
    description: z.string().trim().min(20, "Project overview must be at least 20 characters.").max(6000),
    possessionStatus: z.enum(POSSESSION_STATUSES).default("UNDER_CONSTRUCTION"),
    totalAreaAcres: z.number().positive().max(10000).optional().nullable(),
    totalTowers: z.number().int().min(0).max(500).optional().nullable(),
    totalUnits: z.number().int().min(0).max(100000).optional().nullable(),
    pricingMode: z.enum(PRICING_MODES).default("PRICE_ON_REQUEST"),
    priceRangeMin: z.number().finite().positive().optional().nullable(),
    priceRangeMax: z.number().finite().positive().optional().nullable(),
    pricingSource: z.string().trim().max(160).optional().nullable(),
    launchDate: optionalIsoDate,
    possessionDate: optionalIsoDate,
    coverImageUrl: optionalSafeUrl,
    brochureUrl: optionalSafeUrl,
    reraRegistrationNo: z.string().trim().max(120).optional().nullable(),
    reraRecords: z.array(projectReraRecordSchema).max(20).optional().default([]),
    amenityCodes: z.array(z.string().trim().min(2).max(80)).max(50).optional().default([]),
  })
  .strict()
  .superRefine((val, ctx) => {
    if (
      val.priceRangeMin != null &&
      val.priceRangeMax != null &&
      val.priceRangeMax < val.priceRangeMin
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["priceRangeMax"],
        message: "Maximum price cannot be lower than minimum price.",
      });
    }
    if ((val.pricingMode === "EXACT" || val.pricingMode === "STARTING_FROM") && !val.priceRangeMin) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["priceRangeMin"],
        message: `Pricing mode "${val.pricingMode}" requires a positive priceRangeMin.`,
      });
    }
    if (val.pricingMode === "RANGE" && (!val.priceRangeMin || !val.priceRangeMax)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["priceRangeMax"],
        message: 'Pricing mode "RANGE" requires both priceRangeMin and priceMax.',
      });
    }
    const coord = validateIndiaCoordinates(val.latitude, val.longitude);
    if (!coord.valid) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["latitude"],
        message: coord.error ?? "Invalid India geographic coordinates.",
      });
    }
  });

export const builderProjectUpdateSchema = z
  .object({
    name: z.string().trim().min(3).max(160).optional(),
    projectType: z.enum(PROJECT_TYPES).optional(),
    propertyCategories: z.array(z.string().trim().min(2).max(60)).min(1).max(10).optional(),
    cityId: z.string().trim().min(4).max(64).optional(),
    localityId: z.string().trim().min(4).max(64).optional(),
    subLocality: z.string().trim().max(120).optional().nullable(),
    locationDescription: z.string().trim().max(400).optional().nullable(),
    pincode: z
      .string()
      .trim()
      .regex(/^[1-9][0-9]{5}$/, "Invalid 6-digit Indian PIN code.")
      .optional()
      .nullable()
      .or(z.literal("").transform(() => null)),
    latitude: z.number().finite().optional().nullable(),
    longitude: z.number().finite().optional().nullable(),
    description: z.string().trim().min(20).max(6000).optional(),
    possessionStatus: z.enum(POSSESSION_STATUSES).optional(),
    totalAreaAcres: z.number().positive().max(10000).optional().nullable(),
    totalTowers: z.number().int().min(0).max(500).optional().nullable(),
    totalUnits: z.number().int().min(0).max(100000).optional().nullable(),
    pricingMode: z.enum(PRICING_MODES).optional(),
    priceRangeMin: z.number().finite().positive().optional().nullable(),
    priceRangeMax: z.number().finite().positive().optional().nullable(),
    pricingSource: z.string().trim().max(160).optional().nullable(),
    launchDate: optionalIsoDate,
    possessionDate: optionalIsoDate,
    coverImageUrl: optionalSafeUrl,
    brochureUrl: optionalSafeUrl,
    reraRegistrationNo: z.string().trim().max(120).optional().nullable(),
    amenityCodes: z.array(z.string().trim().min(2).max(80)).max(50).optional(),
    expectedVersion: z.coerce.number().int().positive().optional(),
  })
  .strict();

export const builderProjectReviewSubmissionSchema = z
  .object({
    action: z.enum(["SUBMIT_FOR_REVIEW", "PUBLISH_DIRECT"]).default("SUBMIT_FOR_REVIEW"),
    notes: z.string().trim().max(600).optional().nullable(),
    expectedVersion: z.coerce.number().int().positive().optional(),
  })
  .strict();

export const builderUnitUpdateSchema = z
  .object({
    unitId: z.string().trim().min(4).max(80),
    availabilityStatus: z
      .enum(["AVAILABLE", "RESERVED", "BOOKED", "SOLD", "BLOCKED"])
      .optional(),
    basePrice: z.number().positive("Base price must be strictly positive.").optional(),
    floorNumber: z.number().int().min(0).max(200).optional().nullable(),
    facing: z
      .enum([
        "NORTH",
        "SOUTH",
        "EAST",
        "WEST",
        "NORTH_EAST",
        "NORTH_WEST",
        "SOUTH_EAST",
        "SOUTH_WEST",
      ])
      .optional()
      .nullable(),
    floorPlanUrl: optionalSafeUrl,
    inventorySource: z
      .string()
      .trim()
      .min(2, "Provide inventory source note (e.g., Developer Sales Sheet).")
      .max(160)
      .optional(),
  })
  .strict();

export const builderTeamInviteSchema = z
  .object({
    inviteeEmail: z.string().trim().toLowerCase().email().max(160),
    intendedRole: z.enum(BUILDER_TEAM_INVITABLE_ROLES).default("MANAGER"),
  })
  .strict();

export const builderTeamMemberUpdateSchema = z
  .object({
    role: z.enum(BUILDER_TEAM_INVITABLE_ROLES).optional(),
    status: z.enum(["ACTIVE", "SUSPENDED", "REVOKED"]).optional(),
    title: z.string().trim().max(80).optional().nullable(),
  })
  .strict();

export const builderTeamInviteAcceptSchema = z
  .object({
    token: z.string().trim().min(16).max(160),
  })
  .strict();

export const builderLeadsFilterSchema = z.object({
  projectId: z.string().trim().max(80).optional(),
  status: z.string().trim().max(40).default("ALL"),
  q: z.string().trim().max(120).optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(20),
});
