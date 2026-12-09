import { z } from "zod";
import { safeOptionalPlainText, safePlainText } from "./taxonomy";

export const stateTypeSchema = z.enum(["STATE", "UNION_TERRITORY"]);
export type StateTypeValue = z.infer<typeof stateTypeSchema>;

export const settlementTypeSchema = z.enum([
  "MUNICIPAL_CORPORATION",
  "MUNICIPALITY",
  "NOTIFIED_AREA_COUNCIL",
  "TOWN_PANCHAYAT",
  "NCT_MUNICIPAL_COUNCIL",
  "CITY_MUNICIPAL_COUNCIL",
  "TOWN_MUNICIPAL_COUNCIL",
  "CENSUS_TOWN",
  "INDUSTRIAL_TOWNSHIP",
  "METROPOLITAN_CITY",
  "TOWN",
]);
export type SettlementTypeValue = z.infer<typeof settlementTypeSchema>;

export const subLocalityTypeSchema = z.enum([
  "SECTOR",
  "NEIGHBORHOOD",
  "PHASE",
  "CORRIDOR",
  "EXTENSION",
  "BLOCK",
]);
export type SubLocalityTypeValue = z.infer<typeof subLocalityTypeSchema>;

export const locationAliasTargetTypeSchema = z.enum([
  "COUNTRY",
  "STATE",
  "DISTRICT",
  "CITY",
  "LOCALITY",
  "SUB_LOCALITY",
  "SEARCH_REGION",
]);
export type LocationAliasTargetTypeValue = z.infer<typeof locationAliasTargetTypeSchema>;

export const locationLevelSchema = z.enum([
  "COUNTRY",
  "STATE",
  "DISTRICT",
  "CITY",
  "LOCALITY",
  "SUB_LOCALITY",
  "SEARCH_REGION",
  "ALIAS",
]);
export type LocationLevelValue = z.infer<typeof locationLevelSchema>;

export const locationSlugSchema = z
  .string()
  .trim()
  .min(2)
  .max(140)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Slug must use lowercase letters, numbers, and hyphens only.");

export const indianPincodeSchema = z
  .string()
  .trim()
  .regex(/^[1-9][0-9]{5}$/, "Pincode must be a valid 6-digit Indian postal code.")
  .optional()
  .nullable()
  .or(z.literal("").transform(() => null));

const coordinatePairRefinement = (
  val: { latitude?: number | null; longitude?: number | null },
  ctx: z.RefinementCtx
) => {
  const hasLat = val.latitude !== undefined && val.latitude !== null;
  const hasLng = val.longitude !== undefined && val.longitude !== null;
  if (hasLat !== hasLng) {
    ctx.addIssue({
      code: "custom",
      path: [hasLat ? "longitude" : "latitude"],
      message: "Latitude and longitude must either both be provided or both be left empty.",
    });
  }
};

export const latitudeSchema = z
  .number()
  .finite()
  .min(-90, "Latitude must be between -90 and 90.")
  .max(90, "Latitude must be between -90 and 90.")
  .optional()
  .nullable();

export const longitudeSchema = z
  .number()
  .finite()
  .min(-180, "Longitude must be between -180 and 180.")
  .max(180, "Longitude must be between -180 and 180.")
  .optional()
  .nullable();

