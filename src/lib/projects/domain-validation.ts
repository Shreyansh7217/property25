import { z } from "zod";
import { validateIndiaCoordinates } from "@/lib/locations/normalization";
import { validateApprovedMediaUrl } from "@/lib/properties/inventory-import";

/**
 * BE-04 Pure Domain Validation, RERA Governance, Pricing & Area Rules,
 * Developer Deduplication, Publication Eligibility & Property-Project Compatibility
 * (Phases 06–27, 44–45, 47).
 */

export const PROJECT_TYPES = [
  "RESIDENTIAL_APARTMENT",
  "VILLA_COMMUNITY",
  "PLOTTED_DEVELOPMENT",
  "MIXED_USE",
  "COMMERCIAL_OFFICE",
  "RETAIL_DEVELOPMENT",
  "INDUSTRIAL_PARK",
] as const;
export type ProjectTypeValue = (typeof PROJECT_TYPES)[number];

export const PROJECT_STATUSES = [
  "DRAFT",
  "UPCOMING",
  "ACTIVE",
  "COMPLETED",
  "ARCHIVED",
] as const;
export type ProjectStatusValue = (typeof PROJECT_STATUSES)[number];

export const POSSESSION_STATUSES = [
  "READY_TO_MOVE",
  "UNDER_CONSTRUCTION",
  "NEW_LAUNCH",
] as const;

export const PRICING_MODES = [
  "EXACT",
  "RANGE",
  "STARTING_FROM",
  "PRICE_ON_REQUEST",
] as const;
export type PricingModeValue = (typeof PRICING_MODES)[number];

export const AREA_UNITS = ["SQFT", "SQMT", "SQYD", "ACRES"] as const;
export type AreaUnitValue = (typeof AREA_UNITS)[number];

export const RERA_VERIFICATION_STATUSES = [
  "NOT_CHECKED",
  "VERIFIED",
  "NEEDS_REVIEW",
  "NOT_FOUND",
  "NOT_APPLICABLE",
] as const;
export type ReraVerificationStatusValue = (typeof RERA_VERIFICATION_STATUSES)[number];

export const TOWER_TYPES = [
  "HIGH_RISE",
  "MID_RISE",
  "LOW_RISE",
  "VILLA_CLUSTER",
  "COMMERCIAL_BLOCK",
  "PLOT_SECTOR",
] as const;

export const INDIAN_STATE_RERA_AUTHORITIES: Readonly<
  Record<string, { code: string; name: string; portalUrl: string }>
> = {
  karnataka: {
    code: "KRERA",
    name: "Karnataka Real Estate Regulatory Authority (K-RERA)",
    portalUrl: "https://rera.karnataka.gov.in/",
  },
  maharashtra: {
    code: "MAHARERA",
    name: "Maharashtra Real Estate Regulatory Authority (MahaRERA)",
    portalUrl: "https://maharera.maharashtra.gov.in/",
  },
  haryana: {
    code: "HARERA",
    name: "Haryana Real Estate Regulatory Authority (HARERA)",
    portalUrl: "https://haryanarera.gov.in/",
  },
  "uttar pradesh": {
    code: "UPRERA",
    name: "Uttar Pradesh Real Estate Regulatory Authority (UP RERA)",
    portalUrl: "https://www.up-rera.in/",
  },
  delhi: {
    code: "DELHIRERA",
    name: "Real Estate Regulatory Authority, NCT of Delhi",
    portalUrl: "https://rera.delhi.gov.in/",
  },
  telangana: {
    code: "TGRERA",
    name: "Telangana State Real Estate Regulatory Authority (TG RERA)",
    portalUrl: "https://rera.telangana.gov.in/",
  },
  "tamil nadu": {
    code: "TNRERA",
    name: "Tamil Nadu Real Estate Regulatory Authority (TNRERA)",
    portalUrl: "https://rera.tn.gov.in/",
  },
  gujarat: {
    code: "GUJRERA",
    name: "Gujarat Real Estate Regulatory Authority (GujRERA)",
    portalUrl: "https://gujrera.gujarat.gov.in/",
  },
  rajasthan: {
    code: "RAJRERA",
    name: "Rajasthan Real Estate Regulatory Authority (RERA Rajasthan)",
    portalUrl: "https://rera.rajasthan.gov.in/",
  },
  "west bengal": {
    code: "WBRERA",
    name: "West Bengal Real Estate Regulatory Authority (WBRERA)",
    portalUrl: "https://rera.wb.gov.in/",
  },
  kerala: {
    code: "KRERA_KL",
    name: "Kerala Real Estate Regulatory Authority (K-RERA)",
    portalUrl: "https://rera.kerala.gov.in/",
  },
  punjab: {
    code: "PBRERA",
    name: "Real Estate Regulatory Authority Punjab",
    portalUrl: "https://rera.punjab.gov.in/",
  },
  "madhya pradesh": {
    code: "MPRERA",
    name: "Madhya Pradesh Real Estate Regulatory Authority (MP RERA)",
    portalUrl: "https://rera.mp.gov.in/",
  },
};

