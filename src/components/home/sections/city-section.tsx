import Link from "next/link";
import { Container } from "@/components/layout/primitives";
import { MarketplaceImage } from "@/components/shared/marketplace-media";
import { POPULAR_CITY_LOCATIONS } from "@/lib/constants/marketplace";
import { resolveCityImage } from "@/lib/constants/media-assets";
import type { ResolvedHomepageShowcases } from "@/modules/cms/service";
import type { PublicCityOrRegionDto } from "@/modules/locations/service";
import type { DiscoveryDatasetResult, LocationSummary } from "@/types";
import { cn } from "@/lib/utils/cn";
import { MoreLink, SectionHead } from "./section-parts";

export interface PopularLocalitiesSectionProps {
  dataset?: DiscoveryDatasetResult<LocationSummary>;
  showcase?: ResolvedHomepageShowcases["locationShowcase"];
  popularCities?: readonly PublicCityOrRegionDto[];
  cityListingCounts?: Readonly<Record<string, number>>;
  panIndiaTotalCities?: number;
  heading?: string;
}

const COUNT_ALIASES: Readonly<Record<string, readonly string[]>> = {
  gurugram: ["gurgaon"],
  bengaluru: ["bangalore"],
  mumbai: ["bombay"],
  kolkata: ["calcutta"],
  chennai: ["madras"],
  "delhi-ncr": ["delhi", "new delhi"],
  delhi: ["new delhi"],
};

function countFor(names: readonly (string | null | undefined)[], counts: Readonly<Record<string, number>> = {}) {
  const keys = new Set<string>();
  for (const raw of names) {
    const name = raw?.trim().toLowerCase();
    if (!name) continue;
    for (const key of [name, ...(COUNT_ALIASES[name] ?? [])]) keys.add(key);
  }
  return [...keys].reduce((sum, key) => sum + (counts[key] ?? 0), 0);
}

interface CityTile {
  id: string;
  name: string;
  region: string;
  href: string;
  image: string | null;
  count: number;
}

/** Twelve tiles fill four rows; six fill the first two. */
const SPANS = [
  "col-span-2 lg:row-span-2",
  "col-span-1 lg:col-span-2",
  "col-span-1 lg:col-span-2",
  "col-span-1",
  "col-span-1",
  "col-span-1 lg:col-span-2",
  "col-span-1 lg:col-span-2",
  "col-span-1",
  "col-span-1",
  "col-span-2 lg:row-span-2",
  "col-span-1 lg:col-span-2",
  "col-span-1 lg:col-span-2",
] as const;

