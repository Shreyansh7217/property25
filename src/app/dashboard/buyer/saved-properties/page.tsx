import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { getCurrentActor } from "@/lib/auth/session";
import { isFeatureEnabledServer } from "@/modules/features/service";
import { CompareProvider } from "@/components/compare/compare-context";
import { FloatingCompareTray } from "@/components/compare/floating-compare-tray";
import { AccountSavedPage } from "@/components/dashboard/account-saved-page";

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

  const purpose = (await searchParams).purpose;
  // The buyer dashboard already provides comparison and lists searches on their own page.
  if (["BUYER", "TENANT"].includes(actor.activeRole ?? "")) {
    return <AccountSavedPage actor={actor} purpose={purpose} withSearches={false} />;
  }

  return (
    <CompareProvider>
      <AccountSavedPage actor={actor} purpose={purpose} />
      <FloatingCompareTray />
    </CompareProvider>
  );
}
