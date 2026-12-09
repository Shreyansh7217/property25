import { prisma } from "@/lib/db/client";
import { assertPermission, type AuthorizationActor } from "@/lib/auth/session";

export async function getUserProfileById(
  actor: AuthorizationActor,
  targetUserId: string
) {
  if (actor.userId !== targetUserId) {
    assertPermission(actor, "admin:manage_users");
  }

  return prisma.user.findFirst({
    where: {
      id: targetUserId,
      deletedAt: null,
    },
    include: {
      memberships: {
        where: { status: "ACTIVE" },
        include: {
          organization: true,
        },
      },
    },
  });
}

