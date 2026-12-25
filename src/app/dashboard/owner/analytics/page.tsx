import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { OwnerPerformanceWorkspace } from "@/components/owner/owner-performance-workspace";
import { AuthorizationError, getCurrentActor } from "@/lib/auth/session";
import { isFeatureEnabledServer } from "@/modules/features/service";
import { getOwnerAccountAnalyticsOverview } from "@/modules/properties/analytics-service";
import { listManagedProperties } from "@/modules/properties/posting-service";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Listing Performance | Owner Dashboard | Property25",
  robots: { index: false, follow: false },
};

type PageProps = {
  searchParams?: Promise<{ propertyId?: string; rangeDays?: string }>;
};

export default async function OwnerAnalyticsPage({ searchParams }: PageProps) {
  if (!(await isFeatureEnabledServer("owner_dashboard"))) {
    notFound();
  }

  const actor = await getCurrentActor();
  if (!actor.isAuthenticated || !actor.userId) {
    redirect("/login?redirectTo=%2Fdashboard%2Fowner%2Fanalytics");
  }

  const sp = searchParams ? await searchParams : {};
  const rawRange = Number(sp.rangeDays);
  const rangeDays = rawRange === 7 || rawRange === 90 ? rawRange : 30;
  const initialPropertyId =
    typeof sp.propertyId === "string" && sp.propertyId.trim()
      ? sp.propertyId.trim()
      : "ALL";

  try {
    const [overview, inventory] = await Promise.all([
      getOwnerAccountAnalyticsOverview(actor, { rangeDays }),
      listManagedProperties(actor, { page: 1, pageSize: 30 }),
    ]);

    return (
      <OwnerPerformanceWorkspace
        initialOverview={overview}
        properties={inventory.items}
        initialPropertyId={initialPropertyId}
      />
    );
  } catch (error) {
    if (error instanceof AuthorizationError) {
      redirect("/dashboard");
    }
    throw error;
  }
}
