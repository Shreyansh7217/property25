"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowUpRight,
  Building2,
  CheckCircle2,
  Clock3,
  Download,
  History,
  LifeBuoy,
  Loader2,
  RefreshCw,
  RotateCcw,
  Send,
  XCircle,
} from "lucide-react";
import {
  CommercialAcknowledgementNotice,
  CopyReferenceButton,
  DuplicatePaymentGuardBanner,
  PaymentStatusBadge,
  formatCommercialDateIst,
  formatEntitlementItemStatus,
  formatInrExactPaise,
  formatPaymentMethodLabel,
  formatPurchaseKindLabel,
} from "@/components/broker/broker-commercial-primitives";
import { listingRequest } from "@/components/broker/listing-checkout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils/cn";

export interface ListingPaymentDetailData {
  _id: string;
  batchId: string;
  purchaseKind?: "INITIAL" | "RENEWAL";
  periods?: {
    propertyId: string;
    status: string;
    startsAt?: string | null;
    expiresAt: string | null;
  }[];
  status: string;
  razorpayOrderId?: string | null;
  paymentId?: string | null;
  unitAmountPaise?: number;
  subtotalPaise?: number;
  taxPaise?: number;
  taxLabel?: string;
  totalPaise: number;
  currency: string;
  propertyIds: string[];
  createdAt: string;
  capturedAt?: string | null;
  failureReason?: string | null;
  items: {
    _id: string;
    propertyId: string;
    status: string;
    feePaise: number;
  }[];
  attempts: {
    paymentId: string;
    status: string;
    method?: string | null;
    amountPaise?: number;
    capturedAt?: string | null;
    createdAt?: string | null;
  }[];
}

