import Link from "next/link";
import { Container } from "@/components/layout/primitives";
import { MarketplaceImage } from "@/components/shared/marketplace-media";
import { homepageCategories } from "@/lib/home/homepage-inventory";
import { resolveCategoryImage } from "@/lib/constants/media-assets";
import type { ResolvedHomepageShowcases } from "@/modules/cms/service";
import { cn } from "@/lib/utils/cn";
import { SectionHead } from "./section-parts";

export interface ExploreByCategorySectionProps {
  /** Cards configured in the CMS replace the built-in list. */
  showcase?: ResolvedHomepageShowcases["categoryShowcase"];
  /** Property types that are switched on. Cards for other types are hidden. */
  activeTypeSlugs?: readonly string[];
  /** Active listings by `slug` and `slug:BUY`. */
  typeCounts?: Readonly<Record<string, number>>;
  selectedCity?: string;
}

function withCity(href: string, city?: string): string {
  if (!city || city === "ALL_INDIA" || href.includes("city=")) return href;
  if (!href.startsWith("/properties") && !href.startsWith("/search")) return href;
  return `${href}${href.includes("?") ? "&" : "?"}city=${encodeURIComponent(city)}`;
}

/**
 * One large photograph and eight smaller ones on desktop; two rows that swipe sideways on phones.
 */
export function ExploreByCategorySection({
  showcase,
  activeTypeSlugs,
  typeCounts,
  selectedCity,
}: ExploreByCategorySectionProps = {}) {
  if (showcase && !showcase.isEnabled) return null;

  const cmsCards = showcase?.cards ?? [];
  const isCityScoped = Boolean(selectedCity && selectedCity !== "ALL_INDIA");
  const tiles = cmsCards.length
    ? cmsCards.map((card) => ({
        id: card.id,
        title: card.title,
        caption: card.subtitle,
        image: resolveCategoryImage(card.targetCode, card.imageUrl),
        href: withCity(card.ctaHref, selectedCity),
      }))
    : homepageCategories(selectedCity)
        .filter((item) => !activeTypeSlugs?.length || item.slugs.some((slug) => activeTypeSlugs.includes(slug)))
        .map((item) => {
          const count = item.countKeys.reduce((sum, key) => sum + (typeCounts?.[key] ?? 0), 0);
          return {
            id: item.id,
            title: item.title,
            // Counts cover all of India, so they are left out once a city is chosen.
            caption:
              count > 0 && !isCityScoped
                ? `${count.toLocaleString("en-IN")} ${item.buyOnly ? "for sale" : "listed"}`
                : item.caption,
            image: item.image,
            href: item.href,
          };
        });
  if (tiles.length === 0) return null;
  // The lead tile fills two rows, so it only works with an even number of tiles beside it.
  const hasLead = tiles.length >= 5 && tiles.length % 2 === 1;

  return (
    <section id="explore-categories" className="lsf-section-white border-b-0">
      <Container width="standard" className="space-y-6 lg:space-y-8">
        <SectionHead
          title={showcase?.heading ?? "What are you looking for?"}
          note={showcase?.description || undefined}
          more={{ href: "/categories", label: "Browse all categories" }}
        />
        <ul
          className={cn(
            "no-scrollbar relative -mx-4 grid snap-x scroll-px-4 auto-cols-[42%] grid-flow-col grid-rows-2 gap-x-3 gap-y-5 overflow-x-auto px-4 pb-1",
            "sm:mx-0 sm:auto-cols-auto sm:grid-flow-row sm:grid-cols-3 sm:grid-rows-none sm:overflow-visible sm:px-0 lg:gap-x-5 lg:gap-y-7",
            hasLead ? "lg:grid-cols-6" : "lg:grid-cols-4",
          )}
        >
          {tiles.map((tile, index) => {
            const lead = hasLead && index === 0;
            return (
              <li key={tile.id} className={cn("snap-start", lead && "lg:col-span-2 lg:row-span-2")}>
                <Link
                  href={tile.href}
                  className="group flex h-full flex-col rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4"
                >
                  <MarketplaceImage
                    src={tile.image}
                    alt=""
                    fallbackVariant="category"
                    aspectClassName={cn("aspect-[4/3]", lead && "lg:aspect-auto lg:min-h-0 lg:flex-1")}
                    sizes={
                      lead
                        ? "(max-width: 640px) 42vw, (max-width: 1024px) 33vw, 420px"
                        : "(max-width: 640px) 42vw, (max-width: 1024px) 33vw, 210px"
                    }
                    className="rounded-lg"
                  />
                  <span
                    className={cn(
                      "mt-3 font-display text-[15px] font-bold leading-snug text-foreground underline-offset-4 group-hover:text-primary group-hover:underline",
                      lead && "lg:mt-4 lg:text-2xl",
                    )}
                  >
                    {tile.title}
                  </span>
                  <span className={cn("mt-0.5 text-sm leading-snug text-muted-foreground", lead && "lg:text-base")}>
                    {tile.caption}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </Container>
    </section>
  );
}
