"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  Clock,
  Copy,
  Eye,
  MoreHorizontal,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  UserCheck,
  UserPlus,
  Users,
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
  formatIstShortDate,
  maskPhoneSummary,
  RoleBadgeList,
  UserIdentityCell,
  type QuickDrawerUserPayload,
} from "@/components/admin/people-management-primitives";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils/cn";

export interface AdminUserListRow {
  id: string;
  fullName: string;
  email: string;
  phone: string | null;
  status: string;
  emailVerifiedAt: string | null;
  phoneVerifiedAt?: string | null;
  createdAt: string;
  lastLoginAt: string | null;
  profile?: { preferredCity?: string | null; accountType?: string | null } | null;
  roleAssignments: Array<{ role: string; status: string }>;
  businessVerification: Array<{
    type: string;
    status: string;
    submittedAt: string | null;
    reviewedAt: string | null;
  }>;
}

export interface AdminUsersSummaryCounts {
  totalAccounts: number;
  activeAccounts: number;
  pendingVerificationAccounts: number;
  suspendedAccounts: number;
  newlyRegistered30d: number;
}

export interface AdminUsersInitialPayload {
  users: AdminUserListRow[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  summary?: AdminUsersSummaryCounts;
}

const ROLE_SEGMENTS = [
  { id: "", label: "All Accounts" },
  { id: "BUYER", label: "Buyers" },
  { id: "TENANT", label: "Tenants" },
  { id: "OWNER", label: "Property Owners" },
  { id: "BROKER", label: "Brokers" },
  { id: "BUILDER", label: "Builders" },
  { id: "ADMIN", label: "Admins" },
] as const;

const ALL_ROLES = [
  "BUYER",
  "TENANT",
  "OWNER",
  "BROKER",
  "AGENCY_ADMIN",
  "BUILDER",
  "BUILDER_STAFF",
  "MODERATOR",
  "SUPPORT_STAFF",
  "ADMIN",
  "SUPER_ADMIN",
] as const;

export function AdminUsersConsole({
  initialRole = "",
  initialStatus = "",
  initialVerificationStatus = "",
  initialQuery = "",
  canManageStatus = true,
  initialData,
  preloadedDrawerUsers,
  disableUrlSync = false,
}: {
  initialRole?: string;
  initialStatus?: string;
  initialVerificationStatus?: string;
  initialQuery?: string;
  canManageStatus?: boolean;
  initialData?: AdminUsersInitialPayload;
  preloadedDrawerUsers?: Record<string, QuickDrawerUserPayload>;
  disableUrlSync?: boolean;
} = {}) {
  const router = useRouter();
  const [users, setUsers] = React.useState<AdminUserListRow[]>(initialData?.users ?? []);
  const [summary, setSummary] = React.useState<AdminUsersSummaryCounts | null>(
    initialData?.summary ?? null
  );
  const [total, setTotal] = React.useState(initialData?.total ?? 0);
  const [page, setPage] = React.useState(initialData?.page ?? 1);
  const [totalPages, setTotalPages] = React.useState(initialData?.totalPages ?? 1);

  const [query, setQuery] = React.useState(initialQuery);
  const [debouncedQuery, setDebouncedQuery] = React.useState(initialQuery);
  const [status, setStatus] = React.useState(initialStatus);
  const [role, setRole] = React.useState(initialRole);
  const [verificationStatus, setVerificationStatus] = React.useState(initialVerificationStatus);
  const [sortKey, setSortKey] = React.useState<string>("createdAt");
  const [sortDirection, setSortDirection] = React.useState<"asc" | "desc">("desc");

  const [showLocationCol, setShowLocationCol] = React.useState(false);
  const [showLastLoginCol, setShowLastLoginCol] = React.useState(false);

  const [loading, setLoading] = React.useState(!initialData);
  const [error, setError] = React.useState("");
  const [feedback, setFeedback] = React.useState<{ type: "success" | "error"; text: string } | null>(
    null
  );

  // Quick Drawer & Row Action Menu & Status Confirm Dialog
  const [drawerUserId, setDrawerUserId] = React.useState<string | null>(null);
  const [openMenuId, setOpenMenuId] = React.useState<string | null>(null);
  const [pendingStatusChange, setPendingStatusChange] = React.useState<{
    user: AdminUserListRow;
    nextStatus: "ACTIVE" | "SUSPENDED";
  } | null>(null);
  const [statusBusy, setStatusBusy] = React.useState(false);

  // Debounce search input (300ms) so we never query on every keystroke
  React.useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedQuery(query.trim()), 300);
    return () => window.clearTimeout(timer);
  }, [query]);

  // Sync URL query params for clean back-navigation preservation
  React.useEffect(() => {
    if (disableUrlSync) return;
    const params = new URLSearchParams();
    if (debouncedQuery) params.set("query", debouncedQuery);
    if (status) params.set("status", status);
    if (role) params.set("role", role);
    if (verificationStatus) params.set("verificationStatus", verificationStatus);
    const qs = params.toString();
    router.replace(qs ? `/admin/users?${qs}` : "/admin/users", { scroll: false });
  }, [debouncedQuery, disableUrlSync, role, router, status, verificationStatus]);

  const abortRef = React.useRef<AbortController | null>(null);
  const skipFirstFetchRef = React.useRef(Boolean(initialData));

  const load = React.useCallback(
    async (nextPage: number) => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      setLoading(true);
      setError("");
      const params = new URLSearchParams({
        page: String(nextPage),
        pageSize: "25",
      });
      if (debouncedQuery) params.set("query", debouncedQuery);
      if (status) params.set("status", status);
      if (role) params.set("role", role);
      if (verificationStatus) params.set("verificationStatus", verificationStatus);

      try {
        const res = await fetch(`/api/admin/users?${params.toString()}`, {
          cache: "no-store",
          signal: controller.signal,
        });
        const body = (await res.json().catch(() => ({}))) as AdminUsersInitialPayload & {
          message?: string;
        };
        if (!res.ok) throw new Error(body.message ?? "User accounts could not be loaded.");
        setUsers(body.users ?? []);
        setTotal(body.total ?? (body.users?.length ?? 0));
        setTotalPages(Math.max(1, body.totalPages ?? 1));
        setPage(nextPage);
        if (body.summary) setSummary(body.summary);
      } catch (err: unknown) {
        if (controller.signal.aborted) return;
        setError(err instanceof Error ? err.message : "User accounts could not be loaded.");
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    },
    [debouncedQuery, role, status, verificationStatus]
  );

  React.useEffect(() => {
    if (skipFirstFetchRef.current) {
      skipFirstFetchRef.current = false;
      return;
    }
    void load(1);
  }, [load]);

  React.useEffect(() => {
    return () => abortRef.current?.abort();
  }, []);

  const displayedUsers = React.useMemo(() => {
    const copy = [...users];
    copy.sort((a, b) => {
      let cmp = 0;
      if (sortKey === "fullName") {
        cmp = a.fullName.localeCompare(b.fullName);
      } else if (sortKey === "status") {
        cmp = a.status.localeCompare(b.status);
      } else {
        cmp = new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
      }
      return sortDirection === "asc" ? cmp : -cmp;
    });
    return copy;
  }, [sortDirection, sortKey, users]);

  const handleSortChange = (colId: string) => {
    if (sortKey === colId) {
      setSortDirection((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(colId);
      setSortDirection(colId === "createdAt" ? "desc" : "asc");
    }
  };

  const handleConfirmStatusChange = async () => {
    if (!pendingStatusChange || statusBusy) return;
    const { user, nextStatus } = pendingStatusChange;
    setStatusBusy(true);
    setFeedback(null);
    try {
      const res = await fetch(`/api/admin/users/${encodeURIComponent(user.id)}/status`, {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      const body = (await res.json().catch(() => ({}))) as { message?: string };
      if (!res.ok) {
        throw new Error(body.message ?? "Account status update could not be saved.");
      }
      setFeedback({
        type: "success",
        text:
          nextStatus === "SUSPENDED"
            ? `Suspended ${user.fullName}. Active browser sessions have been revoked.`
            : `Reactivated ${user.fullName}.`,
      });
      setPendingStatusChange(null);
      await load(page);
    } catch (err: unknown) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Account status update failed.",
      });
      setPendingStatusChange(null);
    } finally {
      setStatusBusy(false);
    }
  };

  const handleCopyAccountId = async (id: string) => {
    setOpenMenuId(null);
    try {
      if (typeof navigator !== "undefined" && navigator.clipboard) {
        await navigator.clipboard.writeText(id);
        setFeedback({ type: "success", text: `Copied account ID ${id} to clipboard.` });
      }
    } catch {
      // Ignore clipboard denials
    }
  };

  const activeChips: AdminFilterChip[] = [];
  if (role) {
    activeChips.push({
      id: "role",
      label: `Role: ${role.replaceAll("_", " ")}`,
      onRemove: () => setRole(""),
    });
  }
  if (status) {
    activeChips.push({
      id: "status",
      label: `Status: ${status.replaceAll("_", " ")}`,
      onRemove: () => setStatus(""),
    });
  }
  if (verificationStatus) {
    activeChips.push({
      id: "verification",
      label: `Verification: ${verificationStatus.replaceAll("_", " ")}`,
      onRemove: () => setVerificationStatus(""),
    });
  }
  if (debouncedQuery) {
    activeChips.push({
      id: "query",
      label: `Search: "${debouncedQuery}"`,
      onRemove: () => {
        setQuery("");
        setDebouncedQuery("");
      },
    });
  }

  const clearAllFilters = () => {
    setQuery("");
    setDebouncedQuery("");
    setRole("");
    setStatus("");
    setVerificationStatus("");
  };

  const columns: AdminDataTableColumn<AdminUserListRow>[] = [
    {
      id: "fullName",
      header: "Account Identity",
      sortable: true,
      render: (row) => (
        <UserIdentityCell
          fullName={row.fullName}
          secondaryText={`${row.email} · ${maskPhoneSummary(row.phone)}`}
          idText={row.id}
          emailVerified={Boolean(row.emailVerifiedAt)}
        />
      ),
    },
    {
      id: "roles",
      header: "Platform Roles",
      render: (row) => (
        <RoleBadgeList
          roles={row.roleAssignments
            .filter((r) => r.status === "ACTIVE")
            .map((r) => r.role)}
        />
      ),
    },
    ...(showLocationCol
      ? [
          {
            id: "location",
            header: "City",
            render: (row: AdminUserListRow) => (
              <span className="text-xs font-medium text-p25-neutral-900">
                {row.profile?.preferredCity ?? "—"}
              </span>
            ),
          },
        ]
      : []),
    {
      id: "status",
      header: "Account Status",
      sortable: true,
      render: (row) => (
        <div className="space-y-1">
          <AdminFamilyStatusBadge status={row.status} family="user" />
          <p className="text-[11px] text-slate-blue-700">
            {row.emailVerifiedAt ? "Email verified" : "Email pending"}
          </p>
        </div>
      ),
    },
    {
      id: "verification",
      header: "Business Review",
      render: (row) =>
        row.businessVerification.length > 0 ? (
          <div className="space-y-1">
            {row.businessVerification.slice(0, 2).map((ver) => (
              <div key={ver.type} className="flex items-center gap-1.5">
                <span className="text-[10.5px] font-bold uppercase text-slate-blue-700">
                  {ver.type}:
                </span>
                <AdminFamilyStatusBadge status={ver.status} family="verification" />
              </div>
            ))}
          </div>
        ) : (
          <span className="text-xs text-slate-blue-600">Not submitted</span>
        ),
    },
    {
      id: "createdAt",
      header: "Registered",
      sortable: true,
      render: (row) => (
        <span className="whitespace-nowrap text-xs text-slate-blue-700">
          {formatIstShortDate(row.createdAt)}
        </span>
      ),
    },
    ...(showLastLoginCol
      ? [
          {
            id: "lastLogin",
            header: "Last Sign-In",
            render: (row: AdminUserListRow) => (
              <span className="whitespace-nowrap text-xs text-slate-blue-700">
                {row.lastLoginAt ? formatIstShortDate(row.lastLoginAt) : "Never"}
              </span>
            ),
          },
        ]
      : []),
    {
      id: "actions",
      header: "Actions",
      align: "right",
      render: (row) => (
        <div className="inline-flex items-center justify-end gap-1.5">
          <Button
            type="button"
            variant="outline"
            size="sm"
            data-testid={`user-quick-view-${row.id}`}
            onClick={() => setDrawerUserId(row.id)}
            className="h-8 gap-1 px-2.5 text-xs"
          >
            <Eye className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
            <span>Inspect</span>
          </Button>

          <Popover
            open={openMenuId === row.id}
            onOpenChange={(open) => setOpenMenuId(open ? row.id : null)}
          >
            <PopoverTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label={`More actions for ${row.fullName}`}
                className="h-8 w-8 border border-transparent hover:border-p25-neutral-200"
              >
                <MoreHorizontal className="h-4 w-4 text-slate-blue-700" aria-hidden="true" />
              </Button>
            </PopoverTrigger>
            <PopoverContent
              align="end"
              className="w-52 rounded-xl border border-p25-neutral-200 bg-white p-1.5 shadow-elevated"
            >
              <div role="menu" aria-label={`Actions for ${row.fullName}`} className="space-y-0.5">
                <Link
                  role="menuitem"
                  href={`/admin/users/${encodeURIComponent(row.id)}`}
                  onClick={() => setOpenMenuId(null)}
                  className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-semibold text-p25-neutral-900 hover:bg-ivory-50"
                >
                  <UserCheck className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
                  <span>Open Full Profile</span>
                </Link>
                {row.businessVerification.length > 0 ? (
                  <Link
                    role="menuitem"
                    href="/admin/verifications"
                    onClick={() => setOpenMenuId(null)}
                    className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-p25-neutral-900 hover:bg-ivory-50"
                  >
                    <ShieldCheck className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
                    <span>View Verification Queue</span>
                  </Link>
                ) : null}
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => void handleCopyAccountId(row.id)}
                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-medium text-p25-neutral-900 hover:bg-ivory-50"
                >
                  <Copy className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
                  <span>Copy Account ID</span>
                </button>
                {canManageStatus && (row.status === "ACTIVE" || row.status === "SUSPENDED") ? (
                  <div className="border-t border-p25-neutral-100 pt-1">
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setOpenMenuId(null);
                        setPendingStatusChange({
                          user: row,
                          nextStatus: row.status === "ACTIVE" ? "SUSPENDED" : "ACTIVE",
                        });
                      }}
                      className={cn(
                        "flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-semibold",
                        row.status === "ACTIVE"
                          ? "text-rose-700 hover:bg-rose-50"
                          : "text-emerald-700 hover:bg-emerald-50"
                      )}
                    >
                      <UserX className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>
                        {row.status === "ACTIVE" ? "Suspend Account" : "Reactivate Account"}
                      </span>
                    </button>
                  </div>
                ) : null}
              </div>
            </PopoverContent>
          </Popover>
        </div>
      ),
    },
  ];

  return (
    <div data-testid="admin-users-console" className="space-y-5">
      <AdminPeopleSubnav
        active={role === "BUYER" || role === "TENANT" ? "buyers" : "all-users"}
      />

      {/* Interactive Overview KPI Strip (Real Server Counts — Clickable to Filter) */}
      <section
        aria-label="Account overview metrics"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5"
      >
        <button
          type="button"
          onClick={() => setStatus("")}
          className="text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-xl"
        >
          <AdminMetricCard
            label="Total Accounts"
            value={summary ? summary.totalAccounts.toLocaleString("en-IN") : total.toLocaleString("en-IN")}
            supportingText="All non-deleted accounts"
            icon={<Users className="h-4 w-4" aria-hidden="true" />}
            tone="brand"
            className={!status ? "border-burgundy-300 ring-1 ring-burgundy-700/15" : undefined}
          />
        </button>

        <button
          type="button"
          onClick={() => setStatus(status === "ACTIVE" ? "" : "ACTIVE")}
          className="text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-xl"
        >
          <AdminMetricCard
            label="Active Accounts"
            value={summary ? summary.activeAccounts.toLocaleString("en-IN") : "—"}
            supportingText="Click to filter active"
            icon={<CheckCircle2 className="h-4 w-4" aria-hidden="true" />}
            tone="success"
            className={
              status === "ACTIVE" ? "border-emerald-400 ring-1 ring-emerald-600/20" : undefined
            }
          />
        </button>

        <button
          type="button"
          onClick={() =>
            setStatus(status === "PENDING_VERIFICATION" ? "" : "PENDING_VERIFICATION")
          }
          className="text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-xl"
        >
          <AdminMetricCard
            label="Pending Verification"
            value={summary ? summary.pendingVerificationAccounts.toLocaleString("en-IN") : "—"}
            supportingText="Awaiting email verification"
            icon={<Clock className="h-4 w-4" aria-hidden="true" />}
            tone="warning"
            className={
              status === "PENDING_VERIFICATION"
                ? "border-amber-400 ring-1 ring-amber-600/20"
                : undefined
            }
          />
        </button>

        <AdminMetricCard
          label="New (Last 30 Days)"
          value={summary ? summary.newlyRegistered30d.toLocaleString("en-IN") : "—"}
          supportingText="Recent account signups"
          icon={<UserPlus className="h-4 w-4" aria-hidden="true" />}
          tone="slate"
        />

        <button
          type="button"
          onClick={() => setStatus(status === "SUSPENDED" ? "" : "SUSPENDED")}
          className="text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-xl"
        >
          <AdminMetricCard
            label="Suspended"
            value={summary ? summary.suspendedAccounts.toLocaleString("en-IN") : "—"}
            supportingText="Click to inspect suspended"
            icon={<ShieldAlert className="h-4 w-4" aria-hidden="true" />}
            tone="danger"
            className={
              status === "SUSPENDED" ? "border-rose-400 ring-1 ring-rose-600/20" : undefined
            }
          />
        </button>
      </section>

      {/* Role Segment Quick Switcher (Buyers, Tenants, Owners, Brokers, Builders) */}
      <div
        role="tablist"
        aria-label="Filter users by primary role"
        className="flex flex-wrap items-center gap-1.5"
      >
        {ROLE_SEGMENTS.map((seg) => {
          const active = role === seg.id;
          return (
            <button
              key={seg.id || "all"}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setRole(seg.id)}
              className={cn(
                "h-8 rounded-full border px-3 text-xs font-semibold transition-colors",
                active
                  ? "border-burgundy-700 bg-burgundy-700 text-white"
                  : "border-p25-neutral-200 bg-surface text-slate-blue-700 hover:border-burgundy-300 hover:text-p25-neutral-900"
              )}
            >
              {seg.label}
            </button>
          );
        })}
      </div>

      {/* Feedback Banner */}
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
          <span>{feedback.text}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-[11px] underline-offset-2 hover:underline"
          >
            Dismiss
          </button>
        </div>
      ) : null}

      {/* Debounced Search + Filters + Column Visibility Toolbar */}
      <AdminFilterToolbar
        searchValue={query}
        onSearchChange={setQuery}
        searchPlaceholder="Search name, email, phone, or account ID..."
        activeChips={activeChips}
        onClearAll={clearAllFilters}
        resultCountLabel={`${total.toLocaleString("en-IN")} ${total === 1 ? "account" : "accounts"}`}
        filters={
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Filter by account status"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="h-10 rounded-lg border border-p25-neutral-200 bg-surface px-3 text-xs font-semibold text-p25-neutral-900 focus:border-burgundy-700 focus:outline-none"
            >
              <option value="">All account statuses</option>
              <option value="ACTIVE">Active</option>
              <option value="PENDING_VERIFICATION">Pending Verification</option>
              <option value="SUSPENDED">Suspended</option>
              <option value="DEACTIVATED">Deactivated</option>
            </select>

            <select
              aria-label="Filter by role"
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="h-10 rounded-lg border border-p25-neutral-200 bg-surface px-3 text-xs font-semibold text-p25-neutral-900 focus:border-burgundy-700 focus:outline-none"
            >
              <option value="">All roles</option>
              {ALL_ROLES.map((r) => (
                <option key={r} value={r}>
                  {r.replaceAll("_", " ")}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by business verification status"
              value={verificationStatus}
              onChange={(e) => setVerificationStatus(e.target.value)}
              className="h-10 rounded-lg border border-p25-neutral-200 bg-surface px-3 text-xs font-semibold text-p25-neutral-900 focus:border-burgundy-700 focus:outline-none"
            >
              <option value="">All verifications</option>
              <option value="PENDING_REVIEW">Pending Review</option>
              <option value="VERIFIED">Verified</option>
              <option value="REJECTED">Rejected</option>
              <option value="SUSPENDED">Suspended</option>
              <option value="NOT_SUBMITTED">Not Submitted</option>
            </select>
          </div>
        }
        actions={
          <Popover>
            <PopoverTrigger asChild>
              <Button type="button" variant="outline" size="sm" className="h-10 gap-1.5 text-xs">
                <SlidersHorizontal className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
                <span>Columns</span>
              </Button>
            </PopoverTrigger>
            <PopoverContent
              align="end"
              className="w-48 rounded-xl border border-p25-neutral-200 bg-white p-3 shadow-elevated"
            >
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-blue-700">
                Optional Columns
              </p>
              <div className="mt-2 space-y-2 text-xs">
                <label className="flex cursor-pointer items-center gap-2 font-medium text-p25-neutral-900">
                  <input
                    type="checkbox"
                    checked={showLocationCol}
                    onChange={(e) => setShowLocationCol(e.target.checked)}
                    className="h-3.5 w-3.5 accent-burgundy-700"
                  />
                  <span>Preferred City</span>
                </label>
                <label className="flex cursor-pointer items-center gap-2 font-medium text-p25-neutral-900">
                  <input
                    type="checkbox"
                    checked={showLastLoginCol}
                    onChange={(e) => setShowLastLoginCol(e.target.checked)}
                    className="h-3.5 w-3.5 accent-burgundy-700"
                  />
                  <span>Last Sign-In</span>
                </label>
              </div>
            </PopoverContent>
          </Popover>
        }
      />

      {/* Enterprise Users Data Table */}
      <AdminPanel
        title={
          role === "BUYER"
            ? "Buyers Directory"
            : role === "TENANT"
              ? "Tenants Directory"
              : "Account Directory"
        }
        description="Account status and business verification status remain strictly independent. Inspect any account without losing your filter context."
        icon={<Users className="h-4 w-4" aria-hidden="true" />}
        noPadding
      >
        {error ? (
          <div className="p-5">
            <AdminErrorPanel message={error} onRetry={() => void load(page)} />
          </div>
        ) : (
          <AdminDataTable
            columns={columns}
            rows={displayedUsers}
            getRowKey={(r) => r.id}
            caption="Property25 registered user accounts"
            sortKey={sortKey}
            sortDirection={sortDirection}
            onSortChange={handleSortChange}
            loading={loading}
            minWidthClassName="min-w-[760px]"
            pagination={{
              page,
              totalPages,
              totalCount: total,
              onPageChange: (nextPage) => void load(nextPage),
            }}
            emptyState={
              <div className="p-6">
                <AdminEmptyPanel
                  icon={<Users className="h-5 w-5" aria-hidden="true" />}
                  title="No matching accounts"
                  description="No user records matched your current search or role/status filters."
                  action={
                    activeChips.length > 0 ? (
                      <Button type="button" variant="outline" size="sm" onClick={clearAllFilters}>
                        Reset All Filters
                      </Button>
                    ) : undefined
                  }
                />
              </div>
            }
          />
        )}
      </AdminPanel>

      {/* Reusable Right-Side User Quick-View Drawer */}
      <AdminUserQuickDrawer
        userId={drawerUserId}
        open={Boolean(drawerUserId)}
        onClose={() => setDrawerUserId(null)}
        preloadedUser={drawerUserId ? preloadedDrawerUsers?.[drawerUserId] ?? null : null}
      />

      {/* Confirmation Dialog for Account Status Changes */}
      <AdminConfirmDialog
        open={Boolean(pendingStatusChange)}
        onOpenChange={(open) => {
          if (!open) setPendingStatusChange(null);
        }}
        title={
          pendingStatusChange?.nextStatus === "SUSPENDED"
            ? `Suspend ${pendingStatusChange.user.fullName}?`
            : `Reactivate ${pendingStatusChange?.user.fullName}?`
        }
        description={
          pendingStatusChange?.nextStatus === "SUSPENDED"
            ? "Suspending this account immediately revokes all active browser sessions and unconsumed authentication tokens, and records an audit entry."
            : "Reactivating restores sign-in access for this email-verified account and records an audit entry."
        }
        confirmLabel={
          statusBusy
            ? "Saving..."
            : pendingStatusChange?.nextStatus === "SUSPENDED"
              ? "Confirm Suspension"
              : "Confirm Reactivation"
        }
        destructive={pendingStatusChange?.nextStatus === "SUSPENDED"}
        busy={statusBusy}
        onConfirm={() => void handleConfirmStatusChange()}
      />
    </div>
  );
}
