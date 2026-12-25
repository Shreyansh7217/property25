"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Compass, MapPin } from "lucide-react";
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
  /** Optional authentic platform coverage summary (never fabricated) */
  locationCoverageNote?: string | null;
}

const DISCOVERY_SHORTCUTS = [
  { label: "Apartments & Flats", href: "/search?intent=buy&propertyType=APARTMENT" },
  { label: "Independent Villas", href: "/search?intent=buy&propertyType=VILLA" },
  { label: "Residential Plots", href: "/search?intent=plots&propertyType=RESIDENTIAL_PLOT" },
  { label: "Commercial Offices", href: "/search?intent=commercial&propertyType=COMMERCIAL_OFFICE" },
  { label: "Ready-to-Move", href: "/search?intent=buy&status=READY_TO_MOVE" },
  { label: "New Projects", href: "/projects" },
] as const;

/**
 * Property25 Signature Production Homepage Hero (Phase 07 — Concept D)
 * - Warm Ivory Creme editorial stage paired with crisp un-darkened Indian residential
 *   courtyard photography (`marketplace-hero.jpg`), breaking free of generic
 *   dark-overlay photo templates.
 * - Elevated Search Omnibox straddles the Ivory-to-White marketplace transition cleanly,
 *   keeping the primary search action immediately above the fold on desktop and mobile.
 * - Fully synced with Homepage CMS (`HERO` section) and global header city state.
 */
