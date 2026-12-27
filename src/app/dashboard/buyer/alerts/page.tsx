import type { Metadata } from "next";
import Link from "next/link";
import { requireBuyer } from "@/app/dashboard/buyer/access";
import { BuyerPageHeader, SectionUnavailable } from "@/components/buyer/buyer-ui";
import { SavedSearchesWorkspace } from "@/components/buyer/saved-searches-workspace";
import { Button } from "@/components/ui/button";
import { getCachedSavedSearches } from "@/modules/buyer/recommendations";
import { getCachedDirectoryCities } from "@/modules/locations/cached-directory";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Property alerts | Property25",
  robots: { index: false, follow: false },
};

export default async function BuyerAlertsPage() {
  const actor = await requireBuyer("/dashboard/buyer/alerts");
  const [items, cities] = await Promise.all([
    getCachedSavedSearches(actor).catch(() => null),
    getCachedDirectoryCities({ popularOnly: false, limit: 30 }).catch(() => ({ items: [] })),
  ]);
  return (
    <div className="space-y-6">
      <BuyerPageHeader
        title="Property alerts"
        badge={items ? `${items.filter((item) => item.alertFrequency !== "OFF").length} on` : undefined}
        description="Once a day Property25 checks these searches for new listings and sends you only the new matches. Alerts for price changes are not available."
        action={
          <Button asChild variant="outline" size="sm">
            <Link href="/dashboard/settings/notifications">Where alerts are sent</Link>
          </Button>
        }
      />
      {items ? (
        <SavedSearchesWorkspace
          mode="alerts"
          initialItems={items}
          cities={cities.items.filter((city) => city.kind === "CITY").map((city) => ({ slug: city.slug, name: city.name }))}
        />
      ) : (
        <SectionUnavailable what="Your alerts" />
      )}
    </div>
  );
}
