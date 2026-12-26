"use client";

import * as React from "react";
import Link from "next/link";
import { Container } from "@/components/layout/primitives";
import { Button } from "@/components/ui/button";
import { LAUNCH_WAITLIST_OPEN_EVENT } from "@/lib/constants/launch-waitlist";

export interface BrokerPromotionalSectionProps {
  offerEnabled: boolean;
  offerPrice: number;
  offerCtaText: string;
  publicLaunchMode?: boolean;
}

/**
 * Brokers and builders, side by side. The offer is interest registration only: its price, call to
 * action and on/off switch all come from the campaign settings.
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
      aria-label="For brokers and builders"
      className="lsf-section-warm scroll-mt-20 border-b-0 pt-0 sm:pt-0 lg:pt-0"
    >
      <Container width="standard">
        <div className="grid gap-4 lg:grid-cols-12 lg:gap-5">
          <div className="p25-inverse flex flex-col rounded-xl bg-primary p-6 text-primary-foreground sm:p-9 lg:col-span-7">
            <h2 className="text-balance font-display text-2xl font-bold leading-tight text-white sm:text-[1.75rem]">
              Brokers: run your inventory and leads in one place
            </h2>
            <p className="mt-2 max-w-lg text-base leading-relaxed text-white/90">
              Add listings, keep them current and follow up enquiries from your broker workspace.
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-1 text-sm font-semibold text-white">
              {!publicLaunchMode ? <PartnerLink href="/broker/onboarding">Broker onboarding</PartnerLink> : null}
              <PartnerLink href="/for-brokers">See the broker tools</PartnerLink>
            </div>

            <div className="mt-8 border-t border-white/25 pt-6 lg:mt-auto">
              {offerEnabled ? (
                <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
                  <div className="flex items-start gap-4">
                    <span className="font-display text-5xl font-extrabold leading-none tracking-tight text-white tabular-nums">
                      {`₹${formattedPrice}`}
                    </span>
                    <p className="max-w-xs text-sm leading-relaxed text-white/90">
                      <span className="block font-semibold text-white">Early access onboarding offer</span>
                      Register your interest. No payment is collected during registration; our team contacts you with the
                      offer details.
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="lg"
                    onClick={openOfferDialog}
                    className="shrink-0 border-transparent bg-warm text-primary hover:bg-white hover:text-primary"
                  >
                    {offerCtaText}
                  </Button>
                </div>
              ) : (
                <Button
                  asChild
                  variant="outline"
                  size="lg"
                  className="border-transparent bg-warm text-primary hover:bg-white hover:text-primary"
                >
                  <Link href={publicLaunchMode ? "/contact" : "/broker/onboarding"}>
                    {publicLaunchMode ? "Contact Partner Desk" : "Start Broker Onboarding"}
                  </Link>
                </Button>
              )}
            </div>
          </div>

          <div className="p25-inverse flex flex-col rounded-xl bg-slate-blue-950 p-6 text-white sm:p-9 lg:col-span-5">
            <h2 className="text-balance font-display text-2xl font-bold leading-tight text-white sm:text-[1.75rem]">
              Builders: publish your projects
            </h2>
            <p className="mt-2 text-base leading-relaxed text-white/90">
              Your company and RERA details are checked first. Then add each project with its unit types, prices and
              possession stage, and handle its enquiries together.
            </p>
            <div className="mt-6 lg:mt-auto lg:pt-8">
              <Button
                asChild
                variant="outline"
                size="lg"
                className="border-white/50 bg-transparent text-white hover:bg-white hover:text-foreground"
              >
                <Link href="/for-builders">Builder onboarding</Link>
              </Button>
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}

function PartnerLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className="inline-flex min-h-11 items-center underline decoration-white/40 underline-offset-4 hover:decoration-white focus-visible:rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
    >
      {children}
    </Link>
  );
}
