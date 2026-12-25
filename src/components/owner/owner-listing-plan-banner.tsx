import Link from "next/link";
import { CalendarClock, CheckCircle2, CreditCard, RefreshCw, ShieldAlert } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export interface OwnerListingPlanBannerProps {
  status: "ALLOCATED" | "AVAILABLE" | "REVOKED" | "UNPAID";
  currentProperty?: {
    id: string;
    title: string;
    status: string;
    expiresAt: string | null;
  } | null;
}

/**
 * Pure presentational Self-Owner 30-day listing plan summary.
 * Uses only documented ₹99 new listing / ₹149 30-day renewal rules — never broker ₹25 batch rules.
 */
export function OwnerListingPlanBanner({
  status,
  currentProperty = null,
}: OwnerListingPlanBannerProps) {
  const expiryText = currentProperty?.expiresAt
    ? new Intl.DateTimeFormat("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
      }).format(new Date(currentProperty.expiresAt))
    : null;

  const statusMeta =
    status === "ALLOCATED"
      ? {
          badge: "Active 30-Day Slot",
          variant: "success" as const,
          headline: currentProperty
            ? `${currentProperty.title} · ${currentProperty.status.replaceAll("_", " ")}`
            : "Current property slot active",
          icon: CheckCircle2,
        }
      : status === "AVAILABLE"
        ? {
            badge: "Slot Available",
            variant: "secondary" as const,
            headline: "Choose a saved property draft to activate your 30-day listing.",
            icon: CalendarClock,
          }
        : status === "REVOKED"
          ? {
              badge: "Review Required",
              variant: "warning" as const,
              headline: "Your listing entitlement requires support review before submitting.",
              icon: ShieldAlert,
            }
          : {
              badge: "Self-Owner Plan",
              variant: "outline" as const,
              headline: "Save your property draft first, then pay ₹99 for 30 days of live visibility.",
              icon: CreditCard,
            };

  const StatusIcon = statusMeta.icon;

  return (
    <section
      aria-label="Self-owner listing plan status"
      className="rounded-2xl border border-border bg-surface p-5 shadow-subtle sm:p-6"
    >
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div className="min-w-0 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-primary">
              <StatusIcon className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Self-Owner Listing Plan</span>
            </span>
            <Badge variant={statusMeta.variant} className="text-[11px]">
              {statusMeta.badge}
            </Badge>
          </div>

          <p className="font-display text-base font-semibold text-foreground sm:text-lg">
            {statusMeta.headline}
          </p>

          <p className="text-xs leading-relaxed text-muted-foreground sm:text-[13px]">
            ₹99 for a new 30-day property listing · ₹149 to renew the same property for 30 days.
            Your 30-day visibility window starts when the listing goes live and remains editable throughout.
          </p>

          {expiryText && currentProperty ? (
            <p className="inline-flex flex-wrap items-center gap-2 pt-0.5 text-xs font-medium text-slate-blue-700">
              <span className="tabular-nums">Visibility ends {expiryText}</span>
              <span aria-hidden="true">·</span>
              <Link
                href={`/dashboard/owner/listing-checkout?renew=${encodeURIComponent(currentProperty.id)}`}
                className="inline-flex items-center gap-1 font-semibold text-primary underline-offset-4 hover:underline"
              >
                <RefreshCw className="h-3 w-3" aria-hidden="true" />
                <span>Renew for ₹149</span>
              </Link>
            </p>
          ) : null}
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2.5">
          <Button
            asChild
            size="sm"
            className="h-10 bg-primary px-4 text-xs font-semibold text-primary-foreground hover:bg-primary-hover"
          >
            <Link
              href={
                status === "ALLOCATED" && currentProperty?.id
                  ? `/dashboard/owner/properties/${encodeURIComponent(currentProperty.id)}`
                  : "/post-property"
              }
            >
              {status === "ALLOCATED" ? "Manage Active Property" : "Start Property Draft"}
            </Link>
          </Button>
          <Button
            asChild
            size="sm"
            variant="outline"
            className="h-10 border-border bg-surface px-3.5 text-xs font-medium text-foreground hover:bg-background"
          >
            <Link href="/dashboard/owner/payments">Payment History</Link>
          </Button>
        </div>
      </div>
    </section>
  );
}
