import { z } from "zod";
import {
  SOCIETY_COMMUNITY_TYPES,
  SOCIETY_PUBLICATION_STATUSES,
  type SocietyAmenityEntry,
  type SocietyCommunityType,
  type SocietyPublicationStatus,
} from "@/models/Society";
import { isValidLatLng } from "@/lib/maps/geo-validation";

/**
 * property25 — Housing Society Domain Validation, Duplicate Review &
 * Non-Destructive Legacy Property Matching Engine (BE-06 Phases 06–18, 25).
 */

const UNSAFE_HTML_REGEX = /<\s*\/?\s*[a-z!]|javascript:|on(?:error|load|click)\s*=/i;
const PRIVATE_PII_REGEX = /\b(?:\+91[-\s]?)?[6-9]\d{9}\b|\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i;

export function slugifySocietySegment(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 120);
}

export function normalizeSocietyMatchName(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/\b(?:chs|co-?op(?:erative)?|housing|society|apartments?|apts?|residency|residences?|enclave|towers?|complex|phase\s*\d+)\b/g, " ")
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function buildCanonicalSocietySlug(
  name: string,
  localityName: string,
  cityName: string
): string {
  const base = slugifySocietySegment(name);
  const loc = slugifySocietySegment(localityName);
  const city = slugifySocietySegment(cityName);
  const parts = [base];
  if (loc && !base.includes(loc)) parts.push(loc);
  if (city && !parts.join("-").includes(city)) parts.push(city);
  return parts.join("-").slice(0, 140);
}

const safeText = (min: number, max: number, label: string) =>
  z
    .string()
    .trim()
    .min(min, `${label} must be at least ${min} characters.`)
    .max(max, `${label} must be at most ${max} characters.`)
    .refine((v) => !UNSAFE_HTML_REGEX.test(v), `${label} contains unsafe markup.`);

const safePublicUrl = z
  .string()
  .trim()
  .max(500)
  .refine(
    (v) => v.startsWith("https://") || v.startsWith("/images/") || v.startsWith("/api/media/"),
    "Media URL must be an approved HTTPS or internal media library path."
  );

export const societyAmenityInputSchema = z
  .object({
    code: z.string().trim().min(2).max(64).regex(/^[A-Z0-9_]+$/),
    label: safeText(2, 80, "Amenity label"),
    category: safeText(2, 40, "Amenity category").default("COMMUNITY"),
    status: z.enum(["OPERATIONAL", "PROPOSED"]).default("OPERATIONAL"),
    sourceAttribution: safeText(3, 140, "Amenity source attribution"),
    approvedForPublic: z.boolean().default(false),
  })
  .strict();

export const societyGalleryInputSchema = z
  .object({
    id: z.string().trim().min(2).max(64).optional(),
    assetId: z.string().trim().max(80).nullable().optional(),
    url: safePublicUrl,
    altText: safeText(3, 180, "Image alt text"),
    caption: safeText(1, 220, "Image caption").nullable().optional(),
    mediaKind: z
      .enum(["COVER", "EXTERIOR", "COMMON_AREA", "AMENITY"])
      .default("EXTERIOR"),
    sourceAttribution: safeText(2, 140, "Media source").nullable().optional(),
    displayOrder: z.number().int().min(0).max(500).default(0),
  })
  .strict();

