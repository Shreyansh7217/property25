import * as React from "react";
import { getImageProps } from "next/image";
import Link from "next/link";
import { preload } from "react-dom";
import { ArrowRight } from "lucide-react";
import { HeroVideo } from "@/components/home/hero-video";
import { HomeSearchExperience } from "@/components/home/home-search-experience";
import { Container } from "@/components/layout/primitives";
import { hrefForCity } from "@/lib/constants/public-navigation";
import type { DatabaseConnectionStatus } from "@/types";

export interface HeroCopyPayload {
  eyebrow?: string;
  heading?: string;
  description?: string;
  imageUrl?: string;
  imageAlt?: string;
  videoUrl?: string;
  buttonLabel?: string;
  buttonHref?: string;
}

export interface HeroSectionProps {
  heroCopy?: HeroCopyPayload | null;
  initialDbStatus: DatabaseConnectionStatus;
  defaultCity: string;
  availableCities: readonly string[];
  /** Size of the location directory. Never a count of listings. */
  locationCoverageNote?: string | null;
}

/** Plain suggestions. Nothing here claims to be popular or trending. */
const SUGGESTED_SEARCHES = [
  { label: "2 BHK Apartments", href: "/search?intent=buy&propertyType=APARTMENT&bhk=2" },
  { label: "Ready-to-Move Homes", href: "/search?intent=buy&status=READY_TO_MOVE" },
  { label: "Homes for Rent", href: "/search?intent=rent" },
  { label: "Commercial Offices", href: "/search?intent=commercial&propertyType=COMMERCIAL_OFFICE" },
  { label: "Residential Plots", href: "/search?intent=plots&propertyType=RESIDENTIAL_PLOT" },
  { label: "New Projects", href: "/projects" },
] as const;

const DEFAULT_IMAGE = "/images/marketplace-hero.jpg";
const DEFAULT_IMAGE_PHONE = "/images/hero/courtyard-mobile.jpg";
const DEFAULT_ALT = "Low-rise apartment building in pale stone, with planted balconies and a shaded garden path";
const WIDE_MEDIA = "(min-width: 640px)";
const PHONE_MEDIA = "(max-width: 639px)";
const WIDE_SIZES = "(min-width: 1024px) 56vw, 100vw";

/** Default photograph, with a closer crop for phones. Only the matching one is preloaded. */
function DefaultHeroImage({ alt }: { alt: string }) {
  const wide = getImageProps({ src: DEFAULT_IMAGE, alt, width: 1536, height: 1024, quality: 75, sizes: WIDE_SIZES }).props;
  const phone = getImageProps({
    src: DEFAULT_IMAGE_PHONE,
    alt,
    width: 1000,
    height: 600,
    quality: 75,
    sizes: "100vw",
  }).props;
  // `preload` rather than <link>: React keeps these in <head> and never has to unmount them.
  preload(DEFAULT_IMAGE, { as: "image", media: WIDE_MEDIA, imageSrcSet: wide.srcSet, imageSizes: WIDE_SIZES, fetchPriority: "high" });
  preload(DEFAULT_IMAGE_PHONE, { as: "image", media: PHONE_MEDIA, imageSrcSet: phone.srcSet, imageSizes: "100vw", fetchPriority: "high" });
  return (
    <picture>
      <source media={WIDE_MEDIA} srcSet={wide.srcSet} sizes={WIDE_SIZES} />
      <source media={PHONE_MEDIA} srcSet={phone.srcSet} sizes="100vw" />
      <img
        src={wide.src}
        alt={alt}
        width={1536}
        height={1024}
        loading="eager"
        fetchPriority="high"
        decoding="async"
        className="size-full object-cover object-[50%_40%] lg:object-[60%_46%]"
      />
    </picture>
  );
}

/**
 * Homepage hero. The photograph is cut on the roof slope of the Property25 mark, with a maroon
 * edge along the cut, and the search panel sits across its lower edge. The cut uses fixed pixel
 * offsets so the slope is the same at every width.
 */
