import { prisma } from "@/lib/db/client";
import { assertPermission, type AuthorizationActor } from "@/lib/auth/session";

export async function getUpcomingSiteVisitsForActor(actor: AuthorizationActor) {
  assertPermission(actor, "site_visit:request");

  if (!actor.userId) {
    return [];
  }

  return prisma.siteVisit.findMany({
    where: {
      visitorId: actor.userId,
      status: { in: ["REQUESTED", "CONFIRMED", "RESCHEDULED"] },
    },
    include: {
      property: {
        select: {
          id: true,
          title: true,
          slug: true,
        },
      },
      project: {
        select: {
          id: true,
          name: true,
          slug: true,
        },
      },
    },
    orderBy: {
      scheduledAt: "asc",
    },
    take: 100,
  });
}