export const societyCreateSchema = z
  .object({
    name: safeText(3, 140, "Society name"),
    slug: z
      .string()
      .trim()
      .min(3)
      .max(140)
      .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Slug must contain lowercase letters, digits, and hyphens.")
      .optional(),
    alternateNames: z.array(safeText(2, 120, "Alternate name")).max(10).default([]),
    communityType: z.enum(SOCIETY_COMMUNITY_TYPES).default("RESIDENTIAL_APARTMENT_SOCIETY"),
    legalRegistrationClaimStatus: z
      .enum(["NOT_VERIFIED", "DOCUMENTED_BY_SOURCE"])
      .default("NOT_VERIFIED"),
    description: safeText(0, 3000, "Society overview").default(""),
    stateName: safeText(2, 100, "State / UT"),
    cityName: safeText(2, 100, "City"),
    localityName: safeText(2, 120, "Locality"),
    subLocalityName: safeText(1, 120, "Sub-locality").nullable().optional(),
    pincode: z
      .string()
      .trim()
      .regex(/^[1-9][0-9]{5}$/, "PIN code must be a valid 6-digit Indian postal code.")
      .nullable()
      .optional(),
    publicAddressContext: safeText(3, 240, "Public address context")
      .refine(
        (v) => !PRIVATE_PII_REGEX.test(v),
        "Public address context must not include private personal phone numbers or emails."
      )
      .nullable()
      .optional(),
    latitude: z.number().min(-90).max(90).nullable().optional(),
    longitude: z.number().min(-180).max(180).nullable().optional(),
    projectId: z.string().trim().max(80).nullable().optional(),
    developerId: z.string().trim().max(80).nullable().optional(),
    developerRelationshipNote: safeText(3, 200, "Developer relationship note")
      .nullable()
      .optional(),
    buildingsCount: z.number().int().min(1).max(500).nullable().optional(),
    coverImageUrl: safePublicUrl.nullable().optional(),
    coverAssetId: z.string().trim().max(80).nullable().optional(),
    galleryItems: z.array(societyGalleryInputSchema).max(30).default([]),
    amenities: z.array(societyAmenityInputSchema).max(40).default([]),
    seoTitle: safeText(3, 160, "SEO title").nullable().optional(),
    seoDescription: safeText(10, 320, "SEO description").nullable().optional(),
    sourceName: safeText(2, 140, "Source name").nullable().optional(),
    sourceReference: safeText(2, 260, "Source reference").nullable().optional(),
    confirmDistinctFromSimilar: z.boolean().optional(),
  })
  .strict()
  .superRefine((val, ctx) => {
    const hasLat = val.latitude !== null && val.latitude !== undefined;
    const hasLng = val.longitude !== null && val.longitude !== undefined;
    if (hasLat !== hasLng) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["latitude"],
        message: "Both latitude and longitude must be provided together.",
      });
    } else if (hasLat && hasLng && !isValidLatLng(val.latitude, val.longitude)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["latitude"],
        message: "Coordinates must be valid WGS84 values (cannot be [0, 0]).",
      });
    }
    if (
      val.legalRegistrationClaimStatus === "DOCUMENTED_BY_SOURCE" &&
      !val.sourceReference?.trim()
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["sourceReference"],
        message:
          "Documented legal registration status requires an official source reference.",
      });
    }
  });

export type SocietyCreateInput = z.infer<typeof societyCreateSchema>;

