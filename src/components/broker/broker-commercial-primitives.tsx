"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  Clock3,
  Copy,
  CreditCard,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Tag,
  XCircle,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { BROKER_OFFER } from "@/lib/broker/listing-offer";
import { cn } from "@/lib/utils/cn";

/* ============================================================================
 * 1. Exact Minor-Unit Financial Formatting (Zero Floating-Point Money Math)
 * ============================================================================ */

const IN_RUPEE_INT = new Intl.NumberFormat("en-IN", {
  maximumFractionDigits: 0,
});

export interface FormattedExactMoney {
  formatted: string;
  accessibleFull: string;
  currency: string;
  paise: number;
}

/**
 * Formats integer minor units (paise) into exact Indian rupee notation (e.g.
 * 2500 -> "₹25.00", 125000 -> "₹1,250.00", 12500000 -> "₹1,25,000.00") without
 * floating-point division errors or Lakh/Cr abbreviation.
 */
export function formatInrExactPaise(
  amountPaise: number,
  currency = "INR"
): FormattedExactMoney {
  const safe = Number.isFinite(amountPaise) ? Math.trunc(amountPaise) : 0;
  const isNegative = safe < 0;
  const abs = Math.abs(safe);
  const whole = Math.trunc(abs / 100);
  const minor = abs % 100;
  const minorStr = String(minor).padStart(2, "0");

  const upperCurrency = (currency || "INR").toUpperCase();
  const formattedWhole = IN_RUPEE_INT.format(whole);
  const sign = isNegative ? "-" : "";

  if (upperCurrency === "INR") {
    const formatted = `${sign}₹${formattedWhole}.${minorStr}`;
    const accessibleFull = `${isNegative ? "Minus " : ""}${formattedWhole} rupees${
      minor > 0 ? ` and ${minorStr} paise` : ""
    } INR`;
    return { formatted, accessibleFull, currency: "INR", paise: safe };
  }

  const formatted = `${sign}${upperCurrency} ${formattedWhole}.${minorStr}`;
  return {
    formatted,
    accessibleFull: `${isNegative ? "Minus " : ""}${formattedWhole}.${minorStr} ${upperCurrency}`,
    currency: upperCurrency,
    paise: safe,
  };
}

export function formatCommercialDateIst(
  iso: string | null | undefined,
  includeTime = false
): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "short",
    year: "numeric",
    ...(includeTime
      ? { hour: "2-digit", minute: "2-digit", hour12: true }
      : {}),
  }).format(d);
}

/* ============================================================================
 * 2. Authoritative Payment Status System (Accessible Icon + Semantic Tone)
 * ============================================================================ */

export type ListingOrderStatus =
  | "CAPTURED"
  | "PENDING"
  | "CREATING"
  | "FAILED"
  | "REFUNDED"
  | "PARTIALLY_REFUNDED";

export interface PaymentStatusMeta {
  code: string;
  label: string;
  shortLabel: string;
  tone: "success" | "warning" | "destructive" | "neutral";
  guidance: string;
}

export function getPaymentStatusMeta(status: string): PaymentStatusMeta {
  switch (status.toUpperCase()) {
    case "CAPTURED":
      return {
        code: "CAPTURED",
        label: "Captured · Paid",
        shortLabel: "Captured",
        tone: "success",
        guidance: "Payment verified and captured by Razorpay.",
      };
    case "PENDING":
      return {
        code: "PENDING",
        label: "Pending Payment",
        shortLabel: "Pending",
        tone: "warning",
        guidance:
          "Awaiting bank or Razorpay confirmation. Check status before attempting another payment.",
      };
    case "CREATING":
      return {
        code: "CREATING",
        label: "Reconciling Order",
        shortLabel: "Reconciling",
        tone: "warning",
        guidance:
          "Gateway order confirmation is pending reconciliation. Do not initiate a duplicate payment.",
      };
    case "FAILED":
      return {
        code: "FAILED",
        label: "Payment Failed",
        shortLabel: "Failed",
        tone: "destructive",
        guidance:
          "The payment attempt did not complete. Your drafts remain saved and you can retry this same order.",
      };
    case "REFUNDED":
      return {
        code: "REFUNDED",
        label: "Refunded",
        shortLabel: "Refunded",
        tone: "neutral",
        guidance:
          "Payment has been refunded via Razorpay and unconsumed listing periods have been revoked.",
      };
    case "PARTIALLY_REFUNDED":
      return {
        code: "PARTIALLY_REFUNDED",
        label: "Partially Refunded",
        shortLabel: "Partial Refund",
        tone: "neutral",
        guidance:
          "A partial refund was recorded on this payment. Unconsumed listing allocations are held pending review.",
      };
    default:
      return {
        code: status,
        label: status.replaceAll("_", " "),
        shortLabel: status.replaceAll("_", " "),
        tone: "neutral",
        guidance: "Check live payment status for the latest confirmation.",
      };
  }
}

