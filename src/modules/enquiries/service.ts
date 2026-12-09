import { prisma } from "@/lib/db/client";
import { assertPermission, type AuthorizationActor } from "@/lib/auth/session";
import {
  createEnquirySchema,
  type CreateEnquiryInput,
} from "@/validations/enquiry";

export async function submitPropertyOrProjectEnquiry(
  actor: AuthorizationActor,
  rawInput: CreateEnquiryInput
) {
  assertPermission(actor, "enquiry:create");
  const validated = createEnquirySchema.parse(rawInput);

  return prisma.enquiry.create({
    data: {
      propertyId: validated.propertyId,
      projectId: validated.projectId,
      senderId: actor.userId,
      guestName: validated.guestName,
      guestEmail: validated.guestEmail,
      guestPhone: validated.guestPhone,
      message: validated.message,
      intent: validated.intent,
      status: "NEW",
    },
  });
}

