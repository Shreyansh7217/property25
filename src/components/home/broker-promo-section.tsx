"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, Briefcase, CheckCircle2, Sparkles } from "lucide-react";
import { Container } from "@/components/layout/primitives";
import { Button } from "@/components/ui/button";
import { LAUNCH_WAITLIST_OPEN_EVENT } from "@/lib/constants/launch-waitlist";

export interface BrokerPromotionalSectionProps {
  offerEnabled: boolean;
  offerPrice: number;
  offerCtaText: string;
  publicLaunchMode?: boolean;
}

const VERIFIED_BROKER_CAPABILITIES = [
  "Dedicated broker account onboarding and property portfolio management",
  "Direct buyer and tenant enquiries delivered straight to your account",
  "Structured listing visibility across cities, localities, and asset categories",
] as const;

/**
 * Broker Acquisition & ₹25 Promotional Offer Section (Phase 09)
 * - Uses Burgundy Prime as a confident branded surface paired with a high-contrast
 *   Ivory Creme ₹25 interest registration card (zero Burgundy-on-Burgundy buttons).
 * - Strictly honest offer scope: interest registration only, no payment collected today,
 *   no fabricated lead counts, no countdown timers, and no guaranteed-client claims.
 */
export function BrokerPromotionalSection({
  offerEnabled,
  offerPrice,
  offerCtaText,
  publicLaunchMode = false,
}: BrokerPromotionalSectionProps) {
  const formattedPrice = offerPrice.toLocaleString("en-IN");

  const openOfferDialog = () => {
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent(LAUNCH_WAITLIST_OPEN_EVENT));
    }
  };

  return (
    <section
      id="broker-promotional-offer"
      aria-label="Broker acquisition and early-access offer"
      className="lsf-section-white scroll-mt-20 pt-0"
    >
      <Container width="standard">
        <div className="overflow-hidden rounded-2xl border border-primary/20 bg-primary text-primary-foreground shadow-elevated">
          <div className="grid grid-cols-1 items-center gap-8 p-6 sm:p-9 lg:grid-cols-12 lg:gap-10 lg:p-11">
            {/* Left: Broker Acquisition Proposition */}
            <div className="space-y-5 lg:col-span-7">
              <span className="inline-flex w-fit items-center gap-2 rounded-md border border-white/20 bg-white/10 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.14em] text-white">
                <Briefcase className="h-3.5 w-3.5" aria-hidden="true" />
                <span>For Real Estate Brokers, Dealers &amp; Builders</span>
              </span>

              <div className="space-y-2.5">
                <h2 className="font-display text-2xl font-extrabold leading-[1.18] tracking-[-0.022em] text-white sm:text-3xl lg:text-[34px]">
                  Grow your property business with structured marketplace discovery
                </h2>
                <p className="max-w-xl text-sm leading-relaxed text-white/85 sm:text-base">
                  Manage residential, commercial, and plotted listings in one workspace designed for real Indian property professionals.
                </p>
              </div>

              <ul className="space-y-2.5 text-sm text-white/95">
                {VERIFIED_BROKER_CAPABILITIES.map((capability) => (
                  <li key={capability} className="flex items-start gap-2.5">
                    <CheckCircle2
                      className="mt-0.5 h-4 w-4 shrink-0 text-warm"
                      aria-hidden="true"
                    />
                    <span className="leading-snug">{capability}</span>
                  </li>
                ))}
              </ul>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                {!publicLaunchMode ? (
                  <Button
                    asChild
                    variant="outline"
                    size="default"
                    className="h-11 border-white/30 bg-white/10 px-5 text-sm font-semibold text-white hover:bg-white/20 hover:text-white"
                  >
                    <Link href="/broker/onboarding">
                      <span>Broker Onboarding</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                  </Button>
                ) : null}

                <Link
                  href="/for-brokers"
                  className="inline-flex h-11 items-center gap-1.5 px-2 text-sm font-semibold text-warm underline decoration-white/35 underline-offset-4 transition-colors hover:text-white"
                >
                  <span>Explore Broker Tools</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            </div>

            {/* Right: ₹25 Promotional Interest Registration Card */}
            <div className="lg:col-span-5">
              {offerEnabled ? (
                <div className="rounded-2xl border border-border/80 bg-warm p-6 text-foreground shadow-architectural sm:p-7">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-slate-blue-700">
                      <Sparkles className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                      <span>Early Access Offer</span>
                    </span>
                    <span className="rounded-md border border-border bg-surface px-2 py-0.5 text-[10px] font-semibold text-slate-blue-700">
                      Interest Registration
                    </span>
                  </div>

                  <div className="mt-3 flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
                    <span className="font-display text-5xl font-extrabold leading-none tracking-tight text-primary tabular-nums sm:text-[56px]">
                      ₹{formattedPrice}
                    </span>
                    <span className="text-sm font-semibold text-foreground">
                      onboarding offer
                    </span>
                  </div>

                  <p className="mt-3.5 text-sm font-semibold leading-snug text-foreground">
                    Hazaaron rupaye kharch kiye, phir bhi relevant property enquiries nahi mili?
                  </p>
                  <p className="mt-1.5 text-xs leading-relaxed text-ink-slate sm:text-[13px]">
                    Ab sirf ₹{formattedPrice} mein Property25 ke early-access onboarding offer ke liye apna interest register karein. Aaj koi payment collect nahi ki ja rahi hai.
                  </p>

                  <Button
                    type="button"
                    variant="primary"
                    size="lg"
                    fullWidth
                    onClick={openOfferDialog}
                    className="mt-5 min-h-12 gap-2 text-sm font-semibold shadow-subtle"
                  >
                    <span>{offerCtaText}</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Button>

                  <p className="mt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
                    No payment is collected during registration. Our team connects via phone or WhatsApp with verified offer details.
                  </p>
                </div>
              ) : (
                <div className="rounded-2xl border border-white/20 bg-white/10 p-6 text-white backdrop-blur-sm sm:p-7">
                  <p className="text-xs font-bold uppercase tracking-[0.14em] text-warm">
                    Channel Partner Desk
                  </p>
                  <h3 className="mt-2 font-display text-xl font-bold text-white">
                    Ready to onboard your brokerage?
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-white/85">
                    Complete your broker profile to start managing listings and enquiries on Property25.
                  </p>
                  <Button
                    asChild
                    variant="outline"
                    size="lg"
                    className="mt-5 w-full border-white bg-surface text-primary hover:bg-warm hover:text-primary"
                  >
                    <Link href={publicLaunchMode ? "/contact" : "/broker/onboarding"}>
                      <span>
                        {publicLaunchMode ? "Contact Partner Desk" : "Start Broker Onboarding"}
                      </span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                  </Button>
                </div>
              )}
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}
