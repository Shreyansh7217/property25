import { z } from "zod";
import { propertyCategorySchema, propertyTypeSchema } from "./search";

export const taxonomyStatusSchema = z.enum(["ACTIVE", "INACTIVE", "ARCHIVED"]);
export type TaxonomyStatusValue = z.infer<typeof taxonomyStatusSchema>;

export const listingPurposeCodeSchema = z.enum(["BUY", "RENT", "LEASE"]);
export type ListingPurposeCodeValue = z.infer<typeof listingPurposeCodeSchema>;

export const fieldDataTypeSchema = z.enum([
  "STRING",
  "NUMBER",
  "DECIMAL",
  "BOOLEAN",
  "DATE",
  "ENUM",
  "ENUM_ARRAY",
  "RANGE",
  "AREA",
  "CURRENCY",
]);
export type FieldDataTypeValue = z.infer<typeof fieldDataTypeSchema>;

export const fieldControlTypeSchema = z.enum([
  "TEXT",
  "TEXTAREA",
  "NUMBER",
  "DECIMAL",
  "SELECT",
  "MULTI_SELECT",
  "BOOLEAN",
  "TOGGLE",
  "DATE",
  "RANGE",
  "AREA_MEASUREMENT",
  "CURRENCY",
]);
export type FieldControlTypeValue = z.infer<typeof fieldControlTypeSchema>;

export const ALLOWED_TAXONOMY_ICONS = [
  "Building2",
  "Home",
  "Castle",
  "Trees",
  "LandPlot",
  "Briefcase",
  "Store",
  "Users",
  "Factory",
  "Warehouse",
  "Laptop",
  "BedDouble",
  "Building",
  "Layers",
  "MapPin",
  "Compass",
] as const;

export const ALLOWED_AREA_UNITS = [
  "SQFT",
  "SQMT",
  "SQYD",
  "ACRE",
  "MARLA",
  "KANAL",
  "BIGHA",
  "HECTARE",
] as const;

export const ALLOWED_FIELD_GROUPS = [
  "CONFIGURATION",
  "AREA_DIMENSIONS",
  "BUILDING_FLOOR",
  "PRICING_TERMS",
  "SPECIFICATIONS",
  "APPROVALS_LEGAL",
  "FACILITIES_AMENITIES",
  "RULES_AVAILABILITY",
  "GENERAL",
] as const;

const UNSAFE_MARKUP_PATTERN = /<\s*\/?\s*[a-z!]|javascript:|on(?:error|load|click|mouseover)\s*=/i;

export function safePlainText(min = 1, max = 160) {
  return z
    .string()
    .trim()
    .min(min)
    .max(max)
    .refine(
      (value) => !UNSAFE_MARKUP_PATTERN.test(value),
      "Markup, scripts, and inline event handlers are not permitted."
    );
}

export function safeOptionalPlainText(max = 500) {
  return z
    .string()
    .trim()
    .max(max)
    .refine(
      (value) => value === "" || !UNSAFE_MARKUP_PATTERN.test(value),
      "Markup, scripts, and inline event handlers are not permitted."
    )
    .optional()
    .nullable();
}

export const taxonomySlugSchema = z
  .string()
  .trim()
  .min(2)
  .max(100)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Slug must use lowercase letters, numbers, and hyphens only.")
  .refine(
    (slug) => !["api", "admin", "search", "login", "register", "new", "edit"].includes(slug),
    "This slug is reserved by the application."
  );

export const taxonomyCodeSchema = z
  .string()
  .trim()
  .min(2)
  .max(64)
  .regex(/^[A-Z][A-Z0-9_]*$/, "Code must start with an uppercase letter and use A-Z, 0-9, or underscores.");

export const fieldKeySchema = z
  .string()
  .trim()
  .min(2)
  .max(64)
  .regex(/^[a-z][a-z0-9_]*$/, "Field key must use lowercase letters, numbers, and underscores.");

export const safeAssetImageUrlSchema = z
  .string()
  .trim()
  .max(500)
  .refine(
    (value) =>
      (value.startsWith("/images/") && !value.startsWith("//")) ||
      /^https:\/\/[a-z0-9.-]+/i.test(value),
    "Image URL must be an HTTPS URL or a verified local /images/ asset path."
  )
  .optional()
  .nullable();

export const listingPurposeUpdateSchema = z
  .object({
    name: safePlainText(2, 60),
    description: safeOptionalPlainText(300),
    displayOrder: z.number().int().min(0).max(500).default(0),
    enabled: z.boolean().default(true),
  })
  .strict();