export const societyUpdateSchema = z
  .object({
    expectedVersion: z.number().int().min(1),
    name: safeText(3, 140, "Society name").optional(),
    slug: z
      .string()
      .trim()
      .min(3)
      .max(140)
      .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
      .optional(),
    alternateNames: z.array(safeText(2, 120, "Alternate name")).max(10).optional(),
    communityType: z.enum(SOCIETY_COMMUNITY_TYPES).optional(),
    legalRegistrationClaimStatus: z
      .enum(["NOT_VERIFIED", "DOCUMENTED_BY_SOURCE"])
      .optional(),
    description: safeText(0, 3000, "Society overview").optional(),
    stateName: safeText(2, 100, "State / UT").optional(),
    cityName: safeText(2, 100, "City").optional(),
    localityName: safeText(2, 120, "Locality").optional(),
    subLocalityName: safeText(1, 120, "Sub-locality").nullable().optional(),
    pincode: z
      .string()
      .trim()
      .regex(/^[1-9][0-9]{5}$/)
      .nullable()
      .optional(),
    publicAddressContext: safeText(3, 240, "Public address context")
      .refine((v) => !PRIVATE_PII_REGEX.test(v), "Private personal contact details are forbidden.")
      .nullable()
      .optional(),
    latitude: z.number().min(-90).max(90).nullable().optional(),
    longitude: z.number().min(-180).max(180).nullable().optional(),
    projectId: z.string().trim().max(80).nullable().optional(),
    developerId: z.string().trim().max(80).nullable().optional(),
    developerRelationshipNote: safeText(3, 200, "Developer relationship note")
      .nullable()
      .optional(),
    buildingsCount: z.number().int().min(1).max(500).nullable().optional(),
    coverImageUrl: safePublicUrl.nullable().optional(),
    coverAssetId: z.string().trim().max(80).nullable().optional(),
    galleryItems: z.array(societyGalleryInputSchema).max(30).optional(),
    amenities: z.array(societyAmenityInputSchema).max(40).optional(),
    seoTitle: safeText(3, 160, "SEO title").nullable().optional(),
    seoDescription: safeText(10, 320, "SEO description").nullable().optional(),
    sourceName: safeText(2, 140, "Source name").nullable().optional(),
    sourceReference: safeText(2, 260, "Source reference").nullable().optional(),
  })
  .strict();

export type SocietyUpdateInput = z.infer<typeof societyUpdateSchema>;

export const societyStatusTransitionSchema = z
  .object({
    status: z.enum(SOCIETY_PUBLICATION_STATUSES),
    reason: safeText(3, 240, "Status change reason").optional(),
  })
  .strict();

export const societyPropertyLinkSchema = z
  .object({
    propertyId: z.string().trim().min(4).max(80),
    confirmMatchReview: z.boolean().default(false),
  })
  .strict();

export interface SocietyDuplicateCandidate {
  id: string;
  name: string;
  slug: string;
  cityName: string;
  localityName: string;
  reason: string;
}

/**
 * Duplicate review engine (BE-06 Phase 07):
 * - Blocks exact slug collisions globally and exact name collisions within the SAME city & locality.
 * - Allows identical society names in DIFFERENT cities (with distinct canonical slugs).
 * - Flags similar normalized names or alias overlaps within the same city for manual review
 *   without auto-merging distinct communities.
 */
export function detectSocietyDuplicates(
  candidate: {
    name: string;
    slug: string;
    citySlug: string;
    localitySlug: string;
    projectId?: string | null;
    alternateNames?: readonly string[];
  },
  existing: ReadonlyArray<{
    id: string;
    name: string;
    slug: string;
    cityName: string;
    citySlug: string;
    localityName: string;
    localitySlug: string;
    projectId?: string | null;
    alternateNames?: readonly string[];
  }>
): {
  exactConflict: SocietyDuplicateCandidate | null;
  similarCandidates: SocietyDuplicateCandidate[];
} {
  const targetSlug = candidate.slug.toLowerCase();
  const targetNameLower = candidate.name.trim().toLowerCase();
  const targetNorm = normalizeSocietyMatchName(candidate.name);
  const similarCandidates: SocietyDuplicateCandidate[] = [];

  for (const row of existing) {
    if (row.slug.toLowerCase() === targetSlug) {
      return {
        exactConflict: {
          id: row.id,
          name: row.name,
          slug: row.slug,
          cityName: row.cityName,
          localityName: row.localityName,
          reason: `Canonical slug "${row.slug}" is already assigned to "${row.name}".`,
        },
        similarCandidates: [],
      };
    }

    const sameCity = row.citySlug.toLowerCase() === candidate.citySlug.toLowerCase();
    const sameLocality =
      row.localitySlug.toLowerCase() === candidate.localitySlug.toLowerCase();

    if (sameCity && sameLocality && row.name.trim().toLowerCase() === targetNameLower) {
      return {
        exactConflict: {
          id: row.id,
          name: row.name,
          slug: row.slug,
          cityName: row.cityName,
          localityName: row.localityName,
          reason: `Society "${row.name}" already exists in ${row.localityName}, ${row.cityName}.`,
        },
        similarCandidates: [],
      };
    }

    if (sameCity) {
      const rowNorm = normalizeSocietyMatchName(row.name);
      const aliasHit = (row.alternateNames ?? []).some(
        (a) =>
          a.trim().toLowerCase() === targetNameLower ||
          (targetNorm.length >= 4 && normalizeSocietyMatchName(a) === targetNorm)
      );
      const normOverlap =
        sameLocality &&
        targetNorm.length >= 4 &&
        rowNorm.length >= 4 &&
        (rowNorm === targetNorm || rowNorm.includes(targetNorm) || targetNorm.includes(rowNorm));

      if (aliasHit || normOverlap) {
        similarCandidates.push({
          id: row.id,
          name: row.name,
          slug: row.slug,
          cityName: row.cityName,
          localityName: row.localityName,
          reason: aliasHit
            ? `Matches alternate name on "${row.name}" (${row.localityName}, ${row.cityName}).`
            : `Similar normalized society name in ${row.localityName}, ${row.cityName} ("${row.name}").`,
        });
      }
    }
  }

  return { exactConflict: null, similarCandidates };
}

