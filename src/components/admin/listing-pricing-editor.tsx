"use client";

import * as React from "react";
import {
  CheckCircle2,
  CreditCard,
  IndianRupee,
  RefreshCw,
  ShieldCheck,
  Tag,
} from "lucide-react";
import {
  AdminMetricCard,
  AdminPanel,
} from "@/components/admin/admin-enterprise-primitives";
import {
  AdminMonetizationSubnav,
  FeeScheduleSummaryStrip,
  PaymentStatusBadge,
  formatFinanceIstDateTime,
  formatInrPaise,
} from "@/components/admin/monetization-management-primitives";
import { listingRequest } from "@/components/broker/listing-checkout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { AdminListingPaymentsOverviewDto } from "@/modules/listing-payments/admin";

type Pricing = {
  unitAmountPaise: number;
  maxProperties: number;
  taxBasisPoints: number;
  taxLabel: string;
};

export function ListingPricingEditor({
  initial,
  overview,
  showSubnav = true,
}: {
  initial: Pricing;
  overview?: AdminListingPaymentsOverviewDto;
  showSubnav?: boolean;
}) {
  const [value, setValue] = React.useState(initial);
  const [message, setMessage] = React.useState("");
  const [error, setError] = React.useState("");
  const [busy, setBusy] = React.useState(false);

  // Safe CREATING order recovery state
  const [localOrderId, setLocalOrderId] = React.useState("");
  const [razorpayOrderId, setRazorpayOrderId] = React.useState("");
  const [recoveryNotice, setRecoveryNotice] = React.useState("");
  const [recoveryBusy, setRecoveryBusy] = React.useState(false);

  const summary = overview?.summary ?? {
    totalOrders: 0,
    capturedOrders: 0,
    pendingOrCreatingOrders: 0,
    failedOrders: 0,
    capturedBrokerPaise: 0,
    capturedOwnerPaise: 0,
    activeListingPeriods: 0,
    reusableOwnerEntitlements: 0,
  };
  const recentOrders = overview?.recentOrders ?? [];

  async function handleRecoverOrder(e: React.FormEvent) {
    e.preventDefault();
    if (recoveryBusy) return;
    setRecoveryBusy(true);
    setRecoveryNotice("");
    try {
      const res = await fetch("/api/admin/listing-payments/reconcile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          localOrderId: localOrderId.trim(),
          razorpayOrderId: razorpayOrderId.trim(),
        }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(body.message ?? "Gateway order recovery failed.");
      }
      setRecoveryNotice(
        `Recovered gateway order ${razorpayOrderId.trim()} into PENDING status for verification.`
      );
      setLocalOrderId("");
      setRazorpayOrderId("");
    } catch (err) {
      setRecoveryNotice(err instanceof Error ? err.message : "Recovery failed.");
    } finally {
      setRecoveryBusy(false);
    }
  }

  return (
    <div className="space-y-5">
      {showSubnav ? <AdminMonetizationSubnav active="listing-pricing" /> : null}

      <FeeScheduleSummaryStrip />

      {/* Live Paid Listing Collections & Entitlements Summary */}
      <section
        aria-label="Paid listing payment metrics"
        className="grid grid-cols-2 gap-3 sm:gap-3.5 lg:grid-cols-4"
      >
        <AdminMetricCard
          label="Captured Orders"
          value={summary.capturedOrders.toLocaleString("en-IN")}
          supportingText={`${summary.pendingOrCreatingOrders} pending · ${summary.failedOrders} failed`}
          icon={<CreditCard className="h-4 w-4" aria-hidden="true" />}
          tone="brand"
        />
        <AdminMetricCard
          label="Broker Collections"
          value={formatInrPaise(summary.capturedBrokerPaise)}
          supportingText="₹25 new & ₹49 renewal packs"
          icon={<IndianRupee className="h-4 w-4" aria-hidden="true" />}
          tone="success"
        />
        <AdminMetricCard
          label="Owner Collections"
          value={formatInrPaise(summary.capturedOwnerPaise)}
          supportingText={`${summary.reusableOwnerEntitlements} active owner entitlements`}
          icon={<Tag className="h-4 w-4" aria-hidden="true" />}
          tone="slate"
        />
        <AdminMetricCard
          label="Active 30-Day Periods"
          value={summary.activeListingPeriods.toLocaleString("en-IN")}
          supportingText="Listings still need approval"
          icon={<ShieldCheck className="h-4 w-4" aria-hidden="true" />}
          tone="slate"
        />
      </section>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        <AdminPanel
          title="Tax on listing fees"
          description="The listing fees above are fixed. Tax is zero unless you set it here, and it is always shown to the customer."
          icon={<Tag className="h-4 w-4" aria-hidden="true" />}
        >
          <form
            className="space-y-4"
            onSubmit={async (e) => {
              e.preventDefault();
              setBusy(true);
              setError("");
              setMessage("");
              try {
                await listingRequest("/api/admin/listing-pricing", value, "PATCH");
                setMessage(
                  "Pricing saved. Existing payment orders retain their original amounts."
                );
              } catch (err) {
                setError((err as Error).message);
              } finally {
                setBusy(false);
              }
            }}
          >
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              {(
                [
                  ["unitAmountPaise", "Broker New Fee (Paise · Fixed ₹25)"],
                  ["maxProperties", "Max Properties / Batch (Fixed 100)"],
                  ["taxBasisPoints", "Tax Rate in Basis Points (100 = 1%)"],
                ] as const
              ).map(([key, label]) => (
                <label className="block text-xs font-semibold text-p25-neutral-900" key={key}>
                  <span>{label}</span>
                  <Input
                    className="mt-1.5 h-9 border-p25-neutral-200 bg-surface text-xs"
                    type="number"
                    step="1"
                    disabled={key === "unitAmountPaise" || key === "maxProperties"}
                    value={value[key]}
                    onChange={(e) =>
                      setValue({ ...value, [key]: Number(e.target.value) })
                    }
                  />
                </label>
              ))}
              <label className="block text-xs font-semibold text-p25-neutral-900">
                <span>Tax Disclosure Label</span>
                <Input
                  className="mt-1.5 h-9 border-p25-neutral-200 bg-surface text-xs"
                  value={value.taxLabel}
                  onChange={(e) => setValue({ ...value, taxLabel: e.target.value })}
                />
              </label>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-p25-neutral-200 pt-3">
              <span className="text-[11px] text-slate-blue-700">
                Every change is recorded in the audit log.
              </span>
              <Button
                disabled={busy}
                type="submit"
                size="sm"
                className="bg-burgundy-700 text-xs font-semibold text-white hover:bg-burgundy-800"
              >
                {busy ? "Saving…" : "Save Pricing Policy"}
              </Button>
            </div>

            {message ? (
              <p
                role="status"
                className="flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-900"
              >
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" aria-hidden="true" />
                <span>{message}</span>
              </p>
            ) : null}
            {error ? (
              <p
                role="alert"
                className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-900"
              >
                {error}
              </p>
            ) : null}
          </form>
        </AdminPanel>

        <AdminPanel
          title="Recover an interrupted order"
          description="Links a Razorpay order to one that stopped midway, after the amount is checked. It never marks an order as paid."
          icon={<RefreshCw className="h-4 w-4" aria-hidden="true" />}
        >
          <form onSubmit={handleRecoverOrder} className="space-y-3.5">
            <label className="block text-xs font-semibold text-p25-neutral-900">
              <span>Local Order UUID</span>
              <Input
                required
                placeholder="e.g. 550e8400-e29b-41d4-a716-446655440000"
                value={localOrderId}
                onChange={(e) => setLocalOrderId(e.target.value)}
                className="mt-1.5 h-9 border-p25-neutral-200 bg-surface font-mono text-xs"
              />
            </label>
            <label className="block text-xs font-semibold text-p25-neutral-900">
              <span>Verified Razorpay Order ID</span>
              <Input
                required
                placeholder="e.g. order_P25Abc12345"
                value={razorpayOrderId}
                onChange={(e) => setRazorpayOrderId(e.target.value)}
                className="mt-1.5 h-9 border-p25-neutral-200 bg-surface font-mono text-xs"
              />
            </label>
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-p25-neutral-200 pt-3">
              <span className="text-[11px] text-slate-blue-700">
                Server verifies receipt, paise amount, and currency before updating.
              </span>
              <Button
                type="submit"
                size="sm"
                variant="outline"
                disabled={recoveryBusy || !localOrderId.trim() || !razorpayOrderId.trim()}
                className="text-xs"
              >
                {recoveryBusy ? "Verifying…" : "Verify & Attach Order"}
              </Button>
            </div>
            {recoveryNotice ? (
              <p
                role="status"
                className="rounded-lg border border-p25-neutral-200 bg-ivory-50 px-3 py-2 text-xs text-p25-neutral-900"
              >
                {recoveryNotice}
              </p>
            ) : null}
          </form>
        </AdminPanel>
      </div>

      {/* Recent Paid Listing Orders Ledger */}
      <AdminPanel
        title={`Paid Listing Orders & Entitlements (${recentOrders.length})`}
        description="Listing orders from owners and brokers. Paid listings still need approval."
        icon={<CreditCard className="h-4 w-4" aria-hidden="true" />}
        noPadding
      >
        {recentOrders.length === 0 ? (
          <div className="p-6 text-center text-xs text-slate-blue-700">
            No paid listing payment orders recorded in this environment yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table role="table" className="p25-card-table w-full min-w-[820px] border-collapse text-left text-xs">
              <thead className="border-b border-p25-neutral-200 bg-ivory-50 text-[10.5px] uppercase tracking-wider text-slate-blue-700">
                <tr>
                  <th className="px-4 py-2.5 font-semibold">Order ID</th>
                  <th className="px-4 py-2.5 font-semibold">Segment &amp; Kind</th>
                  <th className="px-4 py-2.5 text-right font-semibold">Listings</th>
                  <th className="px-4 py-2.5 text-right font-semibold">Total (INR)</th>
                  <th className="px-4 py-2.5 font-semibold">Gateway Ref</th>
                  <th className="px-4 py-2.5 font-semibold">Status</th>
                  <th className="px-4 py-2.5 font-semibold">Created (IST)</th>
                </tr>
              </thead>
              <tbody role="rowgroup" className="divide-y divide-p25-neutral-200">
                {recentOrders.map((order) => (
                  <tr role="row" key={order.id} className="hover:bg-ivory-50/60">
                    <td role="cell" className="px-4 py-3 font-mono text-[11px] font-semibold text-p25-neutral-900">
                      {order.id}
                    </td>
                    <td role="cell" data-label="Segment & Kind" className="px-4 py-3">
                      <span className="font-semibold text-p25-neutral-900">
                        {order.accountType}
                      </span>{" "}
                      · <span className="text-slate-blue-700">{order.purchaseKind}</span>
                    </td>
                    <td role="cell" data-label="Listings" className="px-4 py-3 text-right tabular-nums text-p25-neutral-900">
                      {order.propertyCount} ({order.listingDays}d)
                    </td>
                    <td role="cell" data-label="Total (INR)" className="whitespace-nowrap px-4 py-3 text-right font-display text-sm font-bold tabular-nums text-p25-neutral-900">
                      {formatInrPaise(order.totalPaise)}
                    </td>
                    <td role="cell" data-label="Gateway Ref" className="px-4 py-3 font-mono text-[10.5px] text-slate-blue-700">
                      {order.paymentId ?? order.razorpayOrderId ?? "—"}
                    </td>
                    <td role="cell" data-label="Status" className="px-4 py-3">
                      <PaymentStatusBadge status={order.status} />
                    </td>
                    <td role="cell" data-label="Created (IST)" className="whitespace-nowrap px-4 py-3 text-[11px] text-slate-blue-700">
                      {formatFinanceIstDateTime(order.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </AdminPanel>
    </div>
  );
}