export function PaymentStatusBadge({
  status,
  compact = false,
  className,
}: {
  status: string;
  compact?: boolean;
  className?: string;
}) {
  const meta = getPaymentStatusMeta(status);
  const Icon =
    meta.tone === "success"
      ? CheckCircle2
      : meta.tone === "destructive"
        ? XCircle
        : meta.code === "CREATING"
          ? RefreshCw
          : meta.tone === "warning"
            ? Clock3
            : RotateCcw;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[11px] font-semibold",
        meta.tone === "success" &&
          "border-success/35 bg-success/10 text-success",
        meta.tone === "warning" &&
          "border-warning/40 bg-warning/10 text-warning",
        meta.tone === "destructive" &&
          "border-destructive/35 bg-destructive/10 text-destructive",
        meta.tone === "neutral" &&
          "border-border bg-surface-muted text-slate-blue-700",
        className
      )}
    >
      <Icon className="h-3 w-3 shrink-0" aria-hidden="true" />
      <span>{compact ? meta.shortLabel : meta.label}</span>
    </span>
  );
}

/* ============================================================================
 * 3. Purchase Kind & Payment Method Helpers (Strict Truth — Zero Fabrication)
 * ============================================================================ */

export function formatPurchaseKindLabel(
  purchaseKind: string | null | undefined,
  workspace: "broker" | "owner" = "broker"
): string {
  if (purchaseKind === "RENEWAL") {
    return workspace === "owner"
      ? "30-Day Owner Renewal (₹149)"
      : `${BROKER_OFFER.days}-Day Listing Renewal (${BROKER_OFFER.renewalPrice})`;
  }
  return workspace === "owner"
    ? "Self Owner Listing (₹99 · 30d)"
    : `New listings (${BROKER_OFFER.newPrice} each · ${BROKER_OFFER.days} days)`;
}

export function formatPaymentMethodLabel(method: string | null | undefined): string {
  if (!method) return "Recorded via Razorpay";
  switch (method.toLowerCase()) {
    case "upi":
      return "UPI";
    case "card":
      return "Card";
    case "netbanking":
      return "Net Banking";
    case "wallet":
      return "Wallet";
    case "emi":
      return "EMI";
    case "paylater":
      return "Pay Later";
    default:
      return method.replaceAll("_", " ").replace(/\b\w/g, (c) => c.toUpperCase());
  }
}

export function formatEntitlementItemStatus(status: string): {
  label: string;
  tone: "success" | "warning" | "neutral";
} {
  switch (status.toUpperCase()) {
    case "SUBMITTED":
      return { label: "Submitted for Admin Approval", tone: "success" };
    case "PAID":
      return { label: "Payment Confirmed · Ready to Submit", tone: "warning" };
    case "REFUNDED":
      return { label: "Allocation Revoked (Refunded)", tone: "neutral" };
    case "PENDING":
      return { label: "Awaiting Payment Capture", tone: "neutral" };
    default:
      return { label: status.replaceAll("_", " "), tone: "neutral" };
  }
}

/* ============================================================================
 * 4. CopyReferenceButton — Accessible One-Click Reference Copy
 * ============================================================================ */

export function CopyReferenceButton({
  value,
  label = "reference",
  className,
}: {
  value: string;
  label?: string;
  className?: string;
}) {
  const [copied, setCopied] = React.useState(false);

  async function handleCopy(e: React.MouseEvent) {
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard unavailable in restricted context
    }
  }

  return (
    <button
      type="button"
      onClick={(e) => void handleCopy(e)}
      aria-label={`Copy ${label} ${value}`}
      title={copied ? "Copied" : `Copy ${label}`}
      className={cn(
        "inline-flex h-6 items-center gap-1 rounded border border-border bg-surface px-1.5 text-[10px] font-semibold text-slate-blue-700 transition-colors hover:border-primary/40 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
        className
      )}
    >
      {copied ? (
        <>
          <Check className="h-3 w-3 text-success" aria-hidden="true" />
          <span className="text-success">Copied</span>
        </>
      ) : (
        <>
          <Copy className="h-3 w-3" aria-hidden="true" />
          <span>Copy</span>
        </>
      )}
    </button>
  );
}

/* ============================================================================
 * 5. BrokerCommercialOfferCard — Transparent ₹25 Pack & ₹49 Renewal Explainer
 * ============================================================================ */

