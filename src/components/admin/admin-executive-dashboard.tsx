"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Activity,
  AlertCircle,
  ArrowRight,
  Building2,
  CheckCircle2,
  Clock,
  CreditCard,
  Database,
  History,
  IndianRupee,
  Lock,
  MapPin,
  MessageSquareText,
  PlusCircle,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import {
  AdminDataTable,
  AdminEmptyPanel,
  AdminErrorPanel,
  AdminFamilyStatusBadge,
  AdminMetricCard,
  AdminPageHeader,
  AdminPanel,
  type AdminDataTableColumn,
} from "@/components/admin/admin-enterprise-primitives";
import { AdminMarketplaceGrowthChart } from "@/components/admin/admin-marketplace-chart";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils/cn";
import { formatIndianPrice } from "@/lib/utils/format";
import type {
  AdminExecutiveOverviewDto,
  AdminReportingPeriod,
  ExecutiveModerationPreviewItem,
  ExecutiveTransactionPreviewItem,
} from "@/modules/admin/executive-overview-service";

const PERIOD_OPTIONS: readonly { id: AdminReportingPeriod; label: string }[] = [
  { id: "7d", label: "7D" },
  { id: "30d", label: "30D" },
  { id: "90d", label: "90D" },
  { id: "all", label: "All time" },
];

function formatInrFromPaise(paise: number): string {
  const rupees = paise / 100;
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: rupees % 1 === 0 ? 0 : 2,
  }).format(rupees);
}

function formatIstShortDate(iso: string | null): string {
  if (!iso) return "—";
  try {
    return new Intl.DateTimeFormat("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      timeZone: "Asia/Kolkata",
    }).format(new Date(iso));
  } catch {
    return "—";
  }
}

function formatIstSnapshotTime(iso: string): string {
  try {
    return new Intl.DateTimeFormat("en-IN", {
      day: "2-digit",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
      timeZone: "Asia/Kolkata",
    }).format(new Date(iso));
  } catch {
    return "—";
  }
}