export function projectTypeSupportsTowers(projectType: ProjectTypeValue | string | null | undefined): boolean {
  if (!projectType) return true;
  return projectType !== "PLOTTED_DEVELOPMENT" && projectType !== "INDUSTRIAL_PARK";
}

export function slugifyProjectSegment(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 110);
}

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
      if (v.startsWith("/images/") || v.startsWith("/uploads/")) return !v.includes("..");
      try {
        const parsed = new URL(v);
        return parsed.protocol === "https:";
      } catch {
        return false;
      }
    },
    { message: "URL must be a valid HTTPS URL or internal /images/ or /uploads/ media path." }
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

// ============================================================================
// 1. DEVELOPER / BUILDER SCHEMAS & DEDUPLICATION (Phases 06 & 07)
// ============================================================================

export const developerCreateSchema = z
  .object({
    name: z.string().trim().min(2, "Public display name must be at least 2 characters.").max(140),
    legalName: z.string().trim().min(2).max(180).optional().nullable(),
    slug: z
      .string()
      .trim()
      .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Slug must use lowercase letters, digits, and hyphens.")
      .min(2)
      .max(120)
      .optional(),
    description: z.string().trim().max(4000).optional().nullable(),
    logoUrl: optionalSafeUrl,
    logoAssetId: z.string().trim().max(64).optional().nullable(),
    coverImageUrl: optionalSafeUrl,
    websiteUrl: optionalSafeUrl,
    contactEmail: z.string().trim().email().max(180).optional().nullable().or(z.literal("").transform(() => null)),
    contactPhone: z.string().trim().max(30).optional().nullable(),
    reraRegistrationNo: z.string().trim().max(120).optional().nullable(),
    headquartersCity: z.string().trim().max(100).optional().nullable(),
    address: z.string().trim().max(400).optional().nullable(),
    establishedYear: z
      .number()
      .int()
      .min(1850)
      .max(new Date().getFullYear())
      .optional()
      .nullable(),
    operatingCities: z.array(z.string().trim().min(2).max(100)).max(50).optional().default([]),
    aliases: z.array(z.string().trim().min(2).max(120)).max(20).optional().default([]),
    status: z
      .enum(["PENDING_VERIFICATION", "VERIFIED", "SUSPENDED", "REJECTED"])
      .default("PENDING_VERIFICATION"),
    confirmDistinctFromSimilar: z.boolean().optional().default(false),
  })
  .strict();

export const developerUpdateSchema = developerCreateSchema
  .partial()
  .extend({
    expectedVersion: z.number().int().min(1).optional(),
  })
  .strict();

export interface DeveloperCandidateSnapshot {
  id: string;
  name: string;
  legalName?: string | null;
  slug: string;
  websiteUrl?: string | null;
  aliases?: string[];
  reraRegistrationNo?: string | null;
}

function normalizeCompanyKey(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/\b(pvt|private|ltd|limited|llp|inc|corp|developers?|builders?|infrastructures?|infra|realty|estates?|group|homes?)\b/g, " ")
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function extractDomain(rawUrl: string | null | undefined): string | null {
  if (!rawUrl) return null;
  try {
    return new URL(rawUrl).hostname.toLowerCase().replace(/^www\./, "");
  } catch {
    return null;
  }
}

