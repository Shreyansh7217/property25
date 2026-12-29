"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowUpRight,
  Building2,
  CalendarClock,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  Download,
  Eye,
  Info,
  Loader2,
  Receipt,
  RefreshCw,
  Tag,
} from "lucide-react";
import {
  BrokerCommercialOfferCard,
  CommercialAcknowledgementNotice,
  CopyReferenceButton,
  PaymentStatusBadge,
  formatCommercialDateIst,
  formatInrExactPaise,
  formatPurchaseKindLabel,
  getPaymentStatusMeta,
} from "@/components/broker/broker-commercial-primitives";
import {
  BusinessMetricCard,
  DashboardPageHeader,
} from "@/components/broker/broker-dashboard-primitives";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from "@/components/ui/sheet";
import { BROKER_OFFER } from "@/lib/broker/listing-offer";
import { cn } from "@/lib/utils/cn";

export interface ListingPaymentHistoryOrder {
  _id: string;
  batchId?: string;
  purchaseKind?: "INITIAL" | "RENEWAL";
  status: string;
  razorpayOrderId?: string | null;
  paymentId?: string | null;
  propertyIds: string[];
  unitAmountPaise?: number;
  subtotalPaise?: number;
  taxPaise?: number;
  taxLabel?: string;
  totalPaise: number;
  currency: string;
  createdAt: string;
  capturedAt?: string | null;
  failureReason?: string | null;
}

export interface ListingPaymentHistoryPayload {
  items: ListingPaymentHistoryOrder[];
  total: number;
  page: number;
  pageSize?: number;
}

export interface OwnerRenewableListingSummary {
  id: string;
  title: string;
  locality: string;
  city: string;
  status: string;
  expiresAt?: string | null;
}

const STATUS_TABS = [
  { value: "", label: "All Transactions" },
  { value: "CAPTURED", label: "Captured" },
  { value: "PENDING", label: "Pending" },
  { value: "CREATING", label: "Reconciling" },
  { value: "FAILED", label: "Failed" },
  { value: "REFUNDED", label: "Refunded" },
  { value: "PARTIALLY_REFUNDED", label: "Partially Refunded" },
] as const;

