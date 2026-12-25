import { z } from "zod";

export const LISTING_STATUS_VALUES = [
  "DRAFT",
  "PENDING_MODERATION",
  "CHANGES_REQUESTED",
  "ACTIVE",
  "PAUSED",
  "UNDER_OFFER",
  "SOLD",
  "RENTED",
  "EXPIRED",
  "REJECTED",
  "ARCHIVED",
] as const;

export type ListingStatusValue = (typeof LISTING_STATUS_VALUES)[number];

export const adminPropertyListQuerySchema = z.object({
  q: z.string().trim().max(120).optional(),
  status: z.enum(["ALL", ...LISTING_STATUS_VALUES]).default("ALL"),
  category: z
    .enum(["ALL", "RESIDENTIAL", "COMMERCIAL", "PLOT_LAND", "PG_COLIVING"])
    .default("ALL"),
  transactionType: z
    .enum(["ALL", "BUY", "RENT", "LEASE", "PG", "PLOT", "COMMERCIAL"])
    .default("ALL"),
  sort: z
    .enum(["updated_desc", "created_desc", "price_desc", "price_asc", "status_asc"])
    .default("updated_desc"),
  city: z.string().trim().max(80).optional(),
  verifiedOnly: z
    .enum(["ALL", "true", "false"])
    .default("ALL"),
  featuredOnly: z
    .enum(["ALL", "true", "false"])
    .default("ALL"),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(15),
});

export const adminPropertyStatusUpdateSchema = z
  .object({
    nextStatus: z.enum(LISTING_STATUS_VALUES),
    reason: z.string().trim().max(500).optional(),
    isVerified: z.boolean().optional(),
    isFeatured: z.boolean().optional(),
  })
  .strict();

export const adminPropertyMetadataUpdateSchema = z
  .object({
    title: z.string().trim().min(5, "Title must be at least 5 characters.").max(180).optional(),
    description: z
      .string()
      .trim()
      .min(20, "Description must be at least 20 characters.")
      .max(6000)
      .optional(),
    price: z.coerce.number().finite().nonnegative("Price cannot be negative.").optional(),
    isPriceNegotiable: z.boolean().optional(),
    isVerified: z.boolean().optional(),
    isFeatured: z.boolean().optional(),
    reraRegistrationNo: z
      .string()
      .trim()
      .max(80)
      .optional()
      .nullable(),
    reason: z.string().trim().max(500).optional(),
  })
  .strict()
  .refine(
    (payload) =>
      payload.title !== undefined ||
      payload.description !== undefined ||
      payload.price !== undefined ||
      payload.isPriceNegotiable !== undefined ||
      payload.isVerified !== undefined ||
      payload.isFeatured !== undefined ||
      payload.reraRegistrationNo !== undefined,
    "At least one permitted metadata field must be provided."
  );

export const ALLOWED_PROPERTY_TRANSITIONS: Record<
  ListingStatusValue,
  readonly ListingStatusValue[]
> = {
  DRAFT: ["PENDING_MODERATION", "ACTIVE", "ARCHIVED"],
  PENDING_MODERATION: ["ACTIVE", "CHANGES_REQUESTED", "REJECTED", "DRAFT", "ARCHIVED"],
  CHANGES_REQUESTED: ["PENDING_MODERATION", "DRAFT", "ACTIVE", "REJECTED", "ARCHIVED"],
  ACTIVE: [
    "PAUSED",
    "PENDING_MODERATION",
    "CHANGES_REQUESTED",
    "UNDER_OFFER",
    "SOLD",
    "RENTED",
    "EXPIRED",
    "REJECTED",
    "ARCHIVED",
  ],
  PAUSED: ["ACTIVE", "PENDING_MODERATION", "UNDER_OFFER", "SOLD", "RENTED", "ARCHIVED"],
  UNDER_OFFER: ["ACTIVE", "PAUSED", "SOLD", "RENTED", "ARCHIVED"],
  SOLD: ["ACTIVE", "PAUSED", "ARCHIVED"],
  RENTED: ["ACTIVE", "PAUSED", "ARCHIVED"],
  EXPIRED: ["PENDING_MODERATION", "ACTIVE", "ARCHIVED"],
  REJECTED: ["DRAFT", "PENDING_MODERATION", "ACTIVE", "ARCHIVED"],
  ARCHIVED: ["DRAFT", "PENDING_MODERATION", "ACTIVE"],
};