export function ListingPaymentDetail({
  workspace = "broker",
  initialOrder,
  viewContext = "detail",
  onRefreshOrder,
  onSubmitPaidListings,
}: {
  workspace?: "broker" | "owner";
  initialOrder: ListingPaymentDetailData;
  viewContext?: "detail" | "success" | "failed";
  /** Optional overrides for isolated unit tests & dev showroom */
  onRefreshOrder?: (orderId: string) => Promise<ListingPaymentDetailData>;
  onSubmitPaidListings?: (
    orderId: string
  ) => Promise<{
    results: { submitted: boolean; message?: string }[];
    updatedOrder?: ListingPaymentDetailData;
  }>;
}) {
  const dashboardBase = `/dashboard/${workspace}`;

  const [order, setOrder] =
    React.useState<ListingPaymentDetailData>(initialOrder);
  const [busyAction, setBusyAction] = React.useState<
    "refresh" | "submit" | null
  >(null);
  const [feedback, setFeedback] = React.useState<{
    type: "success" | "info" | "error";
    text: string;
  } | null>(null);
  const router = useRouter();

  async function refresh() {
    setBusyAction("refresh");
    setFeedback(null);
    try {
      const updated = onRefreshOrder
        ? await onRefreshOrder(order._id)
        : await listingRequest<ListingPaymentDetailData>(
            `/api/payments/${order._id}`,
            {},
            "POST"
          );
      setOrder(updated);
      setFeedback({
        type: "info",
        text: "Payment status reconciled directly with Razorpay.",
      });
    } catch (e) {
      setFeedback({
        type: "error",
        text: (e as Error).message,
      });
    } finally {
      setBusyAction(null);
    }
  }

  async function submit() {
    setBusyAction("submit");
    setFeedback(null);
    try {
      if (onSubmitPaidListings) {
        const res = await onSubmitPaidListings(order._id);
        setFeedback({
          type: res.results.every((r) => r.submitted) ? "success" : "info",
          text: res.results.every((r) => r.submitted)
            ? "Your listings are now pending admin approval."
            : res.results
                .filter((r) => !r.submitted)
                .map((r) => r.message)
                .join(" "),
        });
        if (res.updatedOrder) setOrder(res.updatedOrder);
      } else {
        const result = await listingRequest<{
          results: { submitted: boolean; message?: string }[];
        }>(`/api/payments/${order._id}/submit`, {});
        setFeedback({
          type: result.results.every((r) => r.submitted) ? "success" : "info",
          text: result.results.every((r) => r.submitted)
            ? "Your listings are now pending admin approval."
            : result.results
                .filter((r) => !r.submitted)
                .map((r) => r.message)
                .join(" "),
        });
        setOrder(
          await listingRequest<ListingPaymentDetailData>(
            `/api/payments/${order._id}`,
            undefined,
            "GET"
          )
        );
        router.refresh();
      }
    } catch (e) {
      setFeedback({
        type: "error",
        text: (e as Error).message,
      });
    } finally {
      setBusyAction(null);
    }
  }

  const paid = order.status === "CAPTURED";
  const isFailed = order.status === "FAILED";
  const isRefunded = ["REFUNDED", "PARTIALLY_REFUNDED"].includes(order.status);
  const isUncertain = ["PENDING", "CREATING"].includes(order.status);
  const allSubmitted =
    order.items.length > 0 &&
    order.items.every((item) => item.status === "SUBMITTED");
  const hasPaidUnsubmitted = order.items.some((item) => item.status === "PAID");

  const primaryAttempt =
    order.attempts.find((a) => a.paymentId === order.paymentId) ??
    order.attempts[order.attempts.length - 1] ??
    null;

  const totalMoney = formatInrExactPaise(order.totalPaise, order.currency);

  // Build chronological timeline STRICTLY from real persisted timestamps & attempts (never fabricated)
  const timelineEvents: Array<{
    id: string;
    title: string;
    detail: string;
    timestamp: string | null;
    tone: "success" | "warning" | "destructive" | "neutral";
  }> = [
    {
      id: "order-created",
      title: "Payment Order Created",
      detail: order.razorpayOrderId
        ? `Linked to Razorpay order ${order.razorpayOrderId} (${order.propertyIds.length} listing${order.propertyIds.length === 1 ? "" : "s"}).`
        : "Local payment order initialized; awaiting Razorpay order reconciliation.",
      timestamp: order.createdAt,
      tone: "neutral",
    },
  ];

  for (const attempt of order.attempts) {
    timelineEvents.push({
      id: `attempt-${attempt.paymentId}`,
      title: `Razorpay Attempt · ${attempt.status.replaceAll("_", " ").replace(/\b\w/g, (c) => c.toUpperCase())}`,
      detail: `Payment ID ${attempt.paymentId}${
        attempt.method ? ` via ${formatPaymentMethodLabel(attempt.method)}` : ""
      }.`,
      timestamp: attempt.capturedAt ?? attempt.createdAt ?? null,
      tone:
        attempt.status === "captured"
          ? "success"
          : attempt.status === "failed"
            ? "destructive"
            : "warning",
    });
  }

  if (paid && order.capturedAt) {
    timelineEvents.push({
      id: "payment-captured",
      title: "Payment Verified & Captured",
      detail: allSubmitted
        ? "Entitlement confirmed and properties submitted to moderation queue."
        : "Entitlement confirmed. Ready to submit paid properties for admin approval.",
      timestamp: order.capturedAt,
      tone: "success",
    });
  }

  if (isRefunded) {
    timelineEvents.push({
      id: "refund-recorded",
      title:
        order.status === "PARTIALLY_REFUNDED"
          ? "Partial Refund Recorded"
          : "Full Refund Recorded",
      detail:
        "Refund reconciled from Razorpay; unconsumed listing allocations and periods revoked per platform rules.",
      timestamp: null,
      tone: "neutral",
    });
  }

  const heroTitle =
    paid && viewContext === "success"
      ? "Payment Confirmed"
      : paid
        ? "Payment Successful"
        : isFailed
          ? "Payment Failed"
          : isRefunded
            ? order.status === "PARTIALLY_REFUNDED"
              ? "Partially Refunded Payment"
              : "Refunded Payment"
            : order.status === "CREATING"
              ? "Reconciling Gateway Order"
              : "Awaiting Payment Confirmation";

  const heroDescription =
    paid && order.purchaseKind === "RENEWAL"
      ? "Your 30-day renewal payment is verified and captured. Approved properties receive 30 additional days of visibility; properties awaiting moderation begin their 30-day window upon publication."
      : paid
        ? allSubmitted
          ? "Your listing payment is verified and captured by Razorpay, and all included properties have been submitted for Property25 admin approval."
          : "Your listing payment is verified and captured, while property submission is still pending. Submit your paid listings below to enter admin moderation."
        : isFailed
          ? "This payment attempt did not succeed. Your property drafts and batch allocation remain saved—check live status first or continue this exact order safely."
          : isRefunded
            ? "A refund has been reconciled on this transaction. Associated unconsumed listing allocations and active listing periods have been updated accordingly."
            : "We have not yet confirmed capture for this order. Your drafts remain saved—reconcile with Razorpay before attempting another payment.";

  const periodByPropertyId = new Map(
    (order.periods ?? []).map((p) => [p.propertyId, p])
  );

  return (
    <div
      className="mx-auto max-w-4xl space-y-5"
      data-testid="broker-payment-detail"
    >
      {/* Top Breadcrumb Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link
          href={`${dashboardBase}/payments`}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>
            {workspace === "owner"
              ? "Back to Listing Plan & Payments"
              : "Back to Payments & Billing"}
          </span>
        </Link>
        <Badge variant="outline" className="bg-warm/60 font-mono text-[11px]">
          Ref: {order._id.slice(0, 12)}
        </Badge>
      </div>

      {/* 1. Primary Payment Status & Amount Card */}
      <section className="rounded-2xl border border-border bg-surface p-5 shadow-subtle sm:p-7">
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-start">
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <div
                className={cn(
                  "flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border",
                  paid
                    ? "border-success/30 bg-success/10 text-success"
                    : isFailed
                      ? "border-destructive/30 bg-destructive/10 text-destructive"
                      : isRefunded
                        ? "border-border bg-surface-muted text-slate-blue-700"
                        : "border-warning/35 bg-warning/10 text-warning"
                )}
              >
                {paid ? (
                  <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
                ) : isFailed ? (
                  <XCircle className="h-6 w-6" aria-hidden="true" />
                ) : isRefunded ? (
                  <RotateCcw className="h-6 w-6" aria-hidden="true" />
                ) : (
                  <Clock3 className="h-6 w-6" aria-hidden="true" />
                )}
              </div>
              <div>
                <PaymentStatusBadge status={order.status} />
                <h1 className="mt-1 font-display text-2xl font-bold tracking-[-0.02em] text-foreground sm:text-[28px]">
                  {heroTitle}
                </h1>
              </div>
            </div>

            <p className="max-w-2xl text-xs leading-relaxed text-muted-foreground sm:text-sm">
              {heroDescription}
            </p>
          </div>

          <div className="shrink-0 rounded-xl border border-border bg-warm/50 px-5 py-4 text-left sm:text-right">
            <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted-foreground">
              {paid ? "Amount Paid" : "Order Amount"}
            </p>
            <p
              aria-label={totalMoney.accessibleFull}
              className="mt-1 font-display text-3xl font-bold tabular-nums text-primary sm:text-[38px]"
            >
              {totalMoney.formatted}
            </p>
            <p className="mt-0.5 text-[11px] font-medium text-slate-blue-700">
              {formatPurchaseKindLabel(order.purchaseKind, workspace)}
            </p>
          </div>
        </div>

        {/* Duplicate Payment Protection Banner for Uncertain / Reconciling Orders */}
        {isUncertain ? (
          <div className="mt-5">
            <DuplicatePaymentGuardBanner referenceId={order._id} />
          </div>
        ) : null}

        {/* Safe Provider Failure Explanation */}
        {order.failureReason ? (
          <div
            role="alert"
            className="mt-5 flex items-start gap-2.5 rounded-xl border border-warning/40 bg-warning/10 p-3.5 text-xs text-foreground"
          >
            <AlertTriangle
              className="mt-0.5 h-4 w-4 shrink-0 text-warning"
              aria-hidden="true"
            />
            <p className="leading-relaxed">{order.failureReason}</p>
          </div>
        ) : null}

        {/* Authoritative Financial Metadata Grid */}
        <dl className="mt-6 grid gap-4 border-t border-border pt-6 text-xs sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <dt className="text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
              Transaction Reference
            </dt>
            <dd className="mt-1 flex flex-wrap items-center gap-1.5 font-mono font-medium text-foreground">
              <span className="break-all">{order._id}</span>
              <CopyReferenceButton value={order._id} label="transaction reference" />
            </dd>
          </div>

          <div>
            <dt className="text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
              Razorpay Order ID
            </dt>
            <dd className="mt-1 flex flex-wrap items-center gap-1.5 font-mono font-medium text-foreground">
              <span className="break-all">
                {order.razorpayOrderId ?? "Awaiting reconciliation"}
              </span>
              {order.razorpayOrderId ? (
                <CopyReferenceButton
                  value={order.razorpayOrderId}
                  label="Razorpay order ID"
                />
              ) : null}
            </dd>
          </div>

          <div>
            <dt className="text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
              Razorpay Payment ID
            </dt>
            <dd className="mt-1 flex flex-wrap items-center gap-1.5 font-mono font-medium text-foreground">
              <span className="break-all">
                {order.paymentId ?? "Not confirmed"}
              </span>
              {order.paymentId ? (
                <CopyReferenceButton
                  value={order.paymentId}
                  label="Razorpay payment ID"
                />
              ) : null}
            </dd>
          </div>

          <div>
            <dt className="text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
              Payment Method
            </dt>
            <dd className="mt-1 font-semibold text-foreground">
              {formatPaymentMethodLabel(primaryAttempt?.method)}
            </dd>
          </div>

          <div>
            <dt className="text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
              Recorded Date (IST)
            </dt>
            <dd suppressHydrationWarning className="mt-1 font-semibold tabular-nums text-foreground">
              {formatCommercialDateIst(order.capturedAt ?? order.createdAt, true)}{" "}
              IST
            </dd>
          </div>

          <div>
            <dt className="text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
              Listings Covered
            </dt>
            <dd className="mt-1 font-semibold tabular-nums text-foreground">
              {order.propertyIds.length} propert
              {order.propertyIds.length === 1 ? "y" : "ies"} · {order.currency}
            </dd>
          </div>
        </dl>

        {/* Server Subtotal / Tax / Total Breakdown (when present) */}
        {typeof order.subtotalPaise === "number" ? (
          <div className="mt-5 rounded-xl border border-border bg-warm/35 p-4 text-xs">
            <div className="grid gap-2 sm:grid-cols-3">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.1em] text-muted-foreground">
                  Subtotal
                </p>
                <p className="mt-0.5 font-semibold tabular-nums text-foreground">
                  {formatInrExactPaise(order.subtotalPaise, order.currency).formatted}
                </p>
              </div>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.1em] text-muted-foreground">
                  {order.taxLabel || "Taxes"}
                </p>
                <p className="mt-0.5 font-semibold tabular-nums text-foreground">
                  {formatInrExactPaise(order.taxPaise ?? 0, order.currency).formatted}
                </p>
              </div>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.1em] text-muted-foreground">
                  Total ({order.currency})
                </p>
                <p className="mt-0.5 font-display text-sm font-bold tabular-nums text-primary">
                  {totalMoney.formatted}
                </p>
              </div>
            </div>
          </div>
        ) : null}

        {/* Action Toolbar */}
        <div className="mt-6 flex flex-wrap items-center gap-2.5 border-t border-border pt-5">
          {paid && hasPaidUnsubmitted ? (
            <Button
              type="button"
              disabled={busyAction !== null}
              onClick={() => void submit()}
              className="h-10 gap-1.5 text-xs font-semibold"
            >
              {busyAction === "submit" ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <Send className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>Submit Paid Listings for Approval</span>
            </Button>
          ) : null}

          {paid ? (
            <Button
              asChild
              variant={hasPaidUnsubmitted ? "outline" : "default"}
              className="h-10 gap-1.5 text-xs font-semibold"
            >
              <a href={`/api/payments/${order._id}/receipt`}>
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Download Payment Acknowledgement</span>
              </a>
            </Button>
          ) : null}

          {order.razorpayOrderId ? (
            <Button
              type="button"
              disabled={busyAction !== null}
              onClick={() => void refresh()}
              variant="outline"
              className="h-10 gap-1.5 text-xs font-semibold"
            >
              {busyAction === "refresh" ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>Check Payment Status</span>
            </Button>
          ) : null}

          {["PENDING", "FAILED"].includes(order.status) ? (
            <Button
              asChild
              variant={isFailed ? "default" : "outline"}
              className="h-10 gap-1.5 text-xs font-semibold"
            >
              <Link
                href={`${dashboardBase}/listing-checkout?batch=${order.batchId}`}
              >
                <span>Continue Same Payment Order</span>
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </Button>
          ) : null}

          <Button asChild variant="outline" className="h-10 gap-1.5 text-xs">
            <Link href={`${dashboardBase}/properties`}>
              <Building2 className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
              <span>My Properties</span>
            </Link>
          </Button>

          {!paid ? (
            <Button asChild variant="ghost" className="h-10 gap-1.5 text-xs text-slate-blue-700">
              <Link href={workspace === "owner" ? "/dashboard/support" : "/dashboard/broker/support"}>
                <LifeBuoy className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Billing Support</span>
              </Link>
            </Button>
          ) : null}
        </div>

        {/* Action Status Feedback */}
        {feedback ? (
          <div
            role={feedback.type === "error" ? "alert" : "status"}
            className={cn(
              "mt-4 rounded-xl border px-4 py-3 text-xs font-medium",
              feedback.type === "error"
                ? "border-destructive/35 bg-destructive/10 text-destructive"
                : feedback.type === "success"
                  ? "border-success/35 bg-success/10 text-success"
                  : "border-border bg-warm/60 text-foreground"
            )}
          >
            {feedback.text}
          </div>
        ) : null}
      </section>

      {/* 2. Related Listings & Commercial Entitlement Table */}
      <section className="rounded-2xl border border-border bg-surface p-5 shadow-subtle sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
          <div>
            <h2 className="font-display text-base font-bold text-foreground">
              Related Listings &amp; Entitlements ({order.items.length})
            </h2>
            <p className="text-xs text-muted-foreground">
              Individual property fee allocations and 30-day visibility periods
              linked to this payment.
            </p>
          </div>
        </div>

        {order.items.length === 0 ? (
          <p className="py-6 text-center text-xs text-muted-foreground">
            No individual property allocations recorded on this order yet.
          </p>
        ) : (
          <div className="divide-y divide-border">
            {order.items.map((item) => {
              const entitlement = formatEntitlementItemStatus(item.status);
              const period = periodByPropertyId.get(item.propertyId);
              return (
                <div
                  key={item._id}
                  className="flex flex-col justify-between gap-3 py-3.5 text-xs sm:flex-row sm:items-center"
                >
                  <div className="min-w-0 space-y-1">
                    <Link
                      className="inline-flex items-center gap-1 font-semibold text-primary hover:underline"
                      href={`${dashboardBase}/properties/${item.propertyId}`}
                    >
                      <span>Open Property</span>
                      <span className="font-mono text-[11px] text-muted-foreground">
                        ({item.propertyId.slice(0, 10)})
                      </span>
                      <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                    </Link>

                    {period ? (
                      <p
                        suppressHydrationWarning
                        className="text-[11px] text-muted-foreground"
                      >
                        {period.status === "REVOKED"
                          ? "Visibility period revoked"
                          : period.expiresAt
                            ? `Visible until ${formatCommercialDateIst(period.expiresAt, true)} IST`
                            : "30 days live from admin publication"}
                      </p>
                    ) : null}
                  </div>

                  <div className="flex flex-wrap items-center gap-3 sm:justify-end">
                    <Badge
                      variant="outline"
                      className={cn(
                        "whitespace-nowrap text-[10px] font-semibold",
                        entitlement.tone === "success" &&
                          "border-success/35 bg-success/10 text-success",
                        entitlement.tone === "warning" &&
                          "border-warning/40 bg-warning/10 text-warning",
                        entitlement.tone === "neutral" &&
                          "border-border bg-surface-muted text-slate-blue-700"
                      )}
                    >
                      {entitlement.label}
                    </Badge>
                    <span className="font-display text-sm font-bold tabular-nums text-foreground">
                      {formatInrExactPaise(item.feePaise, order.currency).formatted}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* 3. Recorded Payment Event Timeline */}
      <section className="rounded-2xl border border-border bg-surface p-5 shadow-subtle sm:p-6">
        <div className="mb-4 border-b border-border pb-3">
          <h2 className="flex items-center gap-2 font-display text-base font-bold text-foreground">
            <History className="h-4 w-4 text-primary" aria-hidden="true" />
            <span>Recorded Payment Timeline</span>
          </h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Actual persisted order, Razorpay attempt, and settlement events.
          </p>
        </div>

        <ol className="relative space-y-3 pl-5 before:absolute before:bottom-2 before:left-[11px] before:top-2 before:w-px before:bg-border">
          {timelineEvents.map((ev) => (
            <li key={ev.id} className="relative">
              <span
                aria-hidden="true"
                className={cn(
                  "absolute -left-5 mt-1 flex h-[22px] w-[22px] items-center justify-center rounded-full border",
                  ev.tone === "success" &&
                    "border-success/35 bg-success/10 text-success",
                  ev.tone === "warning" &&
                    "border-warning/40 bg-warning/10 text-warning",
                  ev.tone === "destructive" &&
                    "border-destructive/35 bg-destructive/10 text-destructive",
                  ev.tone === "neutral" &&
                    "border-primary/25 bg-primary-subtle text-primary"
                )}
              >
                <History className="h-3 w-3" />
              </span>
              <div className="rounded-xl border border-border bg-warm/35 p-3.5 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-semibold text-foreground">{ev.title}</p>
                  {ev.timestamp ? (
                    <span
                      suppressHydrationWarning
                      className="text-[11px] tabular-nums text-muted-foreground"
                    >
                      {formatCommercialDateIst(ev.timestamp, true)} IST
                    </span>
                  ) : null}
                </div>
                <p className="mt-1 leading-relaxed text-muted-foreground">
                  {ev.detail}
                </p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      {/* 4. Legal Payment Acknowledgement Disclosure */}
      <CommercialAcknowledgementNotice />
    </div>
  );
}
