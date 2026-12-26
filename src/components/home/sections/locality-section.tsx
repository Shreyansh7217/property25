import Link from "next/link";
import { Container } from "@/components/layout/primitives";
import { localityHref, MIN_RATE_SAMPLE, type LocalityInventory } from "@/lib/home/homepage-inventory";
import type { LocationSummary } from "@/types";
import { SectionHead } from "./section-parts";

interface NeighborhoodDiscoverySectionProps {
  /** Localities from the directory, used when there are no counts. */
  localities?: readonly LocationSummary[];
  /** Localities that have active listings. */
  inventory?: readonly LocalityInventory[];
  selectedCity?: string;
}

const listings = (count: number) => `${count.toLocaleString("en-IN")} ${count === 1 ? "listing" : "listings"}`;

/** A plain directory of localities. No photographs, scores or trends, because none exist. */
export function NeighborhoodDiscoverySection({
  localities = [],
  inventory = [],
  selectedCity,
}: NeighborhoodDiscoverySectionProps) {
  const rows: LocalityInventory[] = inventory.length
    ? [...inventory]
    : localities.map((item) => ({
        city: item.city,
        locality: item.locality,
        count: item.activePropertyCount ?? 0,
        homesForSale: 0,
        averageCarpetRate: null,
      }));
  const wanted = selectedCity && selectedCity !== "ALL_INDIA" ? selectedCity.trim().toLowerCase() : null;
  const inCity = wanted ? rows.filter((row) => row.city.trim().toLowerCase() === wanted) : [];
  const visible = (inCity.length ? inCity : rows).slice(0, 12);
  if (visible.length === 0) return null;
  const showsRate = visible.some((row) => row.averageCarpetRate !== null);

  return (
    <section id="explore-neighborhoods" className="lsf-section-white border-b-0 pt-0 sm:pt-0 lg:pt-0">
      <Container width="standard">
        <div className="border-t border-border pt-8 lg:grid lg:grid-cols-12 lg:gap-10 lg:pt-10">
          <SectionHead
            className="lg:col-span-4 lg:block"
            title={inCity.length ? `Explore localities in ${inCity[0]!.city}` : "Explore localities"}
            note={
              inventory.length
                ? "Localities with homes, offices or land listed right now."
                : "Localities from our directory."
            }
          />
          <div className="mt-5 lg:col-span-8 lg:mt-0">
            <ul className="grid gap-x-10 sm:grid-cols-2">
              {visible.map((row) => (
                <li key={`${row.city}-${row.locality}`} className="border-b border-border">
                  <Link
                    href={localityHref(row)}
                    className="group flex min-h-16 items-center justify-between gap-4 py-2.5 focus-visible:rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <span className="min-w-0">
                      <span className="block truncate font-display text-base font-bold text-foreground underline-offset-4 group-hover:text-primary group-hover:underline">
                        {row.locality}
                      </span>
                      <span className="block truncate text-sm text-muted-foreground">{row.city}</span>
                    </span>
                    <span className="shrink-0 text-right text-sm tabular-nums">
                      {row.count > 0 ? (
                        <span className="block font-semibold text-slate-blue-700">{listings(row.count)}</span>
                      ) : null}
                      {row.averageCarpetRate !== null ? (
                        <span className="block text-muted-foreground">
                          {`₹${row.averageCarpetRate.toLocaleString("en-IN")} / sq.ft.*`}
                        </span>
                      ) : null}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
            {showsRate ? (
              <p className="mt-3 text-[13px] leading-relaxed text-muted-foreground">
                {`* Average asking price per sq.ft. of carpet area across homes for sale on Property25. Shown only where at least ${MIN_RATE_SAMPLE} such homes are listed. Asking prices are not sale prices.`}
              </p>
            ) : null}
          </div>
        </div>
      </Container>
    </section>
  );
}