export function detectDeveloperDuplicates(
  candidate: {
    name: string;
    legalName?: string | null;
    slug?: string;
    websiteUrl?: string | null;
    excludeId?: string;
  },
  existing: readonly DeveloperCandidateSnapshot[]
): {
  exactConflict: DeveloperCandidateSnapshot | null;
  similarCandidates: Array<{ developer: DeveloperCandidateSnapshot; reason: string }>;
} {
  const pool = existing.filter((d) => d.id !== candidate.excludeId);
  const candSlug = (candidate.slug || slugifyProjectSegment(candidate.name)).toLowerCase();
  const candNameLower = candidate.name.trim().toLowerCase();
  const candLegalLower = candidate.legalName?.trim().toLowerCase() ?? null;
  const candNormKey = normalizeCompanyKey(candidate.name);
  const candDomain = extractDomain(candidate.websiteUrl);

  const exactConflict =
    pool.find(
      (d) =>
        d.slug.toLowerCase() === candSlug ||
        d.name.trim().toLowerCase() === candNameLower ||
        (candLegalLower && d.legalName?.trim().toLowerCase() === candLegalLower)
    ) ?? null;

  const similarCandidates: Array<{ developer: DeveloperCandidateSnapshot; reason: string }> = [];
  for (const dev of pool) {
    if (exactConflict && dev.id === exactConflict.id) continue;
    const devNormKey = normalizeCompanyKey(dev.name);
    const devDomain = extractDomain(dev.websiteUrl);
    const aliasHit = (dev.aliases ?? []).some(
      (a) => a.trim().toLowerCase() === candNameLower
    );

    if (aliasHit) {
      similarCandidates.push({
        developer: dev,
        reason: `Matches recorded alias of existing developer "${dev.name}".`,
      });
    } else if (candDomain && devDomain && candDomain === devDomain) {
      similarCandidates.push({
        developer: dev,
        reason: `Shares official website domain (${candDomain}) with "${dev.name}".`,
      });
    } else if (candNormKey.length >= 3 && devNormKey === candNormKey) {
      similarCandidates.push({
        developer: dev,
        reason: `Similar core organization name to "${dev.name}" (review before creating distinct legal entity).`,
      });
    }
  }

  return { exactConflict, similarCandidates };
}

// ============================================================================
// 2. RERA GOVERNANCE VALIDATION (Phases 20–22)
// ============================================================================

export const projectReraRecordSchema = z
  .object({
    id: z.string().trim().max(64).optional(),
    registrationNumber: z.string().trim().min(3).max(120),
    registrationState: z.string().trim().min(2).max(100),
    reraAuthority: z.string().trim().min(2).max(200),
    phaseId: z.string().trim().max(64).optional().nullable(),
    phaseScopeLabel: z.string().trim().max(120).optional().nullable(),
    registeredPromoter: z.string().trim().max(180).optional().nullable(),
    registrationStatus: z
      .enum(["REGISTERED", "EXTENDED", "COMPLETED", "LAPSED", "REVOKED", "UNKNOWN"])
      .default("UNKNOWN"),
    registrationDate: optionalIsoDate,
    validityDate: optionalIsoDate,
    officialVerificationUrl: optionalSafeUrl,
    verificationStatus: z.enum(RERA_VERIFICATION_STATUSES).default("NOT_CHECKED"),
    verificationSource: z.string().trim().max(240).optional().nullable(),
    lastCheckedAt: optionalIsoDate,
    notes: z.string().trim().max(500).optional().nullable(),
  })
  .strict()
  .superRefine((rec, ctx) => {
    // Phase 21 STRICT: Never fabricate VERIFIED status without explicit verification source & check timestamp!
    if (rec.verificationStatus === "VERIFIED") {
      if (!rec.verificationSource || rec.verificationSource.trim().length < 5) {
        ctx.addIssue({
          code: "custom",
          path: ["verificationSource"],
          message:
            "RERA verificationSource (e.g. official state RERA portal record reference) is required before marking VERIFIED.",
        });
      }
      if (!rec.lastCheckedAt) {
        ctx.addIssue({
          code: "custom",
          path: ["lastCheckedAt"],
          message:
            "RERA lastCheckedAt timestamp is required before marking VERIFIED.",
        });
      }
    }
  });

export type ProjectReraRecordInput = z.infer<typeof projectReraRecordSchema>;

// ============================================================================
// 3. PROJECT, PHASE, TOWER, CONFIGURATION, UNIT, MEDIA & CONSTRUCTION SCHEMAS
// ============================================================================

const projectPricingRefinement = (
  val: {
    pricingMode?: PricingModeValue;
    priceRangeMin?: number | null;
    priceRangeMax?: number | null;
  },
  ctx: z.RefinementCtx
) => {
  const mode = val.pricingMode;
  if (val.priceRangeMin !== undefined && val.priceRangeMin !== null && val.priceRangeMin <= 0) {
    ctx.addIssue({
      code: "custom",
      path: ["priceRangeMin"],
      message: "Price must be strictly positive (> ₹0). Use PRICE_ON_REQUEST when unavailable.",
    });
  }
  if (val.priceRangeMax !== undefined && val.priceRangeMax !== null && val.priceRangeMax <= 0) {
    ctx.addIssue({
      code: "custom",
      path: ["priceRangeMax"],
      message: "Maximum price must be strictly positive (> ₹0).",
    });
  }
  if (
    val.priceRangeMin != null &&
    val.priceRangeMax != null &&
    val.priceRangeMax < val.priceRangeMin
  ) {
    ctx.addIssue({
      code: "custom",
      path: ["priceRangeMax"],
      message: "Maximum price cannot be lower than minimum price.",
    });
  }
  if (mode === "EXACT" || mode === "STARTING_FROM") {
    if (!val.priceRangeMin || val.priceRangeMin <= 0) {
      ctx.addIssue({
        code: "custom",
        path: ["priceRangeMin"],
        message: `Pricing mode "${mode}" requires a positive priceRangeMin.`,
      });
    }
  }
  if (mode === "RANGE") {
    if (!val.priceRangeMin || !val.priceRangeMax) {
      ctx.addIssue({
        code: "custom",
        path: ["priceRangeMax"],
        message: 'Pricing mode "RANGE" requires both priceRangeMin and priceRangeMax.',
      });
    }
  }
};

