"use client";

import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Building2, PlusCircle } from "lucide-react";
import { Button } from "@/components/ui/button";

export interface SellerCTAProps {
  eyebrow?: string;
  heading?: string;
  description?: string;
  ctaLabel?: string;
  ctaHref?: string;
  publicLaunchMode?: boolean;
}

/**
 * SECTION 13: List Your Property CTA (SellerCTA / CTASection)
 * - In Public Launch Mode, links exclusively to the public listing-request workflow (`/post-property`)
 *   with transparent review messaging and no locked `/register` links.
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
    (publicLaunchMode
      ? "Property Listing Request"
      : "For Property Owners, Channel Partners & Builders");
  const resolvedHeading =
    heading ??
    (publicLaunchMode
      ? "Have a Property to List?"
      : "List your residential or commercial property on property25");
  const resolvedDescription =
    description ??
    (publicLaunchMode
      ? "Tell us about your residential, commercial, or plot property and our team will review your request before publishing."
      : "Owners, channel partners, and verified builders can list residential, commercial, PG, and plot properties with structured specifications and moderation review.");
  const resolvedCtaLabel =
    ctaLabel ??
    (publicLaunchMode ? "Submit Property Details" : "Post Property Free");

  return (
    <section
      id="post-property-cta"
      className="border-t border-border/80 bg-background py-14 sm:py-16 lg:py-20"
    >
      <div className="container">
        <div className="relative overflow-hidden rounded-2xl border border-primary/15 bg-primary p-7 text-primary-foreground shadow-elevated sm:p-10 lg:p-14">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-0 hidden w-[44%] opacity-25 lg:block"
          >
            <Image
              src="/images/hero/luxury-living-interior.jpg"
              alt=""
              fill
              sizes="520px"
              className="object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-primary via-primary/85 to-primary/20" />
          </div>

          <div className="relative grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-8">
              <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-1 text-xs font-semibold text-blue-100">
                <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{resolvedEyebrow}</span>
              </div>

              <h2 className="font-display text-2xl font-bold tracking-tight text-white sm:text-3xl lg:text-4xl">
                {resolvedHeading}
              </h2>

              <p className="max-w-2xl text-sm leading-relaxed text-slate-200/90 sm:text-base">
                {resolvedDescription}
              </p>
            </div>

            <div className="flex flex-col items-stretch gap-3 sm:flex-row lg:col-span-4 lg:flex-col lg:items-end">
              <Button
                asChild
                variant="accent"
                size="lg"
                className="h-12 w-full gap-2 rounded-xl px-6 text-sm font-semibold shadow-card sm:w-auto lg:w-64"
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
                  className="h-11 w-full border-white/25 bg-white/5 text-white hover:bg-white/15 hover:text-white sm:w-auto lg:w-64"
                >
                  <Link href="/register?accountType=OWNER">
                    <span>Create Seller Account</span>
                  </Link>
                </Button>
              ) : (
                <Link
                  href="/contact"
                  className="inline-flex items-center justify-center text-xs font-medium text-blue-200 underline-offset-4 transition-colors hover:text-white hover:underline lg:w-64"
                >
                  Questions? Contact our team
                </Link>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
