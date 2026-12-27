"use client";

import * as React from "react";
import {
  BarChart3,
  Bot,
  Briefcase,
  Building2,
  CheckCircle2,
  Clock3,
  CreditCard,
  FileText,
  FolderTree,
  History,
  Home,
  Image as ImageIcon,
  LayoutDashboard,
  LayoutTemplate,
  Lock,
  LockOpen,
  MapPin,
  Megaphone,
  MessageCircle,
  MessageSquare,
  PhoneCall,
  RefreshCw,
  RotateCcw,
  Search,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  UserRound,
  X,
} from "lucide-react";
import { AdminKpiCard } from "@/components/admin/admin-primitives";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  FEATURE_CATEGORY_LABELS,
  type FeatureCategory,
  type FeatureIconName,
  type FeatureReadiness,
  type FeatureState,
} from "@/modules/features/registry";
import type {
  FeatureManagementOverviewDto,
  ResolvedFeatureModule,
} from "@/modules/features/service";

const ICON_MAP: Record<
  FeatureIconName,
  React.ComponentType<{ className?: string }>
> = {
  LayoutDashboard,
  Building2,
  Sparkles,
  MessageSquare,
  FolderTree,
  MapPin,
  Image: ImageIcon,
  FileText,
  LayoutTemplate,
  ShieldCheck,
  Search,
  Settings,
  Lock,
  UserRound,
  Home,
  Briefcase,
  CreditCard,
  Megaphone,
  BarChart3,
  Bot,
  PhoneCall,
  MessageCircle,
};

function renderStateBadge(state: FeatureState) {
  switch (state) {
    case "ACTIVE":
      return (
        <Badge variant="success" className="gap-1.5">
          <LockOpen className="h-3 w-3" aria-hidden="true" />
          ACTIVE
        </Badge>
      );
    case "READY_TO_ENABLE":
      return (
        <Badge variant="accent" className="gap-1.5">
          <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
          Ready to enable
        </Badge>
      );
    case "IN_DEVELOPMENT":
      return (
        <Badge variant="warning" className="gap-1.5">
          <Clock3 className="h-3 w-3" aria-hidden="true" />
          In development
        </Badge>
      );
    case "LOCKED":
    default:
      return (
        <Badge variant="secondary" className="gap-1.5">
          <Lock className="h-3 w-3" aria-hidden="true" />
          LOCKED
        </Badge>
      );
  }
}

