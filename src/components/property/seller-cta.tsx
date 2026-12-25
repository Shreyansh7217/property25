"use client";

import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Building2, CheckCircle2, PlusCircle } from "lucide-react";
import { Container } from "@/components/layout/primitives";
import { Button } from "@/components/ui/button";

export interface SellerCTAProps {
  eyebrow?: string;
  heading?: string;
  description?: string;
  ctaLabel?: string;
  ctaHref?: string;
  publicLaunchMode?: boolean;
}

const OWNER_WORKFLOW_POINTS = [
  "Publish structured carpet area, floor, facing, and INR price details",
  "Receive direct enquiries from property seekers through your account",
  "Every listing request goes through moderation review before publishing",
] as const;

/**
 * Owner Conversion Section (Phase 09 — exported as SellerCTA & OwnerConversionSection)
 * - Clean architectural split on Ivory Creme surface with crisp photography and
 *   high-contrast Burgundy Prime CTA (eliminates legacy burgundy-on-burgundy button collision).
 * - Never promises guaranteed buyers/tenants or unverified free-forever pricing claims.
 */
export function SellerCTA({
  eyebrow,
  heading,
  description,
  ctaLabel,
  ctaHref = "/post-property",
  publicLaunchMode = false,
}: SellerCTAProps = {}) {
  const resolvedEyebrow =
    eyebrow ??
    (publicLaunchMode ? "Property Listing Request" : "For Property Owners");
  const resolvedHeading =
    heading ??
    (publicLaunchMode
      ? "Have a Property to List?"
      : "List your residential or commercial property on property25");
  const resolvedDescription =
    description ??
    (publicLaunchMode
      ? "Share details of your residential, commercial, or plotted property and our team will review your listing request before publishing."
      : "Connect your apartment, independent home, villa, commercial space, or plot with active homebuyers and tenants using clear specifications.");
  const resolvedCtaLabel =
    ctaLabel ??
    (publicLaunchMode ? "Submit Property Details" : "Post Your Property");

  return (
    <section
      id="post-property-cta"
      className="lsf-section-white scroll-mt-20"
    >
      <Container width="standard">
        <div className="overflow-hidden rounded-2xl border border-border bg-warm/75 shadow-architectural">
          <div className="grid grid-cols-1 lg:grid-cols-12">
            {/* Left: Owner Conversion Copy & Actions */}
            <div className="flex flex-col justify-between gap-6 p-6 sm:p-9 lg:col-span-7 lg:p-11">
              <div className="space-y-4">
                <span className="inline-flex w-fit items-center gap-2 rounded-md border border-border/80 bg-surface px-3 py-1 text-xs font-bold uppercase tracking-[0.12em] text-slate-blue-700 shadow-subtle">
                  <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{resolvedEyebrow}</span>
                </span>

                <h2 className="font-display text-2xl font-extrabold leading-[1.18] tracking-[-0.022em] text-foreground sm:text-3xl lg:text-[34px]">
                  {resolvedHeading}
                </h2>

                <p className="max-w-2xl text-sm leading-relaxed text-ink-slate sm:text-base">
                  {resolvedDescription}
                </p>

                <ul className="space-y-2.5 pt-1 text-sm text-foreground">
                  {OWNER_WORKFLOW_POINTS.map((point) => (
                    <li key={point} className="flex items-start gap-2.5">
                      <CheckCircle2
                        className="mt-0.5 h-4 w-4 shrink-0 text-slate-blue-700"
                        aria-hidden="true"
                      />
                      <span className="leading-snug">{point}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="flex flex-col items-stretch gap-3 pt-2 sm:flex-row sm:items-center">
                <Button
                  asChild
                  variant="primary"
                  size="lg"
                  className="h-12 gap-2 px-6 text-sm font-semibold shadow-subtle"
                >
                  <Link href={ctaHref}>
                    {publicLaunchMode ? (
                      <>
                        <span>{resolvedCtaLabel}</span>
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </>
                    ) : (
                      <>
                        <PlusCircle className="h-4 w-4" aria-hidden="true" />
                        <span>{resolvedCtaLabel}</span>
                      </>
                    )}
                  </Link>
                </Button>

                {!publicLaunchMode ? (
                  <Button
                    asChild
                    variant="outline"
                    size="lg"
                    className="h-12 border-border-strong bg-surface px-5 text-sm font-semibold text-foreground hover:bg-surface-muted"
                  >
                    <Link href="/register?accountType=OWNER">
                      <span>Create Seller Account</span>
                    </Link>
                  </Button>
                ) : (
                  <Link
                    href="/contact"
                    className="inline-flex h-11 items-center justify-center px-3 text-xs font-semibold text-slate-blue-700 underline-offset-4 transition-colors hover:text-primary hover:underline"
                  >
                    Questions? Contact our team
                  </Link>
                )}
              </div>
            </div>

            {/* Right: Architectural Residential Photography */}
            <div className="relative min-h-[240px] border-t border-border/80 bg-surface-muted lg:col-span-5 lg:min-h-[360px] lg:border-l lg:border-t-0">
              <Image
                src="/images/hero/luxury-living-interior.jpg"
                alt="Sunlit residential interior ready for listing on Property25"
                fill
                loading="lazy"
                sizes="(max-width: 1024px) 100vw, 42vw"
                className="object-cover"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-foreground/80 via-foreground/30 to-transparent"
              />
              <div className="absolute bottom-4 left-4 right-4 flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-white">
                <span>Residential · Commercial · Plots · Rentals</span>
                <span className="rounded-md bg-surface/95 px-2.5 py-1 text-[11px] font-semibold text-foreground shadow-subtle">
                  Moderation Reviewed
                </span>
              </div>
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}

export const OwnerConversionSection = SellerCTA;
