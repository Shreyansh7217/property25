"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { Building2 } from "lucide-react";
import { BrokerStatusBadge } from "@/components/broker/broker-dashboard-primitives";
import {
  PropertyExpiryBadge,
  formatPropertyDateIst,
} from "@/components/broker/broker-property-primitives";
import { Button } from "@/components/ui/button";
import { BROKER_OFFER } from "@/lib/broker/listing-offer";
import type { BrokerExpiringListing } from "@/modules/broker/service";
import { needsOriginalPhoto } from "@/lib/media/media-utils";

const FIRST_ROWS = 4;

/** Paid listings that have ended or end within the next month, each with its own renewal checkout. */
export function BrokerRenewalsPanel({ listings }: { listings: readonly BrokerExpiringListing[] }) {
  const [showAll, setShowAll] = React.useState(false);
  const rows = showAll ? listings : listings.slice(0, FIRST_ROWS);
  return (
    <section
      aria-labelledby="broker-renewals-heading"
      className="overflow-hidden rounded-2xl border border-border bg-surface shadow-subtle"
    >
      <div className="border-b border-border px-4 py-3.5 sm:px-5">
        <h2 id="broker-renewals-heading" className="font-display text-[15px] font-bold text-foreground">
          Listings to renew
        </h2>
        <p className="mt-0.5 text-xs text-muted-foreground">
          Ended, or ending in the next 30 days. A renewal costs {BROKER_OFFER.renewalPrice} and adds{" "}
          {BROKER_OFFER.days} days once the payment is confirmed.
        </p>
      </div>
      {listings.length === 0 ? (
        <p className="px-5 py-6 text-center text-xs text-muted-foreground">
          No listing ends in the next 30 days.
        </p>
      ) : (
        <ul className="divide-y divide-border">
          {rows.map((item) => (
            <li key={item.id} className="flex flex-wrap items-center gap-x-4 gap-y-2.5 px-4 py-3 sm:px-5">
              <span className="relative flex h-11 w-14 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border bg-surface-muted">
                {item.coverImageUrl ? (
                  <Image src={item.coverImageUrl} alt="" fill unoptimized={needsOriginalPhoto(item.coverImageUrl)} sizes="56px" className="object-cover" />
                ) : (
                  <Building2 className="h-4 w-4 text-slate-blue-700/60" aria-hidden="true" />
                )}
              </span>
              <div className="min-w-[180px] flex-1">
                <Link
                  href={`/dashboard/broker/properties/${item.id}`}
                  className="line-clamp-2 text-[13px] font-semibold text-foreground hover:text-primary hover:underline"
                >
                  {item.title}
                </Link>
                <p className="mt-0.5 text-[11px] text-muted-foreground">
                  {[item.locality, item.city].filter(Boolean).join(", ")}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <BrokerStatusBadge status={item.status} />
                {item.status !== "EXPIRED" ? (
                  <span suppressHydrationWarning className="tabular-nums text-muted-foreground">
                    until {formatPropertyDateIst(item.expiresAt)}
                  </span>
                ) : null}
                <PropertyExpiryBadge
                  propertyId={item.id}
                  expiresAt={item.expiresAt}
                  status={item.status}
                  showRenewLink={false}
                />
              </div>
              <Button asChild size="compact" variant="outline" className="ml-auto h-9 px-3 text-xs">
                <Link
                  href={`/dashboard/broker/listing-checkout?renew=${item.id}`}
                  aria-label={`Renew ${item.title} for ${BROKER_OFFER.renewalPrice}`}
                >
                  Renew {BROKER_OFFER.renewalPrice}
                </Link>
              </Button>
            </li>
          ))}
        </ul>
      )}
      {listings.length > FIRST_ROWS ? (
        <button
          type="button"
          aria-expanded={showAll}
          onClick={() => setShowAll((value) => !value)}
          className="min-h-[44px] w-full border-t border-border text-xs font-semibold text-primary hover:bg-warm/50"
        >
          {showAll ? "Show fewer" : `Show all ${listings.length}`}
        </button>
      ) : null}
    </section>
  );
}