/** City photographs in a mosaic, with every other supported city listed as text below. */
export function PopularLocalitiesSection({
  dataset,
  showcase,
  popularCities = [],
  cityListingCounts,
  panIndiaTotalCities,
  heading,
}: PopularLocalitiesSectionProps) {
  if (showcase && !showcase.isEnabled) return null;

  const cmsCards = showcase?.cards ?? [];
  const all: CityTile[] = cmsCards.length
    ? cmsCards.map((item) => ({
        id: item.id,
        name: item.title,
        region: item.subtitleTag,
        href: item.href,
        image: resolveCityImage(item.targetSlug || item.title, item.imageUrl),
        count: countFor([item.title, item.targetSlug], cityListingCounts),
      }))
    : popularCities.length
      ? popularCities.map((item) => ({
          id: item.id,
          name: item.name,
          region: item.stateName ?? "Region",
          href:
            item.kind === "SEARCH_REGION"
              ? `/properties?region=${encodeURIComponent(item.slug)}`
              : `/cities/${encodeURIComponent(item.slug)}`,
          image: resolveCityImage(item.slug || item.name, null),
          count: countFor([item.name, item.slug, ...(item.aliases ?? [])], cityListingCounts),
        }))
      : dataset && dataset.items.length > 0
        ? []
        : POPULAR_CITY_LOCATIONS.map((item) => ({
            id: item.city,
            name: item.city,
            region: item.state,
            href: item.href,
            image: resolveCityImage(item.city, null),
            count: countFor([item.city], cityListingCounts),
          }));

  // CMS order is deliberate. Otherwise cities that have listings come first.
  const ordered = cmsCards.length ? all : [...all].sort((a, b) => b.count - a.count);
  const usedImages = new Set<string>();
  const pictured: CityTile[] = [];
  const textOnly: CityTile[] = [];
  for (const city of ordered) {
    if (city.image && !usedImages.has(city.image) && pictured.length < 12) {
      usedImages.add(city.image);
      pictured.push(city);
    } else {
      textOnly.push(city);
    }
  }
  const mosaicSize = pictured.length >= 12 ? 12 : pictured.length >= 6 ? 6 : 0;
  const tiles = mosaicSize ? pictured.slice(0, mosaicSize) : pictured;
  const others = [...pictured.slice(tiles.length), ...textOnly].slice(0, 14);
  if (tiles.length === 0 && others.length === 0) return null;

  return (
    <section id="popular-locations" className="lsf-section-white border-b-0">
      <Container width="standard" className="space-y-6 lg:space-y-8">
        <SectionHead
          title={heading ?? showcase?.heading ?? "Explore cities"}
          note={showcase?.description || undefined}
          more={{ href: "/cities", label: "Open Pan-India Directory" }}
        />

        {tiles.length > 0 ? (
          <ul
            className={cn(
              "grid auto-rows-[8.5rem] grid-cols-2 gap-2.5 sm:auto-rows-[10rem] lg:auto-rows-[9.5rem] lg:gap-3",
              mosaicSize ? "lg:grid-cols-6" : "lg:grid-cols-3",
            )}
          >
            {tiles.map((city, index) => {
              const large = Boolean(mosaicSize) && (index === 0 || index === 9);
              return (
                <li
                  key={city.id}
                  // Phones show the first seven; the rest are one tap away in the directory.
                  className={cn(mosaicSize && SPANS[index], index > 6 && "max-sm:hidden")}
                >
                  <Link
                    href={city.href}
                    className="group relative flex h-full items-end overflow-hidden rounded-lg bg-inverse focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                  >
                    <MarketplaceImage
                      src={city.image}
                      alt=""
                      fallbackVariant="city"
                      aspectClassName="absolute inset-0 h-full"
                      sizes={
                        large
                          ? "(max-width: 1024px) 100vw, 420px"
                          : "(max-width: 1024px) 50vw, 420px"
                      }
                    />
                    <span
                      aria-hidden="true"
                      className="absolute inset-0 bg-gradient-to-t from-slate-blue-950/90 via-slate-blue-950/25 to-transparent"
                    />
                    <span className="relative block w-full p-3 text-white sm:p-4">
                      <span className={cn("block font-display font-bold leading-tight", large ? "text-2xl" : "text-base sm:text-lg")}>
                        {city.name}
                      </span>
                      <span className="mt-0.5 block text-[13px] leading-snug text-white/90">
                        <span className={cn(city.count > 0 && "max-sm:hidden")}>{city.region}</span>
                        {city.count > 0 ? (
                          <>
                            <span aria-hidden="true" className="max-sm:hidden"> · </span>
                            <span className="font-semibold tabular-nums">
                              {`${city.count.toLocaleString("en-IN")} ${city.count === 1 ? "listing" : "listings"}`}
                            </span>
                          </>
                        ) : null}
                      </span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        ) : null}

        {others.length > 0 || panIndiaTotalCities ? (
          <div className="flex flex-col gap-x-5 gap-y-1 text-sm sm:flex-row sm:flex-wrap sm:items-center">
            {others.length > 0 ? (
              <ul className="flex flex-wrap items-center gap-x-5" aria-label="More cities">
                {others.map((city) => (
                  <li key={city.id}>
                    <Link
                      href={city.href}
                      prefetch={false}
                      className="inline-flex min-h-11 items-center font-medium text-slate-blue-700 underline-offset-4 hover:text-primary hover:underline focus-visible:rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      {city.name}
                    </Link>
                  </li>
                ))}
              </ul>
            ) : null}
            {panIndiaTotalCities && panIndiaTotalCities > tiles.length ? (
              <MoreLink href="/cities">
                {`Search ${panIndiaTotalCities.toLocaleString("en-IN")} cities and towns`}
              </MoreLink>
            ) : null}
          </div>
        ) : null}
      </Container>
    </section>
  );
}