const projectBaseSchema = z
  .object({
    name: z.string().trim().min(3, "Project name must be at least 3 characters.").max(160),
    slug: z
      .string()
      .trim()
      .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Slug must use lowercase letters, digits, and hyphens.")
      .min(3)
      .max(140)
      .optional(),
    organizationId: z.string().trim().min(4, "Valid Developer organization ID is required.").max(64),
    projectType: z.enum(PROJECT_TYPES).default("RESIDENTIAL_APARTMENT"),
    propertyCategories: z.array(z.string().trim().min(2).max(60)).min(1).max(10).default(["RESIDENTIAL"]),
    // Canonical Location selection (Phase 10)
    cityId: z.string().trim().min(4, "Valid canonical City ID is required.").max(64),
    localityId: z.string().trim().min(4, "Valid canonical Locality ID is required.").max(64),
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
    priceRangeMin: z.number().finite().optional().nullable(),
    priceRangeMax: z.number().finite().optional().nullable(),
    pricingSource: z.string().trim().max(160).optional().nullable(),
    launchDate: optionalIsoDate,
    possessionDate: optionalIsoDate,
    coverImageUrl: optionalSafeUrl,
    brochureUrl: optionalSafeUrl,
    reraRegistrationNo: z.string().trim().max(120).optional().nullable(),
    reraRecords: z.array(projectReraRecordSchema).max(20).optional().default([]),
    amenityCodes: z.array(z.string().trim().min(2).max(80)).max(50).optional().default([]),
    seoTitle: z.string().trim().max(180).optional().nullable(),
    seoDescription: z.string().trim().max(320).optional().nullable(),
    isFeatured: z.boolean().optional().default(false),
  })
  .strict();

export const projectCreateSchema = projectBaseSchema
  .superRefine(projectPricingRefinement)
  .superRefine((val, ctx) => {
    const coord = validateIndiaCoordinates(val.latitude, val.longitude);
    if (!coord.valid) {
      ctx.addIssue({
        code: "custom",
        path: ["latitude"],
        message: coord.error ?? "Invalid India geographic coordinates.",
      });
    }
  });

export const projectUpdateSchema = projectBaseSchema
  .partial()
  .extend({
    expectedVersion: z.number().int().min(1).optional(),
  })
  .strict()
  .superRefine(projectPricingRefinement)
  .superRefine((val, ctx) => {
    if (val.latitude !== undefined || val.longitude !== undefined) {
      const coord = validateIndiaCoordinates(val.latitude, val.longitude);
      if (!coord.valid) {
        ctx.addIssue({
          code: "custom",
          path: ["latitude"],
          message: coord.error ?? "Invalid India geographic coordinates.",
        });
      }
    }
  });

export const projectStatusTransitionSchema = z
  .object({
    status: z.enum(PROJECT_STATUSES),
    reason: z.string().trim().max(500).optional().nullable(),
    expectedVersion: z.number().int().min(1).optional(),
  })
  .strict();

export const projectPhaseCreateSchema = z
  .object({
    phaseName: z.string().trim().min(2).max(120),
    phaseNumber: z.number().int().min(1).max(100).default(1),
    phaseStatus: z.enum(["PLANNED", "ACTIVE", "COMPLETED", "ON_HOLD"]).default("PLANNED"),
    isReraRegisteredSeparately: z.boolean().default(false),
    reraRegistrationNo: z.string().trim().max(120).optional().nullable(),
    reraState: z.string().trim().max(100).optional().nullable(),
    reraAuthority: z.string().trim().max(200).optional().nullable(),
    reraVerificationStatus: z.enum(RERA_VERIFICATION_STATUSES).default("NOT_CHECKED"),
    reraPortalUrl: optionalSafeUrl,
    reraLastCheckedAt: optionalIsoDate,
    startDate: optionalIsoDate,
    possessionDate: optionalIsoDate,
    notes: z.string().trim().max(500).optional().nullable(),
    displayOrder: z.number().int().min(0).max(500).default(0),
  })
  .strict()
  .superRefine((val, ctx) => {
    if (val.reraVerificationStatus === "VERIFIED" && !val.reraRegistrationNo) {
      ctx.addIssue({
        code: "custom",
        path: ["reraRegistrationNo"],
        message: "Cannot mark phase RERA as VERIFIED without a registration number.",
      });
    }
  });

