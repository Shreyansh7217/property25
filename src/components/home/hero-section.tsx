"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Compass, MapPin } from "lucide-react";
import { HomeSearchExperience } from "@/components/home/home-search-experience";
import { Container } from "@/components/layout/primitives";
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
 * - Deep Slate overlay keeps foreground text legible over the image or video.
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
      className="relative isolate overflow-hidden bg-inverse"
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

        <div className="absolute inset-0 bg-overlay/75" />
      </div>

      <Container width="wide" className="relative flex min-h-[420px] flex-col justify-center py-8 sm:min-h-[480px] sm:py-12 lg:min-h-[540px] lg:py-14">
        <div className="mx-auto w-full max-w-5xl space-y-6 sm:space-y-8">
          <div className="mx-auto max-w-3xl space-y-3.5 text-center sm:space-y-4">
            <p className="inline-flex max-w-full rounded-md border border-inverse-foreground/25 bg-inverse/75 px-3.5 py-1 text-xs font-semibold text-inverse-foreground">
              {eyebrow}
            </p>
            <h1 className="lsf-hero-display text-inverse-foreground">{heading}</h1>
            <p className="mx-auto max-w-2xl text-base leading-relaxed text-inverse-foreground">
              {description}
            </p>
          </div>

          <HomeSearchExperience
            initialDbStatus={initialDbStatus}
            defaultCity={defaultCity}
            availableCities={availableCities}
          />

          <div className="flex justify-center pt-1">
            <div className="p25-inverse inline-flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 rounded-lg border border-inverse-foreground/20 bg-inverse/80 px-4 py-2 text-xs text-inverse-foreground sm:px-5">
              <Link href="/cities" className="inline-flex min-h-7 items-center gap-1.5 font-medium underline-offset-4 hover:underline">
                <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{locationCoverageNote || "Explore All Indian Cities & Towns"}</span>
                <ArrowUpRight className="h-3 w-3 shrink-0 opacity-80" aria-hidden="true" />
              </Link>
              <Link href="#featured-properties" className="inline-flex min-h-7 items-center gap-1.5 font-medium underline-offset-4 hover:underline">
                <Compass className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Jump to Featured Residences</span>
                <ArrowUpRight className="h-3 w-3 shrink-0 opacity-80" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}
