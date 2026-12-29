import type { Metadata } from "next";
import Link from "next/link";
import { Sparkles } from "lucide-react";
import { requireBuyer } from "@/app/dashboard/buyer/access";
import { BuyerPageHeader, BuyerSection, SectionUnavailable } from "@/components/buyer/buyer-ui";
import { MapListingCard } from "@/components/search/map-listing-card";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { getBuyerRecommendations } from "@/modules/buyer/recommendations";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Recommended for you | Property25",
  robots: { index: false, follow: false },
};

export default async function BuyerRecommendationsPage() {
  const actor = await requireBuyer("/dashboard/buyer/recommendations");
  const result = await getBuyerRecommendations(actor).catch(() => null);
  return (
    <div className="space-y-8">
      <BuyerPageHeader
        title="Recommended"
        description="Picked from what you saved, the searches you saved and your preferred city. Nobody pays to appear here."
      />
      {!result ? (
        <SectionUnavailable what="Suggestions" />
      ) : result.groups.length === 0 ? (
        <EmptyState
          icon={Sparkles}
          title="Nothing new to suggest"
          description="You have already saved every live listing that fits, or there are none yet. Try a wider search."
          actions={
            <Button asChild variant="primary" size="sm">
              <Link href="/properties">Explore properties</Link>
            </Button>
          }
        />
      ) : (
        result.groups.map((group) => (
          <BuyerSection key={group.id} id={`group-${group.id}`} title={group.title} description={group.reason} href={group.href} linkLabel="See all">
            <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {group.items.map((property) => (
                <li key={property.id}>
                  <MapListingCard property={property} />
                </li>
              ))}
            </ul>
          </BuyerSection>
        ))
      )}
    </div>
  );
}