export const projectPhaseUpdateSchema = z
  .object({
    phaseName: z.string().trim().min(2).max(120).optional(),
    phaseNumber: z.number().int().min(1).max(100).optional(),
    phaseStatus: z.enum(["PLANNED", "ACTIVE", "COMPLETED", "ON_HOLD"]).optional(),
    isReraRegisteredSeparately: z.boolean().optional(),
    reraRegistrationNo: z.string().trim().max(120).optional().nullable(),
    reraState: z.string().trim().max(100).optional().nullable(),
    reraAuthority: z.string().trim().max(200).optional().nullable(),
    reraVerificationStatus: z.enum(RERA_VERIFICATION_STATUSES).optional(),
    reraPortalUrl: optionalSafeUrl,
    reraLastCheckedAt: optionalIsoDate,
    startDate: optionalIsoDate,
    possessionDate: optionalIsoDate,
    notes: z.string().trim().max(500).optional().nullable(),
    displayOrder: z.number().int().min(0).max(500).optional(),
  })
  .strict();

export const projectTowerCreateSchema = z
  .object({
    phaseId: z.string().trim().max(64).optional().nullable(),
    name: z.string().trim().min(1, "Tower/Block name is required.").max(100),
    totalFloors: z.number().int().min(1, "Number of floors must be at least 1.").max(200),
    totalUnits: z.number().int().min(1).max(10000).optional().nullable(),
    towerType: z.enum(TOWER_TYPES).default("HIGH_RISE"),
    possessionStatus: z.enum(POSSESSION_STATUSES).default("UNDER_CONSTRUCTION"),
    possessionDate: optionalIsoDate,
    publicationEligible: z.boolean().default(true),
  })
  .strict();

export const projectTowerUpdateSchema = projectTowerCreateSchema.partial().strict();

export const unitConfigurationCreateSchema = z
  .object({
    phaseId: z.string().trim().max(64).optional().nullable(),
    towerId: z.string().trim().max(64).optional().nullable(),
    configurationLabel: z.string().trim().min(2).max(120),
    propertyCategory: z
      .enum(["RESIDENTIAL", "COMMERCIAL", "LAND_PLOTS", "MIXED_USE", "INDUSTRIAL"])
      .default("RESIDENTIAL"),
    propertyType: z.string().trim().min(2).max(80),
    bhkConfig: z.number().int().min(0).max(20).optional().nullable(),
    bathrooms: z.number().int().min(0).max(20).optional().nullable(),
    carpetAreaSqft: z.number().positive("Carpet area must be > 0.").max(500000).optional().nullable(),
    builtUpAreaSqft: z.number().positive("Built-up area must be > 0.").max(500000).optional().nullable(),
    superBuiltUpAreaSqft: z.number().positive("Super built-up area must be > 0.").max(500000).optional().nullable(),
    plotAreaSqft: z.number().positive("Plot area must be > 0.").max(5000000).optional().nullable(),
    areaUnit: z.enum(AREA_UNITS).default("SQFT"),
    pricingMode: z.enum(PRICING_MODES).default("PRICE_ON_REQUEST"),
    priceMin: z.number().positive("Price must be > ₹0.").optional().nullable(),
    priceMax: z.number().positive("Max price must be > ₹0.").optional().nullable(),
    priceBasis: z.string().trim().max(120).optional().nullable(),
    pricingSource: z.string().trim().max(160).optional().nullable(),
    floorPlanAssetId: z.string().trim().max(64).optional().nullable(),
    floorPlanUrl: optionalSafeUrl,
    floorPlanLabel: z.string().trim().max(120).optional().nullable(),
    availableUnitsCount: z.number().int().min(0).max(10000).optional().nullable(),
    isPublished: z.boolean().default(true),
    displayOrder: z.number().int().min(0).max(500).default(0),
  })
  .strict()
  .superRefine((val, ctx) => {
    const hasAnyArea =
      val.carpetAreaSqft != null ||
      val.builtUpAreaSqft != null ||
      val.superBuiltUpAreaSqft != null ||
      val.plotAreaSqft != null;
    if (!hasAnyArea) {
      ctx.addIssue({
        code: "custom",
        path: ["carpetAreaSqft"],
        message: "At least one positive area disclosure (carpet, built-up, super built-up, or plot area) is required.",
      });
    }
    if (
      val.carpetAreaSqft != null &&
      val.builtUpAreaSqft != null &&
      val.builtUpAreaSqft < val.carpetAreaSqft
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["builtUpAreaSqft"],
        message: "Built-up area cannot be smaller than carpet area.",
      });
    }
    if (val.priceMin != null && val.priceMax != null && val.priceMax < val.priceMin) {
      ctx.addIssue({
        code: "custom",
        path: ["priceMax"],
        message: "Configuration max price cannot be lower than min price.",
      });
    }
    if ((val.pricingMode === "EXACT" || val.pricingMode === "STARTING_FROM") && !val.priceMin) {
      ctx.addIssue({
        code: "custom",
        path: ["priceMin"],
        message: `Pricing mode "${val.pricingMode}" requires a positive priceMin.`,
      });
    }
    if (val.pricingMode === "RANGE" && (!val.priceMin || !val.priceMax)) {
      ctx.addIssue({
        code: "custom",
        path: ["priceMax"],
        message: 'Pricing mode "RANGE" requires both priceMin and priceMax.',
      });
    }
  });

