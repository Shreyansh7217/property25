import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { getCurrentActor } from "@/lib/auth/session";
import { isFeatureEnabledServer } from "@/modules/features/service";
import { listUserSavedProperties } from "@/modules/properties/saved-property-service";
import { SavedPropertiesView } from "@/components/dashboard/saved-properties-view";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Saved Properties | property25",
  robots: { index: false, follow: false },
};

export default async function BuyerSavedPropertiesPage({
  searchParams,
}: {
  searchParams: Promise<{ purpose?: string }>;
}) {
  const [buyerEnabled, tenantEnabled] = await Promise.all([
    isFeatureEnabledServer("buyer_dashboard"),
    isFeatureEnabledServer("tenant_dashboard"),
  ]);
  if (!buyerEnabled && !tenantEnabled) {
    notFound();
  }

  const actor = await getCurrentActor();
  if (!actor.isAuthenticated) {
    redirect("/login?redirectTo=%2Fdashboard%2Fbuyer%2Fsaved-properties");
  }

  const sp = await searchParams;
  const initialPurposeFilter =
    sp.purpose === "rent" ? "rent" : sp.purpose === "buy" ? "buy" : "all";
  const result = await listUserSavedProperties(actor);

  return (
    <SavedPropertiesView
      initialItems={result.items}
      initialUnavailableItems={result.unavailableItems}
      initialPurposeFilter={initialPurposeFilter}
      dbStatus={result.dbStatus}
    />
  );
}
