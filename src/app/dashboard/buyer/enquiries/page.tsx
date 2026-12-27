import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { BuyerEnquiriesPageContent } from "@/components/buyer/buyer-enquiries-page";
import { getCurrentActor } from "@/lib/auth/session";
import { isFeatureEnabledServer } from "@/modules/features/service";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "My Enquiries & Site Visits | property25",
  robots: { index: false, follow: false },
};

export default async function BuyerEnquiriesPage({
  searchParams,
}: {
  searchParams: Promise<{ purpose?: string; enquiry?: string }>;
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

  const { purpose, enquiry } = await searchParams;
  return <BuyerEnquiriesPageContent key={enquiry} actor={actor} purpose={purpose} focusEnquiryId={typeof enquiry === "string" ? enquiry : undefined} />;
}