export const unitConfigurationUpdateSchema = z
  .object({
    phaseId: z.string().trim().max(64).optional().nullable(),
    towerId: z.string().trim().max(64).optional().nullable(),
    configurationLabel: z.string().trim().min(2).max(120).optional(),
    propertyCategory: z
      .enum(["RESIDENTIAL", "COMMERCIAL", "LAND_PLOTS", "MIXED_USE", "INDUSTRIAL"])
      .optional(),
    propertyType: z.string().trim().min(2).max(80).optional(),
    bhkConfig: z.number().int().min(0).max(20).optional().nullable(),
    bathrooms: z.number().int().min(0).max(20).optional().nullable(),
    carpetAreaSqft: z.number().positive().max(500000).optional().nullable(),
    builtUpAreaSqft: z.number().positive().max(500000).optional().nullable(),
    superBuiltUpAreaSqft: z.number().positive().max(500000).optional().nullable(),
    plotAreaSqft: z.number().positive().max(5000000).optional().nullable(),
    areaUnit: z.enum(AREA_UNITS).optional(),
    pricingMode: z.enum(PRICING_MODES).optional(),
    priceMin: z.number().positive().optional().nullable(),
    priceMax: z.number().positive().optional().nullable(),
    priceBasis: z.string().trim().max(120).optional().nullable(),
    pricingSource: z.string().trim().max(160).optional().nullable(),
    floorPlanAssetId: z.string().trim().max(64).optional().nullable(),
    floorPlanUrl: optionalSafeUrl,
    floorPlanLabel: z.string().trim().max(120).optional().nullable(),
    availableUnitsCount: z.number().int().min(0).max(10000).optional().nullable(),
    isPublished: z.boolean().optional(),
    displayOrder: z.number().int().min(0).max(500).optional(),
  })
  .strict();

export const projectUnitCreateSchema = z
  .object({
    towerId: z.string().trim().max(64).optional().nullable(),
    unitNumber: z.string().trim().min(1).max(40),
    bhkConfig: z.number().int().min(0).max(20).optional().nullable(),
    carpetAreaSqft: z.number().positive().max(500000),
    builtUpAreaSqft: z.number().positive().max(500000).optional().nullable(),
    superBuiltUpAreaSqft: z.number().positive().max(500000).optional().nullable(),
    basePrice: z.number().positive("Unit basePrice must be > ₹0."),
    floorNumber: z.number().int().min(0).max(200).optional().nullable(),
    facing: z
      .enum(["NORTH", "SOUTH", "EAST", "WEST", "NORTH_EAST", "NORTH_WEST", "SOUTH_EAST", "SOUTH_WEST"])
      .optional()
      .nullable(),
    availabilityStatus: z
      .enum(["AVAILABLE", "RESERVED", "BOOKED", "SOLD", "BLOCKED"])
      .default("AVAILABLE"),
    floorPlanUrl: optionalSafeUrl,
  })
  .strict();

