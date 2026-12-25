"use client";

import * as React from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  BadgeIndianRupee,
  Briefcase,
  Building2,
  Camera,
  CheckCircle2,
  ClipboardCheck,
  FileText,
  Home,
  KeyRound,
  Landmark,
  Layers,
  Lock,
  MapPin,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import { EditorialBreadcrumbs } from "@/components/website/editorial-primitives";
import { Button } from "@/components/ui/button";
import { LAUNCH_WAITLIST_OPEN_EVENT } from "@/lib/constants/launch-waitlist";

export interface PostPropertyHeroProps {
  eyebrow: string;
  title: string;
  subtitle: string;
  guidance?: string | null;
  bannerImageUrl?: string | null;
  bannerImageAlt?: string | null;
  isAuthenticated: boolean;
  canPost: boolean;
}

export interface Offer25PresentationProps {
  enabled: boolean;
  offerPrice: number;
  headline: string;
  ctaText: string;
}

const CATEGORY_CARDS = [
  {
    title: "Residential Homes",
    subtitle: "Apartments, Villas, Builder Floors & Independent Houses",
    fields: "BHK, carpet & super built-up area, floor level, parking & furnishing",
    image: "/images/categories/residential-apartments.jpg",
    icon: Home,
  },
  {
    title: "Commercial Spaces",
    subtitle: "Offices, Retail Shops, Showrooms & Warehouses",
    fields: "Washrooms, fit-out condition, floor plate area & lease terms",
    image: "/images/categories/commercial-offices.jpg",
    icon: Building2,
  },
  {
    title: "Plots & Land",
    subtitle: "Residential Plots, Commercial Land & Agricultural Parcels",
    fields: "Plot area in sq.ft., facing direction, road access & approval metadata",
    image: "/images/categories/land-plots.jpg",
    icon: Landmark,
  },
  {
    title: "PG & Co-living",
    subtitle: "Shared Rooms, Single Occupancy & Managed Co-living",
    fields: "Monthly tariff, deposit, furnishing & room sharing preferences",
    image: "/images/categories/pg-coliving.jpg",
    icon: Users,
  },
] as const;

const PROCESS_STEPS = [
  {
    number: "01",
    title: "Choose Purpose & Category",
    description:
      "Pick Sell, Rent/PG, or Commercial Lease and select your exact asset subtype so only relevant fields appear.",
    icon: Layers,
  },
  {
    number: "02",
    title: "Add Location, Specs & Pricing",
    description:
      "Select from 36 Indian States & UTs, enter area and INR pricing with live Cr/Lakh formatting, and save drafts anytime.",
    icon: BadgeIndianRupee,
  },
  {
    number: "03",
    title: "Upload Media & Live Preview",
    description:
      "Upload photos, floor plans, videos, or brochures, pick your cover photo, and preview how your listing card renders.",
    icon: Camera,
  },
  {
    number: "04",
    title: "Checkout, Moderation & Manage",
    description:
      "Complete applicable Owner (₹99) or Broker (₹25 × min 5) checkout, pass moderation review, and manage enquiries in your dashboard.",
    icon: ClipboardCheck,
  },
] as const;

/**
 * Light Architectural Hero for the Post Property Landing Experience.
 * Includes an explicitly labeled illustrative preview card—zero fake active metrics.
 */