export type PropertySocietyMatchState =
  | "CONFIRMED_MATCH"
  | "PROBABLE_MATCH"
  | "AMBIGUOUS"
  | "NO_MATCH";

export interface PropertySocietyMatchResult {
  state: PropertySocietyMatchState;
  matchedSocietyId: string | null;
  matchedSocietyName: string | null;
  candidateIds: string[];
  signals: string[];
  requiresManualReview: boolean;
}

/**
 * Non-destructive Property-to-Society matching utility (BE-06 Phases 12, 13, 14).
 * Never silently overwrites `Property.societyName` or guesses across ambiguous candidates.
 */
export function matchPropertyToSocieties(
  property: {
    societyName?: string | null;
    city: string;
    locality: string;
    projectId?: string | null;
  },
  societies: ReadonlyArray<{
    id: string;
    name: string;
    alternateNames: readonly string[];
    cityName: string;
    localityName: string;
    projectId: string | null;
  }>
): PropertySocietyMatchResult {
  const rawName = (property.societyName ?? "").trim();
  if (!rawName) {
    return {
      state: "NO_MATCH",
      matchedSocietyId: null,
      matchedSocietyName: null,
      candidateIds: [],
      signals: ["Property has no societyName recorded (standalone listing)."],
      requiresManualReview: false,
    };
  }

  const propCity = property.city.trim().toLowerCase();
  const propLoc = property.locality.trim().toLowerCase();
  const rawLower = rawName.toLowerCase();
  const propNorm = normalizeSocietyMatchName(rawName);

  const sameCitySocieties = societies.filter(
    (s) => s.cityName.trim().toLowerCase() === propCity
  );

  const exactHits: Array<{ s: (typeof societies)[number]; signals: string[] }> = [];
  const probableHits: Array<{ s: (typeof societies)[number]; signals: string[] }> = [];

  for (const s of sameCitySocieties) {
    const sameLoc = s.localityName.trim().toLowerCase() === propLoc;
    const sameProject = Boolean(property.projectId && s.projectId && property.projectId === s.projectId);
    const exactName = s.name.trim().toLowerCase() === rawLower;
    const exactAlias = s.alternateNames.some((a) => a.trim().toLowerCase() === rawLower);
    const sNorm = normalizeSocietyMatchName(s.name);
    const normMatch =
      propNorm.length >= 4 &&
      sNorm.length >= 4 &&
      (sNorm === propNorm || sNorm.includes(propNorm) || propNorm.includes(sNorm));

    if ((exactName || exactAlias) && sameLoc) {
      const sigs = [
        exactName ? "Exact society name match" : "Approved society alias match",
        "Same city & locality",
      ];
      if (sameProject) sigs.push("Same linked projectId");
      exactHits.push({ s, signals: sigs });
    } else if (normMatch && (sameLoc || sameProject)) {
      const sigs = ["Normalized name similarity"];
      if (sameLoc) sigs.push("Same locality");
      if (sameProject) sigs.push("Same linked projectId");
      probableHits.push({ s, signals: sigs });
    }
  }

  if (exactHits.length === 1) {
    return {
      state: "CONFIRMED_MATCH",
      matchedSocietyId: exactHits[0]!.s.id,
      matchedSocietyName: exactHits[0]!.s.name,
      candidateIds: [exactHits[0]!.s.id],
      signals: exactHits[0]!.signals,
      requiresManualReview: false,
    };
  }

  if (exactHits.length > 1) {
    return {
      state: "AMBIGUOUS",
      matchedSocietyId: null,
      matchedSocietyName: null,
      candidateIds: exactHits.map((h) => h.s.id),
      signals: ["Multiple exact/alias society records matched in the same locality."],
      requiresManualReview: true,
    };
  }

  if (probableHits.length === 1) {
    return {
      state: "PROBABLE_MATCH",
      matchedSocietyId: probableHits[0]!.s.id,
      matchedSocietyName: probableHits[0]!.s.name,
      candidateIds: [probableHits[0]!.s.id],
      signals: probableHits[0]!.signals,
      requiresManualReview: true,
    };
  }

  if (probableHits.length > 1) {
    return {
      state: "AMBIGUOUS",
      matchedSocietyId: null,
      matchedSocietyName: null,
      candidateIds: probableHits.map((h) => h.s.id),
      signals: ["Multiple probable society records matched; explicit admin review required."],
      requiresManualReview: true,
    };
  }

  return {
    state: "NO_MATCH",
    matchedSocietyId: null,
    matchedSocietyName: null,
    candidateIds: [],
    signals: [`No canonical society matched "${rawName}" in ${property.locality}, ${property.city}.`],
    requiresManualReview: false,
  };
}

