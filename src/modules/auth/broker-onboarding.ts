import { z } from "zod";
import { prisma } from "@/lib/db/client";
import {
  AuthorizationError,
  type AuthorizationActor,
} from "@/lib/auth/session";
import { assertFutureModuleAvailable } from "@/lib/config/launch-mode";
import { normalizePhoneNumber } from "@/validations/auth";
import { AuthServiceError } from "./auth-errors";
import { approveDefaultBrokerAccess } from "./broker-access";
export const brokerApplicationSchema = z
  .object({
    agencyName: z.string().trim().min(2).max(160),
    city: z.string().trim().min(2).max(100),
    businessPhone: z
      .string()
      .trim()
      .transform(normalizePhoneNumber)
      .refine(
        (v) => /^\+[1-9]\d{7,14}$/.test(v),
        "Enter a valid business phone number.",
      ),
    reraRegistrationNo: z.string().trim().max(80).default(""),
  })
  .strict();
export async function applyForBrokerAccess(
  actor: AuthorizationActor,
  raw: unknown,
) {
  if (!actor.isAuthenticated || !actor.userId)
    throw new AuthorizationError(
      "Sign in before requesting broker access.",
      401,
    );
  assertFutureModuleAvailable(actor, "Broker onboarding");
  if (actor.roles.includes("OWNER"))
    throw new AuthServiceError(
      "ACCOUNT_TYPE_CONFLICT",
      "Self Owner accounts cannot switch to Broker. Contact support for an authorized review.",
      409,
    );
  const input = brokerApplicationSchema.parse(raw);
  return prisma.$transaction(async (tx) => {
    const user = await tx.user.findFirst({
      where: { id: actor.userId!, status: "ACTIVE", deletedAt: null },
      select: { id: true, email: true, emailVerifiedAt: true, fullName: true },
    });
    if (!user?.emailVerifiedAt)
      throw new AuthServiceError(
        "EMAIL_VERIFICATION_REQUIRED",
        "Verify your email before applying for broker access.",
        403,
      );
    const profile = await tx.userProfile.findUnique({
      where: { userId: user.id },
      select: { accountType: true },
    });
    if (profile?.accountType === "OWNER")
      throw new AuthServiceError(
        "ACCOUNT_TYPE_CONFLICT",
        "Self Owner accounts cannot switch to Broker. Contact support for an authorized review.",
        409,
      );
    await tx.userProfile.upsert({
      where: { userId: user.id },
      create: { userId: user.id, accountType: "BROKER" },
      update: { accountType: "BROKER" },
    });
    await tx.brokerProfile.upsert({
      where: { userId: user.id },
      create: {
        userId: user.id,
        ...input,
        businessEmail: user.email,
        displayName: user.fullName,
      },
      update: { ...input, businessEmail: user.email },
    });
    const result = await approveDefaultBrokerAccess(
      tx,
      user.id,
      "broker_onboarding",
    );
    if (!result.approved)
      throw new AuthServiceError(
        result.reason ?? "BROKER_ACCESS_RESTRICTED",
        "Broker access is restricted on this account. Contact support.",
        403,
      );
    await tx.auditLog.create({
      data: {
        actorId: user.id,
        action: "broker.profile.onboarding_completed",
        entityType: "BrokerProfile",
        entityId: user.id,
        nextState: { status: "VERIFIED" },
      },
    });
    return { status: "VERIFIED" };
  });
}