export function BrokerCommercialOfferCard({
  checkoutHref = "/dashboard/broker/listing-checkout",
  compact = false,
}: {
  checkoutHref?: string;
  compact?: boolean;
}) {
  return (
    <section
      aria-label={`Broker ${BROKER_OFFER.newPrice} listing pricing overview`}
      className={cn(
        "flex flex-col justify-between rounded-2xl border border-primary/20 bg-warm/70 shadow-subtle",
        compact ? "p-4" : "p-5 sm:p-6"
      )}
    >
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-primary">
            <Tag className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Broker Listing Pricing</span>
          </span>
          <Badge
            variant="outline"
            className="border-primary/25 bg-surface text-[10px] font-semibold text-primary"
          >
            {BROKER_OFFER.days} days live
          </Badge>
        </div>

        <div className="flex items-baseline gap-2">
          <p className="font-display text-4xl font-bold tracking-tight tabular-nums text-primary">
            {BROKER_OFFER.newPriceExact}
          </p>
          <span className="text-xs font-semibold text-slate-blue-700">
            per new listing · at least {BROKER_OFFER.minListings} (
            {BROKER_OFFER.minBatchPriceExact})
          </span>
        </div>

        <ul className="space-y-1.5 text-xs text-foreground">
          <li className="flex items-start gap-2">
            <CheckCircle2
              className="mt-0.5 h-3.5 w-3.5 shrink-0 text-success"
              aria-hidden="true"
            />
            <span>
              <strong>New listings:</strong> choose {BROKER_OFFER.minListings} to 100 saved drafts.
              Each one is live for {BROKER_OFFER.days} days after approval.
            </span>
          </li>
          <li className="flex items-start gap-2">
            <CheckCircle2
              className="mt-0.5 h-3.5 w-3.5 shrink-0 text-success"
              aria-hidden="true"
            />
            <span>
              <strong>Renewals:</strong> {BROKER_OFFER.renewalPriceExact} per listing for another{" "}
              {BROKER_OFFER.days} days, from 1 listing.
            </span>
          </li>
          <li className="flex items-start gap-2">
            <ShieldCheck
              className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-blue-700"
              aria-hidden="true"
            />
            <span className="text-muted-foreground">
              Drafts are free. You pay through Razorpay, and every listing is reviewed before it goes
              live.
            </span>
          </li>
        </ul>
      </div>

      <div className="mt-4 pt-3 border-t border-border/70">
        <Button asChild size="compact" className="h-10 w-full justify-between px-3.5 text-xs">
          <Link href={checkoutHref}>
            <span>Start {BROKER_OFFER.newPrice} Listing Checkout</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </Button>
      </div>
    </section>
  );
}

/* ============================================================================
 * 6. Commercial Disclosure Note (Zero Fake Tax Invoice / Security Claims)
 * ============================================================================ */

export function CommercialAcknowledgementNotice({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "flex items-start gap-2.5 rounded-xl border border-border bg-warm/45 px-3.5 py-3 text-xs leading-relaxed text-muted-foreground",
        className
      )}
    >
      <CreditCard className="mt-0.5 h-4 w-4 shrink-0 text-slate-blue-700" aria-hidden="true" />
      <p>
        Payments are processed and verified through <strong>Razorpay</strong>. Downloadable
        documents on this workspace are <strong>Payment Acknowledgements</strong> (not GST tax
        invoices). Property publication remains subject to Property25 admin moderation approval.
      </p>
    </div>
  );
}

export function DuplicatePaymentGuardBanner({
  referenceId,
}: {
  referenceId?: string | null;
}) {
  return (
    <div
      role="status"
      className="flex items-start gap-2.5 rounded-xl border border-warning/40 bg-warning/10 p-3.5 text-xs text-foreground"
    >
      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warning" aria-hidden="true" />
      <div className="space-y-1">
        <p className="font-semibold">
          Do not initiate another payment while this transaction is being verified.
        </p>
        <p className="leading-relaxed text-muted-foreground">
          Use <strong>Check Payment Status</strong> below to reconcile directly with Razorpay. Your
          saved drafts and order allocation{" "}
          {referenceId ? <span className="font-mono text-foreground">({referenceId})</span> : null}{" "}
          remain preserved.
        </p>
      </div>
    </div>
  );
}

/* ============================================================================
 * 7. Layout-Matched Commercial Loading Skeletons (Never Show ₹0 Placeholders)
 * ============================================================================ */