function formatAuditAction(action: string): string {
  return action
    .replaceAll(".", " · ")
    .replaceAll("_", " ")
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

export interface AdminExecutiveDashboardProps {
  overview: AdminExecutiveOverviewDto;
  /** Optional override for showroom previews (disables URL navigation on period switches). */
  onPeriodChangeOverride?: (next: AdminReportingPeriod) => void;
}

export function AdminExecutiveDashboard({
  overview,
  onPeriodChangeOverride,
}: AdminExecutiveDashboardProps) {
  const router = useRouter();
  const [refreshing, setRefreshing] = React.useState(false);
  const [distributionTab, setDistributionTab] = React.useState<"users" | "inventory">("users");

  const handlePeriodChange = (nextPeriod: AdminReportingPeriod) => {
    if (nextPeriod === overview.period) return;
    if (onPeriodChangeOverride) {
      onPeriodChangeOverride(nextPeriod);
      return;
    }
    router.push(`/admin?range=${nextPeriod}`);
  };

  const handleManualRefresh = () => {
    if (refreshing) return;
    setRefreshing(true);
    router.refresh();
    window.setTimeout(() => setRefreshing(false), 650);
  };

  const pendingModerationTotal =
    overview.properties.pendingModeration + overview.properties.changesRequested;

  const snapshotLabel = formatIstSnapshotTime(overview.fetchedAtIso);

  // Reusable AdminDataTable column definitions for Property Moderation Queue
  const moderationColumns: AdminDataTableColumn<ExecutiveModerationPreviewItem>[] = [
    {
      id: "property",
      header: "Property & Location",
      render: (row) => (
        <div className="flex items-center gap-2.5">
          <div className="hidden h-9 w-11 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-p25-neutral-200 bg-ivory-50 2xl:flex">
            {row.thumbnailUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={row.thumbnailUrl}
                alt={row.title}
                className="h-full w-full object-cover"
                loading="lazy"
              />
            ) : (
              <Building2 className="h-4 w-4 text-slate-blue-600" aria-hidden="true" />
            )}
          </div>
          <div className="min-w-0">
            <p className="max-w-[170px] truncate font-semibold text-p25-neutral-900 2xl:max-w-[225px]">
              {row.title}
            </p>
            <p className="mt-0.5 max-w-[170px] truncate text-[11px] text-slate-blue-700 2xl:max-w-[225px]">
              {row.locality}, {row.city} · <span className="font-mono">{row.referenceCode}</span>
            </p>
          </div>
        </div>
      ),
    },
    {
      id: "submitter",
      header: "Submitted By",
      render: (row) => (
        <div className="min-w-0">
          <p className="max-w-[100px] truncate font-medium text-p25-neutral-900 2xl:max-w-[130px]">
            {row.submitterName}
          </p>
          <p className="whitespace-nowrap text-[11px] text-slate-blue-700">
            {formatIstShortDate(row.updatedAt)}
          </p>
        </div>
      ),
    },
    {
      id: "price",
      header: "Price",
      align: "right",
      render: (row) => (
        <span className="whitespace-nowrap font-semibold text-p25-neutral-900 tabular-nums">
          {row.price > 0 ? formatIndianPrice(row.price).compactFormatted : "—"}
        </span>
      ),
    },
    {
      id: "status",
      header: "Status",
      render: (row) => (
        <AdminFamilyStatusBadge status={row.status} family="moderation" />
      ),
    },
    {
      id: "actions",
      header: "Action",
      align: "right",
      render: (row) => (
        <Button asChild variant="outline" size="sm" className="h-7 px-2 text-xs">
          <Link href={`/admin/properties/${row.id}`}>Review</Link>
        </Button>
      ),
    },
  ];

  // Reusable AdminDataTable columns for Recent Verified Transactions
  const transactionColumns: AdminDataTableColumn<ExecutiveTransactionPreviewItem>[] = [
    {
      id: "reference",
      header: "Order Ref",
      render: (row) => (
        <div>
          <p className="font-mono text-xs font-semibold text-p25-neutral-900">
            {row.reference}
          </p>
          <p className="text-[11px] text-slate-blue-700">
            {formatIstShortDate(row.createdAt)}
          </p>
        </div>
      ),
    },
    {
      id: "purpose",
      header: "Account & Purpose",
      render: (row) => (
        <div>
          <p className="font-medium text-p25-neutral-900">
            {row.accountType === "OWNER" ? "Property Owner" : "Broker"} ·{" "}
            {row.purchaseKind === "RENEWAL" ? "30d Renewal" : "New Listing Slot"}
          </p>
          <p className="text-[11px] text-slate-blue-700">
            {row.propertyCount} {row.propertyCount === 1 ? "listing" : "listings"}
          </p>
        </div>
      ),
    },
    {
      id: "amount",
      header: "Amount",
      align: "right",
      render: (row) => (
        <span className="font-semibold text-p25-neutral-900 tabular-nums">
          {formatInrFromPaise(row.totalPaise)}
        </span>
      ),
    },
    {
      id: "status",
      header: "Status",
      render: (row) => (
        <AdminFamilyStatusBadge status={row.status} family="transaction" />
      ),
    },
    {
      id: "action",
      header: "View",
      align: "right",
      render: () => (
        <Button asChild variant="ghost" size="sm" className="h-7 px-2 text-xs">
          <Link href="/admin/payments">Inspect</Link>
        </Button>
      ),
    },
  ];

  const maxRoleCount = Math.max(
    1,
    ...overview.users.roleDistribution.map((r) => r.count)
  );
  const maxCategoryCount = Math.max(
    1,
    ...overview.properties.categoryBreakdown.map((c) => c.count)
  );
  const maxCityCount = Math.max(
    1,
    ...overview.locations.topCities.map((c) => c.totalProperties)
  );

  return (
    <div data-testid="admin-executive-dashboard" className="space-y-6">
      {/* ROW 01 — Executive Page Header, Reporting Period Controls & Authorized Actions */}
      <AdminPageHeader
        eyebrow="Property25 Command Center"
        title="Executive Dashboard"
        description="Monitor marketplace activity, moderation queues, verified commercial performance, and platform operations across Property25."
        statusBadge={
          <span
            title="Database snapshot fetched on request (IST). Use Refresh to reload current records."
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold",
              overview.databaseAvailable
                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                : "border-amber-200 bg-amber-50 text-amber-900"
            )}
          >
            <Database className="h-3 w-3" aria-hidden="true" />
            <span>
              {overview.databaseAvailable
                ? `Snapshot: ${snapshotLabel} IST`
                : "Database Unavailable"}
            </span>
          </span>
        }
        controls={
          <div
            role="group"
            aria-label="Reporting period"
            data-testid="admin-period-selector"
            className="inline-flex items-center rounded-lg border border-p25-neutral-200 bg-surface p-0.5 shadow-subtle"
          >
            {PERIOD_OPTIONS.map((opt) => {
              const active = overview.period === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={active}
                  data-testid={`admin-period-${opt.id}`}
                  onClick={() => handlePeriodChange(opt.id)}
                  className={cn(
                    "h-8 rounded-md px-2.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    active
                      ? "bg-burgundy-700 text-white shadow-subtle"
                      : "text-slate-blue-700 hover:bg-ivory-50 hover:text-p25-neutral-900"
                  )}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        }
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleManualRefresh}
              disabled={refreshing}
              className="h-9 gap-1.5 border-p25-neutral-200 bg-surface text-xs font-semibold text-p25-neutral-900"
            >
              <RefreshCw
                className={cn("h-3.5 w-3.5 text-slate-blue-700", refreshing && "animate-spin")}
                aria-hidden="true"
              />
              <span>{refreshing ? "Refreshing..." : "Refresh"}</span>
            </Button>
            {overview.permissions.canModerateProperties ? (
              <Button
                asChild
                size="sm"
                className="h-9 gap-1.5 bg-burgundy-700 text-xs font-semibold text-white hover:bg-burgundy-800"
              >
                <Link href="/admin/properties/new">
                  <PlusCircle className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Add Property</span>
                </Link>
              </Button>
            ) : null}
          </div>
        }
      />

      {/* Graceful Degraded State if DB Unreachable */}
      {!overview.databaseAvailable ? (
        <AdminErrorPanel
          title="Database connection unavailable"
          message="Live platform metrics could not be retrieved right now. Unavailable values are shown as dashes rather than zero. Retry once database connectivity is restored."
          onRetry={handleManualRefresh}
        />
      ) : null}

      {/* ROW 02 — Operational Attention Center (Only Renders Real Actionable Queues) */}
      {overview.databaseAvailable ? (
        <section aria-label="Operational Attention Center" data-testid="admin-attention-center">
          {overview.attentionItems.length > 0 ? (
            <div className="rounded-xl border border-p25-neutral-200 bg-surface p-4 shadow-subtle">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-p25-neutral-100 pb-3">
                <div className="flex items-center gap-2">
                  <AlertCircle className="h-4 w-4 text-burgundy-700" aria-hidden="true" />
                  <h2 className="font-display text-sm font-bold text-p25-neutral-900">
                    Operational Attention Center
                  </h2>
                  <span className="rounded-full bg-ivory-100 px-2 py-0.5 text-[11px] font-bold text-burgundy-700 tabular-nums">
                    {overview.attentionItems.length} active{" "}
                    {overview.attentionItems.length === 1 ? "queue" : "queues"}
                  </span>
                </div>
                <span className="text-[11px] text-slate-blue-700">
                  Derived strictly from live persisted pending records
                </span>
              </div>

              <div className="mt-3 grid gap-2.5 md:grid-cols-2 2xl:grid-cols-3">
                {overview.attentionItems.map((item) => (
                  <Link
                    key={item.id}
                    href={item.href}
                    className={cn(
                      "group flex min-w-0 flex-col items-start gap-2 rounded-lg border px-3.5 py-2.5 transition-colors sm:flex-row sm:items-center sm:justify-between",
                      item.urgency === "high"
                        ? "border-amber-200/90 bg-amber-50/50 hover:border-amber-300 hover:bg-amber-50"
                        : "border-p25-neutral-200 bg-ivory-50/60 hover:border-burgundy-300 hover:bg-ivory-50"
                    )}
                  >
                    <div className="min-w-0 flex-1">
                      <span
                        className={cn(
                          "inline-block text-[10px] font-bold uppercase tracking-[0.12em]",
                          item.urgency === "high" ? "text-amber-900" : "text-slate-blue-700"
                        )}
                      >
                        {item.category}
                      </span>
                      <p className="mt-0.5 line-clamp-2 text-xs font-semibold text-p25-neutral-900">
                        {item.title}
                      </p>
                    </div>
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-md border border-p25-neutral-200 bg-surface px-2.5 py-1 text-[11px] font-semibold text-burgundy-700 group-hover:border-burgundy-300">
                      <span>{item.ctaLabel}</span>
                      <ArrowRight className="h-3 w-3" aria-hidden="true" />
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200/80 bg-emerald-50/60 px-4 py-3 text-xs text-emerald-900">
              <div className="flex items-center gap-2 font-medium">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
                <span>
                  All operational queues clear — zero pending property reviews, verification requests, or unresolved support tickets in the current snapshot.
                </span>
              </div>
            </div>
          )}
        </section>
      ) : null}

      {/* ROW 03 — Primary Executive KPI Strip (6 High-Signal Platform Metrics) */}
      <section
        aria-label="Primary Executive KPIs"
        data-testid="admin-executive-kpis"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-6"
      >
        <AdminMetricCard
          testId="kpi-registered-users"
          label="Registered Users"
          periodTag="Lifetime"
          value={
            overview.users.available
              ? overview.users.totalRegistered.toLocaleString("en-IN")
              : "—"
          }
          supportingText={
            overview.users.available
              ? `${overview.users.activeUsers.toLocaleString("en-IN")} active · +${overview.users.newInPeriod} (${overview.periodLabel})`
              : "Permission or data unavailable"
          }
          icon={<Users className="h-4 w-4" aria-hidden="true" />}
          tone="slate"
          href={overview.permissions.canViewUsers ? "/admin/users" : undefined}
        />

        <AdminMetricCard
          testId="kpi-active-listings"
          label="Active Listings"
          periodTag="Live Inventory"
          value={
            overview.properties.available
              ? overview.properties.active.toLocaleString("en-IN")
              : "—"
          }
          supportingText={
            overview.properties.available
              ? `of ${overview.properties.total.toLocaleString("en-IN")} total · +${overview.properties.newInPeriod} (${overview.periodLabel})`
              : "Inventory unavailable"
          }
          icon={<Building2 className="h-4 w-4" aria-hidden="true" />}
          tone="brand"
          href="/admin/properties?status=ACTIVE"
        />

        <AdminMetricCard
          testId="kpi-pending-moderation"
          label="Pending Review"
          periodTag="Moderation Queue"
          value={
            overview.properties.available
              ? pendingModerationTotal.toLocaleString("en-IN")
              : "—"
          }
          supportingText={
            overview.properties.available
              ? `${overview.properties.pendingModeration} new · ${overview.properties.changesRequested} changes req.`
              : "Queue unavailable"
          }
          icon={<Clock className="h-4 w-4" aria-hidden="true" />}
          tone={pendingModerationTotal > 0 ? "warning" : "success"}
          href="/admin/properties/pending"
        />

        <AdminMetricCard
          testId="kpi-buyer-enquiries"
          label="Buyer Enquiries"
          periodTag={overview.periodLabel}
          value={
            overview.leadsAndEnquiries.available
              ? overview.leadsAndEnquiries.enquiriesInPeriod.toLocaleString("en-IN")
              : "—"
          }
          supportingText={
            overview.leadsAndEnquiries.available
              ? `${overview.leadsAndEnquiries.newEnquiries} new · ${overview.leadsAndEnquiries.totalLeads} CRM leads`
              : "Enquiries unavailable"
          }
          icon={<MessageSquareText className="h-4 w-4" aria-hidden="true" />}
          tone="slate"
          href="/admin/enquiries"
        />

        <AdminMetricCard
          testId="kpi-verified-revenue"
          label="Net Listing Collections"
          periodTag={overview.periodLabel}
          value={
            overview.commercial.available
              ? formatInrFromPaise(overview.commercial.netCapturedPaise)
              : "—"
          }
          supportingText={
            overview.commercial.available
              ? `${overview.commercial.capturedCount} captured orders · INR`
              : "Restricted or unavailable"
          }
          icon={<IndianRupee className="h-4 w-4" aria-hidden="true" />}
          tone="success"
          href={overview.permissions.canViewFinancials ? "/admin/payments" : undefined}
        />

        <AdminMetricCard
          testId="kpi-verifications-support"
          label="Verifications & Tickets"
          periodTag="Action Needed"
          value={
            overview.verifications.available || overview.supportAndContent.available
              ? (
                  overview.verifications.pendingCount +
                  overview.supportAndContent.openSupportTickets
                ).toLocaleString("en-IN")
              : "—"
          }
          supportingText={`${overview.verifications.pendingCount} verifications · ${overview.supportAndContent.openSupportTickets} tickets`}
          icon={<ShieldCheck className="h-4 w-4" aria-hidden="true" />}
          tone={
            overview.verifications.pendingCount +
              overview.supportAndContent.openSupportTickets >
            0
              ? "warning"
              : "slate"
          }
          href={
            overview.verifications.pendingCount > 0
              ? "/admin/verifications"
              : "/admin/support/tickets"
          }
        />
      </section>

      {/* ROW 04 — Marketplace Activity Chart (8 Cols) + User & Inventory Breakdown (4 Cols) */}
      <div className="grid gap-6 xl:grid-cols-12">
        <AdminPanel
          testId="admin-growth-chart-panel"
          title="Marketplace Activity & Growth"
          description={`Observed property submissions, buyer enquiries, and account registrations across ${overview.periodLabel}.`}
          icon={<Activity className="h-4 w-4" aria-hidden="true" />}
          className="xl:col-span-8"
          footer={
            <span>
              Plotted strictly from persisted creation timestamps in IST (Asia/Kolkata). Unobserved periods are never interpolated with synthetic curves.
            </span>
          }
        >
          <AdminMarketplaceGrowthChart
            buckets={overview.growthSeries.buckets}
            hasObservedActivity={overview.growthSeries.hasObservedActivity}
            periodLabel={overview.periodLabel}
            showUsersSeries={overview.permissions.canViewUsers}
          />
        </AdminPanel>

        <AdminPanel
          testId="admin-distribution-panel"
          title="Platform Distribution"
          description="Active account roles and property inventory composition."
          icon={<Users className="h-4 w-4" aria-hidden="true" />}
          className="xl:col-span-4"
          action={
            <div
              role="tablist"
              aria-label="Distribution view"
              className="inline-flex rounded-lg border border-p25-neutral-200 bg-ivory-50 p-0.5"
            >
              <button
                type="button"
                role="tab"
                aria-selected={distributionTab === "users"}
                onClick={() => setDistributionTab("users")}
                className={cn(
                  "rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors",
                  distributionTab === "users"
                    ? "bg-surface text-burgundy-700 shadow-subtle"
                    : "text-slate-blue-700 hover:text-p25-neutral-900"
                )}
              >
                Users
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={distributionTab === "inventory"}
                onClick={() => setDistributionTab("inventory")}
                className={cn(
                  "rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors",
                  distributionTab === "inventory"
                    ? "bg-surface text-burgundy-700 shadow-subtle"
                    : "text-slate-blue-700 hover:text-p25-neutral-900"
                )}
              >
                Inventory
              </button>
            </div>
          }
        >
          {distributionTab === "users" ? (
            overview.users.available ? (
              <div className="space-y-4">
                <div className="space-y-3">
                  {overview.users.roleDistribution.map((role) => {
                    const pct = Math.round((role.count / maxRoleCount) * 100);
                    return (
                      <Link
                        key={role.id}
                        href={role.href}
                        className="group block space-y-1.5"
                      >
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-p25-neutral-900 group-hover:text-burgundy-700">
                            {role.label}
                          </span>
                          <span className="font-bold text-slate-blue-700 tabular-nums">
                            {role.count.toLocaleString("en-IN")}
                          </span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-p25-neutral-100">
                          <div
                            className="h-full rounded-full bg-slate-blue-700 transition-all group-hover:bg-burgundy-700"
                            style={{ width: `${Math.max(role.count > 0 ? 6 : 0, pct)}%` }}
                          />
                        </div>
                      </Link>
                    );
                  })}
                </div>
                <p className="rounded-lg border border-p25-neutral-200/80 bg-ivory-50/70 p-2.5 text-[11px] leading-relaxed text-slate-blue-700">
                  {overview.users.multiRoleNote}
                </p>
              </div>
            ) : (
              <AdminEmptyPanel
                title="User role breakdown restricted"
                description="Your current administrator role does not include user directory visibility, or database data is unavailable."
              />
            )
          ) : overview.properties.available ? (
            <div className="space-y-4">
              <div className="space-y-3">
                {overview.properties.categoryBreakdown.map((cat) => {
                  const pct = Math.round((cat.count / maxCategoryCount) * 100);
                  return (
                    <Link
                      key={cat.id}
                      href={cat.href}
                      className="group block space-y-1.5"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-p25-neutral-900 group-hover:text-burgundy-700">
                          {cat.label}
                        </span>
                        <span className="font-bold text-p25-neutral-900 tabular-nums">
                          {cat.count.toLocaleString("en-IN")}
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-p25-neutral-100">
                        <div
                          className="h-full rounded-full bg-burgundy-700 transition-all"
                          style={{ width: `${Math.max(cat.count > 0 ? 6 : 0, pct)}%` }}
                        />
                      </div>
                    </Link>
                  );
                })}
              </div>

              {/* Separate Publication vs Moderation Status Summary (Section 27 Compliance) */}
              <div className="grid grid-cols-2 gap-2 border-t border-p25-neutral-200 pt-3 text-[11px]">
                <div className="rounded-lg border border-p25-neutral-200 bg-ivory-50/60 p-2">
                  <p className="font-bold uppercase tracking-wider text-slate-blue-700">
                    Publication
                  </p>
                  <p className="mt-1 text-p25-neutral-900 tabular-nums">
                    <strong>{overview.properties.active}</strong> Live ·{" "}
                    <strong>{overview.properties.drafts}</strong> Draft ·{" "}
                    <strong>{overview.properties.pausedOrExpired}</strong> Paused
                  </p>
                </div>
                <div className="rounded-lg border border-p25-neutral-200 bg-ivory-50/60 p-2">
                  <p className="font-bold uppercase tracking-wider text-slate-blue-700">
                    Moderation
                  </p>
                  <p className="mt-1 text-p25-neutral-900 tabular-nums">
                    <strong>{overview.properties.pendingModeration}</strong> Pending ·{" "}
                    <strong>{overview.properties.rejected}</strong> Rejected
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <AdminEmptyPanel
              title="Inventory breakdown unavailable"
              description="Property inventory counts could not be retrieved right now."
            />
          )}
        </AdminPanel>
      </div>

      {/* ROW 05 — Property Moderation Queue (8 Cols) + Verifications & Enquiry Operations (4 Cols) */}
      <div className="grid gap-6 xl:grid-cols-12">
        <AdminPanel
          testId="admin-moderation-queue-panel"
          title="Properties Requiring Review"
          description="Pending moderation submissions and changes-requested listings routed to the authorized review workflow."
          icon={<Building2 className="h-4 w-4" aria-hidden="true" />}
          badge={
            pendingModerationTotal > 0 ? (
              <AdminFamilyStatusBadge
                status="PENDING_MODERATION"
                family="moderation"
                label={`${pendingModerationTotal} awaiting review`}
              />
            ) : null
          }
          action={
            <Button asChild variant="outline" size="sm" className="h-8 text-xs">
              <Link href="/admin/properties/pending">Open Full Queue</Link>
            </Button>
          }
          noPadding
          className="xl:col-span-8"
        >
          <AdminDataTable
            columns={moderationColumns}
            rows={overview.properties.moderationQueue}
            getRowKey={(r) => r.id}
            caption="Properties awaiting moderation review"
            density="compact"
            minWidthClassName="min-w-[600px]"
            emptyState={
              <div className="p-6">
                <AdminEmptyPanel
                  icon={<CheckCircle2 className="h-5 w-5 text-emerald-700" aria-hidden="true" />}
                  title="Moderation queue is clear"
                  description="No property listings currently require moderation review or follow-up edits."
                  action={
                    <Button asChild variant="outline" size="sm">
                      <Link href="/admin/properties">Browse All Properties</Link>
                    </Button>
                  }
                />
              </div>
            }
          />
        </AdminPanel>

        <div className="space-y-6 xl:col-span-4">
          {/* User Verification Queue Preview (Zero Aadhaar/PAN/Doc exposure) */}
          {overview.permissions.canReviewVerifications ? (
            <AdminPanel
              testId="admin-verification-queue-panel"
              title="Business Verification Queue"
              description="Broker & builder verification submissions awaiting approval."
              icon={<ShieldCheck className="h-4 w-4" aria-hidden="true" />}
              action={
                <Button asChild variant="outline" size="sm" className="h-8 text-xs">
                  <Link href="/admin/verifications">Review All</Link>
                </Button>
              }
            >
              {overview.verifications.queue.length === 0 ? (
                <AdminEmptyPanel
                  title="No pending verifications"
                  description="All broker and builder verification requests have been processed."
                />
              ) : (
                <div className="divide-y divide-p25-neutral-100">
                  {overview.verifications.queue.map((req) => (
                    <div
                      key={req.id}
                      className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-p25-neutral-900">
                          {req.fullName}
                        </p>
                        <p className="mt-0.5 text-[11px] text-slate-blue-700">
                          {req.verificationType} · {formatIstShortDate(req.submittedAt)}
                        </p>
                      </div>
                      <Button asChild variant="outline" size="sm" className="h-7 shrink-0 px-2.5 text-[11px]">
                        <Link href="/admin/verifications">Review</Link>
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </AdminPanel>
          ) : null}

          {/* Lead vs Customer Enquiry Operations Summary (Section 30 Compliance) */}
          <AdminPanel
            testId="admin-leads-enquiries-panel"
            title="Enquiries & Lead Operations"
            description="Customer enquiries are tracked separately from commercial CRM leads."
            icon={<MessageSquareText className="h-4 w-4" aria-hidden="true" />}
            action={
              <Button asChild variant="outline" size="sm" className="h-8 text-xs">
                <Link href="/admin/enquiries">Open Inbox</Link>
              </Button>
            }
          >
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-2.5">
                <div className="rounded-lg border border-p25-neutral-200 bg-ivory-50/70 p-3">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-blue-700">
                    Customer Enquiries
                  </p>
                  <p className="mt-1 font-display text-xl font-bold text-p25-neutral-900 tabular-nums">
                    {overview.leadsAndEnquiries.totalEnquiries.toLocaleString("en-IN")}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-blue-700">
                    {overview.leadsAndEnquiries.newEnquiries} new ·{" "}
                    {overview.leadsAndEnquiries.listingRequests} listing req.
                  </p>
                </div>
                <div className="rounded-lg border border-p25-neutral-200 bg-ivory-50/70 p-3">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-blue-700">
                    CRM Leads
                  </p>
                  <p className="mt-1 font-display text-xl font-bold text-p25-neutral-900 tabular-nums">
                    {overview.leadsAndEnquiries.totalLeads.toLocaleString("en-IN")}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-blue-700">
                    {overview.leadsAndEnquiries.assignedLeads} assigned ·{" "}
                    {overview.leadsAndEnquiries.convertedLeads} won
                  </p>
                </div>
              </div>

              {overview.leadsAndEnquiries.recentEnquiries.length > 0 ? (
                <div className="divide-y divide-p25-neutral-100 border-t border-p25-neutral-200 pt-2">
                  {overview.leadsAndEnquiries.recentEnquiries.slice(0, 4).map((enq) => (
                    <div
                      key={enq.id}
                      className="flex items-center justify-between gap-2 py-2 last:pb-0"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-p25-neutral-900">
                          {enq.propertyTitle ?? enq.enquiryTypeLabel}
                        </p>
                        <p className="truncate text-[11px] text-slate-blue-700">
                          {enq.senderLabel} · {enq.enquiryTypeLabel}
                        </p>
                      </div>
                      <AdminFamilyStatusBadge status={enq.status} family="lead" />
                    </div>
                  ))}
                </div>
              ) : null}
            </div>
          </AdminPanel>
        </div>
      </div>

      {/* ROW 06 — Commercial Performance, ₹25 Offer Summary & Recent Transactions (Strictly Permission-Gated) */}
      {overview.permissions.canViewFinancials ? (
        <div className="grid gap-6 xl:grid-cols-12">
          <div className="space-y-6 xl:col-span-5">
            <AdminPanel
              testId="admin-commercial-summary-panel"
              title="Commercial Performance"
              description={`Verified Razorpay listing orders in ${overview.periodLabel} (INR). Property asking prices are excluded.`}
              icon={<CreditCard className="h-4 w-4" aria-hidden="true" />}
              action={
                <Button asChild variant="outline" size="sm" className="h-8 text-xs">
                  <Link href="/admin/payments">Ledger</Link>
                </Button>
              }
            >
              {overview.commercial.available ? (
                <div className="space-y-3.5">
                  <div className="grid grid-cols-3 gap-2.5">
                    <div className="rounded-lg border border-p25-neutral-200 bg-ivory-50/70 p-3">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-blue-700">
                        Gross Captured
                      </p>
                      <p className="mt-1 font-display text-lg font-bold text-p25-neutral-900 tabular-nums">
                        {formatInrFromPaise(overview.commercial.grossCapturedPaise)}
                      </p>
                    </div>
                    <div className="rounded-lg border border-p25-neutral-200 bg-ivory-50/70 p-3">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-blue-700">
                        Refunded
                      </p>
                      <p className="mt-1 font-display text-lg font-bold text-slate-blue-700 tabular-nums">
                        {formatInrFromPaise(overview.commercial.refundedPaise)}
                      </p>
                    </div>
                    <div className="rounded-lg border border-emerald-200 bg-emerald-50/60 p-3">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-800">
                        Net Collections
                      </p>
                      <p className="mt-1 font-display text-lg font-bold text-emerald-900 tabular-nums">
                        {formatInrFromPaise(overview.commercial.netCapturedPaise)}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5 text-xs">
                    <div className="flex items-center justify-between rounded-lg border border-p25-neutral-200 px-3 py-2">
                      <span className="text-slate-blue-700">Broker Listing Orders</span>
                      <span className="font-bold text-p25-neutral-900 tabular-nums">
                        {formatInrFromPaise(overview.commercial.brokerRevenuePaise)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between rounded-lg border border-p25-neutral-200 px-3 py-2">
                      <span className="text-slate-blue-700">Owner Listing Orders</span>
                      <span className="font-bold text-p25-neutral-900 tabular-nums">
                        {formatInrFromPaise(overview.commercial.ownerRevenuePaise)}
                      </span>
                    </div>
                  </div>

                  <p className="text-[11px] text-slate-blue-700 tabular-nums">
                    Order breakdown: <strong>{overview.commercial.capturedCount}</strong> captured ·{" "}
                    <strong>{overview.commercial.pendingCount}</strong> pending ·{" "}
                    <strong>{overview.commercial.failedCount}</strong> failed ·{" "}
                    <strong>{overview.commercial.refundedCount}</strong> refunded.
                  </p>
                </div>
              ) : (
                <AdminEmptyPanel
                  title="Commercial data unavailable"
                  description="Verified listing payment records could not be loaded."
                />
              )}
            </AdminPanel>

            {/* ₹25 Early Access Offer Executive Summary (Section 32 Compliance) */}
            {overview.earlyAccessOffer.available ? (
              <AdminPanel
                testId="admin-25-offer-panel"
                title={`₹${overview.earlyAccessOffer.offerPriceInr} Early Access Offer`}
                description="Launch early-access registration campaign (distinct from recurring subscriptions)."
                icon={<Sparkles className="h-4 w-4" aria-hidden="true" />}
                badge={
                  <AdminFamilyStatusBadge
                    status={overview.earlyAccessOffer.campaignEnabled ? "ACTIVE" : "PAUSED"}
                    label={overview.earlyAccessOffer.campaignEnabled ? "Campaign Open" : "Campaign Closed"}
                  />
                }
                action={
                  <Button asChild variant="outline" size="sm" className="h-8 text-xs">
                    <Link href="/admin/leads/early-access">Manage</Link>
                  </Button>
                }
              >
                <div className="grid grid-cols-3 gap-2.5 text-center">
                  <div className="rounded-lg border border-p25-neutral-200 bg-ivory-50/70 p-2.5">
                    <p className="font-display text-lg font-bold text-burgundy-700 tabular-nums">
                      {overview.earlyAccessOffer.totalRegistrations.toLocaleString("en-IN")}
                    </p>
                    <p className="text-[11px] font-medium text-slate-blue-700">Total Signups</p>
                  </div>
                  <div className="rounded-lg border border-p25-neutral-200 bg-ivory-50/70 p-2.5">
                    <p className="font-display text-lg font-bold text-p25-neutral-900 tabular-nums">
                      {overview.earlyAccessOffer.consentedCount.toLocaleString("en-IN")}
                    </p>
                    <p className="text-[11px] font-medium text-slate-blue-700">Consent Verified</p>
                  </div>
                  <div className="rounded-lg border border-p25-neutral-200 bg-ivory-50/70 p-2.5">
                    <p className="font-display text-lg font-bold text-p25-neutral-900 tabular-nums">
                      {overview.earlyAccessOffer.newCount.toLocaleString("en-IN")}
                    </p>
                    <p className="text-[11px] font-medium text-slate-blue-700">New Leads</p>
                  </div>
                </div>
              </AdminPanel>
            ) : null}
          </div>

          <AdminPanel
            testId="admin-recent-transactions-panel"
            title="Recent Verified Transactions"
            description="Latest listing order records (payment credentials and tokens are never displayed)."
            icon={<IndianRupee className="h-4 w-4" aria-hidden="true" />}
            action={
              <Button asChild variant="outline" size="sm" className="h-8 text-xs">
                <Link href="/admin/payments">All Transactions</Link>
              </Button>
            }
            noPadding
            className="xl:col-span-7"
          >
            <AdminDataTable
              columns={transactionColumns}
              rows={overview.commercial.recentTransactions}
              getRowKey={(r) => r.id}
              caption="Recent listing payment transactions"
              minWidthClassName="min-w-[580px]"
              emptyState={
                <div className="p-6">
                  <AdminEmptyPanel
                    icon={<CreditCard className="h-5 w-5" aria-hidden="true" />}
                    title="No listing payment transactions yet"
                    description="Confirmed broker (₹25/listing) and self-owner (₹99 new / ₹149 renewal) Razorpay orders will appear here."
                  />
                </div>
              }
            />
          </AdminPanel>
        </div>
      ) : null}

      {/* ROW 07 — Location Distribution (5 Cols) + Recent Platform Activity & Governance Boundaries (7 Cols) */}
      <div className="grid gap-6 xl:grid-cols-12">
        <AdminPanel
          testId="admin-location-distribution-panel"
          title="Marketplace Cities"
          description={`Property25 internal inventory across ${overview.locations.activeCitiesCount.toLocaleString(
            "en-IN"
          )} active Indian cities.`}
          icon={<MapPin className="h-4 w-4" aria-hidden="true" />}
          action={
            <Button asChild variant="outline" size="sm" className="h-8 text-xs">
              <Link href="/admin/locations">Locations</Link>
            </Button>
          }
          className="xl:col-span-5"
          footer={
            <span>
              Reflects Property25 platform listings only — does not represent total regional real estate supply.
            </span>
          }
        >
          {overview.locations.topCities.length === 0 ? (
            <AdminEmptyPanel
              icon={<MapPin className="h-5 w-5" aria-hidden="true" />}
              title="No city inventory recorded"
              description="City distribution appears automatically as property listings are linked to canonical Indian locations."
            />
          ) : (
            <div className="space-y-3.5">
              {overview.locations.topCities.map((cityRow) => {
                const pct = Math.round((cityRow.totalProperties / maxCityCount) * 100);
                return (
                  <Link
                    key={cityRow.city}
                    href={`/admin/properties?q=${encodeURIComponent(cityRow.city)}`}
                    className="group block space-y-1.5"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-p25-neutral-900 group-hover:text-burgundy-700">
                        {cityRow.city}
                      </span>
                      <span className="text-slate-blue-700 tabular-nums">
                        <strong className="text-p25-neutral-900">
                          {cityRow.activeProperties}
                        </strong>{" "}
                        live / {cityRow.totalProperties} total
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-p25-neutral-100">
                      <div
                        className="h-full rounded-full bg-slate-blue-700 transition-all group-hover:bg-burgundy-700"
                        style={{ width: `${Math.max(8, pct)}%` }}
                      />
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </AdminPanel>

        <AdminPanel
          testId="admin-recent-activity-panel"
          title="Recent Administrative Activity"
          description="Operational preview of recorded admin mutations (distinct from full security audit forensics)."
          icon={<History className="h-4 w-4" aria-hidden="true" />}
          action={
            overview.permissions.canViewAuditLogs ? (
              <Button asChild variant="outline" size="sm" className="h-8 text-xs">
                <Link href="/admin/audit-logs">Full Audit Logs</Link>
              </Button>
            ) : null
          }
          className="xl:col-span-7"
          footer={
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5">
                <Lock className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
                <span>
                  Automated Infrastructure Health, Database Telemetry &amp; Backup Orchestration remain planned (Coming Soon).
                </span>
              </span>
              <Link
                href="/admin/system/performance"
                className="font-semibold text-burgundy-700 hover:underline"
              >
                Performance Monitor →
              </Link>
            </div>
          }
        >
          {overview.recentActivity.available && overview.recentActivity.items.length > 0 ? (
            <div className="divide-y divide-p25-neutral-100">
              {overview.recentActivity.items.map((entry) => (
                <div
                  key={entry.id}
                  className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs first:pt-0 last:pb-0"
                >
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-p25-neutral-900">
                      {formatAuditAction(entry.action)}
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-blue-700">
                      {entry.actorName} · {entry.entityType}
                    </p>
                  </div>
                  <span className="whitespace-nowrap font-mono text-[11px] text-slate-blue-700">
                    {formatIstSnapshotTime(entry.createdAt)} IST
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <AdminEmptyPanel
              icon={<History className="h-5 w-5" aria-hidden="true" />}
              title="No recent administrative activity"
              description={
                overview.permissions.canViewAuditLogs
                  ? "Recorded property approvals, CMS publishes, pricing updates, and role changes will appear here."
                  : "Audit activity preview requires audit-log permission."
              }
            />
          )}
        </AdminPanel>
      </div>
    </div>
  );
}
