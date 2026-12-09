import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { getCurrentActor } from "@/lib/auth/session";
import { isDatabaseConfigured, prisma } from "@/lib/db/client";
import { RentalManagementWorkspace } from "@/components/rentals/rental-management-workspace";
import { listAuthorizedTenancies } from "@/modules/rentals/rental-service";
import { isRentalManagementModuleEnabled } from "@/modules/rentals/rollout-gate";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Owner Rental Management | property25",
  robots: { index: false, follow: false },
};

export default async function OwnerRentalsPage() {
  if (!isRentalManagementModuleEnabled()) {
    notFound();
  }
  const actor = await getCurrentActor();
  if (!actor.isAuthenticated || !actor.userId) {
    redirect("/login?redirectTo=%2Fdashboard%2Fowner%2Frentals");
  }

  const [ownedRaw, tenancies] = await Promise.all([
    isDatabaseConfigured()
      ? prisma.property.findMany({
          where: {
            deletedAt: null,
            OR: [{ ownerId: actor.userId }, { listedById: actor.userId }],
          },
          include: { location: true },
          take: 50,
        })
      : Promise.resolve([]),
    listAuthorizedTenancies(actor),
  ]);

  const ownedProperties = ownedRaw.map((p) => ({
    id: p.id,
    title: p.title,
    city: p.location?.city ?? "Mumbai",
    state: p.location?.state ?? "Maharashtra",
  }));

  return (
    <RentalManagementWorkspace
      roleMode="owner"
      ownedProperties={ownedProperties}
      initialTenancies={JSON.parse(JSON.stringify(tenancies))}
    />
  );
}
