"use client";

import * as React from "react";
import Link from "next/link";
import {
  Building2,
  CheckCircle2,
  Clock,
  Eye,
  Home,
  ShieldAlert,
  UserCheck,
  UserX,
} from "lucide-react";
import {
  AdminConfirmDialog,
  AdminDataTable,
  AdminEmptyPanel,
  AdminErrorPanel,
  AdminFamilyStatusBadge,
  AdminFilterToolbar,
  AdminMetricCard,
  AdminPanel,
  type AdminDataTableColumn,
  type AdminFilterChip,
} from "@/components/admin/admin-enterprise-primitives";
import {
  AdminPeopleSubnav,
  AdminUserQuickDrawer,
  maskPhoneSummary,
  UserIdentityCell,
  type QuickDrawerUserPayload,
} from "@/components/admin/people-management-primitives";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils/cn";
import type { AdminOwnerRowDto } from "@/modules/owner/admin-service";

export function AdminOwnersConsole({
  initialData,
  preloadedDrawerUsers,
}: {
  initialData?: {
    items: AdminOwnerRowDto[];
    totalCount: number;
    page: number;
    pageSize: number;
    totalPages: number;
  };
  preloadedDrawerUsers?: Record<string, QuickDrawerUserPayload>;
} = {}) {
  const [owners, setOwners] = React.useState<AdminOwnerRowDto[]>(initialData?.items ?? []);
  const [query, setQuery] = React.useState("");
  const [debouncedQuery, setDebouncedQuery] = React.useState("");
  const [status, setStatus] = React.useState("ALL");
  const [page, setPage] = React.useState(initialData?.page ?? 1);
  const [totalPages, setTotalPages] = React.useState(initialData?.totalPages ?? 1);
  const [totalCount, setTotalCount] = React.useState(initialData?.totalCount ?? 0);
  const [loading, setLoading] = React.useState(!initialData);
  const [error, setError] = React.useState("");
  const [feedback, setFeedback] = React.useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const [drawerUserId, setDrawerUserId] = React.useState<string | null>(null);
  const [pendingAction, setPendingAction] = React.useState<{
    owner: AdminOwnerRowDto;
    action: "SUSPEND" | "REACTIVATE";
  } | null>(null);
  const [actionBusy, setActionBusy] = React.useState(false);

  React.useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedQuery(query.trim()), 300);
    return () => window.clearTimeout(timer);
  }, [query]);

  const skipFirstRef = React.useRef(Boolean(initialData));
  const abortRef = React.useRef<AbortController | null>(null);

  const load = React.useCallback(
    async (nextPage = 1) => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      setLoading(true);
      setError("");

      const params = new URLSearchParams({
        page: String(nextPage),
        pageSize: "25",
        status,
      });
      if (debouncedQuery) params.set("q", debouncedQuery);

      try {
        const res = await fetch(`/api/admin/users/owners?${params.toString()}`, {
          cache: "no-store",
          signal: controller.signal,
        });
        const body = await res.json();
        if (!res.ok) throw new Error(body.message ?? "Owner directory could not be loaded.");
        setOwners(body.items ?? []);
        setTotalPages(Math.max(1, body.totalPages ?? 1));
        setTotalCount(body.totalCount ?? 0);
        setPage(body.page ?? nextPage);
      } catch (err: unknown) {
        if (controller.signal.aborted) return;
        setError(err instanceof Error ? err.message : "Could not load property owners.");
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    },
    [debouncedQuery, status]
  );

  React.useEffect(() => {
    if (skipFirstRef.current) {
      skipFirstRef.current = false;
      return;
    }
    void load(1);
  }, [load]);

  React.useEffect(() => {
    return () => abortRef.current?.abort();
  }, []);

  async function executeStatusAction() {
    if (!pendingAction || actionBusy) return;
    const { owner, action } = pendingAction;
    const reason =
      action === "SUSPEND"
        ? "Account suspended by Owner Operations moderation review"
        : "Owner account reactivated after administrative review";

    setActionBusy(true);
    setFeedback(null);
    try {
      const res = await fetch(
        `/api/admin/users/owners/${encodeURIComponent(owner.id)}/status`,
        {
          method: "PATCH",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            action,
            reason,
            pauseActiveListings: action === "SUSPEND",
          }),
        }
      );
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        setFeedback({
          type: "error",
          text: body.message ?? "Could not update owner account status.",
        });
        return;
      }
      setFeedback({
        type: "success",
        text:
          action === "SUSPEND"
            ? `Suspended ${owner.fullName}${
                body.pausedListingsCount
                  ? ` and paused ${body.pausedListingsCount} active listing(s)`
                  : ""
              }.`
            : `Reactivated ${owner.fullName}.`,
      });
      setPendingAction(null);
      await load(page);
    } finally {
      setActionBusy(false);
    }
  }

  const activeOwnersCount = owners.filter((o) => o.status === "ACTIVE").length;
  const suspendedOwnersCount = owners.filter((o) => o.status === "SUSPENDED").length;
  const liveListingsSum = owners.reduce((acc, o) => acc + (o.listingCounts?.published ?? 0), 0);
  const pendingListingsSum = owners.reduce((acc, o) => acc + (o.listingCounts?.pending ?? 0), 0);

  const activeChips: AdminFilterChip[] = [];
  if (status !== "ALL") {
    activeChips.push({
      id: "status",
      label: `Status: ${status.replaceAll("_", " ")}`,
      onRemove: () => setStatus("ALL"),
    });
  }
  if (debouncedQuery) {
    activeChips.push({
      id: "q",
      label: `Search: "${debouncedQuery}"`,
      onRemove: () => {
        setQuery("");
        setDebouncedQuery("");
      },
    });
  }

  const columns: AdminDataTableColumn<AdminOwnerRowDto>[] = [
    {
      id: "owner",
      header: "Owner Identity",
      render: (row) => (
        <UserIdentityCell
          fullName={row.fullName}
          secondaryText={`${row.email} · ${maskPhoneSummary(row.phone)}`}
          idText={row.publicIdentifier ? `/owner/${row.publicIdentifier}` : row.id}
          tone="slate"
        />
      ),
    },
    {
      id: "city",
      header: "City & Ownership",
      render: (row) => (
        <div className="text-xs">
          <p className="font-semibold text-p25-neutral-900">
            {row.preferredCity ?? "City not set"}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-blue-700">
            {row.ownershipType ?? "Individual Owner"}
          </p>
        </div>
      ),
    },
    {
      id: "inventory",
      header: "Associated Properties",
      align: "right",
      render: (row) => (
        <div className="text-xs tabular-nums">
          <p className="font-bold text-p25-neutral-900">
            {row.listingCounts?.published ?? 0}{" "}
            <span className="font-normal text-slate-blue-700">live</span>
          </p>
          <p className="text-[11px] text-slate-blue-700">
            {row.listingCounts?.pending ?? 0} pending · {row.listingCounts?.total ?? 0} total
          </p>
        </div>
      ),
    },
    {
      id: "status",
      header: "Account Status",
      render: (row) => <AdminFamilyStatusBadge status={row.status} family="user" />,
    },
    {
      id: "actions",
      header: "Actions",
      align: "right",
      render: (row) => (
        <div className="inline-flex flex-nowrap items-center justify-end gap-1.5 whitespace-nowrap">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setDrawerUserId(row.id)}
            className="h-8 gap-1 px-2.5 text-xs"
          >
            <Eye className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
            <span>Inspect</span>
          </Button>
          <Button asChild variant="ghost" size="sm" className="h-8 px-2 text-xs">
            <Link href={`/admin/users/${encodeURIComponent(row.id)}`}>Profile</Link>
          </Button>
          {row.status === "ACTIVE" || row.status === "SUSPENDED" ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() =>
                setPendingAction({
                  owner: row,
                  action: row.status === "ACTIVE" ? "SUSPEND" : "REACTIVATE",
                })
              }
              className={cn(
                "h-8 gap-1 px-2.5 text-xs",
                row.status === "ACTIVE"
                  ? "border-rose-200 text-rose-700 hover:bg-rose-50"
                  : "border-emerald-200 text-emerald-800 hover:bg-emerald-50"
              )}
            >
              {row.status === "ACTIVE" ? (
                <UserX className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>{row.status === "ACTIVE" ? "Suspend" : "Reactivate"}</span>
            </Button>
          ) : null}
        </div>
      ),
    },
  ];

  return (
    <div data-testid="admin-owners-console" className="space-y-5">
      <AdminPeopleSubnav active="owners" />

      <section
        aria-label="Property owner overview metrics"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5"
      >
        <AdminMetricCard
          label="Total Owners"
          value={totalCount.toLocaleString("en-IN")}
          supportingText="Matching owner records"
          icon={<Home className="h-4 w-4" aria-hidden="true" />}
          tone="brand"
        />
        <AdminMetricCard
          label="Active Owners"
          value={activeOwnersCount.toLocaleString("en-IN")}
          supportingText="Active on current page"
          icon={<UserCheck className="h-4 w-4" aria-hidden="true" />}
          tone="success"
        />
        <AdminMetricCard
          label="Suspended"
          value={suspendedOwnersCount.toLocaleString("en-IN")}
          supportingText="Suspended owner accounts"
          icon={<ShieldAlert className="h-4 w-4" aria-hidden="true" />}
          tone={suspendedOwnersCount > 0 ? "danger" : "slate"}
        />
        <AdminMetricCard
          label="Live Listings"
          value={liveListingsSum.toLocaleString("en-IN")}
          supportingText="Active public inventory"
          icon={<Building2 className="h-4 w-4" aria-hidden="true" />}
          tone="slate"
        />
        <AdminMetricCard
          label="Pending Review"
          value={pendingListingsSum.toLocaleString("en-IN")}
          supportingText="Awaiting moderation"
          icon={<Clock className="h-4 w-4" aria-hidden="true" />}
          tone={pendingListingsSum > 0 ? "warning" : "slate"}
          href="/admin/properties/pending"
        />
      </section>

      {feedback ? (
        <div
          role={feedback.type === "error" ? "alert" : "status"}
          className={cn(
            "flex items-center justify-between gap-2 rounded-xl border px-4 py-3 text-xs font-semibold",
            feedback.type === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-900"
              : "border-rose-200 bg-rose-50 text-rose-900"
          )}
        >
          <span className="inline-flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{feedback.text}</span>
          </span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-[11px] hover:underline"
          >
            Dismiss
          </button>
        </div>
      ) : null}

      <AdminFilterToolbar
        searchValue={query}
        onSearchChange={setQuery}
        searchPlaceholder="Search owner name, email, phone, or public handle..."
        activeChips={activeChips}
        onClearAll={() => {
          setQuery("");
          setDebouncedQuery("");
          setStatus("ALL");
        }}
        resultCountLabel={`${totalCount.toLocaleString("en-IN")} owners`}
        filters={
          <select
            aria-label="Filter owner account status"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="h-10 rounded-lg border border-p25-neutral-200 bg-surface px-3 text-xs font-semibold text-p25-neutral-900 focus:border-burgundy-700 focus:outline-none"
          >
            <option value="ALL">All account statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="PENDING_VERIFICATION">Pending Verification</option>
            <option value="SUSPENDED">Suspended</option>
            <option value="DEACTIVATED">Deactivated</option>
          </select>
        }
        actions={
          <Button asChild variant="outline" size="sm" className="h-10 text-xs">
            <Link href="/admin/properties">Property Moderation</Link>
          </Button>
        }
      />

      <AdminPanel
        title="Property Owners & Landlords"
        description="Inspect individual homeowner accounts, public listing handles, inventory counts, and suspension controls."
        icon={<Home className="h-4 w-4" aria-hidden="true" />}
        noPadding
      >
        {error ? (
          <div className="p-5">
            <AdminErrorPanel message={error} onRetry={() => void load(page)} />
          </div>
        ) : (
          <AdminDataTable
            columns={columns}
            rows={owners}
            getRowKey={(r) => r.id}
            caption="Registered property owner accounts"
            loading={loading}
            minWidthClassName="min-w-[780px]"
            pagination={{
              page,
              totalPages,
              totalCount,
              onPageChange: (nextPage) => void load(nextPage),
            }}
            emptyState={
              <div className="p-6">
                <AdminEmptyPanel
                  icon={<Home className="h-5 w-5" aria-hidden="true" />}
                  title="No property owners matched"
                  description="No property owner accounts match your current search or account status filter."
                />
              </div>
            }
          />
        )}
      </AdminPanel>

      <AdminConfirmDialog
        open={Boolean(pendingAction)}
        onOpenChange={(open) => {
          if (!open) setPendingAction(null);
        }}
        title={
          pendingAction?.action === "SUSPEND"
            ? `Suspend owner ${pendingAction.owner.fullName}?`
            : `Reactivate owner ${pendingAction?.owner.fullName}?`
        }
        description={
          pendingAction?.action === "SUSPEND"
            ? "Suspending this owner revokes active sessions and pauses their active public listings so inquiries stop while under review."
            : "Reactivating restores sign-in access for this property owner account."
        }
        confirmLabel={
          actionBusy
            ? "Updating..."
            : pendingAction?.action === "SUSPEND"
              ? "Suspend & Pause Listings"
              : "Reactivate Owner"
        }
        destructive={pendingAction?.action === "SUSPEND"}
        busy={actionBusy}
        onConfirm={() => void executeStatusAction()}
      />

      <AdminUserQuickDrawer
        userId={drawerUserId}
        open={Boolean(drawerUserId)}
        onClose={() => setDrawerUserId(null)}
        preloadedUser={drawerUserId ? preloadedDrawerUsers?.[drawerUserId] ?? null : null}
      />
    </div>
  );
}