export function normalizeLocationAliasText(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/['’`]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export const countryInputSchema = z
  .object({
    code: z.string().trim().toUpperCase().regex(/^[A-Z]{2,3}$/, "Country code must be 2-3 uppercase letters."),
    name: safePlainText(2, 80),
    slug: locationSlugSchema,
    phoneCode: z.string().trim().regex(/^\+[0-9]{1,4}$/).optional().nullable(),
    currencyCode: z.string().trim().toUpperCase().regex(/^[A-Z]{3}$/).default("INR"),
    isActive: z.boolean().default(true),
    displayOrder: z.number().int().min(0).max(500).default(0),
  })
  .strict();

export const stateInputSchema = z
  .object({
    countryId: z.string().cuid("Valid country ID is required."),
    code: z.string().trim().toUpperCase().regex(/^[A-Z]{2,4}$/, "State code must be 2-4 uppercase letters."),
    name: safePlainText(2, 100),
    slug: locationSlugSchema,
    type: stateTypeSchema.default("STATE"),
    lgdCode: safeOptionalPlainText(32),
    census2011Code: safeOptionalPlainText(32),
    isActive: z.boolean().default(true),
    displayOrder: z.number().int().min(0).max(500).default(0),
  })
  .strict();

export const districtInputSchema = z
  .object({
    stateId: z.string().cuid("Valid state or union territory ID is required."),
    name: safePlainText(2, 120),
    slug: locationSlugSchema,
    lgdCode: safeOptionalPlainText(32),
    census2011Code: safeOptionalPlainText(32),
    isActive: z.boolean().default(true),
    displayOrder: z.number().int().min(0).max(1000).default(0),
  })
  .strict();

export const districtUpdateSchema = districtInputSchema.partial();

const cityBaseSchema = z
  .object({
    stateId: z.string().cuid("Valid state or union territory ID is required."),
    districtId: z.string().cuid("Valid district ID is required.").optional().nullable(),
    name: safePlainText(2, 120),
    slug: locationSlugSchema,
    administrativeDistrict: safeOptionalPlainText(120),
    settlementType: settlementTypeSchema.optional().nullable(),
    lgdCode: safeOptionalPlainText(32),
    census2011Code: safeOptionalPlainText(32),
    pincodes: z.array(z.string().regex(/^[1-9][0-9]{5}$/)).max(50).optional(),
    latitude: latitudeSchema,
    longitude: longitudeSchema,
    seoTitle: safeOptionalPlainText(180),
    seoDescription: safeOptionalPlainText(320),
    isActive: z.boolean().default(true),
    isPopular: z.boolean().default(false),
    displayOrder: z.number().int().min(0).max(10000).default(0),
  })
  .strict();

export const cityInputSchema = cityBaseSchema.superRefine(coordinatePairRefinement);
export const cityUpdateSchema = cityBaseSchema.partial().superRefine(coordinatePairRefinement);

const localityBaseSchema = z
  .object({
    cityId: z.string().cuid("Valid city ID is required."),
    name: safePlainText(2, 120),
    slug: locationSlugSchema,
    district: safeOptionalPlainText(120),
    pincode: indianPincodeSchema,
    latitude: latitudeSchema,
    longitude: longitudeSchema,
    isActive: z.boolean().default(true),
    isPopular: z.boolean().default(false),
    displayOrder: z.number().int().min(0).max(1000).default(0),
  })
  .strict();

export const localityInputSchema = localityBaseSchema.superRefine(coordinatePairRefinement);
export const localityUpdateSchema = localityBaseSchema.partial().superRefine(coordinatePairRefinement);

const subLocalityBaseSchema = z
  .object({
    localityId: z.string().cuid("Valid locality ID is required."),
    name: safePlainText(2, 120),
    slug: locationSlugSchema,
    type: subLocalityTypeSchema.default("SECTOR"),
    pincode: indianPincodeSchema,
    latitude: latitudeSchema,
    longitude: longitudeSchema,
    isActive: z.boolean().default(true),
    displayOrder: z.number().int().min(0).max(1000).default(0),
  })
  .strict();

export const subLocalityInputSchema = subLocalityBaseSchema.superRefine(coordinatePairRefinement);
export const subLocalityUpdateSchema = subLocalityBaseSchema.partial().superRefine(coordinatePairRefinement);

export const searchRegionInputSchema = z
  .object({
    countryId: z.string().cuid("Valid country ID is required."),
    code: z.string().trim().toUpperCase().regex(/^[A-Z][A-Z0-9_]{1,40}$/),
    name: safePlainText(2, 100),
    slug: locationSlugSchema,
    description: safeOptionalPlainText(400),
    isActive: z.boolean().default(true),
    isPopular: z.boolean().default(true),
    displayOrder: z.number().int().min(0).max(500).default(0),
    cityIds: z.array(z.string().cuid()).max(30).default([]),
  })
  .strict();

const locationAliasBaseSchema = z
  .object({
    targetType: locationAliasTargetTypeSchema,
    targetId: z.string().cuid("Valid canonical target ID is required."),
    alias: safePlainText(2, 120),
    isActive: z.boolean().default(true),
  })
  .strict();

export const locationAliasInputSchema = locationAliasBaseSchema.refine(
  (data) => normalizeLocationAliasText(data.alias).length >= 2,
  "Alias must contain at least two alphanumeric characters."
);

export const locationAliasUpdateSchema = locationAliasBaseSchema
  .pick({ alias: true, isActive: true })
  .partial()
  .strict()
  .refine(
    (data) => data.alias === undefined || normalizeLocationAliasText(data.alias).length >= 2,
    "Alias must contain at least two alphanumeric characters."
  );

export const adminLocationListQuerySchema = z.object({
  level: locationLevelSchema.default("CITY"),
  q: z.string().trim().max(120).optional(),
  parentId: z.string().trim().max(64).optional(),
  stateId: z.string().trim().max(64).optional(),
  districtId: z.string().trim().max(64).optional(),
  stateType: stateTypeSchema.optional(),
  settlementType: settlementTypeSchema.optional(),
  status: z.enum(["ALL", "ACTIVE", "INACTIVE"]).default("ALL"),
  popularOnly: z.coerce.boolean().optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});

export const publicCitySearchQuerySchema = z.object({
  q: z.string().trim().max(100).default(""),
  stateId: z.string().trim().max(64).optional(),
  stateCode: z.string().trim().max(8).optional(),
  districtId: z.string().trim().max(64).optional(),
  settlementType: settlementTypeSchema.optional(),
  popularOnly: z.coerce.boolean().optional(),
  includeRegions: z.coerce.boolean().default(true),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(15),
});

export const publicDistrictSearchQuerySchema = z.object({
  stateId: z.string().trim().max(64).optional(),
  stateCode: z.string().trim().max(8).optional(),
  stateSlug: z.string().trim().max(100).optional(),
  q: z.string().trim().max(100).default(""),
  limit: z.coerce.number().int().min(1).max(100).default(100),
});

export const publicLocalitySearchQuerySchema = z.object({
  city: z.string().trim().max(100).optional(),
  cityId: z.string().trim().max(64).optional(),
  region: z.string().trim().max(100).optional(),
  q: z.string().trim().max(120).default(""),
  limit: z.coerce.number().int().min(1).max(30).default(12),
});