export function HeroSection({
  heroCopy,
  initialDbStatus,
  defaultCity,
  availableCities,
  locationCoverageNote,
}: HeroSectionProps) {
  const eyebrow = heroCopy?.eyebrow?.trim();
  const heading = heroCopy?.heading?.trim();
  const description =
    heroCopy?.description?.trim() ||
    "Search homes, rentals, offices, PGs, plots and new projects across India. Check price, area and possession first, then enquire with the advertiser directly.";
  const imageUrl = heroCopy?.imageUrl?.trim() || DEFAULT_IMAGE;
  const imageAlt = heroCopy?.imageAlt?.trim() || DEFAULT_ALT;
  const videoUrl = heroCopy?.videoUrl?.trim();

  return (
    <section aria-label="Property discovery hero" className="relative isolate bg-background">
      <div aria-hidden="true" className="absolute inset-x-0 top-0 -z-20 h-[21rem] bg-warm sm:h-[26rem] lg:h-[26rem]" />

      <Container width="standard" className="relative">
        <div className="flex min-h-[7.5rem] flex-col justify-center py-5 sm:py-8 lg:min-h-[21rem] lg:w-[46%] lg:py-10 lg:pr-8">
          {eyebrow ? <p className="mb-2 text-sm font-semibold text-slate-blue-700">{eyebrow}</p> : null}
          <h1 className="font-display text-[1.75rem] font-bold leading-[1.12] tracking-[-0.02em] text-foreground min-[375px]:text-[2rem] sm:text-[2.5rem] lg:text-[2.75rem] xl:text-[3.25rem]">
            {heading || (
              <>
                Your next address, <span className="block text-balance text-primary">with the details up front.</span>
              </>
            )}
          </h1>
          <p className="mt-3 hidden max-w-xl text-base leading-relaxed text-ink-slate sm:block lg:mt-5">{description}</p>
        </div>
      </Container>

      {/* Sits in the flow on phones and tablets; fills the right side of the stage from `lg`. */}
      <div className="relative h-44 min-[375px]:h-52 sm:h-64 lg:absolute lg:inset-y-auto lg:left-[46%] lg:right-0 lg:top-0 lg:-z-10 lg:h-[26rem]">
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-primary [clip-path:polygon(0_100%,0_52px,84px_0,100%_0,100%_100%)] lg:[clip-path:polygon(0_100%,0_216px,340px_0,100%_0,100%_100%)]"
        />
        <div className="absolute inset-0 overflow-hidden bg-surface-muted [clip-path:polygon(0_100%,0_60px,97px_0,100%_0,100%_100%)] lg:[clip-path:polygon(0_100%,0_230px,362px_0,100%_0,100%_100%)]">
          {imageUrl === DEFAULT_IMAGE ? (
            <DefaultHeroImage alt={imageAlt} />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element -- CMS images can come from any configured host
            <img src={imageUrl} alt={imageAlt} fetchPriority="high" className="size-full object-cover" />
          )}
          {videoUrl ? <HeroVideo src={videoUrl} poster={imageUrl} /> : null}
          <p className="absolute right-3 top-3 rounded bg-slate-blue-950/75 px-2 py-0.5 text-xs text-white lg:right-5 lg:top-5">
            Illustrative image, not a listing
          </p>
        </div>
      </div>

      <Container width="standard" className="relative z-10 pb-6 lg:pb-8">
        <div className="-mt-20 min-[375px]:-mt-24 sm:-mt-28 lg:-mt-2">
          <HomeSearchExperience
            initialDbStatus={initialDbStatus}
            defaultCity={defaultCity}
            availableCities={availableCities}
          />
        </div>

        <nav aria-label="Suggested searches" className="mt-5 flex min-w-0 items-center gap-3">
          <span className="shrink-0 text-sm font-medium text-muted-foreground">Suggested</span>
          <ul className="no-scrollbar -mr-4 flex min-w-0 items-center gap-2 overflow-x-auto pr-4 xl:mr-0 xl:pr-0">
            {SUGGESTED_SEARCHES.map((item) => (
              <li key={item.href} className="shrink-0">
                <Link
                  href={hrefForCity(item.href, defaultCity)}
                  prefetch={false}
                  className="p25-hit-area inline-flex h-9 items-center rounded-md border border-border bg-surface px-3 text-sm font-medium text-foreground transition-colors duration-fast hover:border-primary hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="mt-5 flex flex-col gap-x-6 gap-y-2 border-t border-border pt-4 text-sm text-muted-foreground lg:flex-row lg:flex-wrap lg:items-center">
          <Link
            href="/cities"
            className="font-medium text-slate-blue-700 underline decoration-border-strong underline-offset-4 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {locationCoverageNote || "Browse the city directory"}
          </Link>
          <span>Carpet, built-up and plot area listed separately</span>
          <span>Enquiries go to the owner, broker or builder</span>
          <Link
            href="#featured-properties"
            className="group inline-flex items-center gap-1.5 font-medium text-slate-blue-700 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring xl:ml-auto"
          >
            Jump to Featured Residences
            <ArrowRight
              className="size-4 transition-transform duration-fast group-hover:translate-x-0.5 motion-reduce:transform-none"
              aria-hidden="true"
            />
          </Link>
        </div>
      </Container>
    </section>
  );
}
