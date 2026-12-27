import type { Metadata } from "next";
import { requireBuyer } from "@/app/dashboard/buyer/access";
import { BuyerPageHeader } from "@/components/buyer/buyer-ui";
import { BrowsingHistory } from "@/components/buyer/browsing-history";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Recently viewed | Property25",
  robots: { index: false, follow: false },
};

export default async function BuyerRecentlyViewedPage() {
  await requireBuyer("/dashboard/buyer/recently-viewed");
  return (
    <div className="space-y-8">
      <BuyerPageHeader
        title="Recently viewed"
        description="Kept in this browser only. It is cleared when a different account signs in here."
      />
      <BrowsingHistory />
    </div>
  );
}
