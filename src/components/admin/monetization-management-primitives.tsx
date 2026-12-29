"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  CreditCard,
  Crown,
  IndianRupee,
  Layers,
  Lock,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Table2,
  Tag,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { showActiveTab } from "@/components/admin/show-active-tab";
import { cn } from "@/lib/utils/cn";
import type { RazorpayConfigStatus } from "@/modules/billing/razorpay-adapter";
import { formatCodeWords } from "@/lib/property/listing-words";

export type MonetizationSubnavSection =
  | "payments"
  | "plans"
  | "subscriptions"
  | "listing-pricing"
  | "early-access";

const MONETIZATION_SUBNAV_ITEMS: Array<{
  id: MonetizationSubnavSection;
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: "payments", label: "Revenue & Payments", href: "/admin/payments", icon: CreditCard },
  { id: "plans", label: "Membership Plans", href: "/admin/billing/plans", icon: Layers },
  { id: "subscriptions", label: "Subscriptions", href: "/admin/subscriptions", icon: Crown },
  {
    id: "listing-pricing",
    label: "Paid Listing Pricing",
    href: "/admin/settings/listing-pricing",
    icon: Tag,
  },
  {
    id: "early-access",
    label: "₹25 Campaign",
    href: "/admin/leads/early-access",
    icon: Sparkles,
  },
];

