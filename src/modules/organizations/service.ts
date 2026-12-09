import { prisma } from "@/lib/db/client";
import { assertPermission, type AuthorizationActor } from "@/lib/auth/session";

export async function getVerifiedOrganizationBySlug(slug: string) {
  return prisma.organization.findFirst({
    where: {
      slug,
      status: "VERIFIED",
      deletedAt: null,
    },
  });
}

export async function getOrganizationMembers(
  actor: AuthorizationActor,
  organizationId: string
) {
  assertPermission(actor, "organization:manage_members", organizationId);

  return prisma.organizationMembership.findMany({
    where: {
      organizationId,
    },
    include: {
      user: {
        select: {
          id: true,
          fullName: true,
          email: true,
          phone: true,
          roles: true,
        },
      },
    },
    orderBy: {
      createdAt: "asc",
    },
  });
}