export function PostPropertyHero({
  eyebrow,
  title,
  subtitle,
  guidance,
  bannerImageUrl,
  bannerImageAlt,
  isAuthenticated,
  canPost,
}: PostPropertyHeroProps) {
  const heroImage = bannerImageUrl || "/images/hero/luxury-living-interior.jpg";

  return (
    <section
      aria-label="List your property overview"
      className="border-b border-border bg-surface py-8 sm:py-10 lg:py-12"
    >
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
        <EditorialBreadcrumbs items={[{ label: "Post Property" }]} className="mb-5" />

        <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-10">
          {/* Left: Clear Value Proposition + Asymmetric Action Hierarchy */}
          <div className="space-y-4 lg:col-span-7">
            <span className="inline-flex items-center gap-2 rounded-md border border-primary/20 bg-primary-subtle px-3 py-1 text-[11px] font-bold uppercase tracking-[0.14em] text-primary">
              <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{eyebrow || "List Your Property on Property25"}</span>
            </span>

            <h1 className="font-display text-3xl font-extrabold leading-[1.12] tracking-[-0.024em] text-foreground sm:text-4xl lg:text-[40px]">
              {title || "List your residential, commercial, PG or land property"}
            </h1>

            <p className="max-w-2xl text-sm leading-relaxed text-ink-slate sm:text-base">
              {subtitle ||
                "Publish structured property listings with accurate INR pricing, category-specific specifications, verified media uploads, and privacy-protected owner or broker enquiry controls."}
            </p>

            {/* Primary & Secondary CTAs (only for visitors not yet inside the wizard) */}
            {!isAuthenticated ? (
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Button asChild variant="primary" size="lg" className="gap-2 px-6 shadow-subtle">
                  <a href="#choose-listing-role">
                    <span>Start Listing</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </a>
                </Button>
                <Button asChild variant="outline" size="lg" className="gap-2">
                  <Link href="/login?redirectTo=%2Fpost-property">
                    <KeyRound className="h-4 w-4" aria-hidden="true" />
                    <span>Sign In to Your Account</span>
                  </Link>
                </Button>
              </div>
            ) : !canPost ? (
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Button asChild variant="primary" size="lg" className="gap-2">
                  <Link href="/broker/onboarding">
                    <span>Complete Broker Onboarding</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </Button>
                <Button asChild variant="outline" size="lg">
                  <Link href="/dashboard">Back to Workspace</Link>
                </Button>
              </div>
            ) : null}

            {/* Honest Marketplace Assurance Row */}
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-border/80 pt-3.5 text-xs font-medium text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                <span>Moderation reviewed before going live</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Lock className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
                <span>Street address stays private</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <FileText className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
                <span>Draft saving included</span>
              </span>
            </div>

            {guidance ? (
              <p className="border-l-2 border-primary/40 pl-3 text-xs leading-relaxed text-ink-slate">
                {guidance}
              </p>
            ) : null}
          </div>

          {/* Right: Architectural Visual Framed as an Explicitly Labeled Illustrative Listing Preview */}
          <div className="lg:col-span-5">
            <div className="overflow-hidden rounded-2xl border border-border bg-surface shadow-card">
              <div className="relative aspect-[16/10] w-full bg-surface-muted">
                <Image
                  src={heroImage}
                  alt={bannerImageAlt || "Architectural residential property showcase for Property25 listings"}
                  fill
                  priority
                  sizes="(max-width: 1024px) 100vw, 42vw"
                  className="object-cover"
                />
                <div className="absolute inset-x-3 top-3 flex items-center justify-between gap-2">
                  <span className="rounded-md bg-foreground/85 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.08em] text-white backdrop-blur-sm">
                    Illustrative Preview
                    <span className="hidden sm:inline"> · Sample Layout</span>
                  </span>
                  <span className="shrink-0 rounded-md bg-primary px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.08em] text-white">
                    Sell · Residential
                  </span>
                </div>
              </div>

              <div className="space-y-2.5 bg-surface p-4 sm:p-5">
                <div className="flex items-baseline justify-between gap-3">
                  <p className="font-display text-lg font-extrabold tracking-tight text-foreground tabular-nums">
                    ₹1.85 Cr
                  </p>
                  <span className="text-[11px] font-medium text-muted-foreground">
                    Format preview · INR
                  </span>
                </div>
                <p className="font-display text-sm font-bold text-foreground">
                  3 BHK Apartment · Structured Card Layout
                </p>
                <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-blue-700" aria-hidden="true" />
                  <span>Locality, City · Exact address hidden publicly</span>
                </p>
                <div className="flex flex-wrap items-center gap-2 border-t border-border/70 pt-2.5 text-[11px] font-medium text-ink-slate">
                  <span className="rounded-md bg-warm px-2 py-0.5">3 BHK</span>
                  <span className="rounded-md bg-warm px-2 py-0.5">1,650 sq.ft. Carpet</span>
                  <span className="rounded-md bg-warm px-2 py-0.5">Ready to Move</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/**
 * Owner & Broker Role Entry Cards with 100% Transparent Existing Pricing.
 * Strictly preserves actual backend pricing rules:
 * - Self Owner: ₹99 / 30 days (₹149 renewal, 1 active/pending property at a time)
 * - Real Estate Broker / Agency: ₹25 / listing (minimum 5 listings = ₹125, ₹49 renewal)
 */
export function ListingRoleSelection() {
  return (
    <section
      id="choose-listing-role"
      aria-labelledby="listing-role-heading"
      className="scroll-mt-24 py-10 sm:py-12"
    >
      <div className="mx-auto max-w-[1280px] space-y-6 px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div className="space-y-1.5">
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-primary">
              Choose How You List
            </p>
            <h2
              id="listing-role-heading"
              className="font-display text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl"
            >
              Transparent listing plans for Owners &amp; Brokers
            </h2>
          </div>
          <p className="max-w-md text-xs leading-relaxed text-muted-foreground sm:text-right sm:text-sm">
            Create an authenticated seller account to access the 9-step wizard, draft saving, and real-time preview.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Property Owner Card */}
          <div className="flex flex-col justify-between overflow-hidden rounded-2xl border border-border bg-surface shadow-card">
            <div>
              <div className="h-1.5 w-full bg-primary" aria-hidden="true" />
              <div className="space-y-5 p-6 sm:p-7">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary-subtle text-primary">
                      <Home className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-primary">
                        Self Property Owner
                      </p>
                      <h3 className="font-display text-xl font-bold text-foreground">
                        List Your Own Property
                      </h3>
                    </div>
                  </div>
                </div>

                {/* Transparent Owner Pricing */}
                <div className="rounded-xl border border-border bg-warm/70 px-4 py-3.5">
                  <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                    <span className="font-display text-3xl font-extrabold tracking-tight text-primary tabular-nums">
                      ₹99
                    </span>
                    <span className="text-sm font-semibold text-foreground">
                      per 30-day listing
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-ink-slate">
                    ₹149 for 30-day renewal · 1 active or pending property at a time · Paid at checkout on submission
                  </p>
                </div>

                <ul className="space-y-2.5 text-sm text-ink-slate">
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                    <span>Guided 9-step wizard for flats, houses, villas, PG, plots, or commercial assets</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                    <span>Upload property photos, floor plans, videos &amp; choose your cover image</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                    <span>Private street/unit address and controlled enquiry routing via your dashboard</span>
                  </li>
                </ul>
              </div>
            </div>

            <div className="space-y-3 border-t border-border/80 bg-surface-muted/30 px-6 py-4 sm:px-7">
              <Button asChild variant="primary" size="lg" fullWidth className="gap-2">
                <Link href="/register?accountType=OWNER&redirectTo=%2Fpost-property">
                  <span>Continue as Property Owner</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </Button>
              <p className="text-center text-xs text-muted-foreground">
                Already registered as an Owner?{" "}
                <Link
                  href="/login?redirectTo=%2Fpost-property"
                  className="font-semibold text-primary underline-offset-4 hover:underline"
                >
                  Sign in to post
                </Link>
              </p>
            </div>
          </div>

          {/* Broker / Agency Card */}
          <div className="flex flex-col justify-between overflow-hidden rounded-2xl border border-border bg-surface shadow-card">
            <div>
              <div className="h-1.5 w-full bg-slate-blue-700" aria-hidden="true" />
              <div className="space-y-5 p-6 sm:p-7">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-secondary-subtle text-slate-blue-700">
                      <Briefcase className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-slate-blue-700">
                        Broker &amp; Agency Partner
                      </p>
                      <h3 className="font-display text-xl font-bold text-foreground">
                        List Client Inventory
                      </h3>
                    </div>
                  </div>
                </div>

                {/* Transparent Broker Pricing */}
                <div className="rounded-xl border border-border bg-warm/70 px-4 py-3.5">
                  <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                    <span className="font-display text-3xl font-extrabold tracking-tight text-foreground tabular-nums">
                      ₹25
                    </span>
                    <span className="text-sm font-semibold text-foreground">
                      per listing · minimum 5 listings
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-ink-slate">
                    ₹125 minimum 30-day checkout batch · ₹49 per 30-day renewal · Multi-listing workspace
                  </p>
                </div>

                <ul className="space-y-2.5 text-sm text-ink-slate">
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-slate-blue-700" aria-hidden="true" />
                    <span>Build multiple property drafts and submit together via batch checkout</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-slate-blue-700" aria-hidden="true" />
                    <span>Agency organization support, optional agent assignment &amp; verification docs</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-slate-blue-700" aria-hidden="true" />
                    <span>Dedicated Broker dashboard to manage listings, renewals &amp; incoming enquiries</span>
                  </li>
                </ul>
              </div>
            </div>

            <div className="space-y-3 border-t border-border/80 bg-surface-muted/30 px-6 py-4 sm:px-7">
              <Button asChild variant="secondary" size="lg" fullWidth className="gap-2">
                <Link href="/register?accountType=BROKER&redirectTo=%2Fpost-property">
                  <span>Continue as Broker / Agency</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </Button>
              <p className="text-center text-xs text-muted-foreground">
                Already a Broker?{" "}
                <Link
                  href="/login?redirectTo=%2Fpost-property"
                  className="font-semibold text-slate-blue-700 underline-offset-4 hover:text-primary hover:underline"
                >
                  Sign in to your broker account
                </Link>
              </p>
            </div>
          </div>
        </div>

        {/* Honest Checkout Timing Notice */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface px-4 py-3 text-xs text-muted-foreground">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
            <span>
              <strong className="font-semibold text-foreground">No upfront charge while drafting:</strong>{" "}
              Prepare specifications, upload photographs, and preview your listing before proceeding to checkout.
            </span>
          </div>
          <Link
            href="/for-brokers"
            className="font-semibold text-slate-blue-700 underline-offset-4 hover:text-primary hover:underline"
          >
            Learn about broker tools →
          </Link>
        </div>
      </div>
    </section>
  );
}

/**
 * Supported Property Categories Preview Strip
 */
export function SupportedPropertyCategoriesStrip() {
  return (
    <section
      aria-labelledby="supported-categories-heading"
      className="border-y border-border bg-surface py-10 sm:py-12"
    >
      <div className="mx-auto max-w-[1280px] space-y-6 px-4 sm:px-6 lg:px-8">
        <div className="space-y-1.5">
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-slate-blue-700">
            Category-Adapted Forms
          </p>
          <h2
            id="supported-categories-heading"
            className="font-display text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl"
          >
            Every property category gets its own tailored fields
          </h2>
          <p className="max-w-2xl text-sm text-muted-foreground">
            Our taxonomy engine adapts dimensions, layout specifications, and area units automatically—so commercial offices and plots never show irrelevant bedroom fields.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {CATEGORY_CARDS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="flex flex-col overflow-hidden rounded-xl border border-border bg-surface shadow-subtle"
              >
                <div className="relative aspect-[16/10] w-full bg-surface-muted">
                  <Image
                    src={item.image}
                    alt={item.title}
                    fill
                    loading="eager"
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                    className="object-cover"
                  />
                </div>
                <div className="flex flex-1 flex-col justify-between space-y-2.5 p-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <Icon className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                      <h3 className="font-display text-base font-bold text-foreground">
                        {item.title}
                      </h3>
                    </div>
                    <p className="text-xs font-medium text-ink-slate">{item.subtitle}</p>
                  </div>
                  <p className="border-t border-border/70 pt-2 text-[11px] leading-relaxed text-muted-foreground">
                    {item.fields}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/**
 * 4-Step Listing Workflow Explainer
 */
export function ListingProcessSteps() {
  return (
    <section
      aria-labelledby="how-listing-works-heading"
      className="py-10 sm:py-12"
    >
      <div className="mx-auto max-w-[1280px] space-y-6 px-4 sm:px-6 lg:px-8">
        <div className="space-y-1.5">
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-primary">
            How Listing Works
          </p>
          <h2
            id="how-listing-works-heading"
            className="font-display text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl"
          >
            From draft to moderated live listing in four clear stages
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {PROCESS_STEPS.map((step) => {
            const Icon = step.icon;
            return (
              <div
                key={step.number}
                className="flex flex-col justify-between rounded-xl border border-border bg-surface p-5 shadow-subtle"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-display text-xs font-extrabold tracking-[0.14em] text-primary tabular-nums">
                      STEP {step.number}
                    </span>
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-warm text-slate-blue-700">
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </div>
                  </div>
                  <h3 className="font-display text-base font-bold text-foreground">
                    {step.title}
                  </h3>
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    {step.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/**
 * Existing ₹25 Early-Access Offer Presentation.
 * Reuses the real LaunchWaitlistGate modal via LAUNCH_WAITLIST_OPEN_EVENT—
 * zero fake countdowns, zero guaranteed lead promises, explicit unchecked consent,
 * and zero payment collected during registration.
 */
export function Offer25Presentation({
  enabled,
  offerPrice,
  headline,
  ctaText,
}: Offer25PresentationProps) {
  if (!enabled) return null;

  const formattedPrice = offerPrice.toLocaleString("en-IN");

  function openOfferModal() {
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent(LAUNCH_WAITLIST_OPEN_EVENT));
    }
  }

  return (
    <section
      id="early-access-25-offer"
      aria-labelledby="offer-25-heading"
      className="py-2 sm:py-4"
    >
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
        <div className="overflow-hidden rounded-2xl border border-primary/20 bg-primary text-primary-foreground shadow-elevated">
          <div className="grid grid-cols-1 items-center gap-6 p-6 sm:p-8 lg:grid-cols-12 lg:gap-10 lg:p-10">
            <div className="space-y-3.5 lg:col-span-7">
              <span className="inline-flex items-center gap-1.5 rounded-md border border-white/20 bg-white/10 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.14em] text-white">
                <Sparkles className="h-3.5 w-3.5 text-warm" aria-hidden="true" />
                <span>Early-Access Onboarding Offer</span>
              </span>
              <h2
                id="offer-25-heading"
                className="font-display text-2xl font-extrabold leading-tight tracking-tight text-white sm:text-3xl"
              >
                {headline}
              </h2>
              <p className="max-w-xl text-sm leading-relaxed text-white/85">
                Register your interest for the ₹{formattedPrice} Property25 early-access onboarding offer. Suitable for property owners, brokers, and agencies planning residential, commercial, or plotted listings.
              </p>
              <ul className="space-y-1.5 text-xs text-white/90 sm:text-sm">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-warm" aria-hidden="true" />
                  <span>No payment is collected during interest registration</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-warm" aria-hidden="true" />
                  <span>Explicit opt-in consent required before phone or WhatsApp contact</span>
                </li>
              </ul>
            </div>

            <div className="lg:col-span-5">
              <div className="rounded-2xl border border-border/80 bg-warm p-5 text-foreground shadow-card sm:p-6">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-slate-blue-700">
                    ₹{formattedPrice} Offer Registration
                  </span>
                  <span className="rounded-md border border-border bg-surface px-2 py-0.5 text-[10px] font-semibold text-slate-blue-700">
                    No Payment Today
                  </span>
                </div>
                <div className="mt-3 flex flex-wrap items-baseline gap-2">
                  <span className="font-display text-5xl font-extrabold leading-none tracking-tight text-primary tabular-nums">
                    ₹{formattedPrice}
                  </span>
                  <span className="text-sm font-semibold text-foreground">
                    early-access interest
                  </span>
                </div>
                <p className="mt-3 text-xs leading-relaxed text-ink-slate">
                  Share your name, mobile number, and planned property count. Our onboarding team contacts you with verified offer terms.
                </p>
                <Button
                  type="button"
                  variant="primary"
                  size="lg"
                  fullWidth
                  onClick={openOfferModal}
                  className="mt-4 min-h-12 gap-2 shadow-subtle"
                >
                  <span>{ctaText || `Unlock ₹${formattedPrice} Offer`}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Button>
                <p className="mt-2.5 text-center text-[11px] text-muted-foreground">
                  Interest registration only · Standard Owner (₹99) &amp; Broker (₹25 × min 5) plans apply on live checkout.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