export const projectMediaCreateSchema = z
  .object({
    phaseId: z.string().trim().max(64).optional().nullable(),
    towerId: z.string().trim().max(64).optional().nullable(),
    configurationId: z.string().trim().max(64).optional().nullable(),
    assetId: z.string().trim().max(64).optional().nullable(),
    url: z.string().trim().min(5).max(500),
    title: z.string().trim().min(2).max(160),
    caption: z.string().trim().max(400).optional().nullable(),
    altText: z.string().trim().max(240).optional().nullable(),
    mediaKind: z.enum([
      "GALLERY",
      "FLOOR_PLAN",
      "BROCHURE",
      "MASTER_PLAN",
      "RERA_DOCUMENT",
      "CONSTRUCTION_PHOTO",
      "VIDEO",
    ]),
    galleryCategory: z
      .enum([
        "COVER",
        "EXTERIOR",
        "AMENITIES",
        "INTERIORS",
        "MASTER_PLAN",
        "CONSTRUCTION_UPDATE",
        "SAMPLE_UNIT",
        "RENDERING",
      ])
      .optional()
      .nullable(),
    mediaAuthenticity: z
      .enum([
        "ACTUAL_PHOTOGRAPH",
        "ARCHITECTURAL_RENDERING",
        "SANCTIONED_DRAWING",
        "OFFICIAL_DOCUMENT",
      ])
      .default("ACTUAL_PHOTOGRAPH"),
    language: z.string().trim().max(40).optional().nullable(),
    documentVersion: z.string().trim().max(40).optional().nullable(),
    visibility: z.enum(["PUBLIC_APPROVED", "INTERNAL_PRIVATE"]).default("INTERNAL_PRIVATE"),
    sourceAttribution: z.string().trim().max(200).optional().nullable(),
    isPrimary: z.boolean().default(false),
    displayOrder: z.number().int().min(0).max(500).default(0),
  })
  .strict()
  .superRefine((val, ctx) => {
    const urlCheck = validateApprovedMediaUrl(val.url);
    if (!urlCheck.valid) {
      ctx.addIssue({
        code: "custom",
        path: ["url"],
        message: urlCheck.error ?? "Invalid or unsupported media URL.",
      });
    }
    // Phase 19: Never allow architectural rendering to be mislabeled as a live construction photo
    if (
      val.mediaKind === "CONSTRUCTION_PHOTO" &&
      val.mediaAuthenticity === "ARCHITECTURAL_RENDERING"
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["mediaAuthenticity"],
        message: "Construction progress photos must be ACTUAL_PHOTOGRAPH, not ARCHITECTURAL_RENDERING.",
      });
    }
  });

export const constructionUpdateCreateSchema = z
  .object({
    phaseId: z.string().trim().max(64).optional().nullable(),
    towerId: z.string().trim().max(64).optional().nullable(),
    observationDate: z.string().trim().refine((v) => !Number.isNaN(Date.parse(v)), {
      message: "Valid ISO observationDate is required.",
    }),
    title: z.string().trim().min(3).max(160),
    statusDescription: z.string().trim().min(10).max(2000),
    milestoneStage: z
      .enum([
        "LAND_CLEARING",
        "EXCAVATION",
        "FOUNDATION",
        "SUPERSTRUCTURE",
        "MEP_FINISHING",
        "OC_APPLIED",
        "READY_FOR_HANDOVER",
        "OTHER",
      ])
      .default("OTHER"),
    informationKind: z
      .enum(["OBSERVED_SITE_FACT", "PLANNED_SCHEDULE"])
      .default("OBSERVED_SITE_FACT"),
    mediaUrls: z.array(z.string().trim().min(5).max(500)).max(12).default([]),
    mediaAssetIds: z.array(z.string().trim().max(64)).max(12).default([]),
    source: z.string().trim().min(3, "Source attribution is required for construction updates.").max(200),
    publicationStatus: z.enum(["DRAFT", "PUBLISHED", "ARCHIVED"]).default("DRAFT"),
  })
  .strict()
  .superRefine((val, ctx) => {
    for (let i = 0; i < val.mediaUrls.length; i++) {
      const check = validateApprovedMediaUrl(val.mediaUrls[i]!);
      if (!check.valid) {
        ctx.addIssue({
          code: "custom",
          path: ["mediaUrls", i],
          message: check.error ?? "Unsupported construction media URL.",
        });
      }
    }
  });

// ============================================================================
// 4. PUBLICATION ELIGIBILITY & PROPERTY-PROJECT COMPATIBILITY (Phases 26–27)
// ============================================================================