export function CommercialPaymentsSkeleton({ rows = 6 }: { rows?: number }) {
  return (
    <div
      aria-busy="true"
      aria-label="Loading payment history"
      className="space-y-5"
    >
      <div className="h-28 rounded-2xl border border-border bg-surface p-5 shadow-subtle">
        <div className="h-3 w-36 rounded bg-surface-muted motion-safe:animate-pulse" />
        <div className="mt-3 h-7 w-56 rounded bg-surface-muted motion-safe:animate-pulse" />
        <div className="mt-2 h-3.5 w-80 max-w-full rounded bg-surface-muted motion-safe:animate-pulse" />
      </div>

      <div className="grid gap-4 xl:grid-cols-12">
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3 xl:col-span-8">
          {Array.from({ length: 3 }, (_, i) => (
            <div key={i} className="h-28 rounded-2xl border border-border bg-surface p-4">
              <div className="h-3 w-24 rounded bg-surface-muted motion-safe:animate-pulse" />
              <div className="mt-4 h-7 w-20 rounded bg-surface-muted motion-safe:animate-pulse" />
              <div className="mt-2 h-2.5 w-32 rounded bg-surface-muted motion-safe:animate-pulse" />
            </div>
          ))}
        </div>
        <div className="h-44 rounded-2xl border border-border bg-warm/60 p-5 xl:col-span-4">
          <div className="h-3 w-32 rounded bg-surface-muted motion-safe:animate-pulse" />
          <div className="mt-3 h-9 w-28 rounded bg-surface-muted motion-safe:animate-pulse" />
          <div className="mt-4 h-10 w-full rounded-lg bg-surface-muted motion-safe:animate-pulse" />
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-border bg-surface shadow-subtle">
        <div className="grid grid-cols-12 gap-3 border-b border-border bg-warm/50 px-5 py-3">
          <div className="col-span-3 h-3 rounded bg-surface-muted motion-safe:animate-pulse" />
          <div className="col-span-2 h-3 rounded bg-surface-muted motion-safe:animate-pulse" />
          <div className="col-span-2 h-3 rounded bg-surface-muted motion-safe:animate-pulse" />
          <div className="col-span-2 h-3 rounded bg-surface-muted motion-safe:animate-pulse" />
          <div className="col-span-3 h-3 rounded bg-surface-muted motion-safe:animate-pulse" />
        </div>
        <div className="divide-y divide-border">
          {Array.from({ length: rows }, (_, i) => (
            <div key={i} className="grid grid-cols-12 items-center gap-3 px-5 py-4">
              <div className="col-span-3 space-y-1.5">
                <div className="h-3.5 w-32 rounded bg-surface-muted motion-safe:animate-pulse" />
                <div className="h-2.5 w-24 rounded bg-surface-muted motion-safe:animate-pulse" />
              </div>
              <div className="col-span-2 h-3 w-24 rounded bg-surface-muted motion-safe:animate-pulse" />
              <div className="col-span-2 h-4 w-20 rounded bg-surface-muted motion-safe:animate-pulse" />
              <div className="col-span-2 h-5 w-24 rounded-full bg-surface-muted motion-safe:animate-pulse" />
              <div className="col-span-3 flex justify-end gap-2">
                <div className="h-8 w-20 rounded-lg bg-surface-muted motion-safe:animate-pulse" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function CommercialPaymentDetailSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading transaction details"
      className="mx-auto max-w-4xl space-y-5"
    >
      <div className="h-6 w-36 rounded bg-surface-muted motion-safe:animate-pulse" />
      <div className="rounded-2xl border border-border bg-surface p-6 shadow-subtle sm:p-8">
        <div className="h-12 w-12 rounded-2xl bg-surface-muted motion-safe:animate-pulse" />
        <div className="mt-4 h-7 w-64 rounded bg-surface-muted motion-safe:animate-pulse" />
        <div className="mt-3 h-10 w-40 rounded bg-surface-muted motion-safe:animate-pulse" />
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          {Array.from({ length: 6 }, (_, i) => (
            <div key={i} className="space-y-1.5">
              <div className="h-3 w-24 rounded bg-surface-muted motion-safe:animate-pulse" />
              <div className="h-4 w-44 rounded bg-surface-muted motion-safe:animate-pulse" />
            </div>
          ))}
        </div>
      </div>
      <div className="h-52 rounded-2xl border border-border bg-surface p-6" />
    </div>
  );
}

export function CommercialCheckoutSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading listing checkout"
      className="space-y-5"
    >
      <div className="h-20 rounded-2xl border border-border bg-surface p-5 shadow-subtle" />
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
        <div className="space-y-4">
          <div className="h-32 rounded-2xl border border-border bg-surface p-5" />
          <div className="h-64 rounded-2xl border border-border bg-surface p-5" />
        </div>
        <div className="h-96 rounded-2xl border border-border bg-surface p-6 shadow-subtle" />
      </div>
    </div>
  );
}