/**
 * Validates publication eligibility before moving a Society from DRAFT to ACTIVE (Phase 25).
 * Prevents publishing empty, thin, or invalid placeholder pages.
 */
export function validateSocietyForPublication(input: {
  name: string;
  slug: string;
  description: string;
  cityName: string;
  localityName: string;
  communityType: SocietyCommunityType;
  amenities: readonly SocietyAmenityEntry[];
  sourceName?: string | null;
  status?: SocietyPublicationStatus;
}): { eligible: boolean; errors: string[]; warnings: string[] } {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (input.name.trim().length < 3) {
    errors.push("Society name must be at least 3 characters.");
  }
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(input.slug)) {
    errors.push("Canonical slug must be lowercase URL-safe.");
  }
  if (!input.cityName.trim() || !input.localityName.trim()) {
    errors.push("Canonical City and Locality are mandatory before publication.");
  }
  if (input.description.trim().length < 25) {
    errors.push("Provide at least 25 characters of factual community overview before publishing.");
  }
  if (PRIVATE_PII_REGEX.test(input.description)) {
    errors.push("Society overview must not contain private resident emails or phone numbers.");
  }
  if (!input.sourceName?.trim()) {
    warnings.push("No source attribution recorded; document the verification source before rollout.");
  }
  const proposedMarkedPublic = input.amenities.filter(
    (a) => a.status === "PROPOSED" && a.approvedForPublic
  );
  if (proposedMarkedPublic.length > 0) {
    warnings.push(
      `${proposedMarkedPublic.length} amenity item(s) are PROPOSED — they will be explicitly badged as Proposed rather than Completed.`
    );
  }

  return { eligible: errors.length === 0, errors, warnings };
}
