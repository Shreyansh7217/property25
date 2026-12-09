import { z } from "zod";
import {
  furnishingStatusSchema,
  possessionStatusSchema,
  propertyCategorySchema,
  propertyTypeSchema,
  transactionTypeSchema,
} from "./search";

export const listingStatusSchema = z.enum([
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
]);

export const facingDirectionSchema = z.enum([
  "NORTH",
  "SOUTH",
  "EAST",
  "WEST",
  "NORTH_EAST",
  "NORTH_WEST",
  "SOUTH_EAST",
  "SOUTH_WEST",
]);

export const createPropertyDraftSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(10, "Property title must be at least 10 characters.")
      .max(160, "Property title cannot exceed 160 characters."),
    description: z
      .string()
      .trim()
      .min(30, "Property description must be at least 30 characters.")
      .max(4000, "Property description cannot exceed 4,000 characters."),
    transactionType: transactionTypeSchema,
    category: propertyCategorySchema,
    propertyType: propertyTypeSchema,
    locationId: z.string().cuid("Valid location identifier is required."),
    price: z.number().positive("Price must be greater than zero."),
    securityDeposit: z.number().nonnegative().optional(),
    maintenanceMonthly: z.number().nonnegative().optional(),
    isPriceNegotiable: z.boolean().default(false),
    bedrooms: z.number().int().min(1).max(15).optional(),
    bathrooms: z.number().int().min(1).max(15).optional(),
    balconies: z.number().int().min(0).max(10).optional(),
    carpetAreaSqft: z.number().positive().optional(),
    builtUpAreaSqft: z.number().positive().optional(),
    superBuiltUpAreaSqft: z.number().positive().optional(),
    plotAreaSqft: z.number().positive().optional(),
    floorNumber: z.number().int().min(-2).max(150).optional(),
    totalFloors: z.number().int().min(1).max(150).optional(),
    coveredParkingCount: z.number().int().min(0).max(20).default(0),
    openParkingCount: z.number().int().min(0).max(20).default(0),
    furnishingStatus: furnishingStatusSchema.optional(),
    facing: facingDirectionSchema.optional(),
    possessionStatus: possessionStatusSchema.default("READY_TO_MOVE"),
    reraRegistrationNo: z.string().trim().max(64).optional(),
  })
  .refine(
    (data) => {
      if (data.floorNumber !== undefined && data.totalFloors !== undefined) {
        return data.floorNumber <= data.totalFloors;
      }
      return true;
    },
    {
      message: "Floor number cannot exceed total floors in the building.",
      path: ["floorNumber"],
    }
  );

export type CreatePropertyDraftInput = z.infer<typeof createPropertyDraftSchema>;
export type ListingStatusValue = z.infer<typeof listingStatusSchema>;
export type FacingDirectionValue = z.infer<typeof facingDirectionSchema>;

