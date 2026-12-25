"use client";

import * as React from "react";
import Link from "next/link";
import {
  Building2,
  CheckCircle2,
  Clock,
  Eye,
  ShieldCheck,
  UserCheck,
  Users,
} from "lucide-react";
import {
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
  UserIdentityCell,
  type QuickDrawerUserPayload,
} from "@/components/admin/people-management-primitives";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils/cn";

export interface AdminBrokerRowDto {
  id: string;
  fullName: string;
  email: string;
  phone: string | null;
  status: string;
  roles: string[];
  city: string | null;
  reraRegistrationNo: string | null;
  agencyName: string | null;
  agencyId: string | null;
  agencyRole: string | null;
  verificationId: string | null;
  verificationStatus: string;
  submittedAt: string | null;
  createdAt: string;
  listingCounts: {
    total: number;
    published: number;
    pending: number;
    drafts: number;
  };
}

export function AdminBrokersConsole({
  initialData,
  preloadedDrawerUsers,
}: {
  initialData: {
    items: AdminBrokerRowDto[];
    totalCount: number;
    page: number;
    pageSize: number;
    totalPages: number;
  };
  preloadedDrawerUsers?: Record<string, QuickDrawerUserPayload>;
}) {
  const [data, setData] = React.useState(initialData);
  const [q, setQ] = React.useState("");
  const [debouncedQ, setDebouncedQ] = React.useState("");
  const [verificationStatus, setVerificationStatus] = React.useState("ALL");
  const [accountStatus, setAccountStatus] = React.useState("ALL");
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState("");
  const [feedback, setFeedback] = React.useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const [drawerUserId, setDrawerUserId] = React.useState<string | null>(null);
  const [decisionTarget, setDecisionTarget] = React.useState<{
    broker: AdminBrokerRowDto;
    decision: "VERIFIED" | "REJECTED" | "SUSPENDED";
  } | null>(null);
  const [decisionReason, setDecisionReason] = React.useState("");
  const [decisionBusy, setDecisionBusy] = React.useState(false);

  React.useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedQ(q.trim()), 300);
    return () => window.clearTimeout(timer);
  }, [q]);

  const firstMountRef = React.useRef(true);
  const abortRef = React.useRef<AbortController | null>(null);

  const reload = React.useCallback(
    async (
      nextPage = 1,
      nextQ = debouncedQ,
      nextVerif = verificationStatus,
      nextAccount = accountStatus
    ) => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      setLoading(true);
      setError("");
      try {
        const params = new URLSearchParams({
          verificationStatus: nextVerif,
          accountStatus: nextAccount,
          page: String(nextPage),
          pageSize: "25",
        });
        if (nextQ) params.set("q", nextQ);
        const res = await fetch(`/api/admin/users/brokers?${params.toString()}`, {
          cache: "no-store",
          signal: controller.signal,
        });
        const body = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(body.message ?? "Broker directory could not be loaded.");
        if (Array.isArray(body.items)) {
          setData(body);
        }
      } catch (err: unknown) {
        if (controller.signal.aborted) return;
        setError(err instanceof Error ? err.message : "Could not load brokers.");
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    },
    [accountStatus, debouncedQ, verificationStatus]
  );

  React.useEffect(() => {
    if (firstMountRef.current) {
      firstMountRef.current = false;
      return;
    }
    void reload(1);
  }, [reload]);

  React.useEffect(() => {
    return () => abortRef.current?.abort();
  }, []);

  async function submitVerificationDecision() {
    if (!decisionTarget || !decisionTarget.broker.verificationId || decisionBusy) return;
    const { broker, decision } = decisionTarget;
    const trimmedReason = decisionReason.trim();
    if (decision !== "VERIFIED" && trimmedReason.length < 8) return;

    setDecisionBusy(true);
    setFeedback(null);
    try {
      const res = await fetch(
        `/api/admin/verifications/${encodeURIComponent(broker.verificationId!)}`,
        {
          method: "PUT",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            decision,
            reason:
              decision === "VERIFIED"
                ? trimmedReason || "Approved via Super Admin Broker Management"
                : trimmedReason,
          }),
        }
      );
      const body = (await res.json().catch(() => ({}))) as { message?: string };
      if (!res.ok) {
        setFeedback({
          type: "error",
          text: body.message ?? "Could not save broker verification decision.",
        });
        return;
      }
      setFeedback({
        type: "success",
        text: `Broker verification updated to ${decision.replaceAll("_", " ")} for ${broker.fullName}.`,
      });
      setDecisionTarget(null);
      setDecisionReason("");
      await reload(data.page);
    } finally {
      setDecisionBusy(false);
    }
  }

  const brokerRows = Array.isArray(data.items) ? data.items : [];
  const verifiedCount = brokerRows.filter((b) => b.verificationStatus === "VERIFIED").length;
  const pendingCount = brokerRows.filter((b) => b.verificationStatus === "PENDING_REVIEW").length;
  const activeAccounts = brokerRows.filter((b) => b.status === "ACTIVE").length;
  const withLiveListings = brokerRows.filter((b) => b.listingCounts.published > 0).length;

  const activeChips: AdminFilterChip[] = [];
  if (verificationStatus !== "ALL") {
    activeChips.push({
      id: "verif",
      label: `Verification: ${verificationStatus.replaceAll("_", " ")}`,
      onRemove: () => setVerificationStatus("ALL"),
    });
  }
  if (accountStatus !== "ALL") {
    activeChips.push({
      id: "acct",
      label: `Account: ${accountStatus.replaceAll("_", " ")}`,
      onRemove: () => setAccountStatus("ALL"),
    });
  }
  if (debouncedQ) {
    activeChips.push({
      id: "q",
      label: `Search: "${debouncedQ}"`,
      onRemove: () => {
        setQ("");
        setDebouncedQ("");
      },
    });
  }

  const columns: AdminDataTableColumn<AdminBrokerRowDto>[] = [
    {
      id: "broker",
      header: "Broker Identity",
      render: (row) => (
        <UserIdentityCell
          fullName={row.fullName}
          secondaryText={`${row.email} · ${maskPhoneSummary(row.phone)}`}
          idText={row.id}
        />
      ),
    },
    {
      id: "agency",
      header: "Agency & City",
      render: (row) => (
        <div className="max-w-[230px] min-w-0 text-xs">
          <p className="truncate font-semibold text-p25-neutral-900">
            {row.agencyName ?? "Independent Broker"}
            {row.city ? (
              <span className="font-normal text-slate-blue-700"> · {row.city}</span>
            ) : null}
          </p>
          <p
            className="mt-0.5 truncate font-mono text-[11px] text-slate-blue-700"
            title={row.reraRegistrationNo ?? undefined}
          >
            {row.reraRegistrationNo ? `RERA: ${row.reraRegistrationNo}` : "RERA not supplied"}
          </p>
        </div>
      ),
    },
    {
      id: "inventory",
      header: "Listings",
      align: "right",
      render: (row) => (
        <div className="text-xs tabular-nums">
          <p className="font-bold text-p25-neutral-900">
            {row.listingCounts.published}{" "}
            <span className="font-normal text-slate-blue-700">live</span>
          </p>
          <p className="text-[11px] text-slate-blue-700">
            {row.listingCounts.pending} pending · {row.listingCounts.total} total
          </p>
        </div>
      ),
    },
    {
      id: "verification",
      header: "Verification",
      render: (row) => (
        <div className="space-y-1">
          <AdminFamilyStatusBadge status={row.verificationStatus} family="verification" />
          {row.submittedAt ? (
            <p className="text-[10.5px] text-slate-blue-700">
              {formatIstShortDate(row.submittedAt)}
            </p>
          ) : null}
        </div>
      ),
    },
    {
      id: "status",
      header: "Account",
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
          {row.verificationId && row.verificationStatus === "PENDING_REVIEW" ? (
            <Button
              type="button"
              size="sm"
              onClick={() => {
                setDecisionReason("");
                setDecisionTarget({ broker: row, decision: "VERIFIED" });
              }}
              className="h-8 bg-burgundy-700 px-2.5 text-xs text-white hover:bg-burgundy-800"
            >
              Review
            </Button>
          ) : (
            <Button asChild variant="ghost" size="sm" className="h-8 px-2 text-xs">
              <Link href={`/admin/users/${encodeURIComponent(row.id)}`}>Profile</Link>
            </Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div data-testid="admin-brokers-console" className="space-y-5">
      <AdminPeopleSubnav active="brokers" />

      <section
        aria-label="Broker overview metrics"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5"
      >
        <AdminMetricCard
          label="Total Brokers"
          value={data.totalCount.toLocaleString("en-IN")}
          supportingText="Matching directory query"
          icon={<Users className="h-4 w-4" aria-hidden="true" />}
          tone="brand"
        />
        <AdminMetricCard
          label="Verified Brokers"
          value={verifiedCount.toLocaleString("en-IN")}
          supportingText="Approved on current view"
          icon={<ShieldCheck className="h-4 w-4" aria-hidden="true" />}
          tone="success"
        />
        <AdminMetricCard
          label="Pending Review"
          value={pendingCount.toLocaleString("en-IN")}
          supportingText="Awaiting verification decision"
          icon={<Clock className="h-4 w-4" aria-hidden="true" />}
          tone={pendingCount > 0 ? "warning" : "slate"}
        />
        <AdminMetricCard
          label="Active Accounts"
          value={activeAccounts.toLocaleString("en-IN")}
          supportingText="Enabled broker sign-ins"
          icon={<UserCheck className="h-4 w-4" aria-hidden="true" />}
          tone="slate"
        />
        <AdminMetricCard
          label="With Live Listings"
          value={withLiveListings.toLocaleString("en-IN")}
          supportingText="Active public inventory"
          icon={<Building2 className="h-4 w-4" aria-hidden="true" />}
          tone="slate"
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
        searchValue={q}
        onSearchChange={setQ}
        searchPlaceholder="Search broker name, email, agency, or RERA..."
        activeChips={activeChips}
        onClearAll={() => {
          setQ("");
          setDebouncedQ("");
          setVerificationStatus("ALL");
          setAccountStatus("ALL");
        }}
        resultCountLabel={`${data.totalCount.toLocaleString("en-IN")} brokers`}
        filters={
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Filter broker verification status"
              value={verificationStatus}
              onChange={(e) => setVerificationStatus(e.target.value)}
              className="h-10 rounded-lg border border-p25-neutral-200 bg-surface px-3 text-xs font-semibold text-p25-neutral-900 focus:border-burgundy-700 focus:outline-none"
            >
              <option value="ALL">All verification states</option>
              <option value="PENDING_REVIEW">Pending Review</option>
              <option value="VERIFIED">Verified</option>
              <option value="REJECTED">Rejected</option>
              <option value="SUSPENDED">Suspended</option>
              <option value="NOT_SUBMITTED">Not Submitted</option>
            </select>

            <select
              aria-label="Filter broker account status"
              value={accountStatus}
              onChange={(e) => setAccountStatus(e.target.value)}
              className="h-10 rounded-lg border border-p25-neutral-200 bg-surface px-3 text-xs font-semibold text-p25-neutral-900 focus:border-burgundy-700 focus:outline-none"
            >
              <option value="ALL">All account statuses</option>
              <option value="ACTIVE">Active</option>
              <option value="PENDING_VERIFICATION">Pending Verification</option>
              <option value="SUSPENDED">Suspended</option>
            </select>
          </div>
        }
        actions={
          <Button asChild variant="outline" size="sm" className="h-10 text-xs">
            <Link href="/admin/verifications">Open Verification Center</Link>
          </Button>
        }
      />

      <AdminPanel
        title="Brokers & Channel Partners Directory"
        description="Review agency affiliations, RERA submissions, active listing inventory, and verification compliance. Private broker CRM data stays strictly isolated."
        icon={<Building2 className="h-4 w-4" aria-hidden="true" />}
        noPadding
      >
        {error ? (
          <div className="p-5">
            <AdminErrorPanel message={error} onRetry={() => void reload(data.page)} />
          </div>
        ) : (
          <AdminDataTable
            columns={columns}
            rows={data.items}
            getRowKey={(r) => r.id}
            caption="Registered real estate brokers and channel partners"
            loading={loading}
            minWidthClassName="min-w-[820px]"
            pagination={{
              page: data.page,
              totalPages: data.totalPages,
              totalCount: data.totalCount,
              onPageChange: (nextPage) => void reload(nextPage),
            }}
            emptyState={
              <div className="p-6">
                <AdminEmptyPanel
                  icon={<Building2 className="h-5 w-5" aria-hidden="true" />}
                  title="No broker accounts found"
                  description="No broker accounts matched the selected verification or account filters."
                />
              </div>
            }
          />
        )}
      </AdminPanel>

      {/* Accessible Broker Verification Decision Dialog (Replaces window.prompt & fixes schema) */}
      <Dialog
        open={Boolean(decisionTarget)}
        onOpenChange={(open) => {
          if (!open) {
            setDecisionTarget(null);
            setDecisionReason("");
          }
        }}
      >
        <DialogContent className="max-w-lg rounded-2xl border-p25-neutral-200 bg-white p-6">
          <DialogHeader>
            <DialogTitle className="font-display text-lg font-bold text-p25-neutral-900">
              Broker Verification Decision
            </DialogTitle>
            <DialogDescription className="text-xs leading-relaxed text-slate-blue-700">
              Reviewing <strong className="text-p25-neutral-900">{decisionTarget?.broker.fullName}</strong>
              {decisionTarget?.broker.reraRegistrationNo
                ? ` · RERA: ${decisionTarget.broker.reraRegistrationNo}`
                : ""}
              . Approving grants the BROKER platform role and sends a notification.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2">
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: "VERIFIED", label: "Approve" },
                  { id: "REJECTED", label: "Reject" },
                  { id: "SUSPENDED", label: "Suspend" },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() =>
                    setDecisionTarget((prev) => (prev ? { ...prev, decision: opt.id } : null))
                  }
                  className={cn(
                    "h-9 rounded-lg border text-xs font-semibold transition-colors",
                    decisionTarget?.decision === opt.id
                      ? opt.id === "VERIFIED"
                        ? "border-emerald-700 bg-emerald-700 text-white"
                        : "border-burgundy-700 bg-burgundy-700 text-white"
                      : "border-p25-neutral-200 bg-ivory-50 text-p25-neutral-900 hover:bg-ivory-100"
                  )}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <label className="block space-y-1.5 text-xs font-semibold text-p25-neutral-900">
              <span>
                Reviewer Decision Note{" "}
                {decisionTarget?.decision !== "VERIFIED" ? (
                  <span className="text-rose-700">(required, min 8 characters)</span>
                ) : (
                  <span className="font-normal text-slate-blue-700">(optional)</span>
                )}
              </span>
              <textarea
                rows={3}
                maxLength={1000}
                value={decisionReason}
                onChange={(e) => setDecisionReason(e.target.value)}
                placeholder="Document your compliance verification rationale..."
                className="w-full rounded-xl border border-p25-neutral-200 bg-surface px-3 py-2 text-xs text-p25-neutral-900 focus:border-burgundy-700 focus:outline-none focus:ring-2 focus:ring-ring/20"
              />
            </label>
          </div>

          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={decisionBusy}
              onClick={() => setDecisionTarget(null)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={
                decisionBusy ||
                (decisionTarget?.decision !== "VERIFIED" && decisionReason.trim().length < 8)
              }
              onClick={() => void submitVerificationDecision()}
              className="bg-burgundy-700 text-white hover:bg-burgundy-800"
            >
              {decisionBusy ? "Submitting..." : "Confirm Decision"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AdminUserQuickDrawer
        userId={drawerUserId}
        open={Boolean(drawerUserId)}
        onClose={() => setDrawerUserId(null)}
        preloadedUser={drawerUserId ? preloadedDrawerUsers?.[drawerUserId] ?? null : null}
      />
    </div>
  );
}