export const categoryInputSchema = z
  .object({
    code: taxonomyCodeSchema,
    name: safePlainText(2, 80),
    slug: taxonomySlugSchema,
    description: safeOptionalPlainText(500),
    icon: z.enum(ALLOWED_TAXONOMY_ICONS).optional().nullable(),
    imageAssetId: z.string().cuid().optional().nullable(),
    imageUrl: safeAssetImageUrlSchema,
    legacyCategory: propertyCategorySchema.optional().nullable(),
    supportsNewProjects: z.boolean().default(false),
    displayOrder: z.number().int().min(0).max(1000).default(0),
    status: taxonomyStatusSchema.default("ACTIVE"),
    isVisible: z.boolean().default(true),
    allowedPurposeCodes: z.array(listingPurposeCodeSchema).min(1).max(3),
  })
  .strict();

export const categoryUpdateSchema = categoryInputSchema
  .omit({ code: true })
  .partial()
  .extend({
    name: safePlainText(2, 80).optional(),
    slug: taxonomySlugSchema.optional(),
  })
  .strict();

export const propertyTypeInputSchema = z
  .object({
    categoryId: z.string().cuid("Valid primary category ID is required."),
    code: taxonomyCodeSchema,
    name: safePlainText(2, 80),
    slug: taxonomySlugSchema,
    description: safeOptionalPlainText(500),
    icon: z.enum(ALLOWED_TAXONOMY_ICONS).optional().nullable(),
    imageAssetId: z.string().cuid().optional().nullable(),
    imageUrl: safeAssetImageUrlSchema,
    legacyPropertyType: propertyTypeSchema.optional().nullable(),
    supportsNewProjects: z.boolean().default(false),
    displayOrder: z.number().int().min(0).max(1000).default(0),
    status: taxonomyStatusSchema.default("ACTIVE"),
    isVisible: z.boolean().default(true),
    allowedPurposeCodes: z.array(listingPurposeCodeSchema).min(1).max(3),
    contextCategoryIds: z.array(z.string().cuid()).max(6).default([]),
  })
  .strict();

export const propertyTypeUpdateSchema = propertyTypeInputSchema
  .omit({ code: true })
  .partial()
  .strict();

export const taxonomyReorderSchema = z
  .object({
    items: z
      .array(
        z
          .object({
            id: z.string().cuid(),
            displayOrder: z.number().int().min(0).max(1000),
          })
          .strict()
      )
      .min(1)
      .max(100),
  })
  .strict();

// ---------------------------------------------------------------------------
// Dynamic Property Field Definitions & Declarative Conditions (NO executable code)
// ---------------------------------------------------------------------------

export const fieldValidationBoundsSchema = z
  .object({
    min: z.number().finite().optional(),
    max: z.number().finite().optional(),
    minLength: z.number().int().min(0).max(2000).optional(),
    maxLength: z.number().int().min(1).max(5000).optional(),
    integer: z.boolean().optional(),
    step: z.number().positive().optional(),
    allowedUnits: z.array(z.enum(ALLOWED_AREA_UNITS)).max(8).optional(),
  })
  .strict()
  .refine(
    (bounds) =>
      bounds.min === undefined ||
      bounds.max === undefined ||
      bounds.max >= bounds.min,
    "Maximum bound must be greater than or equal to minimum bound."
  )
  .refine(
    (bounds) =>
      bounds.minLength === undefined ||
      bounds.maxLength === undefined ||
      bounds.maxLength >= bounds.minLength,
    "Maximum length must be greater than or equal to minimum length."
  );
export type FieldValidationBounds = z.infer<typeof fieldValidationBoundsSchema>;

export const conditionOperatorSchema = z.enum([
  "eq",
  "neq",
  "in",
  "not_in",
  "exists",
  "gt",
  "gte",
  "lt",
  "lte",
]);
export type ConditionOperatorValue = z.infer<typeof conditionOperatorSchema>;

const primitiveConditionValueSchema = z.union([
  z.string().trim().max(120),
  z.number().finite(),
  z.boolean(),
]);

export const fieldConditionRuleSchema = z
  .object({
    source: z.enum(["purpose", "field"]),
    key: fieldKeySchema,
    operator: conditionOperatorSchema,
    value: z
      .union([
        primitiveConditionValueSchema,
        z.array(primitiveConditionValueSchema).max(25),
      ])
      .optional(),
  })
  .strict();
export type FieldConditionRule = z.infer<typeof fieldConditionRuleSchema>;

export const fieldVisibilityConditionSchema = z
  .object({
    match: z.enum(["ALL", "ANY"]).default("ALL"),
    rules: z.array(fieldConditionRuleSchema).min(1).max(10),
  })
  .strict();
export type FieldVisibilityCondition = z.infer<typeof fieldVisibilityConditionSchema>;

export const DATA_TYPE_CONTROL_COMPATIBILITY: Record<
  FieldDataTypeValue,
  readonly FieldControlTypeValue[]
> = {
  STRING: ["TEXT", "TEXTAREA"],
  NUMBER: ["NUMBER"],
  DECIMAL: ["DECIMAL"],
  BOOLEAN: ["BOOLEAN", "TOGGLE"],
  DATE: ["DATE"],
  ENUM: ["SELECT"],
  ENUM_ARRAY: ["MULTI_SELECT"],
  RANGE: ["RANGE"],
  AREA: ["AREA_MEASUREMENT"],
  CURRENCY: ["CURRENCY"],
};

