import { z } from "zod";

const INDIAN_PHONE_REGEX = /^(?:\+91[\-\s]?)?[6-9]\d{9}$/;

export const enquiryIntentSchema = z.enum([
  "BUY_ENQUIRY",
  "RENT_ENQUIRY",
  "SITE_VISIT_REQUEST",
  "BROCHURE_REQUEST",
  "CALLBACK_REQUEST",
]);

export const createEnquirySchema = z
  .object({
    propertyId: z.string().cuid().optional(),
    projectId: z.string().cuid().optional(),
    guestName: z
      .string()
      .trim()
      .min(2, "Full name must be at least 2 characters.")
      .max(100, "Full name cannot exceed 100 characters."),
    guestEmail: z
      .string()
      .trim()
      .email("Please enter a valid email address."),
    guestPhone: z
      .string()
      .trim()
      .regex(
        INDIAN_PHONE_REGEX,
        "Please enter a valid 10-digit Indian mobile number."
      ),
    message: z
      .string()
      .trim()
      .max(1000, "Message cannot exceed 1,000 characters.")
      .optional(),
    intent: enquiryIntentSchema.default("BUY_ENQUIRY"),
  })
  .refine(
    (data) => Boolean(data.propertyId) || Boolean(data.projectId),
    {
      message: "Enquiry must reference either a property or a project.",
      path: ["propertyId"],
    }
  );

export type CreateEnquiryInput = z.infer<typeof createEnquirySchema>;

