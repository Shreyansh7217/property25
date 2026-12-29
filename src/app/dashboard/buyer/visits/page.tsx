import type { Metadata } from "next";
import { requireBuyer } from "@/app/dashboard/buyer/access";
import { BuyerPageHeader, SectionUnavailable } from "@/components/buyer/buyer-ui";
import { BuyerVisitsView } from "@/components/buyer/buyer-visits-view";
import { listBuyerVisits } from "@/modules/buyer/overview-service";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Site visits | Property25",
  robots: { index: false, follow: false },
};

export default async function BuyerVisitsPage({ searchParams }: { searchParams: Promise<{ visit?: string | string[] }> }) {
  const actor = await requireBuyer("/dashboard/buyer/visits");
  const { visit } = await searchParams;
  const visits = await listBuyerVisits(actor).catch(() => null);
  return (
    <div className="space-y-6">
      <BuyerPageHeader title="Site visits" description="A date you ask for is a request. It becomes a visit once the advertiser confirms it. All times are in IST." />
      {visits ? (
        <BuyerVisitsView
          key={typeof visit === "string" ? visit : "all"}
          initialVisits={visits}
          focusVisitId={typeof visit === "string" ? visit : undefined}
        />
      ) : (
        <SectionUnavailable what="Your site visits" />
      )}
    </div>
  );
}