export const fieldOptionInputSchema = z
  .object({
    value: z
      .string()
      .trim()
      .min(1)
      .max(80)
      .regex(/^[A-Za-z0-9_-]+$/, "Option value may only use letters, numbers, underscores, or hyphens."),
    label: safePlainText(1, 100),
    displayOrder: z.number().int().min(0).max(500).default(0),
    enabled: z.boolean().default(true),
  })
  .strict();

export const propertyFieldDefinitionInputSchema = z
  .object({
    key: fieldKeySchema,
    label: safePlainText(2, 100),
    description: safeOptionalPlainText(400),
    groupKey: z.enum(ALLOWED_FIELD_GROUPS).default("GENERAL"),
    dataType: fieldDataTypeSchema,
    controlType: fieldControlTypeSchema,
    validationSchema: fieldValidationBoundsSchema.optional().nullable(),
    unitType: z.string().trim().max(32).optional().nullable(),
    placeholder: safeOptionalPlainText(160),
    helpText: safeOptionalPlainText(300),
    isFilterable: z.boolean().default(true),
    displayOrder: z.number().int().min(0).max(1000).default(0),
    status: taxonomyStatusSchema.default("ACTIVE"),
    options: z.array(fieldOptionInputSchema).max(50).default([]),
  })
  .strict()
  .superRefine((field, ctx) => {
    const allowedControls = DATA_TYPE_CONTROL_COMPATIBILITY[field.dataType];
    if (!allowedControls.includes(field.controlType)) {
      ctx.addIssue({
        code: "custom",
        path: ["controlType"],
        message: `Control type ${field.controlType} is incompatible with data type ${field.dataType}.`,
      });
    }
    if ((field.dataType === "ENUM" || field.dataType === "ENUM_ARRAY") && field.options.length === 0) {
      ctx.addIssue({
        code: "custom",
        path: ["options"],
        message: "Select and Multi-select fields require at least one valid option.",
      });
    }
    const seenValues = new Set<string>();
    for (const option of field.options) {
      if (seenValues.has(option.value)) {
        ctx.addIssue({
          code: "custom",
          path: ["options"],
          message: `Duplicate option value "${option.value}".`,
        });
      }
      seenValues.add(option.value);
    }
  });

export const propertyFieldDefinitionUpdateSchema = z
  .object({
    label: safePlainText(2, 100).optional(),
    description: safeOptionalPlainText(400),
    groupKey: z.enum(ALLOWED_FIELD_GROUPS).optional(),
    validationSchema: fieldValidationBoundsSchema.optional().nullable(),
    unitType: z.string().trim().max(32).optional().nullable(),
    placeholder: safeOptionalPlainText(160),
    helpText: safeOptionalPlainText(300),
    isFilterable: z.boolean().optional(),
    displayOrder: z.number().int().min(0).max(1000).optional(),
    status: taxonomyStatusSchema.optional(),
    options: z.array(fieldOptionInputSchema).max(50).optional(),
  })
  .strict();

export const propertyTypeFieldConfigItemSchema = z
  .object({
    fieldDefinitionId: z.string().cuid(),
    applicablePurposeCodes: z.array(listingPurposeCodeSchema).max(3).default([]),
    labelOverride: safeOptionalPlainText(100),
    sectionName: safeOptionalPlainText(80),
    isRequired: z.boolean().default(false),
    isVisible: z.boolean().default(true),
    isSearchable: z.boolean().default(true),
    isFilterable: z.boolean().default(true),
    displayOrder: z.number().int().min(0).max(1000).default(0),
    defaultValue: z
      .union([
        z.string().max(240),
        z.number().finite(),
        z.boolean(),
        z.array(z.string().max(80)).max(20),
        z.null(),
      ])
      .optional(),
    allowedOptionValues: z.array(z.string().trim().min(1).max(80)).max(50).default([]),
    visibilityCondition: fieldVisibilityConditionSchema.optional().nullable(),
  })
  .strict();

export const savePropertyTypeFieldConfigSchema = z
  .object({
    expectedSchemaVersion: z.number().int().positive().optional(),
    fields: z.array(propertyTypeFieldConfigItemSchema).max(80),
  })
  .strict()
  .superRefine((data, ctx) => {
    const seen = new Set<string>();
    for (const item of data.fields) {
      if (seen.has(item.fieldDefinitionId)) {
        ctx.addIssue({
          code: "custom",
          path: ["fields"],
          message: `Duplicate field mapping for ${item.fieldDefinitionId}.`,
        });
      }
      seen.add(item.fieldDefinitionId);
    }
  });

export const previewValidateFieldValuesSchema = z
  .object({
    propertyTypeId: z.string().min(1).max(80),
    purpose: listingPurposeCodeSchema,
    values: z.record(z.string().max(64), z.unknown()),
  })
  .strict();