export function ListingPaymentHistory({
  renewalPanel,
  workspace = "broker",
  initial,
  expiringProperties = [],
  onFetchHistory,
}: {
  workspace?: "broker" | "owner";
  initial: ListingPaymentHistoryPayload;
  /** Broker listings that end soon, shown above the payments table */
  renewalPanel?: React.ReactNode;
  /** Optional owner active/paused/expired listings for honest 30-day renewal management */
  expiringProperties?: OwnerRenewableListingSummary[];
  /** Optional loader override for isolated tests & dev showroom */
  onFetchHistory?: (
    status: string,
    page: number
  ) => Promise<ListingPaymentHistoryPayload>;
}) {
  const dashboardBase = `/dashboard/${workspace}`;

  const [data, setData] = React.useState<ListingPaymentHistoryPayload>(initial);
  const [status, setStatus] = React.useState("");
  const [error, setError] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const [selectedOrder, setSelectedOrder] =
    React.useState<ListingPaymentHistoryOrder | null>(null);
  const [isMobileViewport, setIsMobileViewport] = React.useState(false);

  const reqSeqRef = React.useRef(0);
  const abortRef = React.useRef<AbortController | null>(null);

  React.useEffect(() => {
    if (
      typeof window === "undefined" ||
      typeof window.matchMedia !== "function"
    ) {
      return;
    }
    const mq = window.matchMedia("(max-width: 767px)");
    if (!mq || typeof mq.matches !== "boolean") return;
    const sync = () => setIsMobileViewport(mq.matches);
    sync();
    if (typeof mq.addEventListener === "function") {
      mq.addEventListener("change", sync);
      return () => mq.removeEventListener("change", sync);
    }
    return undefined;
  }, []);

  const load = React.useCallback(
    async (filter: string, page = 1) => {
      const seq = ++reqSeqRef.current;
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      setBusy(true);
      setError("");
      try {
        let next: ListingPaymentHistoryPayload;
        if (onFetchHistory) {
          next = await onFetchHistory(filter, page);
        } else {
          const res = await fetch(
            `/api/payments/history?status=${encodeURIComponent(filter)}&page=${page}`,
            { cache: "no-store", signal: controller.signal }
          );
          const json = await res.json().catch(() => ({}));
          if (!res.ok) {
            throw new Error(
              res.status === 401
                ? "Your session expired. Sign in again to view payment history."
                : json?.message || "Unable to load payment history."
            );
          }
          next = json as ListingPaymentHistoryPayload;
        }
        if (seq !== reqSeqRef.current) return;
        setData(next);
        setStatus(filter);
      } catch (e) {
        if ((e as Error)?.name === "AbortError" || seq !== reqSeqRef.current) {
          return;
        }
        setError((e as Error).message || "Network error loading payments.");
      } finally {
        if (seq === reqSeqRef.current) setBusy(false);
      }
    },
    [onFetchHistory]
  );

  // Honest aggregate labeling: only label as "Total Captured" when the entire authorized set fits on page 1.
  const pageSize = data.pageSize ?? 20;
  const isCompleteUnfilteredSet = status === "" && data.total <= pageSize;
  const capturedItemsOnPage = data.items.filter((o) => o.status === "CAPTURED");
  const capturedSumPaiseOnPage = capturedItemsOnPage.reduce(
    (sum, o) => sum + o.totalPaise,
    0
  );
  const pendingOrReconcilingCount = data.items.filter((o) =>
    ["PENDING", "CREATING"].includes(o.status)
  ).length;
  const rangeStart = data.total === 0 ? 0 : (data.page - 1) * pageSize + 1;
  const rangeEnd = Math.min(data.total, data.page * pageSize);

  return (
    <div className="space-y-5" data-testid="broker-payment-history">
      {/* 1. Compact Architectural Billing Header */}
      <DashboardPageHeader
        eyebrow={
          workspace === "owner"
            ? "Self Owner Account · Billing"
            : "Billing"
        }
        title={
          workspace === "owner"
            ? "Listing Plan & Payments"
            : "Payments & Billing"
        }
        badges={
          <Badge
            variant="outline"
            className="bg-warm/70 text-[11px] font-semibold tabular-nums"
          >
            {data.total.toLocaleString("en-IN")} transaction
            {data.total === 1 ? "" : "s"}
          </Badge>
        }
        description={
          <p>
            {workspace === "owner"
              ? "Review your 30-day listing payments (₹99 new listing, ₹149 renewal), renew expiring listings, and download verified payment acknowledgements."
              : "Every payment you made for new listings and renewals, with its current status and receipt."}
          </p>
        }
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              asChild
              variant="outline"
              size="compact"
              className="h-10 gap-1.5 px-3 text-xs"
            >
              <Link href={`${dashboardBase}/properties`}>
                <Building2 className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
                <span>My Properties</span>
              </Link>
            </Button>
            <Button asChild size="compact" className="h-10 gap-1.5 px-3.5 text-xs">
              <Link href={`${dashboardBase}/listing-checkout`}>
                <Tag className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  {workspace === "owner"
                    ? "New Listing Checkout"
                    : `${BROKER_OFFER.newPrice} Listing Checkout`}
                </span>
              </Link>
            </Button>
          </div>
        }
      />

      {/* 2. Honest Commercial Summary & Pricing Explainer */}
      <section
        aria-label="Billing summary and pricing"
        className={cn("grid items-start gap-4 xl:grid-cols-12", workspace === "owner" && "grid-cols-1")}
      >
        <div
          className={cn(
            "space-y-3.5",
            workspace === "broker" ? "xl:col-span-8" : "xl:col-span-12"
          )}
        >
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
            <BusinessMetricCard
              label={status ? "Matching Orders" : "Recorded Orders"}
              value={data.total}
              supportingText={
                status
                  ? `Filtered by ${getPaymentStatusMeta(status).shortLabel}`
                  : workspace === "owner"
                    ? "Authoritative owner ledger"
                    : "All your listing payments"
              }
              icon={<Receipt className="h-4 w-4" />}
              tone="slate"
            />

            <BusinessMetricCard
              label={
                isCompleteUnfilteredSet
                  ? "Captured Payments"
                  : "Captured (This Page)"
              }
              value={formatInrExactPaise(capturedSumPaiseOnPage).formatted}
              supportingText={`${capturedItemsOnPage.length} confirmed Razorpay capture${capturedItemsOnPage.length === 1 ? "" : "s"}`}
              icon={<CheckCircle2 className="h-4 w-4" />}
              tone="success"
            />

            <BusinessMetricCard
              label="Pending / Reconciling"
              value={pendingOrReconcilingCount}
              supportingText={
                pendingOrReconcilingCount > 0
                  ? "Check status before paying again"
                  : "No unsettled orders on page"
              }
              icon={<CreditCard className="h-4 w-4" />}
              tone={pendingOrReconcilingCount > 0 ? "warning" : "primary"}
            />
          </div>

          {workspace === "broker" ? (
            <div className="grid gap-3 rounded-2xl border border-border bg-surface p-4 text-xs shadow-subtle sm:grid-cols-2">
              <div className="space-y-1">
                <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-primary">
                  New listings · {BROKER_OFFER.newPriceExact} each
                </p>
                <p className="leading-relaxed text-muted-foreground">
                  Pay for {BROKER_OFFER.minListings} to 100 saved drafts at a time (from{" "}
                  <strong className="text-foreground">{BROKER_OFFER.minBatchPriceExact}</strong>).
                  Each approved listing stays live for {BROKER_OFFER.days} days.
                </p>
              </div>
              <div className="space-y-1 border-t border-border pt-3 sm:border-l sm:border-t-0 sm:pl-4 sm:pt-0">
                <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-blue-700">
                  Renewals · {BROKER_OFFER.renewalPriceExact} each
                </p>
                <p className="leading-relaxed text-muted-foreground">
                  Add {BROKER_OFFER.days} days to a live or ended listing from{" "}
                  <Link
                    href={`${dashboardBase}/properties`}
                    className="font-semibold text-primary underline underline-offset-2"
                  >
                    My Properties
                  </Link>
                  . Photos and enquiries stay as they are.
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Transparent Self-Owner Listing Pricing & Honest Promotions Availability */}
              <div className="grid gap-4 lg:grid-cols-12">
                <div className="grid gap-3 rounded-2xl border border-border bg-surface p-4 text-xs shadow-subtle sm:grid-cols-2 sm:p-5 lg:col-span-8">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-primary">
                        New 30-Day Listing · ₹99.00
                      </p>
                      <Badge
                        variant="outline"
                        className="border-primary/25 bg-primary/5 text-[10px] font-semibold text-primary"
                      >
                        Self Owner
                      </Badge>
                    </div>
                    <p className="leading-relaxed text-muted-foreground">
                      Saving drafts is free. Publishing one self-owner listing
                      costs <strong className="text-foreground">₹99.00</strong>{" "}
                      for 30 days of marketplace visibility upon moderation
                      approval.
                    </p>
                  </div>
                  <div className="space-y-1.5 border-t border-border pt-3 sm:border-l sm:border-t-0 sm:pl-4 sm:pt-0">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-blue-700">
                        30-Day Renewal · ₹149.00
                      </p>
                      <Badge
                        variant="outline"
                        className="text-[10px] font-semibold text-slate-blue-700"
                      >
                        Extend Live Period
                      </Badge>
                    </div>
                    <p className="leading-relaxed text-muted-foreground">
                      Extend an active, paused, or expired listing for another
                      30 days at{" "}
                      <strong className="text-foreground">₹149.00</strong> per
                      property without losing photos, history, or buyer
                      enquiries.
                    </p>
                  </div>
                </div>

                {/* Honest Featured / Promotions & Wallet Unavailability Disclosure */}
                <div className="rounded-2xl border border-border bg-background/70 p-4 text-xs shadow-subtle sm:p-5 lg:col-span-4">
                  <div className="flex items-start gap-2.5">
                    <Info
                      className="mt-0.5 h-4 w-4 shrink-0 text-slate-blue-700"
                      aria-hidden="true"
                    />
                    <div className="space-y-1.5">
                      <p className="font-semibold text-foreground">
                        Promotions &amp; Featured Placement
                      </p>
                      <p className="leading-relaxed text-muted-foreground">
                        Paid featured boosts, spotlight packages, and platform
                        wallet credits are currently not enabled for individual
                        owner accounts. All approved listings appear in
                        organic marketplace search.
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Active & Expiring Listings Renewal Strip (Only when real properties exist) */}
              {expiringProperties.length > 0 ? (
                <section
                  aria-label="Listing renewal eligibility"
                  className="rounded-2xl border border-border bg-surface p-4 shadow-subtle sm:p-5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/80 pb-3">
                    <div className="flex items-center gap-2">
                      <CalendarClock
                        className="h-4 w-4 text-primary"
                        aria-hidden="true"
                      />
                      <div>
                        <h2 className="font-display text-base font-bold text-foreground">
                          Listing Visibility &amp; 30-Day Renewals
                        </h2>
                        <p className="text-xs text-muted-foreground">
                          Renew active or expired listings directly through
                          verified Razorpay checkout (₹149.00 per 30-day
                          extension).
                        </p>
                      </div>
                    </div>
                    <Link
                      href="/dashboard/owner/properties"
                      className="text-xs font-semibold text-primary hover:underline"
                    >
                      Manage Properties
                    </Link>
                  </div>

                  <div className="mt-3.5 grid grid-cols-1 gap-3 md:grid-cols-2">
                    {expiringProperties.slice(0, 6).map((prop) => {
                      const isExpired = prop.status === "EXPIRED";
                      return (
                        <div
                          key={prop.id}
                          className={cn(
                            "flex flex-col justify-between gap-3 rounded-xl border p-3.5 sm:flex-row sm:items-center",
                            isExpired
                              ? "border-amber-300/80 bg-amber-50/45"
                              : "border-border/80 bg-background/50"
                          )}
                        >
                          <div className="min-w-0 space-y-1">
                            <p className="truncate text-sm font-semibold text-foreground">
                              {prop.title}
                            </p>
                            <p className="truncate text-xs text-muted-foreground">
                              {prop.locality}, {prop.city}
                            </p>
                            <div className="flex flex-wrap items-center gap-2 pt-0.5 text-[11px]">
                              <Badge
                                variant={isExpired ? "warning" : "outline"}
                                className="text-[10px]"
                              >
                                {prop.status.replaceAll("_", " ")}
                              </Badge>
                              {prop.expiresAt ? (
                                <span
                                  suppressHydrationWarning
                                  className="tabular-nums text-muted-foreground"
                                >
                                  {isExpired ? "Expired" : "Expires"}{" "}
                                  {formatCommercialDateIst(prop.expiresAt)}
                                </span>
                              ) : (
                                <span className="text-muted-foreground">
                                  No active 30-day period recorded
                                </span>
                              )}
                            </div>
                          </div>
                          <Button
                            asChild
                            size="compact"
                            variant={isExpired ? "default" : "outline"}
                            className="h-9 shrink-0 gap-1.5 text-xs"
                          >
                            <Link
                              href={`/dashboard/owner/listing-checkout?renew=${prop.id}`}
                            >
                              <span>Renew · ₹149</span>
                              <ArrowUpRight
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                            </Link>
                          </Button>
                        </div>
                      );
                    })}
                  </div>
                </section>
              ) : null}
            </div>
          )}
        </div>

        {workspace === "broker" ? (
          <div className="xl:col-span-4">
            <BrokerCommercialOfferCard
              compact
              checkoutHref={`${dashboardBase}/listing-checkout`}
            />
          </div>
        ) : null}
      </section>

      {workspace === "broker" ? renewalPanel : null}

      {/* 3. Status Filter Tabs */}
      <div className="overflow-x-auto rounded-2xl border border-border bg-surface px-3 pt-1 shadow-subtle">
        <div
          role="tablist"
          aria-label="Filter transactions by payment status"
          className="flex min-w-max items-center gap-1"
        >
          {STATUS_TABS.map((tab) => {
            const selected = status === tab.value;
            return (
              <button
                key={tab.value || "ALL"}
                type="button"
                role="tab"
                aria-selected={selected}
                disabled={busy}
                onClick={() => void load(tab.value, 1)}
                className={cn(
                  "relative inline-flex items-center gap-1.5 whitespace-nowrap px-3.5 py-2.5 text-xs font-semibold transition-colors",
                  selected
                    ? "text-primary"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <span>{tab.label}</span>
                {selected && busy ? (
                  <Loader2
                    className="h-3 w-3 animate-spin text-primary"
                    aria-hidden="true"
                  />
                ) : null}
                {selected ? (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-2 bottom-0 h-[2px] rounded-t-full bg-primary"
                  />
                ) : null}
              </button>
            );
          })}
        </div>
      </div>

      {/* 4. Recoverable Error Banner */}
      {error ? (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-destructive/35 bg-destructive/10 px-4 py-3 text-xs text-destructive"
        >
          <span className="inline-flex items-center gap-2 font-medium">
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </span>
          <Button
            type="button"
            size="compact"
            variant="outline"
            onClick={() => void load(status, data.page)}
            className="h-8 gap-1.5 border-destructive/30 bg-surface text-destructive"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Retry</span>
          </Button>
        </div>
      ) : null}

      {/* 5. Empty State OR Desktop Table OR Zero-Duplicate Mobile Cards */}
      {data.items.length === 0 ? (
        <section className="rounded-2xl border border-border bg-surface px-6 py-12 text-center shadow-subtle">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-border bg-warm text-slate-blue-700">
            <Receipt className="h-6 w-6" aria-hidden="true" />
          </div>
          <h2 className="mt-4 font-display text-lg font-bold text-foreground">
            {status
              ? `No ${getPaymentStatusMeta(status).shortLabel.toLowerCase()} transactions found`
              : "No listing payments recorded yet"}
          </h2>
          <p className="mx-auto mt-1.5 max-w-lg text-sm leading-relaxed text-muted-foreground">
            {status
              ? "Switch back to All Transactions to inspect other recorded Razorpay orders and acknowledgements."
              : workspace === "owner"
                ? "Create a property draft and proceed to checkout (₹99.00 for 30 days) to record your first listing payment."
                : "Your payments for new listings and renewals will show here."}
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
            {status ? (
              <Button
                type="button"
                size="default"
                onClick={() => void load("", 1)}
              >
                Show All Transactions
              </Button>
            ) : (
              <Button asChild size="default" className="gap-1.5">
                <Link href={`${dashboardBase}/listing-checkout`}>
                  <Tag className="h-4 w-4" aria-hidden="true" />
                  <span>
                    {workspace === "owner"
                      ? "Start Listing Checkout"
                      : `Start ${BROKER_OFFER.newPrice} Listing Checkout`}
                  </span>
                </Link>
              </Button>
            )}
          </div>
        </section>
      ) : !isMobileViewport ? (
        /* Stripe-Grade Enterprise Transaction Ledger Table */
        <div className="overflow-hidden rounded-2xl border border-border bg-surface shadow-subtle">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="h-11 border-b border-border bg-warm/50 text-[11px] font-bold uppercase tracking-[0.1em] text-muted-foreground">
                  <th className="px-4 py-2.5">Transaction / Order</th>
                  <th className="hidden px-3 py-2.5 xl:table-cell">Razorpay Payment ID</th>
                  <th className="px-3 py-2.5">Listings</th>
                  <th className="px-3 py-2.5 text-right">Amount</th>
                  <th className="px-3 py-2.5">Date (IST)</th>
                  <th className="px-3 py-2.5">Status</th>
                  <th className="sticky right-0 border-l border-border/60 bg-warm px-4 py-2.5 text-right">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {data.items.map((order) => {
                  const money = formatInrExactPaise(
                    order.totalPaise,
                    order.currency
                  );
                  return (
                    <tr
                      key={order._id}
                      onClick={() => setSelectedOrder(order)}
                      className="group cursor-pointer transition-colors duration-150 hover:bg-warm/45"
                    >
                      <td className="max-w-[270px] px-4 py-3.5 align-top">
                        <div className="flex items-center gap-2">
                          <Link
                            href={`${dashboardBase}/payments/${order._id}`}
                            onClick={(e) => e.stopPropagation()}
                            className="font-mono text-[13px] font-bold text-primary hover:underline"
                          >
                            {order._id.slice(0, 12)}
                          </Link>
                          <CopyReferenceButton
                            value={order._id}
                            label="transaction reference"
                          />
                        </div>
                        <p className="mt-1 truncate text-[11px] font-medium text-foreground">
                          {formatPurchaseKindLabel(
                            order.purchaseKind,
                            workspace
                          )}
                        </p>
                        <p className="mt-0.5 truncate font-mono text-[10px] text-muted-foreground">
                          {order.razorpayOrderId ??
                            "Awaiting Razorpay order reconciliation"}
                        </p>
                      </td>

                      <td className="hidden whitespace-nowrap px-3 py-3.5 align-top font-mono text-[11px] text-muted-foreground xl:table-cell">
                        {order.paymentId ? (
                          <div className="inline-flex items-center gap-1.5">
                            <span className="text-foreground">
                              {order.paymentId}
                            </span>
                            <CopyReferenceButton
                              value={order.paymentId}
                              label="Razorpay payment ID"
                            />
                          </div>
                        ) : (
                          <span>—</span>
                        )}
                      </td>

                      <td className="whitespace-nowrap px-3 py-3.5 align-top">
                        <span className="inline-flex items-center gap-1 rounded-md border border-border bg-warm/50 px-2 py-0.5 text-[11px] font-semibold tabular-nums text-foreground">
                          <Building2
                            className="h-3 w-3 text-slate-blue-700"
                            aria-hidden="true"
                          />
                          {order.propertyIds.length}
                        </span>
                      </td>

                      <td className="whitespace-nowrap px-3 py-3.5 text-right align-top">
                        <p
                          aria-label={money.accessibleFull}
                          className="font-display text-sm font-bold tabular-nums text-foreground"
                        >
                          {money.formatted}
                        </p>
                        <p className="mt-0.5 text-[10px] font-medium text-muted-foreground">
                          {money.currency}
                        </p>
                      </td>

                      <td
                        suppressHydrationWarning
                        className="whitespace-nowrap px-3 py-3.5 align-top text-[11px] tabular-nums text-muted-foreground"
                      >
                        <p className="text-foreground">
                          {formatCommercialDateIst(
                            order.capturedAt ?? order.createdAt
                          )}
                        </p>
                        <p className="mt-0.5 text-[10px]">
                          {formatCommercialDateIst(
                            order.capturedAt ?? order.createdAt,
                            true
                          ).split(",")[1]?.trim() ?? "IST"}
                        </p>
                      </td>

                      <td className="whitespace-nowrap px-3 py-3.5 align-top">
                        <PaymentStatusBadge status={order.status} />
                      </td>

                      <td
                        className="sticky right-0 border-l border-border/50 bg-surface px-4 py-3.5 text-right align-top shadow-[-8px_0_12px_-10px_rgba(30,41,54,0.16)] transition-colors group-hover:bg-warm"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <Button
                            type="button"
                            size="compact"
                            variant="outline"
                            onClick={() => setSelectedOrder(order)}
                            className="h-8 gap-1 px-2.5 text-xs"
                          >
                            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Inspect</span>
                          </Button>
                          {order.status === "CAPTURED" ? (
                            <Button
                              asChild
                              size="compact"
                              variant="ghost"
                              className="h-8 gap-1 px-2 text-xs text-primary"
                            >
                              <a
                                href={`/api/payments/${order._id}/receipt`}
                                title="Download payment acknowledgement"
                              >
                                <Download
                                  className="h-3.5 w-3.5"
                                  aria-hidden="true"
                                />
                                <span className="hidden 2xl:inline">
                                  Receipt
                                </span>
                              </a>
                            </Button>
                          ) : null}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Pagination Footer */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border bg-warm/35 px-4 py-3 text-xs">
            <span className="tabular-nums text-muted-foreground">
              Showing <strong className="text-foreground">{rangeStart}</strong>–
              <strong className="text-foreground">{rangeEnd}</strong> of{" "}
              <strong className="text-foreground">
                {data.total.toLocaleString("en-IN")}
              </strong>{" "}
              transactions
            </span>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                size="compact"
                variant="outline"
                disabled={busy || data.page <= 1}
                onClick={() => void load(status, data.page - 1)}
                className="h-8 gap-1 px-2.5 text-xs"
              >
                <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Previous</span>
              </Button>
              <Button
                type="button"
                size="compact"
                variant="outline"
                disabled={busy || data.page * pageSize >= data.total}
                onClick={() => void load(status, data.page + 1)}
                className="h-8 gap-1 px-2.5 text-xs"
              >
                <span>Next</span>
                <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Button>
            </div>
          </div>
        </div>
      ) : (
        /* Zero-Duplicate Purpose-Built Mobile Transaction Cards (< 768px) */
        <div className="space-y-3" data-testid="mobile-transaction-cards">
          {data.items.map((order) => {
            const money = formatInrExactPaise(order.totalPaise, order.currency);
            return (
              <article
                key={order._id}
                className="space-y-3 rounded-2xl border border-border bg-surface p-4 shadow-subtle"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-foreground">
                      {formatPurchaseKindLabel(order.purchaseKind, workspace)}
                    </p>
                    <p
                      suppressHydrationWarning
                      className="mt-0.5 text-[11px] tabular-nums text-muted-foreground"
                    >
                      {formatCommercialDateIst(
                        order.capturedAt ?? order.createdAt,
                        true
                      )}{" "}
                      IST
                    </p>
                  </div>
                  <p
                    aria-label={money.accessibleFull}
                    className="shrink-0 font-display text-lg font-bold tabular-nums text-foreground"
                  >
                    {money.formatted}
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <PaymentStatusBadge status={order.status} />
                  <span className="text-[11px] font-medium text-muted-foreground">
                    {order.propertyIds.length} listing
                    {order.propertyIds.length === 1 ? "" : "s"} ·{" "}
                    <span className="font-mono">{order._id.slice(0, 10)}</span>
                  </span>
                </div>

                <div className="flex items-center gap-2 border-t border-border pt-3">
                  <Button
                    asChild
                    size="compact"
                    className="h-11 flex-1 gap-1.5 text-xs"
                  >
                    <Link href={`${dashboardBase}/payments/${order._id}`}>
                      <span>View Transaction</span>
                      <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </Button>
                  {order.status === "CAPTURED" ? (
                    <Button
                      asChild
                      size="compact"
                      variant="outline"
                      className="h-11 gap-1.5 px-3 text-xs"
                    >
                      <a href={`/api/payments/${order._id}/receipt`}>
                        <Download className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Receipt</span>
                      </a>
                    </Button>
                  ) : null}
                </div>
              </article>
            );
          })}

          <div className="flex items-center justify-between rounded-2xl border border-border bg-surface px-4 py-3 text-xs shadow-subtle">
            <span className="tabular-nums text-muted-foreground">
              {rangeStart}–{rangeEnd} of {data.total}
            </span>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                size="compact"
                variant="outline"
                disabled={busy || data.page <= 1}
                onClick={() => void load(status, data.page - 1)}
                className="h-10 px-3"
              >
                Previous
              </Button>
              <Button
                type="button"
                size="compact"
                variant="outline"
                disabled={busy || data.page * pageSize >= data.total}
                onClick={() => void load(status, data.page + 1)}
                className="h-10 px-3"
              >
                Next
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* 6. Legal Payment Acknowledgement Notice */}
      <CommercialAcknowledgementNotice />

      {/* 7. Stripe-Style Quick Transaction Detail Drawer (Sheet) */}
      <Sheet
        open={Boolean(selectedOrder)}
        onOpenChange={(open) => !open && setSelectedOrder(null)}
      >
        <SheetContent
          side="right"
          closeLabel="Close transaction summary"
          className={cn(
            "property25-theme flex w-full flex-col gap-0 p-0 sm:max-w-[500px]",
            workspace === "owner"
              ? "property25-owner-shell"
              : "property25-broker-shell"
          )}
        >
          {selectedOrder ? (
            <>
              <div className="border-b border-border px-6 py-5 pr-12">
                <div className="flex items-center gap-2">
                  <PaymentStatusBadge status={selectedOrder.status} />
                  <Badge variant="outline" className="font-mono text-[10px]">
                    {selectedOrder.currency}
                  </Badge>
                </div>
                <SheetTitle className="mt-3 font-display text-3xl font-bold tabular-nums text-foreground">
                  {
                    formatInrExactPaise(
                      selectedOrder.totalPaise,
                      selectedOrder.currency
                    ).formatted
                  }
                </SheetTitle>
                <SheetDescription className="mt-1 text-xs">
                  {formatPurchaseKindLabel(
                    selectedOrder.purchaseKind,
                    workspace
                  )}{" "}
                  · {selectedOrder.propertyIds.length} listing
                  {selectedOrder.propertyIds.length === 1 ? "" : "s"}
                </SheetDescription>
              </div>

              <div className="flex-1 space-y-4 overflow-y-auto px-6 py-5 text-xs">
                <p className="rounded-xl border border-border bg-warm/50 p-3.5 leading-relaxed text-foreground">
                  {getPaymentStatusMeta(selectedOrder.status).guidance}
                </p>

                {selectedOrder.failureReason ? (
                  <p className="rounded-xl border border-warning/40 bg-warning/10 p-3.5 leading-relaxed text-foreground">
                    {selectedOrder.failureReason}
                  </p>
                ) : null}

                <dl className="space-y-3 rounded-xl border border-border bg-surface p-4">
                  <div className="flex items-start justify-between gap-3">
                    <dt className="text-muted-foreground">Transaction Ref</dt>
                    <dd className="flex items-center gap-1.5 text-right font-mono font-medium text-foreground">
                      <span className="break-all">{selectedOrder._id}</span>
                      <CopyReferenceButton
                        value={selectedOrder._id}
                        label="transaction reference"
                      />
                    </dd>
                  </div>
                  <div className="flex items-start justify-between gap-3">
                    <dt className="text-muted-foreground">Razorpay Order ID</dt>
                    <dd className="text-right font-mono text-foreground">
                      {selectedOrder.razorpayOrderId ?? "Awaiting reconciliation"}
                    </dd>
                  </div>
                  <div className="flex items-start justify-between gap-3">
                    <dt className="text-muted-foreground">Payment ID</dt>
                    <dd className="text-right font-mono text-foreground">
                      {selectedOrder.paymentId ?? "Not confirmed"}
                    </dd>
                  </div>
                  <div className="flex items-start justify-between gap-3">
                    <dt className="text-muted-foreground">Recorded Date</dt>
                    <dd suppressHydrationWarning className="text-right tabular-nums text-foreground">
                      {formatCommercialDateIst(
                        selectedOrder.capturedAt ?? selectedOrder.createdAt,
                        true
                      )}{" "}
                      IST
                    </dd>
                  </div>
                  {typeof selectedOrder.subtotalPaise === "number" ? (
                    <div className="flex items-start justify-between gap-3 border-t border-border pt-3">
                      <dt className="text-muted-foreground">Subtotal</dt>
                      <dd className="font-semibold tabular-nums text-foreground">
                        {
                          formatInrExactPaise(
                            selectedOrder.subtotalPaise,
                            selectedOrder.currency
                          ).formatted
                        }
                      </dd>
                    </div>
                  ) : null}
                  {typeof selectedOrder.taxPaise === "number" ? (
                    <div className="flex items-start justify-between gap-3">
                      <dt className="text-muted-foreground">
                        {selectedOrder.taxLabel || "Taxes"}
                      </dt>
                      <dd className="font-semibold tabular-nums text-foreground">
                        {
                          formatInrExactPaise(
                            selectedOrder.taxPaise,
                            selectedOrder.currency
                          ).formatted
                        }
                      </dd>
                    </div>
                  ) : null}
                </dl>

                <CommercialAcknowledgementNotice />
              </div>

              <div className="flex flex-wrap items-center gap-2.5 border-t border-border bg-warm/45 px-6 py-4">
                <Button asChild className="h-10 flex-1 gap-1.5 text-xs">
                  <Link href={`${dashboardBase}/payments/${selectedOrder._id}`}>
                    <span>Open Full Transaction &amp; Listings</span>
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </Button>
                {selectedOrder.status === "CAPTURED" ? (
                  <Button
                    asChild
                    variant="outline"
                    className="h-10 gap-1.5 text-xs"
                  >
                    <a href={`/api/payments/${selectedOrder._id}/receipt`}>
                      <Download className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Acknowledgement</span>
                    </a>
                  </Button>
                ) : null}
              </div>
            </>
          ) : null}
        </SheetContent>
      </Sheet>
    </div>
  );
}
