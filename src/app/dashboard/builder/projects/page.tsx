import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import {
  BuilderProjectsConsole,
  type CanonicalCityOption,
} from "@/components/builder/builder-projects-console";
import { AuthorizationError, getCurrentActor } from "@/lib/auth/session";
import { isDatabaseConfigured, prisma } from "@/lib/db/client";
import { listBuilderProjects } from "@/modules/builder/service";
import { isFeatureEnabledServer } from "@/modules/features/service";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "My Projects — Builder Portal | property25",
  robots: { index: false, follow: false },
};

type PageProps = {
  searchParams: Promise<{ new?: string }>;
};

export default async function BuilderProjectsPage({ searchParams }: PageProps) {
  if (!(await isFeatureEnabledServer("builder_dashboard"))) {
    notFound();
  }
  const actor = await getCurrentActor();
  if (!actor.isAuthenticated || !actor.userId) {
    redirect("/login?redirectTo=%2Fdashboard%2Fbuilder%2Fprojects");
  }

  const sp = await searchParams;

  try {
    const [initialData, localities] = await Promise.all([
      listBuilderProjects(actor, { page: 1, pageSize: 20 }),
      isDatabaseConfigured()
        ? prisma.locality.findMany({
            where: { isActive: true },
            orderBy: [{ isPopular: "desc" }, { name: "asc" }],
            take: 120,
            include: { city: { include: { state: true } } },
          })
        : Promise.resolve([]),
    ]);

    const cityMap = new Map<string, CanonicalCityOption>();
    for (const loc of localities) {
      if (!loc.city || !loc.city.isActive) continue;
      const existing: CanonicalCityOption = cityMap.get(loc.city.id) ?? {
        id: loc.city.id,
        name: loc.city.name,
        stateName: loc.city.state?.name ?? "",
        localities: [],
      };
      existing.localities.push({ id: loc.id, name: loc.name });
      cityMap.set(loc.city.id, existing);
    }

    return (
      <BuilderProjectsConsole
        initialData={initialData}
        cityOptions={Array.from(cityMap.values())}
        defaultShowCreate={sp.new === "1"}
      />
    );
  } catch (error) {
    if (error instanceof AuthorizationError) {
      redirect("/dashboard/builder");
    }
    throw error;
  }
}