export function HeroSection({
  heroCopy,
  initialDbStatus,
  defaultCity,
  availableCities,
  locationCoverageNote,
}: HeroSectionProps) {
  const [videoFailed, setVideoFailed] = React.useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = React.useState(false);

  React.useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setPrefersReducedMotion(mq.matches);
    const handler = (event: MediaQueryListEvent) =>
      setPrefersReducedMotion(event.matches);
    mq.addEventListener?.("change", handler);
    return () => mq.removeEventListener?.("change", handler);
  }, []);

  const customHeading = heroCopy?.heading?.trim();
  const eyebrow =
    heroCopy?.eyebrow?.trim() || "India's Property Marketplace";
  const description =
    heroCopy?.description?.trim() ||
    "Explore residential homes, rentals, commercial spaces, plots, and new developments across India — structured with clear specifications and direct search.";
  const imageUrl = heroCopy?.imageUrl?.trim() || "/images/marketplace-hero.jpg";
  const imageAlt =
    heroCopy?.imageAlt?.trim() ||
    "Sunlit contemporary Indian residential apartment courtyard with sandstone masonry and landscaped greenery";
  const videoUrl = heroCopy?.videoUrl?.trim() || null;
  const isExternalOrApiImage = !imageUrl.startsWith("/images/");
  const shouldPlayVideo = Boolean(videoUrl && !videoFailed && !prefersReducedMotion);

  return (
    <section
      aria-label="Property discovery hero"
      className="relative isolate overflow-visible border-b border-border/70 bg-warm lg:border-b-0 lg:bg-background"
    >
      {/* Warm Ivory Creme Upper Architectural Stage (Desktop straddle only — never cuts text on mobile/tablet) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 hidden h-[404px] border-b border-border/70 bg-warm lg:block"
      />

      <Container width="standard" className="relative pb-5 pt-4 sm:pb-7 sm:pt-6 lg:pb-8 lg:pt-8">
        {/* Top Asymmetrical Editorial + Architectural Photography Stage */}
        <div className="grid grid-cols-1 items-center gap-3.5 sm:gap-5 lg:grid-cols-[1.04fr_0.96fr] lg:gap-10">
          {/* Editorial Copy Column */}
          <div className="order-2 min-w-0 space-y-2.5 sm:space-y-3.5 lg:order-1 lg:pb-12">
            <p className="inline-flex items-center gap-2.5 text-[11px] font-bold uppercase tracking-[0.13em] text-slate-blue-700 sm:text-xs">
              <span
                aria-hidden="true"
                className="h-[2.5px] w-6 rounded-full bg-primary"
              />
              <span>{eyebrow}</span>
            </p>

            <h1 className="font-display text-[26px] font-extrabold leading-[1.09] tracking-[-0.03em] text-foreground min-[375px]:text-[30px] sm:text-[38px] lg:text-[46px] xl:text-[50px]">
              {customHeading ? (
                customHeading
              ) : (
                <>
                  Find the right property for your{" "}
                  <span className="text-primary">next move.</span>
                </>
              )}
            </h1>

            <p className="line-clamp-2 max-w-xl text-[13.5px] leading-relaxed text-muted-foreground min-[375px]:line-clamp-none min-[375px]:text-sm sm:text-[15.5px]">
              {description}
            </p>

            {/* Authentic Pan-India Coverage Pill (Real Database Coverage Only) */}
            <div className="flex flex-wrap items-center gap-3 pt-0.5 sm:pt-1">
              <Link
                href="/cities"
                className="group inline-flex min-h-9 max-w-full items-center gap-1.5 rounded-lg border border-border bg-surface px-2.5 py-1.5 text-[11px] font-semibold leading-tight text-slate-blue-700 shadow-subtle transition-colors duration-fast hover:border-border-strong hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:gap-2 sm:px-3 sm:text-xs"
              >
                <MapPin className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
                <span className="min-w-0">{locationCoverageNote || "Explore All Indian Cities & Towns"}</span>
                <ArrowUpRight
                  className="h-3.5 w-3.5 shrink-0 transition-transform duration-fast group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </Link>
            </div>
          </div>

          {/* Crisp Un-Darkened Architectural Photography Showcase */}
          <div className="order-1 lg:order-2">
            <div className="relative h-[126px] w-full overflow-hidden rounded-2xl border border-border bg-surface shadow-card min-[375px]:h-[152px] sm:h-[224px] lg:h-[304px]">
              {isExternalOrApiImage ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={imageUrl}
                  alt={imageAlt}
                  className="h-full w-full object-cover object-[center_44%]"
                  fetchPriority="high"
                />
              ) : (
                <Image
                  src={imageUrl}
                  alt={imageAlt}
                  fill
                  priority
                  sizes="(max-width: 1023px) 100vw, 48vw"
                  className="object-cover object-[center_44%]"
                />
              )}

              {shouldPlayVideo && videoUrl ? (
                <video
                  autoPlay
                  muted
                  loop
                  playsInline
                  preload="metadata"
                  poster={imageUrl}
                  onError={() => setVideoFailed(true)}
                  className="hidden h-full w-full object-cover object-[center_44%] md:block"
                >
                  <source src={videoUrl} />
                </video>
              ) : null}
            </div>
          </div>
        </div>

        {/* Elevated Signature Search Omnibox (straddles the Ivory-to-White boundary cleanly) */}
        <div className="relative z-20 mt-4 sm:mt-5 lg:-mt-9">
          <HomeSearchExperience
            initialDbStatus={initialDbStatus}
            defaultCity={defaultCity}
            availableCities={availableCities}
          />
        </div>

        {/* Supporting Neutral Discovery Shortcuts & Quick Jump */}
        <div className="mt-4 flex flex-col gap-3 sm:mt-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative min-w-0 flex-1">
            <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-0.5 pr-8 lg:pr-0">
              <span className="shrink-0 text-[11px] font-bold uppercase tracking-[0.11em] text-slate-blue-700">
                Explore
              </span>
              {DISCOVERY_SHORTCUTS.map((shortcut) => (
                <Link
                  key={shortcut.href}
                  href={hrefForCity(shortcut.href, defaultCity)}
                  prefetch={false}
                  className="inline-flex h-8 shrink-0 items-center rounded-full border border-border bg-surface px-3 text-xs font-semibold text-foreground transition-colors duration-fast hover:border-border-strong hover:bg-warm hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {shortcut.label}
                </Link>
              ))}
            </div>
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 right-0 w-10 bg-gradient-to-l from-warm via-warm/85 to-transparent lg:hidden"
            />
          </div>

          <Link
            href="#featured-properties"
            className="group inline-flex shrink-0 items-center gap-1.5 text-xs font-semibold text-slate-blue-700 underline-offset-4 transition-colors hover:text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Compass className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Jump to Featured Residences</span>
            <ArrowRight
              className="h-3.5 w-3.5 shrink-0 transition-transform duration-fast group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </Link>
        </div>
      </Container>
    </section>
  );
}
