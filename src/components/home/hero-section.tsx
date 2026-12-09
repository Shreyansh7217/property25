"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Compass, MapPin } from "lucide-react";
import { HomeSearchExperience } from "@/components/home/home-search-experience";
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

/**
 * Ultra-Premium Cinematic Architectural Hero (UI-10)
 * - Full-width editorial architectural photography with optional muted hero video
 *   (honors prefers-reduced-motion, playsInline, instant poster fallback, and failed-load fallback).
 * - Refined deep-navy scrim calibrated for WCAG AAA typography contrast without drowning out natural light.
 * - Integrates HomeSearchExperience (desktop elevated floating search + dedicated mobile Search Sheet).
 * - Fully synced with Homepage CMS (`HERO` section).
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

  const eyebrow =
    heroCopy?.eyebrow?.trim() || "India's Architectural Property Marketplace";
  const heading =
    heroCopy?.heading?.trim() || "Find a Space That Feels Right.";
  const description =
    heroCopy?.description?.trim() ||
    "Explore verified homes, commercial spaces, plots, and new developments across India — all in one calm, structured place.";
  const imageUrl = heroCopy?.imageUrl?.trim() || "/images/marketplace-hero.jpg";
  const imageAlt =
    heroCopy?.imageAlt?.trim() ||
    "Contemporary residential architecture and landscaped courtyard in natural daylight";
  const videoUrl = heroCopy?.videoUrl?.trim() || null;
  const isExternalOrApiImage = !imageUrl.startsWith("/images/");
  const shouldPlayVideo = Boolean(videoUrl && !videoFailed && !prefersReducedMotion);

  return (
    <section
      aria-label="Property discovery hero"
      className="relative isolate overflow-hidden bg-primary"
    >
      {/* Full-Bleed Architectural Media Layer (Image Priority + Optional Muted Video) */}
      <div aria-hidden="true" className="absolute inset-0 -z-10">
        {isExternalOrApiImage ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={imageUrl}
            alt={imageAlt}
            className="h-full w-full object-cover object-center"
            fetchPriority="high"
          />
        ) : (
          <Image
            src={imageUrl}
            alt={imageAlt}
            fill
            priority
            sizes="100vw"
            className="object-cover object-center"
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
            className="hidden h-full w-full object-cover object-center md:block"
          >
            <source src={videoUrl} />
          </video>
        ) : null}

        {/* Valid Tailwind v3 multi-stop Pitch Noir + Velvet Merlot scrim — guaranteed WCAG AAA legibility */}
        <div className="absolute inset-0 bg-[#110D10]/35" />
        <div className="absolute inset-0 bg-gradient-to-br from-[#110D10]/92 via-[#3B121D]/76 to-[#6B1D2F]/86" />
      </div>

      {/* Architectural Foreground Composition */}
        <div className="container relative flex min-h-[420px] flex-col justify-center py-9 sm:min-h-[480px] sm:py-12 lg:min-h-[540px] lg:py-14">
          <div className="mx-auto w-full max-w-5xl space-y-6 sm:space-y-8">
            {/* Editorial Headline & Subcopy */}
            <div className="mx-auto max-w-3xl space-y-3.5 text-center sm:space-y-4">
                <div className="inline-flex max-w-full items-center gap-2 rounded-full border border-[#D4AF37]/35 bg-[#110D10]/65 px-3.5 py-1 text-[10px] font-bold uppercase tracking-[0.16em] text-[#E6CC80] shadow-subtle backdrop-blur-md sm:text-[11px]">
                  <span
                    className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#D4AF37]"
                    aria-hidden="true"
                  />
                  <span className="truncate">{eyebrow}</span>
                </div>

                  <h1 className="lsf-hero-display text-[#FAF6F0] drop-shadow-[0_2px_16px_rgba(0,0,0,0.42)]">
                    {heading}
                  </h1>

                    <p className="mx-auto max-w-2xl text-sm leading-relaxed text-[#FAF6F0]/85 drop-shadow-[0_1px_8px_rgba(0,0,0,0.35)] sm:text-base lg:text-[17px]">
                      {description}
                    </p>
                  </div>

                  {/* Primary Search Experience (Mobile Compact Sheet + Desktop Elevated Widget) */}
                  <HomeSearchExperience
                    initialDbStatus={initialDbStatus}
                    defaultCity={defaultCity}
                    availableCities={availableCities}
                  />

                  {/* Understated Editorial Quick Paths & Real Coverage Context */}
                  <div className="flex justify-center pt-1">
                      <div className="inline-flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 rounded-2xl border border-[#FAF6F0]/15 bg-[#110D10]/65 px-4 py-2 text-xs text-[#FAF6F0]/90 shadow-subtle backdrop-blur-md sm:rounded-full sm:px-5">
                        <Link
                          href="/cities"
                          className="inline-flex items-center gap-1.5 font-medium transition-colors duration-fast hover:text-[#E6CC80]"
                        >
                          <MapPin className="h-3.5 w-3.5 shrink-0 text-[#D4AF37]" aria-hidden="true" />
                          <span>{locationCoverageNote || "Explore All Indian Cities & Towns"}</span>
                          <ArrowUpRight className="h-3 w-3 shrink-0 opacity-80" aria-hidden="true" />
                        </Link>
                          <span aria-hidden="true" className="hidden text-[#FAF6F0]/25 sm:inline">
                            |
                          </span>
                          <Link
                            href="#featured-properties"
                            className="inline-flex items-center gap-1.5 font-medium transition-colors duration-fast hover:text-[#E6CC80]"
                          >
                            <Compass className="h-3.5 w-3.5 shrink-0 text-[#D4AF37]" aria-hidden="true" />
                            <span>Jump to Featured Residences</span>
                            <ArrowUpRight className="h-3 w-3 shrink-0 opacity-80" aria-hidden="true" />
                          </Link>
                      </div>
                    </div>
                  </div>
              </div>
            </section>
            );
}
