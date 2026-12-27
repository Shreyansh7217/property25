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
  title: "Saved searches | Property25",
  robots: { index: false, follow: false },
};

export default async function BuyerSavedSearchesPage() {
  const actor = await requireBuyer("/dashboard/buyer/saved-searches");
  const [items, cities] = await Promise.all([
    getCachedSavedSearches(actor).catch(() => null),
    getCachedDirectoryCities({ popularOnly: false, limit: 30 }).catch(() => ({ items: [] })),
  ]);
  return (
    <div className="space-y-6">
      <BuyerPageHeader
        title="Saved searches"
        badge={items ? `${items.length} saved` : undefined}
        description="Run a search again, change its filters, or choose how often new matches are sent to you."
        action={
          <Button asChild variant="outline" size="sm">
            <Link href="/properties">New search</Link>
          </Button>
        }
      />
      {items ? (
        <SavedSearchesWorkspace
          mode="manage"
          initialItems={items}
          cities={cities.items.filter((city) => city.kind === "CITY").map((city) => ({ slug: city.slug, name: city.name }))}
        />
      ) : (
        <SectionUnavailable what="Your saved searches" />
      )}
    </div>
  );
}
