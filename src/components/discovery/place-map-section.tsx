import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { AreaMap } from "@/components/maps/property-detail-map";
import { Button } from "@/components/ui/button";
import type { PlaceCentre } from "@/lib/maps/place-centre";

/** Where a city or locality is, with a way into the map of its listings. */
export function PlaceMapSection({
  id,
  heading,
  centre,
  listingCount,
  mapHref,
}: {
  id: string;
  heading: string;
  centre: Pick<PlaceCentre, "lat" | "lng" | "label" | "precision">;
  listingCount: number;
  mapHref: string;
}) {
  return (
    <section id={id} aria-labelledby={`${id}-heading`} className="scroll-mt-32 space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h2 id={`${id}-heading`} className="font-display text-xl font-bold tracking-tight text-foreground sm:text-2xl">
          {heading}
        </h2>
        {listingCount > 0 ? (
          <Button asChild variant="outline" size="sm" className="gap-1.5 bg-surface">
            <Link href={mapHref}>
              See {listingCount} {listingCount === 1 ? "listing" : "listings"} by area
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </Button>
        ) : null}
      </div>
      <AreaMap
        centre={{ lat: centre.lat, lng: centre.lng, label: centre.label, precision: centre.precision }}
        note={`Centre of ${centre.label}. Listings are not placed on this map.`}
      />
    </section>
  );
}
