import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { BuyerEnquiriesView } from "@/components/buyer/buyer-enquiries-view";
import { getCurrentActor } from "@/lib/auth/session";
import { getPublishedCrmPortalsCmsConfig } from "@/modules/cms/service";
import { listBuyerEnquiriesAndVisits } from "@/modules/crm/enquiry-service";
import { isFeatureEnabledServer } from "@/modules/features/service";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "My Enquiries & Site Visits | property25",
  robots: { index: false, follow: false },
};

export default async function BuyerEnquiriesPage({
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
  if (!actor || !actor.isAuthenticated || !actor.userId) {
    redirect("/login?redirectTo=%2Fdashboard%2Fbuyer%2Fenquiries");
  }

  const sp = await searchParams;
  const initialPurposeFilter =
    sp.purpose === "rent" ? "rent" : sp.purpose === "buy" ? "buy" : "all";

  const [data, cmsBundle] = await Promise.all([
    listBuyerEnquiriesAndVisits(actor),
    getPublishedCrmPortalsCmsConfig(),
  ]);

  return (
    <BuyerEnquiriesView
      initialItems={data.items}
      cms={cmsBundle.config}
      initialPurposeFilter={initialPurposeFilter}
    />
  );
}
