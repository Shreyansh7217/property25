import Link from "next/link";
import { Container } from "@/components/layout/primitives";
import { MarketplaceImage } from "@/components/shared/marketplace-media";
import { PriceDisplay } from "@/components/property/price-display";
import { resolveCardClassificationLabel } from "@/lib/property/card-specs";
import { daysSince } from "@/lib/home/homepage-inventory";
import type { PropertySummary } from "@/types";
import { SectionHead } from "./section-parts";

function ageLabel(iso: string | null | undefined, now: Date): string {
  const days = daysSince(iso, now);
  if (days === null) return "";
  if (days === 0) return "Listed today";
  if (days === 1) return "Listed yesterday";
  return `Listed ${days} days ago`;
}

function factLine(property: PropertySummary): string {
  const area = property.carpetAreaSqft
    ? `${property.carpetAreaSqft.toLocaleString("en-IN")} sq.ft. carpet`
    : property.plotAreaSqft
      ? `${property.plotAreaSqft.toLocaleString("en-IN")} sq.ft. plot`
      : null;
  return [property.bedrooms ? `${property.bedrooms} BHK` : null, area].filter(Boolean).join(", ");
}

/**
 * Compact rows, not cards. Shows only listings published in the last 30 days that are not already
 * on the page, and nothing at all when there are fewer than three.
 */
export function RecentListingsSection({
  properties,
  now = new Date(),
}: {
  properties: readonly PropertySummary[];
  now?: Date;
}) {
  if (properties.length === 0) return null;
  return (
    <section id="recent-listings" className="lsf-section-white border-b-0">
      <Container width="standard" className="space-y-5 lg:space-y-6">
        <SectionHead title="Recently added" more={{ href: "/properties?sort=newest", label: "Browse newest first" }} />
        <ul className="grid gap-x-10 sm:grid-cols-2 lg:grid-cols-3">
          {properties.map((property) => {
            const media = property.media.find((item) => item.isPrimary) ?? property.media[0];
            const { purposeLabel, typeLabel } = resolveCardClassificationLabel(property);
            const facts = factLine(property);
            return (
              <li key={property.id} className="border-t border-border py-4">
                <Link
                  href={`/property/${property.slug}`}
                  className="group flex gap-4 focus-visible:rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4"
                >
                  <MarketplaceImage
                    src={media?.url}
                    alt=""
                    fallbackVariant="property"
                    aspectClassName="aspect-square"
                    sizes="104px"
                    className="w-[6.5rem] shrink-0 self-start rounded-md"
                  />
                  <div className="min-w-0 flex-1">
                    <PriceDisplay
                      amountInr={property.price}
                      transactionType={property.transactionType}
                      size="sm"
                    />
                    <span className="mt-1 line-clamp-2 text-sm font-semibold leading-snug text-foreground underline-offset-4 group-hover:text-primary group-hover:underline">
                      {property.title}
                    </span>
                    <span className="mt-1 block truncate text-[13px] text-muted-foreground">
                      {facts || `${typeLabel}, ${purposeLabel.toLowerCase()}`}
                    </span>
                    <span className="mt-1 block truncate text-[13px] text-muted-foreground">
                      {[property.location.locality, property.location.city].filter(Boolean).join(", ")}
                    </span>
                    <span className="mt-1 block text-[13px] font-medium text-slate-blue-700">
                      {ageLabel(property.publishedAt, now)}
                    </span>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      </Container>
    </section>
  );
}