export function AdminMonetizationSubnav({
  active,
  discrepancyBadgeCount,
}: {
  active?: MonetizationSubnavSection;
  discrepancyBadgeCount?: number;
}) {
  return (
    <nav
      ref={showActiveTab}
      aria-label="Monetization and billing navigation"
      className="flex items-center justify-between gap-2 overflow-x-auto sm:flex-wrap sm:overflow-visible rounded-xl border border-p25-neutral-200 bg-surface px-2.5 py-2 shadow-subtle"
    >
      <div className="flex items-center gap-1 sm:flex-wrap">
        {MONETIZATION_SUBNAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isCurrent = item.id === active;
          return (
            <Link
              key={item.id}
              href={item.href}
              aria-current={isCurrent ? "page" : undefined}
              className={cn(
                "inline-flex shrink-0 h-8 items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                isCurrent
                  ? "bg-burgundy-700 text-white shadow-subtle"
                  : "text-slate-blue-700 hover:bg-ivory-100 hover:text-p25-neutral-900"
              )}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{item.label}</span>
              {item.id === "payments" &&
              typeof discrepancyBadgeCount === "number" &&
              discrepancyBadgeCount > 0 ? (
                <span
                  className={cn(
                    "ml-0.5 rounded-full px-1.5 py-0.5 text-[10px] font-bold leading-none tabular-nums",
                    isCurrent ? "bg-white/20 text-white" : "bg-amber-100 text-amber-900"
                  )}
                >
                  {discrepancyBadgeCount}
                </span>
              ) : null}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

/**
 * Exact integer-paise formatting in Indian Rupees without floating-point accumulation drift.
 */
export function formatInrPaise(paise: number | null | undefined): string {
  const safe = Number.isFinite(paise) ? Math.round(Number(paise)) : 0;
  const isNegative = safe < 0;
  const abs = Math.abs(safe);
  const rupees = Math.floor(abs / 100);
  const remPaise = abs % 100;
  const formattedRupees = rupees.toLocaleString("en-IN");
  const formattedPaise = String(remPaise).padStart(2, "0");
  return `${isNegative ? "-" : ""}₹${formattedRupees}.${formattedPaise}`;
}

export function formatFinanceIstDateTime(value: string | Date | null | undefined): string {
  if (!value) return "—";
  try {
    const dt = new Date(value);
    if (Number.isNaN(dt.getTime())) return "—";
    return new Intl.DateTimeFormat("en-IN", {
      timeZone: "Asia/Kolkata",
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(dt);
  } catch {
    return String(value).slice(0, 16);
  }
}

export function formatBillingModelLabel(model: string): string {
  const map: Record<string, string> = {
    SUBSCRIPTION: "Subscription",
    ONE_TIME_LISTING_PACKAGE: "Paid Listing Pack",
    FEATURED_PROMOTION: "Featured Placement",
    ADD_ON: "Add-On Capacity",
    ADVERTISING_PACKAGE: "Advertising Package",
    FREE_LISTING_POLICY: "Free Listing Policy",
  };
  return map[model] ?? model.replaceAll("_", " ");
}

export function PaymentStatusBadge({
  status,
  className,
}: {
  status: string;
  className?: string;
}) {
  const norm = String(status || "UNKNOWN").toUpperCase();
  let tone = "border-p25-neutral-300 bg-p25-neutral-100 text-p25-neutral-800";
  let dot = "bg-p25-neutral-500";

  if (
    [
      "PAID",
      "CAPTURED",
      "PROCESSED",
      "ACTIVE",
      "APPROVED_FOR_PUBLIC",
      "APPROVED",
      "ISSUED",
    ].includes(norm)
  ) {
    tone = "border-emerald-200 bg-emerald-50 text-emerald-800";
    dot = "bg-emerald-600";
  } else if (
    [
      "CREATED",
      "CREATING",
      "PENDING",
      "PENDING_PAYMENT",
      "AUTHORIZED",
      "REQUESTED",
      "APPROVED_PENDING_PROVIDER",
      "PROVIDER_SUBMITTED",
      "REVIEW_PENDING",
      "PAST_DUE",
      "PARTIALLY_REFUNDED",
      "PARTIALLY_CREDITED",
      "NEEDS_RECONCILIATION",
    ].includes(norm)
  ) {
    tone = "border-amber-200 bg-amber-50 text-amber-900";
    dot = "bg-amber-600";
  } else if (
    ["FAILED", "REJECTED", "DISPUTED", "REVOKED", "VOID", "LIVE_MODE_BLOCKED"].includes(norm)
  ) {
    tone = "border-rose-200 bg-rose-50 text-rose-800";
    dot = "bg-rose-600";
  } else if (["REFUNDED", "CREDITED", "CANCELLED", "EXPIRED", "ARCHIVED", "DRAFT"].includes(norm)) {
    tone = "border-slate-blue-200 bg-slate-blue-50 text-slate-blue-700";
    dot = "bg-slate-blue-600";
  }

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[10.5px] font-semibold leading-4 whitespace-nowrap",
        tone,
        className
      )}
    >
      <span className={cn("h-1.5 w-1.5 shrink-0 rounded-full", dot)} aria-hidden="true" />
      <span>{formatCodeWords(norm)}</span>
    </span>
  );
}

export function GatewayHealthPanel({
  gatewayStatus,
  recentWebhookCount = 0,
  lastVerifiedWebhookAt,
}: {
  gatewayStatus: RazorpayConfigStatus;
  recentWebhookCount?: number;
  lastVerifiedWebhookAt?: string | null;
}) {
  const isHealthy = gatewayStatus.configured;
  return (
    <section
      data-testid="gateway-health-panel"
      className={cn(
        "rounded-xl border p-4 shadow-subtle",
        isHealthy
          ? "border-p25-neutral-200 bg-surface"
          : "border-amber-200 bg-amber-50/70"
      )}
    >
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-start gap-2.5">
          <span
            className={cn(
              "mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border",
              isHealthy
                ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                : "border-amber-300 bg-surface text-amber-800"
            )}
          >
            {isHealthy ? (
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            ) : (
              <AlertTriangle className="h-4 w-4" aria-hidden="true" />
            )}
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-xs font-bold text-p25-neutral-900">
                Payment Gateway: {gatewayStatus.provider}
              </p>
              <PaymentStatusBadge status={gatewayStatus.status} />
              <span className="rounded border border-p25-neutral-200 bg-ivory-50 px-2 py-0.5 text-[10px] font-bold uppercase text-slate-blue-700">
                Mode: {gatewayStatus.mode}
              </span>
              <span className="rounded border border-p25-neutral-200 bg-surface px-2 py-0.5 text-[10px] font-semibold text-slate-blue-700">
                Live Mode: {gatewayStatus.liveModeApproved ? "APPROVED" : "DISABLED"}
              </span>
            </div>
            <p className="mt-1 text-[11.5px] leading-relaxed text-slate-blue-700">
              {gatewayStatus.message}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-[11px]">
          <span className="rounded-lg border border-p25-neutral-200 bg-ivory-50/80 px-2.5 py-1 font-mono text-p25-neutral-900">
            Key Prefix: {gatewayStatus.keyIdPrefix ?? "Not Set"}
          </span>
          <span className="rounded-lg border border-p25-neutral-200 bg-surface px-2.5 py-1 text-slate-blue-700">
            Key Secret:{" "}
            <strong className="text-p25-neutral-900">
              {gatewayStatus.hasKeySecret ? "Masked" : "Missing"}
            </strong>
          </span>
          <span className="rounded-lg border border-p25-neutral-200 bg-surface px-2.5 py-1 text-slate-blue-700">
            Webhook HMAC:{" "}
            <strong className="text-p25-neutral-900">
              {gatewayStatus.hasWebhookSecret ? "Configured" : "Missing"}
            </strong>
          </span>
          {recentWebhookCount > 0 ? (
            <span className="rounded-lg border border-p25-neutral-200 bg-surface px-2.5 py-1 text-slate-blue-700">
              Verified Events: <strong className="text-p25-neutral-900">{recentWebhookCount}</strong>
              {lastVerifiedWebhookAt ? ` (${formatFinanceIstDateTime(lastVerifiedWebhookAt)})` : ""}
            </span>
          ) : null}
        </div>
      </div>
    </section>
  );
}

export function RevenueTrendChart({
  data,
}: {
  data: Array<{
    date: string;
    capturedPaise: number;
    refundedPaise: number;
    count: number;
  }>;
}) {
  const [viewMode, setViewMode] = React.useState<"chart" | "table">("chart");

  if (!data || data.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-p25-neutral-300 bg-ivory-50/50 px-6 py-10 text-center">
        <BarChart3 className="h-5 w-5 text-slate-blue-600" aria-hidden="true" />
        <p className="mt-2 text-xs font-bold text-p25-neutral-900">
          No captured payment collections recorded yet
        </p>
        <p className="mt-1 max-w-md text-[11.5px] text-slate-blue-700">
          Daily bars appear after the first confirmed payment.
        </p>
      </div>
    );
  }

  const maxPaise = Math.max(
    1,
    ...data.map((d) => Math.max(d.capturedPaise, d.refundedPaise))
  );

  return (
    <div data-testid="revenue-trend-chart" className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-4 text-[11px] text-slate-blue-700">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-burgundy-700" aria-hidden="true" />
            <span>Gross Captured (INR)</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-amber-500" aria-hidden="true" />
            <span>Processed Refunds (INR)</span>
          </span>
        </div>

        <div className="inline-flex rounded-lg border border-p25-neutral-200 bg-ivory-50 p-0.5">
          <button
            type="button"
            onClick={() => setViewMode("chart")}
            className={cn(
              "inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-semibold transition",
              viewMode === "chart"
                ? "bg-burgundy-700 text-white"
                : "text-slate-blue-700 hover:text-p25-neutral-900"
            )}
          >
            <BarChart3 className="h-3 w-3" aria-hidden="true" />
            <span>Chart</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode("table")}
            className={cn(
              "inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-semibold transition",
              viewMode === "table"
                ? "bg-burgundy-700 text-white"
                : "text-slate-blue-700 hover:text-p25-neutral-900"
            )}
          >
            <Table2 className="h-3 w-3" aria-hidden="true" />
            <span>Table</span>
          </button>
        </div>
      </div>

      {viewMode === "chart" ? (
        <div className="overflow-x-auto pb-1">
          <div className="flex min-w-[240px] items-end gap-2 rounded-xl border border-p25-neutral-200 bg-ivory-50/40 px-2.5 pb-3 pt-6 sm:px-4">
            {data.map((row) => {
              const capHeight = Math.max(
                row.capturedPaise > 0 ? 8 : 2,
                Math.round((row.capturedPaise / maxPaise) * 124)
              );
              const refHeight =
                row.refundedPaise > 0
                  ? Math.max(6, Math.round((row.refundedPaise / maxPaise) * 124))
                  : 0;
              return (
                <div
                  key={row.date}
                  className="group flex flex-1 flex-col items-center gap-1.5"
                  title={`${row.date}: Captured ${formatInrPaise(row.capturedPaise)} (${row.count} txns) · Refunded ${formatInrPaise(row.refundedPaise)}`}
                >
                  <span className="text-[10px] font-semibold text-p25-neutral-900 tabular-nums">
                    {row.capturedPaise > 0
                      ? `₹${Math.round(row.capturedPaise / 100).toLocaleString("en-IN")}`
                      : "₹0"}
                  </span>
                  <div className="flex h-[126px] items-end gap-1">
                    <div
                      className="w-5 rounded-t-md bg-burgundy-700 transition-opacity group-hover:opacity-90 sm:w-7"
                      style={{ height: `${capHeight}px` }}
                    />
                    {refHeight > 0 ? (
                      <div
                        className="w-2.5 rounded-t-md bg-amber-500 sm:w-3.5"
                        style={{ height: `${refHeight}px` }}
                      />
                    ) : null}
                  </div>
                  <span className="font-mono text-[10px] text-slate-blue-700">
                    {row.date.slice(5)}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-p25-neutral-200">
          <table role="table" className="p25-card-table w-full min-w-[400px] border-collapse text-left text-xs">
            <thead className="border-b border-p25-neutral-200 bg-ivory-50 text-[10px] uppercase tracking-wider text-slate-blue-700">
              <tr>
                <th className="px-3 py-2 font-semibold">Date (IST)</th>
                <th className="px-3 py-2 text-right font-semibold">Txns</th>
                <th className="px-3 py-2 text-right font-semibold">Gross Captured</th>
                <th className="px-3 py-2 text-right font-semibold">Refunded</th>
              </tr>
            </thead>
            <tbody role="rowgroup" className="divide-y divide-p25-neutral-200 bg-surface">
              {data.map((row) => (
                <tr role="row" key={row.date}>
                  <td role="cell" className="px-3 py-2 font-mono text-p25-neutral-900">{row.date}</td>
                  <td role="cell" data-label="Txns" className="px-3 py-2 text-right tabular-nums text-slate-blue-700">
                    {row.count}
                  </td>
                  <td role="cell" data-label="Gross Captured" className="px-3 py-2 text-right font-semibold tabular-nums text-p25-neutral-900">
                    {formatInrPaise(row.capturedPaise)}
                  </td>
                  <td role="cell" data-label="Refunded" className="px-3 py-2 text-right tabular-nums text-amber-800">
                    {formatInrPaise(row.refundedPaise)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export function RevenueCategoryBreakdown({
  rows,
  totalGrossPaise,
}: {
  rows: Array<{ category: string; grossPaise: number; count: number }>;
  totalGrossPaise: number;
}) {
  if (!rows || rows.length === 0 || totalGrossPaise <= 0) {
    return (
      <div className="rounded-xl border border-dashed border-p25-neutral-300 bg-ivory-50/50 p-6 text-center text-xs text-slate-blue-700">
        No payments recorded yet. Property prices are never counted here.
      </div>
    );
  }

  return (
    <div data-testid="revenue-category-breakdown" className="space-y-3">
      {rows.map((row) => {
        const pct = Math.round((row.grossPaise / totalGrossPaise) * 100);
        return (
          <div key={row.category} className="space-y-1">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-p25-neutral-900">
                {formatBillingModelLabel(row.category)}
              </span>
              <span className="font-mono text-[11px] text-slate-blue-700 tabular-nums">
                {formatInrPaise(row.grossPaise)} ({row.count} · {pct}%)
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-p25-neutral-100">
              <div
                className="h-full rounded-full bg-burgundy-700"
                style={{ width: `${Math.max(4, pct)}%` }}
              />
            </div>
          </div>
        );
      })}
      <p className="pt-1 text-[10.5px] leading-relaxed text-slate-blue-700">
        Platform collections only (INR). Property listing sale/rent prices are never included in Property25 revenue totals.
      </p>
    </div>
  );
}

export function RefundConfirmationDialog({
  open,
  onOpenChange,
  refundSummary,
  decision,
  busy = false,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  refundSummary: {
    refundId: string;
    purchaseId: string;
    amountPaise: number;
    originalTotalPaise?: number;
    reason: string;
  } | null;
  decision: "APPROVE_AND_SUBMIT" | "REJECT";
  busy?: boolean;
  onConfirm: (notes: string) => void;
}) {
  const [notes, setNotes] = React.useState("");

  React.useEffect(() => {
    if (open) setNotes("");
  }, [open, refundSummary?.refundId, decision]);

  if (!refundSummary) return null;

  const isApprove = decision === "APPROVE_AND_SUBMIT";
  const exceedsBalance =
    typeof refundSummary.originalTotalPaise === "number" &&
    refundSummary.amountPaise > refundSummary.originalTotalPaise;
  const needsNotes = notes.trim().length < 5;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        data-testid="refund-confirmation-dialog"
        className="max-w-lg border-p25-neutral-200 bg-surface"
      >
        <DialogHeader>
          <DialogTitle className="font-display text-lg font-bold text-p25-neutral-900">
            {isApprove ? "Approve & Submit Gateway Refund" : "Reject Refund Request"}
          </DialogTitle>
          <DialogDescription className="text-xs leading-relaxed text-slate-blue-700">
            {isApprove
              ? "Approving sends the refund to the payment gateway. It stays pending until the gateway confirms it."
              : "Rejecting closes this refund request without returning funds and preserves all existing entitlements."}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3.5 py-1 text-xs">
          <div className="rounded-xl border border-p25-neutral-200 bg-ivory-50/70 p-3.5 space-y-1">
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-p25-neutral-900">
                Refund {refundSummary.refundId}
              </span>
              <span className="font-display text-base font-bold text-burgundy-700 tabular-nums">
                {formatInrPaise(refundSummary.amountPaise)}
              </span>
            </div>
            <p className="font-mono text-[11px] text-slate-blue-700">
              Purchase: {refundSummary.purchaseId}
              {typeof refundSummary.originalTotalPaise === "number"
                ? ` · Original Paid: ${formatInrPaise(refundSummary.originalTotalPaise)}`
                : ""}
            </p>
            <p className="text-[11px] text-slate-blue-700">
              Requested Reason: <strong className="text-p25-neutral-900">{refundSummary.reason}</strong>
            </p>
          </div>

          {exceedsBalance ? (
            <div
              role="alert"
              className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-[11.5px] font-semibold text-rose-800"
            >
              Blocked: Refund amount exceeds the original paid transaction total.
            </div>
          ) : null}

          <label className="block space-y-1.5 font-semibold text-p25-neutral-900">
            <span>
              Administrator Review Notes{" "}
              <span className="font-normal text-slate-blue-700">(required, min 5 chars)</span>
            </span>
            <textarea
              rows={3}
              maxLength={500}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Document policy verification, entitlement impact check, or rejection reason..."
              className="w-full rounded-xl border border-p25-neutral-200 bg-surface px-3 py-2 text-xs text-p25-neutral-900 focus:border-burgundy-700 focus:outline-none focus:ring-2 focus:ring-ring/20"
            />
          </label>

          <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-[11px] leading-relaxed text-amber-950">
            <strong>Audit &amp; Entitlement Consequence:</strong>{" "}
            {isApprove
              ? "This is recorded in the audit log. Once the gateway confirms, unused listing slots are taken back and a credit note is made."
              : "This rejection decision is logged permanently in the billing audit trail."}
          </div>
        </div>

        <DialogFooter className="gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={busy}
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button
            type="button"
            size="sm"
            disabled={busy || needsNotes || exceedsBalance}
            onClick={() => onConfirm(notes.trim())}
            className={cn(
              "gap-1.5 text-white",
              isApprove
                ? "bg-burgundy-700 hover:bg-burgundy-800"
                : "bg-slate-blue-700 hover:bg-slate-blue-800"
            )}
          >
            <RefreshCw className={cn("h-3.5 w-3.5", busy && "animate-spin")} aria-hidden="true" />
            <span>
              {busy
                ? "Processing..."
                : isApprove
                  ? "Confirm Gateway Refund"
                  : "Confirm Rejection"}
            </span>
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function SubscriptionActionDialog({
  open,
  onOpenChange,
  subscriptionSummary,
  action,
  busy = false,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  subscriptionSummary: {
    id: string;
    subscriptionId: string;
    planName: string;
    status: string;
    periodEnd: string;
  } | null;
  action: "MARK_PAST_DUE" | "CANCEL" | "EXPIRE";
  busy?: boolean;
  onConfirm: (reason: string) => void;
}) {
  const [reason, setReason] = React.useState("");

  React.useEffect(() => {
    if (open) setReason("");
  }, [open, subscriptionSummary?.id, action]);

  if (!subscriptionSummary) return null;

  const titleMap = {
    MARK_PAST_DUE: "Mark Subscription Past Due",
    CANCEL: "Cancel Subscription",
    EXPIRE: "Expire Subscription Safely",
  };
  const needsReason = reason.trim().length < 5;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        data-testid="subscription-action-dialog"
        className="max-w-lg border-p25-neutral-200 bg-surface"
      >
        <DialogHeader>
          <DialogTitle className="font-display text-lg font-bold text-p25-neutral-900">
            {titleMap[action]}
          </DialogTitle>
          <DialogDescription className="text-xs leading-relaxed text-slate-blue-700">
            Controlled administrative lifecycle transition. Unpaid subscriptions are never forced into paid status, and account status remains independent.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3.5 py-1 text-xs">
          <div className="rounded-xl border border-p25-neutral-200 bg-ivory-50/70 p-3.5 space-y-1">
            <p className="font-semibold text-p25-neutral-900">{subscriptionSummary.planName}</p>
            <p className="font-mono text-[11px] text-slate-blue-700">
              ID: {subscriptionSummary.subscriptionId} · Current: {subscriptionSummary.status}
            </p>
            <p className="text-[11px] text-slate-blue-700">
              Current Period Ends: {subscriptionSummary.periodEnd}
            </p>
          </div>

          <label className="block space-y-1.5 font-semibold text-p25-neutral-900">
            <span>
              Operational Reason{" "}
              <span className="font-normal text-slate-blue-700">(required, min 5 chars)</span>
            </span>
            <textarea
              rows={3}
              maxLength={400}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Document billing support ticket, payment failure, or customer cancellation request..."
              className="w-full rounded-xl border border-p25-neutral-200 bg-surface px-3 py-2 text-xs text-p25-neutral-900 focus:border-burgundy-700 focus:outline-none focus:ring-2 focus:ring-ring/20"
            />
          </label>
        </div>

        <DialogFooter className="gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={busy}
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button
            type="button"
            size="sm"
            disabled={busy || needsReason}
            onClick={() => onConfirm(reason.trim())}
            className="gap-1.5 bg-burgundy-700 text-white hover:bg-burgundy-800"
          >
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{busy ? "Applying..." : "Confirm Transition"}</span>
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

const LOCKED_MONETIZATION_CAPABILITIES = [
  "Coupons & Promotional Codes",
  "Paid Lead Packages",
  "Broker & Customer Wallets",
  "Automated Bank Settlements & Payouts",
  "External Accounting & Automated GST Filing",
  "Dynamic & Usage-Based Billing",
  "Automated Payment Recovery & Chargebacks",
  "Multi-Gateway Routing & Multi-Currency",
  "Predictive Revenue Forecasting",
] as const;

export function LockedMonetizationCapabilitiesCard() {
  return (
    <div
      data-testid="locked-monetization-capabilities"
      className="rounded-xl border border-dashed border-p25-neutral-300 bg-ivory-50/60 p-4"
    >
      <div className="flex items-center gap-2 text-xs font-bold text-burgundy-700">
        <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>Planned Advanced Monetization Modules (Locked · Coming Soon)</span>
      </div>
      <p className="mt-1 text-[11.5px] leading-relaxed text-slate-blue-700">
        Governed centrally through Property25&apos;s Super Admin Feature Registry. Unsupported financial ledgers, wallets, payout engines, and promotional coupon engines remain intentionally locked and are never simulated.
      </p>
      <div className="mt-3 flex flex-wrap gap-1.5">
        {LOCKED_MONETIZATION_CAPABILITIES.map((cap) => (
          <span
            key={cap}
            className="inline-flex items-center gap-1 rounded-full border border-p25-neutral-200 bg-surface px-2.5 py-0.5 text-[10.5px] font-semibold text-slate-blue-700"
          >
            <Lock className="h-2.5 w-2.5 text-burgundy-700" aria-hidden="true" />
            <span>{cap}</span>
          </span>
        ))}
      </div>
    </div>
  );
}

export function FeeScheduleSummaryStrip() {
  const tiers = [
    {
      segment: "Broker New Listing",
      price: "₹25",
      detail: "Per listing · Minimum 5 listings · 30 days",
    },
    {
      segment: "Broker Renewal",
      price: "₹49",
      detail: "Per 30-day extension · Preserves history",
    },
    {
      segment: "Self-Owner New",
      price: "₹99",
      detail: "Reusable owner entitlement · 30 days",
    },
    {
      segment: "Self-Owner Renewal",
      price: "₹149",
      detail: "Per 30-day active listing renewal",
    },
  ];
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {tiers.map((tier) => (
        <div
          key={tier.segment}
          className="rounded-xl border border-p25-neutral-200 bg-ivory-50/60 p-3.5"
        >
          <p className="text-[11px] font-semibold text-slate-blue-700">{tier.segment}</p>
          <p className="mt-1 flex items-center gap-1 font-display text-2xl font-bold text-burgundy-700 tabular-nums">
            <IndianRupee className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{tier.price.replace("₹", "")}</span>
          </p>
          <p className="mt-1 text-[11px] text-slate-blue-700">{tier.detail}</p>
        </div>
      ))}
    </div>
  );
}
