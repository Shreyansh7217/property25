import Link from "next/link";
import { CalendarClock, CheckCircle2, CreditCard, RefreshCw, ShieldAlert } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatIstDate, formatPaise, listingValidity, readableLabel } from "@/lib/owner/listing-state";
import { LISTING_DAYS, LISTING_FEES } from "@/modules/listing-payments/rules";

export interface OwnerListingPlanBannerProps {
  status: "ALLOCATED" | "AVAILABLE" | "REVOKED" | "UNPAID";
  currentProperty?: {
    id: string;
    title: string;
    status: string;
    expiresAt: string | null;
    publishedAt?: string | null;
    /** Paid for, but its 30 days have not started. */
    paidAndWaiting?: boolean;
  } | null;
}

const RENEWABLE = ["ACTIVE", "PAUSED", "UNDER_OFFER", "EXPIRED"];

/** The owner's listing period: what is live, until when, and what a renewal would do. */
export function OwnerListingPlanBanner({ status, currentProperty = null }: OwnerListingPlanBannerProps) {
  const fees = LISTING_FEES.OWNER;
  const validity = listingValidity(currentProperty?.expiresAt ?? null, LISTING_DAYS);
  const renewable = Boolean(currentProperty && RENEWABLE.includes(currentProperty.status));
  const endingSoon = Boolean(validity && !validity.ended && validity.daysLeft <= 7);

  const badge = validity?.ended
    ? { label: "Period ended", variant: "warning" as const, icon: CalendarClock }
    : validity
      ? { label: validity.daysLeft === 1 ? "1 day left" : `${validity.daysLeft} days left`, variant: endingSoon ? ("warning" as const) : ("success" as const), icon: CheckCircle2 }
      : currentProperty?.paidAndWaiting
        ? { label: "Paid", variant: "success" as const, icon: CheckCircle2 }
        : status === "REVOKED"
          ? { label: "Needs support", variant: "warning" as const, icon: ShieldAlert }
          : currentProperty
            ? { label: readableLabel(currentProperty.status), variant: "outline" as const, icon: CalendarClock }
            : { label: "No active period", variant: "outline" as const, icon: CreditCard };
  const Icon = badge.icon;

  return (
    <section aria-label="Self-owner listing plan status" className="flex h-full flex-col rounded-2xl border border-border bg-surface p-5 shadow-subtle sm:p-6">
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="inline-flex items-center gap-1.5 font-display text-lg font-bold text-foreground">
          <Icon className="h-4 w-4 text-primary" aria-hidden="true" />
          Listing plan
        </h2>
        <Badge variant={badge.variant} className="text-[11px]">{badge.label}</Badge>
      </div>

      {currentProperty ? <p className="mt-2 font-display text-base font-semibold text-foreground">{currentProperty.title}</p> : null}

      {validity ? (
        <div className="mt-3 space-y-2">
          <div
            role="progressbar"
            aria-label="Days left in this listing period"
            aria-valuemin={0}
            aria-valuemax={Math.max(LISTING_DAYS, validity.daysLeft)}
            aria-valuenow={validity.daysLeft}
            aria-valuetext={validity.ended ? "Period ended" : `${validity.daysLeft} days left`}
            className="h-2 overflow-hidden rounded-full bg-background"
          >
            <div className={endingSoon || validity.ended ? "h-full rounded-full bg-amber-600" : "h-full rounded-full bg-primary"} style={{ width: `${Math.min(100, (validity.daysLeft / LISTING_DAYS) * 100)}%` }} />
          </div>
          <p className="text-sm text-muted-foreground">
            {currentProperty?.publishedAt ? `Published ${formatIstDate(currentProperty.publishedAt)}. ` : ""}
            <span className="font-medium text-foreground">
              {validity.ended ? `Ended ${formatIstDate(validity.endsAt)}.` : `Visible until ${formatIstDate(validity.endsAt)}.`}
            </span>
          </p>
        </div>
      ) : currentProperty?.paidAndWaiting ? (
        <p className="mt-2 text-sm leading-6 text-muted-foreground">Payment received. Its {LISTING_DAYS} days start when the listing is approved, not before.</p>
      ) : renewable ? (
        <p className="mt-2 text-sm leading-6 text-muted-foreground">No end date is recorded for this listing.</p>
      ) : null}

      {status === "REVOKED" ? (
        <p className="mt-2 text-sm leading-6 text-muted-foreground">Your listing payment needs a check by support before you can submit a property.</p>
      ) : null}

      <p className="mt-3 text-sm leading-6 text-muted-foreground">
        {formatPaise(fees.initial)} for a new {LISTING_DAYS}-day property listing · {formatPaise(fees.renewal)} to renew the same property for {LISTING_DAYS} days. Drafts are free.
        {validity && renewable ? (
          <>
            {" "}
            {validity.ended
              ? `A renewal starts when the payment is confirmed and runs for ${LISTING_DAYS} days.`
              : `Renewing now keeps the days you have left: visible until ${formatIstDate(validity.renewedUntil)}.`}
          </>
        ) : null}
      </p>

      <div className="mt-auto flex flex-wrap items-center gap-2.5 pt-4">
        {renewable && currentProperty ? (
          <Button asChild size="sm" variant={validity && !validity.ended && !endingSoon ? "outline" : "primary"} className="h-11 gap-1.5 px-4 text-xs font-semibold sm:h-10">
            <Link href={`/dashboard/owner/listing-checkout?renew=${encodeURIComponent(currentProperty.id)}`}>
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Renew for {formatPaise(fees.renewal)}</span>
            </Link>
          </Button>
        ) : null}
        <Button asChild size="sm" variant="ghost" className="h-11 px-3 text-xs font-semibold text-primary sm:h-10">
          <Link href="/dashboard/owner/payments">Payment history</Link>
        </Button>
      </div>
    </section>
  );
}