export interface ProjectPublicationEligibilityInput {
  name?: string | null;
  slug?: string | null;
  description?: string | null;
  developerStatus?: string | null;
  hasValidLocation: boolean;
  coverImageUrl?: string | null;
  publicMediaCount?: number;
  pricingMode?: PricingModeValue | string | null;
  priceRangeMin?: number | null;
  priceRangeMax?: number | null;
  reraRegistrationNo?: string | null;
  reraRecords?: ReadonlyArray<{
    registrationNumber?: string | null;
    verificationStatus?: string | null;
    verificationSource?: string | null;
    lastCheckedAt?: string | Date | null;
  }>;
}

export function validateProjectForPublication(
  input: ProjectPublicationEligibilityInput
): { eligible: boolean; errors: string[]; warnings: string[] } {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (!input.name || input.name.trim().length < 3) {
    errors.push("Project name must be at least 3 characters.");
  }
  if (!input.slug || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(input.slug)) {
    errors.push("Valid canonical project slug is required.");
  }
  if (input.developerStatus !== "VERIFIED") {
    errors.push(
      `Assigned Developer organization must have status VERIFIED before project publication (current: ${input.developerStatus ?? "UNASSIGNED"}).`
    );
  }
  if (!input.hasValidLocation) {
    errors.push("Project must be linked to a valid canonical Indian city and locality.");
  }
  if (!input.description || input.description.trim().length < 30) {
    errors.push("Project overview must be at least 30 characters before publishing.");
  }

  const hasCoverOrGallery =
    Boolean(input.coverImageUrl) || (input.publicMediaCount ?? 0) > 0;
  if (!hasCoverOrGallery) {
    errors.push("At least one approved cover or gallery image is required before publishing.");
  }

  if (input.priceRangeMin != null && input.priceRangeMin <= 0) {
    errors.push("Starting price cannot be ₹0 or negative; use PRICE_ON_REQUEST if undisclosed.");
  }
  if (
    input.priceRangeMin != null &&
    input.priceRangeMax != null &&
    input.priceRangeMax < input.priceRangeMin
  ) {
    errors.push("Project priceRangeMax cannot be less than priceRangeMin.");
  }

  // RERA honesty check
  for (const rera of input.reraRecords ?? []) {
    if (
      rera.verificationStatus === "VERIFIED" &&
      (!rera.verificationSource || !rera.lastCheckedAt)
    ) {
      errors.push(
        `RERA record "${rera.registrationNumber ?? ""}" cannot be marked VERIFIED without verificationSource and lastCheckedAt.`
      );
    }
    if (rera.verificationStatus === "NOT_FOUND") {
      errors.push(
        `RERA registration "${rera.registrationNumber ?? ""}" is flagged NOT_FOUND and must be resolved before publication.`
      );
    }
  }

  if (!input.reraRegistrationNo && (!input.reraRecords || input.reraRecords.length === 0)) {
    warnings.push(
      "No RERA registration recorded yet; public page will clearly disclose 'Pending Disclosure'."
    );
  }

  return {
    eligible: errors.length === 0,
    errors,
    warnings,
  };
}

/**
 * Validates compatibility when optionally associating a Property listing with a Project (Phase 26).
 */
export function validatePropertyProjectLink(params: {
  propertyCity: string;
  propertyCategory: string;
  project: {
    id: string;
    organizationId: string;
    status: string;
    deletedAt: Date | null;
    city: string;
    propertyCategories?: string[];
  } | null;
  towerProjectId?: string | null;
  configurationProjectId?: string | null;
}): { valid: boolean; errors: string[] } {
  const errors: string[] = [];
  if (!params.project || params.project.deletedAt !== null) {
    return { valid: false, errors: ["Referenced project does not exist or has been archived."] };
  }
  if (
    params.project.city &&
    params.propertyCity &&
    params.project.city.trim().toLowerCase() !== params.propertyCity.trim().toLowerCase()
  ) {
    errors.push(
      `Property city (${params.propertyCity}) does not match parent project city (${params.project.city}).`
    );
  }
  if (
    params.project.propertyCategories &&
    params.project.propertyCategories.length > 0 &&
    !params.project.propertyCategories.includes("MIXED_USE") &&
    !params.project.propertyCategories.some(
      (cat) => cat.toUpperCase() === params.propertyCategory.toUpperCase()
    )
  ) {
    errors.push(
      `Property category (${params.propertyCategory}) is incompatible with project categories (${params.project.propertyCategories.join(", ")}).`
    );
  }
  if (params.towerProjectId && params.towerProjectId !== params.project.id) {
    errors.push("Selected tower does not belong to the linked project.");
  }
  if (
    params.configurationProjectId &&
    params.configurationProjectId !== params.project.id
  ) {
    errors.push("Selected unit configuration does not belong to the linked project.");
  }

  return { valid: errors.length === 0, errors };
}
