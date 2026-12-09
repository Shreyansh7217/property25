import { prisma } from "@/lib/db/client";
import { assertPermission, type AuthorizationActor } from "@/lib/auth/session";

export async function getPendingModerationListings(actor: AuthorizationActor) {
  assertPermission(actor, "moderation:review_queue");

  return prisma.property.findMany({
    where: {
      status: "PENDING_MODERATION",
      deletedAt: null,
    },
    include: {
      location: true,
      owner: {
        select: {
          id: true,
          fullName: true,
          email: true,
        },
      },
    },
    orderBy: {
      createdAt: "asc",
    },
    take: 200,
  });
}

