"use client";

import * as React from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Crown,
  RefreshCw,
  Search,
  XCircle,
} from "lucide-react";
import {
  AdminEmptyState,
  AdminSlideDrawer,
} from "@/components/admin/admin-primitives";
import {
  AdminMetricCard,
  AdminPanel,
} from "@/components/admin/admin-enterprise-primitives";
import { AdminShell } from "@/components/admin/admin-shell";
import {
  AdminMonetizationSubnav,
  LockedMonetizationCapabilitiesCard,
  PaymentStatusBadge,
  SubscriptionActionDialog,
  formatFinanceIstDateTime,
} from "@/components/admin/monetization-management-primitives";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useIsMobileViewport } from "@/hooks/use-mobile-viewport";
import { cn } from "@/lib/utils/cn";
import type { CommercialSubscriptionMetaDoc } from "@/models/Monetization";
import { formatCodeWords } from "@/lib/property/listing-words";

export function AdminSubscriptionsConsole({
  initialSubscriptions,
  skipShell = false,
}: {
  initialSubscriptions: CommercialSubscriptionMetaDoc[];
  skipShell?: boolean;
}) {
  const [items, setItems] =
    React.useState<CommercialSubscriptionMetaDoc[]>(initialSubscriptions);
  const [statusFilter, setStatusFilter] = React.useState("ALL");
  const [roleFilter, setRoleFilter] = React.useState("ALL");
  const [query, setQuery] = React.useState("");
  const [selectedSubId, setSelectedSubId] = React.useState<string | null>(null);
  const [actionModal, setActionModal] = React.useState<{
    sub: CommercialSubscriptionMetaDoc;
    action: "MARK_PAST_DUE" | "CANCEL" | "EXPIRE";
  } | null>(null);

  const [loading, setLoading] = React.useState(false);
  const [feedback, setFeedback] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const isMobileViewport = useIsMobileViewport(767);

  const selectedSub = React.useMemo(
    () => items.find((s) => s.id === selectedSubId) ?? null,
    [items, selectedSubId]
  );

  const visibleItems = React.useMemo(() => {
    if (roleFilter === "ALL") return items;
    return items.filter((s) => s.accountType === roleFilter);
  }, [items, roleFilter]);

  const loadSubscriptions = async (nextStatus = statusFilter, nextQ = query) => {
    setLoading(true);
    setError(null);
    try {
      const qs = new URLSearchParams();
      if (nextStatus !== "ALL") qs.set("status", nextStatus);
      if (nextQ.trim()) qs.set("q", nextQ.trim());
      const res = await fetch(`/api/admin/billing/subscriptions?${qs.toString()}`, {
        cache: "no-store",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Unable to fetch subscriptions.");
      setItems(data.subscriptions ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load subscriptions.");
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmAction = async (reason: string) => {
    if (!actionModal || loading) return;
    setLoading(true);
    setError(null);
    setFeedback(null);
    try {
      const res = await fetch(
        `/api/admin/billing/subscriptions/${actionModal.sub.id}/status`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: actionModal.action,
            reason,
          }),
        }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Subscription adjustment failed.");
      setActionModal(null);
      setFeedback(
        `Subscription ${actionModal.sub.subscriptionId} transitioned safely (${actionModal.action}).`
      );
      await loadSubscriptions();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Adjustment failed.");
    } finally {
      setLoading(false);
    }
  };

  const activeCount = items.filter((s) => s.status === "ACTIVE").length;
  const pastDueCount = items.filter((s) => s.status === "PAST_DUE").length;
  const cancelledCount = items.filter((s) => s.status === "CANCELLED").length;
  const expiredCount = items.filter((s) => s.status === "EXPIRED").length;

  const content = (
    <div className="space-y-5">
      <AdminMonetizationSubnav active="subscriptions" />

      {feedback ? (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-900"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
          <span>{feedback}</span>
        </div>
      ) : null}
      {error ? (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-900"
        >
          {error}
        </div>
      ) : null}

      {/* 4 Honest Subscription KPIs (strictly excludes one-time ₹25 fees) */}
      <section
        aria-label="Subscription summary metrics"
        className="grid grid-cols-2 gap-3.5 lg:grid-cols-4"
      >
        <AdminMetricCard
          label="Active Subscriptions"
          value={activeCount.toLocaleString("en-IN")}
          supportingText="Excludes one-time ₹25 fees"
          icon={<Crown className="h-4 w-4" aria-hidden="true" />}
          tone="success"
        />
        <AdminMetricCard
          label="Past Due"
          value={pastDueCount.toLocaleString("en-IN")}
          supportingText="Awaiting renewal capture"
          icon={<AlertTriangle className="h-4 w-4" aria-hidden="true" />}
          tone={pastDueCount > 0 ? "warning" : "slate"}
        />
        <AdminMetricCard
          label="Cancelled"
          value={cancelledCount.toLocaleString("en-IN")}
          supportingText="Auto-renew disabled"
          icon={<XCircle className="h-4 w-4" aria-hidden="true" />}
          tone="slate"
        />
        <AdminMetricCard
          label="Expired"
          value={expiredCount.toLocaleString("en-IN")}
          supportingText={`${items.length} total recorded`}
          icon={<Clock className="h-4 w-4" aria-hidden="true" />}
          tone="slate"
        />
      </section>

      {/* Filters Bar */}
      <div className="flex flex-wrap items-end gap-3 rounded-xl border border-p25-neutral-200 bg-surface p-4 shadow-subtle">
        <div className="min-w-[200px] flex-1">
          <label htmlFor="sub-search" className="block text-[11px] font-semibold text-p25-neutral-900">
            Search Plan or Subscription ID
          </label>
          <div className="relative mt-1">
            <Search
              className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-blue-600"
              aria-hidden="true"
            />
            <input
              id="sub-search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Plan code, name, or subscription ID..."
              className="h-9 w-full rounded-lg border border-p25-neutral-200 bg-surface pl-8 pr-3 text-xs text-p25-neutral-900 focus:border-burgundy-700 focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label htmlFor="sub-status" className="block text-[11px] font-semibold text-p25-neutral-900">
            Status
          </label>
          <select
            id="sub-status"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              void loadSubscriptions(e.target.value, query);
            }}
            className="mt-1 h-9 rounded-lg border border-p25-neutral-200 bg-surface px-2.5 text-xs font-medium text-p25-neutral-900"
          >
            <option value="ALL">All Statuses</option>
            <option value="PENDING">Pending</option>
            <option value="ACTIVE">Active</option>
            <option value="PAST_DUE">Past Due</option>
            <option value="CANCELLED">Cancelled</option>
            <option value="EXPIRED">Expired</option>
          </select>
        </div>

        <div>
          <label htmlFor="sub-role" className="block text-[11px] font-semibold text-p25-neutral-900">
            Account Role
          </label>
          <select
            id="sub-role"
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="mt-1 h-9 rounded-lg border border-p25-neutral-200 bg-surface px-2.5 text-xs font-medium text-p25-neutral-900"
          >
            <option value="ALL">All Roles</option>
            <option value="BROKER">Independent Broker</option>
            <option value="BROKER_AGENCY">Agency Organization</option>
            <option value="OWNER">Property Owner</option>
            <option value="BUILDER_DEVELOPER">Builder / Developer</option>
          </select>
        </div>

        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={loading}
          onClick={() => void loadSubscriptions()}
          className="h-9 gap-1.5 text-xs"
        >
          <RefreshCw className={cn("h-3.5 w-3.5", loading && "animate-spin")} aria-hidden="true" />
          <span>Filter</span>
        </Button>
      </div>

      {/* Subscriptions Directory */}
      <AdminPanel
        title={`Recorded Subscriptions (${visibleItems.length})`}
        description="Recurring plans only. One-time listing fees are under Payments."
        icon={<Crown className="h-4 w-4" aria-hidden="true" />}
        noPadding
      >
        {visibleItems.length === 0 ? (
          <div className="p-6">
            <AdminEmptyState
              icon={Crown}
              title="No subscriptions recorded in this view"
              description="Active and historical recurring subscriptions appear here once verified via checkout."
            />
          </div>
        ) : isMobileViewport ? (
          <div className="divide-y divide-p25-neutral-200 text-xs">
            {visibleItems.map((sub) => (
              <div key={sub.id} className="space-y-2.5 p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold text-p25-neutral-900">{sub.planName}</p>
                    <p className="font-mono text-[11px] text-slate-blue-700">
                      {sub.planCode} v{sub.planVersionNumber} · {sub.billingInterval}
                    </p>
                  </div>
                  <PaymentStatusBadge status={sub.status} />
                </div>
                <p className="text-[11px] text-slate-blue-700">
                  {formatCodeWords(sub.accountType)} ·{" "}
                  {new Date(sub.currentPeriodStart).toISOString().slice(0, 10)} →{" "}
                  {new Date(sub.currentPeriodEnd).toISOString().slice(0, 10)}
                </p>
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => setSelectedSubId(sub.id)}
                    className="h-9 flex-1 bg-burgundy-700 text-xs text-white hover:bg-burgundy-800"
                  >
                    Inspect Profile
                  </Button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table role="table" className="p25-card-table w-full min-w-[900px] border-collapse text-left text-xs">
              <thead className="border-b border-p25-neutral-200 bg-ivory-50 text-[10.5px] uppercase tracking-wider text-slate-blue-700">
                <tr>
                  <th className="px-4 py-3 font-semibold">Plan &amp; Version</th>
                  <th className="px-4 py-3 font-semibold">Subscriber Role</th>
                  <th className="px-4 py-3 font-semibold">Billing Cycle</th>
                  <th className="px-4 py-3 font-semibold">Entitlement Snapshot</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 text-right font-semibold">Controls</th>
                </tr>
              </thead>
              <tbody role="rowgroup" className="divide-y divide-p25-neutral-200">
                {visibleItems.map((sub) => (
                  <tr role="row" key={sub.id} className="align-top hover:bg-ivory-50/60">
                    <td role="cell" className="px-4 py-3.5">
                      <button
                        type="button"
                        onClick={() => setSelectedSubId(sub.id)}
                        className="text-left font-semibold text-p25-neutral-900 hover:text-burgundy-700 hover:underline"
                      >
                        {sub.planName}
                      </button>
                      <p className="mt-0.5 font-mono text-[11px] text-slate-blue-700">
                        {sub.planCode} v{sub.planVersionNumber} · {sub.subscriptionId}
                      </p>
                    </td>
                    <td role="cell" data-label="Subscriber Role" className="px-4 py-3.5">
                      <p className="font-semibold text-p25-neutral-900">
                        {formatCodeWords(sub.accountType)}
                      </p>
                      <p className="text-[11px] text-slate-blue-700">
                        {sub.organizationId ? `Org: ${sub.organizationId}` : "Individual"}
                      </p>
                    </td>
                    <td role="cell" data-label="Billing Cycle" className="whitespace-nowrap px-4 py-3.5 text-[11px] text-slate-blue-700">
                      <p className="font-semibold text-p25-neutral-900">{sub.billingInterval}</p>
                      <p>
                        {new Date(sub.currentPeriodStart).toISOString().slice(0, 10)} →{" "}
                        {new Date(sub.currentPeriodEnd).toISOString().slice(0, 10)}
                      </p>
                      <p className="text-[10.5px]">Auto-Renew: {sub.autoRenew ? "Yes" : "No"}</p>
                    </td>
                    <td role="cell" data-label="Entitlement Snapshot" className="px-4 py-3.5 text-[11px] text-slate-blue-700">
                      <p className="font-semibold text-p25-neutral-900">
                        {sub.entitlementSnapshot.activeListingSlots} Active Slots
                      </p>
                      <p>{sub.entitlementSnapshot.featuredListingCredits} Featured Credits</p>
                    </td>
                    <td role="cell" data-label="Status" className="px-4 py-3.5">
                      <PaymentStatusBadge status={sub.status} />
                    </td>
                    <td role="cell" data-label="Controls" className="whitespace-nowrap px-4 py-3.5 text-right">
                      <div className="inline-flex flex-nowrap items-center justify-end gap-1.5">
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => setSelectedSubId(sub.id)}
                          className="h-7 px-2.5 text-[11px]"
                        >
                          Inspect
                        </Button>
                        {sub.status === "ACTIVE" ? (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            disabled={loading}
                            onClick={() => setActionModal({ sub, action: "MARK_PAST_DUE" })}
                            className="h-7 px-2 text-[11px]"
                          >
                            Past Due
                          </Button>
                        ) : null}
                        {sub.status !== "CANCELLED" && sub.status !== "EXPIRED" ? (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            disabled={loading}
                            onClick={() => setActionModal({ sub, action: "CANCEL" })}
                            className="h-7 px-2 text-[11px]"
                          >
                            Cancel
                          </Button>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </AdminPanel>

      <LockedMonetizationCapabilitiesCard />

      {/* SUBSCRIPTION PROFILE SLIDE DRAWER */}
      <AdminSlideDrawer
        open={Boolean(selectedSub)}
        onClose={() => setSelectedSubId(null)}
        title={selectedSub?.planName ?? "Subscription Profile"}
        subtitle={
          selectedSub
            ? `Subscription ${selectedSub.subscriptionId} · ${selectedSub.planCode} v${selectedSub.planVersionNumber}`
            : undefined
        }
        badge={
          selectedSub ? (
            <>
              <PaymentStatusBadge status={selectedSub.status} />
              <Badge variant="outline" className="text-[10px]">
                {selectedSub.billingInterval}
              </Badge>
            </>
          ) : null
        }
        testId="subscription-detail-drawer"
      >
        {selectedSub ? (
          <div className="space-y-4 text-xs">
            <div className="rounded-xl border border-p25-neutral-200 bg-ivory-50/70 p-4 space-y-1.5">
              <p className="text-[10.5px] font-bold uppercase tracking-wider text-slate-blue-700">
                Subscriber &amp; Billing Terms
              </p>
              <p>
                Account Role: <strong className="text-p25-neutral-900">{selectedSub.accountType}</strong>
              </p>
              <p className="font-mono text-[11px] text-slate-blue-700">
                User: {selectedSub.purchaserUserId} · Org: {selectedSub.organizationId ?? "Individual"}
              </p>
              <p>
                Period: {formatFinanceIstDateTime(selectedSub.currentPeriodStart)} →{" "}
                {formatFinanceIstDateTime(selectedSub.currentPeriodEnd)}
              </p>
              <p>
                Auto-Renew: <strong>{selectedSub.autoRenew ? "Enabled" : "Manual Renewal"}</strong> ·
                Provider: <strong>{selectedSub.provider}</strong>
              </p>
            </div>

            <div className="rounded-xl border border-p25-neutral-200 bg-surface p-4 space-y-1.5">
              <p className="text-[10.5px] font-bold uppercase tracking-wider text-slate-blue-700">
                Frozen Entitlement Snapshot
              </p>
              <p>
                Active Listing Slots:{" "}
                <strong className="text-p25-neutral-900">
                  {selectedSub.entitlementSnapshot.activeListingSlots}
                </strong>
              </p>
              <p>
                Featured Listing Credits:{" "}
                <strong className="text-p25-neutral-900">
                  {selectedSub.entitlementSnapshot.featuredListingCredits}
                </strong>
              </p>
              <p>
                Renewal Policy:{" "}
                <strong className="text-p25-neutral-900">
                  {formatCodeWords(selectedSub.entitlementSnapshot.renewalPolicy)}
                </strong>
              </p>
            </div>

            {selectedSub.status !== "EXPIRED" ? (
              <div className="flex flex-wrap items-center gap-2 border-t border-p25-neutral-200 pt-3">
                {selectedSub.status === "ACTIVE" ? (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => setActionModal({ sub: selectedSub, action: "MARK_PAST_DUE" })}
                  >
                    Mark Past Due
                  </Button>
                ) : null}
                {selectedSub.status !== "CANCELLED" ? (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => setActionModal({ sub: selectedSub, action: "CANCEL" })}
                  >
                    Cancel Subscription
                  </Button>
                ) : null}
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => setActionModal({ sub: selectedSub, action: "EXPIRE" })}
                >
                  Expire Safely
                </Button>
              </div>
            ) : null}
          </div>
        ) : null}
      </AdminSlideDrawer>

      {/* CONTROLLED SUBSCRIPTION TRANSITION DIALOG */}
      <SubscriptionActionDialog
        open={Boolean(actionModal)}
        onOpenChange={(open) => {
          if (!open) setActionModal(null);
        }}
        action={actionModal?.action ?? "CANCEL"}
        busy={loading}
        subscriptionSummary={
          actionModal
            ? {
                id: actionModal.sub.id,
                subscriptionId: actionModal.sub.subscriptionId,
                planName: actionModal.sub.planName,
                status: actionModal.sub.status,
                periodEnd: new Date(actionModal.sub.currentPeriodEnd).toISOString().slice(0, 10),
              }
            : null
        }
        onConfirm={(reason) => void handleConfirmAction(reason)}
      />
    </div>
  );

  if (skipShell) return content;

  return (
    <AdminShell
      title="Subscription Management"
      eyebrow="Finance"
      description="Subscriptions with their plan, period and status."
    >
      {content}
    </AdminShell>
  );
}