function renderReadinessBadge(
  readiness: FeatureReadiness,
  isProtectedCore: boolean
) {
  if (isProtectedCore || readiness === "CORE_PROTECTED") {
    return (
      <span className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-800">
        <ShieldCheck className="h-3 w-3" aria-hidden="true" />
        Core
      </span>
    );
  }
  if (readiness === "VERIFIED") {
    return (
      <span className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-800">
        <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
        Verified
      </span>
    );
  }
  if (readiness === "READY_TO_ENABLE") {
    return (
      <span className="inline-flex items-center gap-1 rounded-md border border-blue-200 bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-blue-800">
        <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
        Ready to enable
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
      <Clock3 className="h-3 w-3" aria-hidden="true" />
      In development
    </span>
  );
}

interface PendingActionModalState {
  feature: ResolvedFeatureModule;
  targetState: "ACTIVE" | "LOCKED" | "READY_TO_ENABLE";
}

export function FeatureManagementConsole({
  initialOverview,
}: {
  initialOverview: FeatureManagementOverviewDto;
}) {
  const [overview, setOverview] =
    React.useState<FeatureManagementOverviewDto>(initialOverview);
  const [searchQuery, setSearchQuery] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState<string>("ALL");
  const [categoryFilter, setCategoryFilter] = React.useState<string>("ALL");
  const [refreshing, setRefreshing] = React.useState(false);
  const [pendingAction, setPendingAction] =
    React.useState<PendingActionModalState | null>(null);
  const [auditReason, setAuditReason] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);
  const [feedback, setFeedback] = React.useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  React.useEffect(() => {
    if (!pendingAction) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !submitting) {
        setPendingAction(null);
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [pendingAction, submitting]);

  const hasActiveFilters =
    Boolean(searchQuery.trim()) || statusFilter !== "ALL" || categoryFilter !== "ALL";

  function clearFilters() {
    setSearchQuery("");
    setStatusFilter("ALL");
    setCategoryFilter("ALL");
  }

  const reloadOverview = React.useCallback(async () => {
    setRefreshing(true);
    try {
      const res = await fetch("/api/admin/settings/features", {
        cache: "no-store",
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(
          body.message ?? "Unable to refresh feature registry state."
        );
      }
      const next: FeatureManagementOverviewDto = await res.json();
      setOverview(next);
    } catch (error) {
      setFeedback({
        type: "error",
        message:
          error instanceof Error
            ? error.message
            : "Could not reload feature state.",
      });
    } finally {
      setRefreshing(false);
    }
  }, []);

  const filteredFeatures = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return overview.features.filter((item) => {
      if (statusFilter !== "ALL") {
        if (statusFilter === "LOCKED_ANY") {
          if (item.currentState === "ACTIVE") return false;
        } else if (item.currentState !== statusFilter) {
          return false;
        }
      }
      if (categoryFilter !== "ALL" && item.category !== categoryFilter) {
        return false;
      }
      if (!q) return true;
      return (
        item.displayName.toLowerCase().includes(q) ||
        item.featureKey.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.categoryLabel.toLowerCase().includes(q)
      );
    });
  }, [categoryFilter, overview.features, searchQuery, statusFilter]);

  function openActionModal(
    feature: ResolvedFeatureModule,
    targetState: "ACTIVE" | "LOCKED" | "READY_TO_ENABLE"
  ) {
    setPendingAction({ feature, targetState });
    setAuditReason(
      targetState === "ACTIVE"
        ? `Verified and enabled ${feature.displayName} for ${overview.environment} release.`
        : targetState === "READY_TO_ENABLE"
          ? `Completed verification checks for ${feature.displayName}; marking READY_TO_ENABLE.`
          : `Locked ${feature.displayName} for current two-surface public launch scope.`
    );
    setFeedback(null);
  }

  async function handleConfirmStateChange(e: React.FormEvent) {
    e.preventDefault();
    if (!pendingAction) return;

    setSubmitting(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/settings/features", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          featureKey: pendingAction.feature.featureKey,
          targetState: pendingAction.targetState,
          reason: auditReason.trim(),
        }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(
          body.message ?? "Failed to update feature availability state."
        );
      }

      setPendingAction(null);
      await reloadOverview();
      if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("bhumisetu:features-updated"));
      }
      setFeedback({
        type: "success",
        message: `${pendingAction.feature.displayName} updated to ${pendingAction.targetState} and recorded in the platform audit log.`,
      });
    } catch (error) {
      setFeedback({
        type: "error",
        message:
          error instanceof Error
            ? error.message
            : "Could not update feature state.",
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* KPI & Environment Isolation Header */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <AdminKpiCard
          label="Total Registered Modules"
          value={overview.summary.total}
          detail={`Env: ${overview.environment}`}
          icon={Settings}
          active={statusFilter === "ALL"}
          onClick={() => setStatusFilter("ALL")}
        />
        <AdminKpiCard
          label="Active Modules"
          value={overview.summary.active}
          detail={`${overview.summary.protectedCore} core-protected against lockout`}
          icon={LockOpen}
          tone="success"
          active={statusFilter === "ACTIVE"}
          onClick={() => setStatusFilter("ACTIVE")}
        />
        <AdminKpiCard
          label="Locked Modules"
          value={overview.summary.locked}
          detail="Hidden on public website & blocked server-side"
          icon={Lock}
          active={statusFilter === "LOCKED_ANY"}
          onClick={() => setStatusFilter("LOCKED_ANY")}
        />
        <AdminKpiCard
          label="Ready to Enable"
          value={overview.summary.readyToEnable}
          detail="Code-verified modules eligible for activation"
          icon={CheckCircle2}
          tone="accent"
          active={statusFilter === "READY_TO_ENABLE"}
          onClick={() => setStatusFilter("READY_TO_ENABLE")}
        />
        <AdminKpiCard
          label="In Development"
          value={overview.summary.inDevelopment}
          detail="Cannot be force-enabled via toggle"
          icon={Clock3}
          tone="warning"
          active={statusFilter === "IN_DEVELOPMENT"}
          onClick={() => setStatusFilter("IN_DEVELOPMENT")}
        />
      </section>

      {/* Feedback Banner */}
      {feedback ? (
        <div
          role={feedback.type === "error" ? "alert" : "status"}
          className={`flex items-center justify-between gap-3 rounded-xl border p-4 text-sm ${
            feedback.type === "error"
              ? "border-destructive/30 bg-destructive/10 text-destructive"
              : "border-emerald-300 bg-emerald-50 text-emerald-950"
          }`}
        >
          <span>{feedback.message}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            aria-label="Dismiss notification"
            className="rounded-lg p-1 hover:bg-black/5"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ) : null}

      {/* Search & Filter Toolbar */}
      <section className="rounded-xl border border-border bg-surface p-4 shadow-subtle">
        <div className="grid gap-3 md:grid-cols-[1.5fr_1fr_1fr_auto]">
          <label className="text-xs font-semibold text-muted-foreground">
            Search modules
            <div className="relative mt-1.5">
              <Search
                className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-muted-foreground"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by module name, feature key, or description…"
                className="w-full rounded-lg border border-input bg-surface py-2 pl-9 pr-3 text-sm font-normal text-foreground outline-none focus:border-accent"
              />
            </div>
          </label>

          <label className="text-xs font-semibold text-muted-foreground">
            Filter by status
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-input bg-surface px-3 py-2 text-sm font-normal text-foreground outline-none focus:border-accent"
            >
              <option value="ALL">All Statuses ({overview.summary.total})</option>
              <option value="ACTIVE">
                ACTIVE ({overview.summary.active})
              </option>
              <option value="LOCKED_ANY">
                All Locked / Unavailable ({overview.summary.locked})
              </option>
              <option value="LOCKED">LOCKED</option>
              <option value="READY_TO_ENABLE">READY_TO_ENABLE</option>
              <option value="IN_DEVELOPMENT">IN_DEVELOPMENT</option>
            </select>
          </label>

          <label className="text-xs font-semibold text-muted-foreground">
            Feature category
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-input bg-surface px-3 py-2 text-sm font-normal text-foreground outline-none focus:border-accent"
            >
              <option value="ALL">All Categories</option>
              {(
                Object.entries(FEATURE_CATEGORY_LABELS) as Array<
                  [FeatureCategory, string]
                >
              ).map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>
          </label>

          <div className="flex items-end gap-2">
            {hasActiveFilters ? (
              <Button
                type="button"
                variant="ghost"
                onClick={clearFilters}
                className="h-[38px] gap-1.5 text-xs text-muted-foreground hover:text-foreground"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Clear Filters</span>
              </Button>
            ) : null}
            <Button
              type="button"
              variant="outline"
              onClick={() => void reloadOverview()}
              disabled={refreshing}
              className="h-[38px] w-full gap-2 md:w-auto"
            >
              <RefreshCw
                className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`}
                aria-hidden="true"
              />
              Refresh
            </Button>
          </div>
        </div>
      </section>

      {/* Feature Registry Table */}
      <section className="overflow-hidden rounded-xl border border-border bg-surface shadow-subtle">
        <div className="border-b border-border px-5 py-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-base font-bold text-foreground">
              Platform Feature Registry ({filteredFeatures.length} of{" "}
              {overview.summary.total})
            </h2>
            <span className="text-xs text-muted-foreground">
              Environment:{" "}
              <strong className="text-foreground">
                {overview.environment}
              </strong>
            </span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table role="table" className="p25-card-table w-full min-w-[900px] border-collapse text-left text-sm">
            <thead className="bg-surface-muted/60 text-xs font-bold uppercase tracking-wider text-muted-foreground">
              <tr>
                <th className="px-4 py-3">Module &amp; category</th>
                <th className="px-4 py-3">Current Status</th>
                <th className="px-4 py-3">Release Readiness</th>
                <th className="px-4 py-3">Last Updated</th>
                <th className="px-4 py-3 text-right">Enable / Disable Controls</th>
              </tr>
            </thead>
            <tbody role="rowgroup" className="divide-y divide-border">
              {filteredFeatures.length === 0 ? (
                <tr role="row">
                  <td role="cell"
                    colSpan={5}
                    className="px-4 py-10 text-center text-sm text-muted-foreground"
                  >
                    No platform modules match your current search or filter.
                  </td>
                </tr>
              ) : (
                filteredFeatures.map((feature) => {
                  const Icon = ICON_MAP[feature.iconName] ?? Lock;
                  return (
                    <tr role="row"
                      key={feature.featureKey}
                      data-testid={`feature-row-${feature.featureKey}`}
                      className="align-top transition-colors hover:bg-surface-muted/30"
                    >
                      <td role="cell" className="max-w-md px-4 py-4">
                        <div className="flex items-start gap-3">
                          <div
                            className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border ${
                              feature.isLocked
                                ? "border-slate-200 bg-slate-100 text-slate-600"
                                : "border-accent/20 bg-accent-subtle text-accent"
                            }`}
                          >
                            <Icon className="h-4 w-4" aria-hidden="true" />
                          </div>
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-semibold text-foreground">
                                {feature.displayName}
                              </span>
                              {feature.isLocked ? (
                                <Lock
                                  className="h-3.5 w-3.5 text-slate-500"
                                  aria-label="Locked module"
                                />
                              ) : null}
                            </div>
                            <p className="text-xs text-muted-foreground">{feature.categoryLabel}</p>
                            <code className="mt-0.5 inline-block rounded bg-surface-muted px-1.5 py-0.5 font-mono text-[11px] text-slate-600">
                              {feature.featureKey}
                            </code>
                            <p className="mt-1.5 text-xs leading-5 text-muted-foreground">
                              {feature.description}
                            </p>
                            <div className="mt-2 flex flex-wrap gap-1.5 text-[11px] text-muted-foreground">
                              <span>
                                Routes:{" "}
                                <code className="font-mono text-foreground">
                                  {feature.routePatterns.slice(0, 2).join(", ")}
                                  {feature.routePatterns.length > 2
                                    ? ` +${feature.routePatterns.length - 2}`
                                    : ""}
                                </code>
                              </span>
                              {feature.dependencies.length > 0 ? (
                                <span>
                                  · Depends on:{" "}
                                  <code className="font-mono text-foreground">
                                    {feature.dependencies.join(", ")}
                                  </code>
                                </span>
                              ) : null}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td role="cell" data-label="Current Status" className="whitespace-nowrap px-4 py-4">
                        {renderStateBadge(feature.currentState)}
                      </td>

                      <td role="cell" data-label="Release Readiness" className="px-4 py-4">
                        <div>
                          {renderReadinessBadge(
                            feature.effectiveReadiness,
                            feature.isProtectedCore
                          )}
                          <p className="mt-1.5 max-w-xs text-[11px] leading-4 text-muted-foreground">
                            {feature.verificationEvidence}
                          </p>
                        </div>
                      </td>

                      <td role="cell" data-label="Last Updated" className="px-4 py-4 text-xs text-muted-foreground">
                        {feature.lastUpdatedAt ? (
                          <div>
                            <p className="font-semibold text-foreground">
                              {feature.lastUpdatedBy?.fullName ?? "Super Admin"}
                            </p>
                            <p suppressHydrationWarning>
                              {new Date(feature.lastUpdatedAt).toLocaleString("en-IN", {
                                timeZone: "Asia/Kolkata",
                              })}
                            </p>
                            {feature.lastUpdateReason ? (
                              <p className="mt-1 max-w-[200px] truncate text-[11px] italic">
                                &ldquo;{feature.lastUpdateReason}&rdquo;
                              </p>
                            ) : null}
                          </div>
                        ) : (
                          <span>Default launch configuration</span>
                        )}
                      </td>

                      <td role="cell" className="whitespace-nowrap px-4 py-4 text-right">
                        {feature.isProtectedCore ? (
                          <div className="inline-flex flex-col items-end">
                            <span
                              title={feature.blockReason ?? undefined}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800"
                            >
                              <ShieldCheck
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                              Core Protected
                            </span>
                            <span className="mt-1 text-[11px] text-muted-foreground">
                              Cannot be locked
                            </span>
                          </div>
                        ) : feature.effectiveReadiness === "IN_DEVELOPMENT" ? (
                          <div className="inline-flex flex-col items-end">
                            <button
                              type="button"
                              disabled
                              title={feature.blockReason ?? undefined}
                              className="inline-flex cursor-not-allowed items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-500 opacity-75"
                            >
                              <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                              In Development
                            </button>
                            <span className="mt-1 text-[11px] text-muted-foreground">
                              Cannot force-enable
                            </span>
                          </div>
                        ) : (
                          <div className="inline-flex flex-col items-end gap-1.5">
                            <div className="flex flex-wrap justify-end gap-1.5">
                              {feature.currentState === "ACTIVE" ? (
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="sm"
                                  onClick={() =>
                                    openActionModal(feature, "LOCKED")
                                  }
                                  className="gap-1.5 border-amber-300 text-amber-900 hover:bg-amber-50"
                                >
                                  <Lock
                                    className="h-3.5 w-3.5"
                                    aria-hidden="true"
                                  />
                                  Lock Module
                                </Button>
                              ) : (
                                <>
                                  {feature.canMarkReady ? (
                                    <Button
                                      type="button"
                                      variant="outline"
                                      size="sm"
                                      onClick={() =>
                                        openActionModal(
                                          feature,
                                          "READY_TO_ENABLE"
                                        )
                                      }
                                      className="gap-1.5"
                                    >
                                      <CheckCircle2
                                        className="h-3.5 w-3.5"
                                        aria-hidden="true"
                                      />
                                      Mark Ready
                                    </Button>
                                  ) : null}
                                  <Button
                                    type="button"
                                    size="sm"
                                    disabled={!feature.canEnable}
                                    title={feature.blockReason ?? undefined}
                                    onClick={() =>
                                      openActionModal(feature, "ACTIVE")
                                    }
                                    className="gap-1.5"
                                  >
                                    <LockOpen
                                      className="h-3.5 w-3.5"
                                      aria-hidden="true"
                                    />
                                    Enable Module
                                  </Button>
                                </>
                              )}
                            </div>
                            {feature.blockReason ? (
                              <span className="max-w-[220px] whitespace-normal text-right text-[11px] text-amber-700">
                                {feature.blockReason}
                              </span>
                            ) : null}
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Recent Feature Audit Trail */}
      <section className="overflow-hidden rounded-xl border border-border bg-surface shadow-subtle">
        <div className="flex items-center justify-between border-b border-border px-5 py-3.5">
          <div className="flex items-center gap-2">
            <History className="h-4 w-4 text-accent" aria-hidden="true" />
            <h3 className="font-display text-base font-bold text-foreground">
              Feature State Change Audit Log
            </h3>
          </div>
          <span className="text-xs text-muted-foreground">
            Immutable records (`action = admin.feature_flag.updated`)
          </span>
        </div>

        <div className="overflow-x-auto">
          <table role="table" className="p25-card-table w-full min-w-[760px] border-collapse text-left text-xs">
            <thead className="bg-surface-muted/50 uppercase tracking-wider text-muted-foreground">
              <tr>
                <th className="px-4 py-2.5">Timestamp</th>
                <th className="px-4 py-2.5">Feature Key</th>
                <th className="px-4 py-2.5">Transition</th>
                <th className="px-4 py-2.5">Administrator</th>
                <th className="px-4 py-2.5">Audit Reason</th>
              </tr>
            </thead>
            <tbody role="rowgroup" className="divide-y divide-border">
              {overview.recentAuditLogs.length === 0 ? (
                <tr role="row">
                  <td role="cell"
                    colSpan={5}
                    className="px-4 py-6 text-center text-muted-foreground"
                  >
                    No manual feature lock/unlock transitions recorded yet in{" "}
                    <code>{overview.environment}</code>.
                  </td>
                </tr>
              ) : (
                overview.recentAuditLogs.map((log) => (
                  <tr role="row" key={log.id}>
                    <td role="cell"
                      suppressHydrationWarning
                      className="whitespace-nowrap px-4 py-3 text-muted-foreground"
                    >
                      {new Date(log.createdAt).toLocaleString("en-IN", {
                        timeZone: "Asia/Kolkata",
                      })}
                    </td>
                    <td role="cell" data-label="Feature Key" className="px-4 py-3 font-mono font-semibold text-foreground">
                      {log.featureKey}
                    </td>
                    <td role="cell" data-label="Transition" className="whitespace-nowrap px-4 py-3">
                      <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-slate-700">
                        {log.previousState ?? "DEFAULT"}
                      </span>{" "}
                      →{" "}
                      <span className="rounded bg-accent-subtle px-2 py-0.5 font-mono font-semibold text-accent">
                        {log.newState}
                      </span>
                    </td>
                    <td role="cell" data-label="Administrator" className="px-4 py-3">
                      {log.actor?.fullName ?? "Super Admin"}{" "}
                      {log.actor?.email ? (
                        <span className="text-muted-foreground">
                          ({log.actor.email})
                        </span>
                      ) : null}
                    </td>
                    <td role="cell" data-label="Audit Reason" className="px-4 py-3 text-muted-foreground">
                      {log.reason ?? "—"}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Confirmation & Audit Reason Modal */}
      {pendingAction ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="feature-action-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm"
          onClick={(e) => {
            if (e.target === e.currentTarget && !submitting) {
              setPendingAction(null);
            }
          }}
        >
          <div className="w-full max-w-lg rounded-2xl border border-border bg-surface p-6 shadow-elevated">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-accent">
                  Confirm the change
                </p>
                <h3
                  id="feature-action-modal-title"
                  className="mt-1 font-display text-xl font-bold text-foreground"
                >
                  {pendingAction.targetState === "ACTIVE"
                    ? `Enable ${pendingAction.feature.displayName}`
                    : pendingAction.targetState === "READY_TO_ENABLE"
                      ? `Mark ${pendingAction.feature.displayName} Ready to Enable`
                      : `Lock ${pendingAction.feature.displayName}`}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setPendingAction(null)}
                aria-label="Close modal"
                className="rounded-lg p-1.5 text-muted-foreground hover:bg-surface-muted hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleConfirmStateChange} className="mt-4 space-y-4">
              <div className="rounded-xl border border-border bg-surface-muted/70 p-3.5 text-xs leading-5 text-muted-foreground">
                <div>
                  <strong className="text-foreground">Feature key:</strong>{" "}
                  <code className="font-mono">
                    {pendingAction.feature.featureKey}
                  </code>
                </div>
                <div>
                  <strong className="text-foreground">Transition:</strong>{" "}
                  <code>{pendingAction.feature.currentState}</code> →{" "}
                  <code className="font-semibold text-accent">
                    {pendingAction.targetState}
                  </code>{" "}
                  (Environment: <code>{overview.environment}</code>)
                </div>
                <div className="mt-1">
                  <strong className="text-foreground">Affected routes:</strong>{" "}
                  <code>
                    {pendingAction.feature.routePatterns.join(", ")}
                  </code>
                </div>
              </div>

              <div className="flex items-start gap-2.5 rounded-xl border border-warning/30 bg-warning/10 p-3 text-xs leading-5 text-foreground">
                <ShieldAlert
                  className="mt-0.5 h-4 w-4 shrink-0 text-warning"
                  aria-hidden="true"
                />
                <span>
                  This change takes effect immediately on server-rendered pages
                  and API endpoints in the{" "}
                  <strong>{overview.environment}</strong> environment and will
                  be permanently recorded in the platform audit log.
                </span>
              </div>

              <label className="block text-xs font-semibold text-foreground">
                Audit Reason (required)
                <textarea
                  required
                  minLength={5}
                  maxLength={400}
                  rows={3}
                  value={auditReason}
                  onChange={(e) => setAuditReason(e.target.value)}
                  placeholder="Why is this module being changed?"
                  className="mt-1.5 w-full rounded-xl border border-input bg-surface p-3 text-sm font-normal text-foreground outline-none focus:border-accent"
                />
              </label>

              <div className="flex items-center justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setPendingAction(null)}
                  disabled={submitting}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={submitting}>
                  {submitting
                    ? "Saving & Auditing…"
                    : `Confirm ${pendingAction.targetState}`}
                </Button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}
