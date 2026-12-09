"use client";

import * as React from "react";
import Link from "next/link";
import { RefreshCw, Search } from "lucide-react";
import { AdminShell } from "@/components/admin/admin-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { CommercialSubscriptionMetaDoc } from "@/models/Monetization";

export function AdminSubscriptionsConsole({
  initialSubscriptions,
}: {
  initialSubscriptions: CommercialSubscriptionMetaDoc[];
}) {
  const [items, setItems] =
    React.useState<CommercialSubscriptionMetaDoc[]>(initialSubscriptions);
  const [statusFilter, setStatusFilter] = React.useState("ALL");
  const [query, setQuery] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [feedback, setFeedback] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);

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

  const handleAdjust = async (
    subscriptionId: string,
    action: "EXPIRE" | "CANCEL" | "MARK_PAST_DUE"
  ) => {
    setLoading(true);
    setError(null);
    setFeedback(null);
    try {
      const res = await fetch(
        `/api/admin/billing/subscriptions/${subscriptionId}/status`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action,
            reason: `Super Admin controlled operational status transition to ${action}`,
          }),
        }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Subscription adjustment failed.");
      setFeedback(`Subscription ${subscriptionId} transitioned safely (${action}).`);
      await loadSubscriptions();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Adjustment failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AdminShell
      title="Subscription Management"
      eyebrow="Commercial Subscriptions"
      description="Inspect purchaser subscriptions, plan versions, period boundaries, and entitlement snapshots. Unpaid subscriptions cannot be manually forced to paid."
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/admin/billing/plans"
            className="inline-flex h-9 items-center rounded-lg border border-border bg-surface px-3 text-xs font-semibold text-foreground hover:bg-surface-muted"
          >
            Plans Catalog
          </Link>
          <Link
            href="/admin/payments"
            className="inline-flex h-9 items-center rounded-lg border border-border bg-surface px-3 text-xs font-semibold text-foreground hover:bg-surface-muted"
          >
            Payments Console
          </Link>
        </div>
      }
    >
      <div className="space-y-5">
        {feedback ? (
          <div
            role="status"
            className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900"
          >
            {feedback}
          </div>
        ) : null}
        {error ? (
          <div
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900"
          >
            {error}
          </div>
        ) : null}

        <div className="flex flex-wrap items-end gap-3 rounded-2xl border border-border bg-surface p-4">
          <div className="min-w-[200px] flex-1">
            <label htmlFor="sub-search" className="block text-xs font-semibold text-foreground">
              Search Plan or Subscription ID
            </label>
            <div className="relative mt-1">
              <Search
                className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-muted-foreground"
                aria-hidden="true"
              />
              <input
                id="sub-search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Plan code, name, or ID..."
                className="h-9 w-full rounded-lg border border-border bg-background pl-9 pr-3 text-sm"
              />
            </div>
          </div>

          <div>
            <label htmlFor="sub-status" className="block text-xs font-semibold text-foreground">
              Status
            </label>
            <select
              id="sub-status"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                void loadSubscriptions(e.target.value, query);
              }}
              className="mt-1 h-9 rounded-lg border border-border bg-background px-3 text-sm"
            >
              <option value="ALL">All Statuses</option>
              <option value="PENDING">Pending</option>
              <option value="ACTIVE">Active</option>
              <option value="PAST_DUE">Past Due</option>
              <option value="CANCELLED">Cancelled</option>
              <option value="EXPIRED">Expired</option>
            </select>
          </div>

          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={loading}
            onClick={() => loadSubscriptions()}
          >
            <RefreshCw className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
            Filter
          </Button>
        </div>

        <div className="rounded-2xl border border-border bg-surface p-5 shadow-subtle space-y-3">
          <h2 className="font-display text-base font-bold text-foreground">
            Recorded Subscriptions ({items.length})
          </h2>

          {items.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
              No subscriptions recorded in this environment.
            </div>
          ) : (
            <div className="space-y-3">
              {items.map((sub) => (
                <div
                  key={sub.id}
                  className="rounded-xl border border-border bg-background p-4 space-y-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-foreground">
                        {sub.planName}
                      </span>
                      <Badge variant="outline">
                        {sub.planCode} v{sub.planVersionNumber}
                      </Badge>
                      <Badge
                        variant={sub.status === "ACTIVE" ? "default" : "secondary"}
                      >
                        {sub.status}
                      </Badge>
                    </div>
                    <span className="text-xs text-muted-foreground">
                      ID: <code>{sub.subscriptionId}</code>
                    </span>
                  </div>

                  <p className="text-xs text-muted-foreground">
                    Account: {sub.accountType} · Org: {sub.organizationId ?? "Individual"} ·
                    Period: {new Date(sub.currentPeriodStart).toISOString().slice(0, 10)} →{" "}
                    {new Date(sub.currentPeriodEnd).toISOString().slice(0, 10)} · Auto-Renew:{" "}
                    {sub.autoRenew ? "Yes" : "No"}
                  </p>

                  <p className="text-xs text-muted-foreground">
                    Entitlements Snapshot: {sub.entitlementSnapshot.activeListingSlots} Active
                    Listing Slots · {sub.entitlementSnapshot.featuredListingCredits} Featured
                    Credits
                  </p>

                  {sub.status !== "EXPIRED" ? (
                    <div className="flex flex-wrap items-center gap-2 pt-2">
                      {sub.status === "ACTIVE" ? (
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={loading}
                          onClick={() => handleAdjust(sub.id, "MARK_PAST_DUE")}
                        >
                          Mark Past Due
                        </Button>
                      ) : null}
                      {sub.status !== "CANCELLED" ? (
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={loading}
                          onClick={() => handleAdjust(sub.id, "CANCEL")}
                        >
                          Cancel
                        </Button>
                      ) : null}
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={loading}
                        onClick={() => handleAdjust(sub.id, "EXPIRE")}
                      >
                        Expire Safely
                      </Button>
                    </div>
                  ) : null}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </AdminShell>
  );
}
