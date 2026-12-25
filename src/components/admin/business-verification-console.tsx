"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Building2,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  FileCheck2,
  HardHat,
  Search,
  ShieldAlert,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import {
  AdminConfirmDialog,
  AdminEmptyPanel,
  AdminErrorPanel,
  AdminFamilyStatusBadge,
  AdminMetricCard,
  AdminPanel,
} from "@/components/admin/admin-enterprise-primitives";
import {
  AdminPeopleSubnav,
  formatIstDateTime,
  formatIstShortDate,
  getPersonInitials,
  maskPhoneSummary,
  VerificationDetailsViewer,
} from "@/components/admin/people-management-primitives";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils/cn";

export interface AdminVerificationItemDto {
  id: string;
  type: string;
  status: string;
  submittedAt: Date | string | null;
  reviewedAt?: Date | string | null;
  decisionReason?: string | null;
  details: unknown;
  reviewedBy?: { id: string; fullName: string } | null;
  user: {
    id: string;
    fullName: string;
    email: string;
    phone: string | null;
    status?: string;
  };
}

const REVIEW_CHECKLIST_ITEMS = [
  "Applicant name matches submitted business or agency record.",
  "Business registration / RERA identifier reviewed where provided.",
  "Operating city and contact channel details are complete and consistent.",
  "Account status checked independently of business verification approval.",
] as const;

export function BusinessVerificationConsole({
  initialItems,
}: {
  initialItems: AdminVerificationItemDto[];
}) {
  const [items, setItems] = React.useState<AdminVerificationItemDto[]>(initialItems);
  const [statusFilter, setStatusFilter] = React.useState<
    "PENDING_REVIEW" | "VERIFIED" | "REJECTED" | "SUSPENDED" | "ALL"
  >("PENDING_REVIEW");
  const [typeFilter, setTypeFilter] = React.useState<"ALL" | "BROKER" | "BUILDER">("ALL");
  const [query, setQuery] = React.useState("");
  const [selectedId, setSelectedId] = React.useState<string | null>(
    () =>
      initialItems.find((i) => i.status === "PENDING_REVIEW")?.id ??
      initialItems[0]?.id ??
      null
  );

  // Informational checklist state per verification ID (NEVER auto-approves!)
  const [checklistState, setChecklistState] = React.useState<
    Record<string, Record<number, boolean>>
  >({});
  const [reasons, setReasons] = React.useState<Record<string, string>>({});
  const [confirmDecision, setConfirmDecision] = React.useState<{
    item: AdminVerificationItemDto;
    decision: "VERIFIED" | "REJECTED" | "SUSPENDED";
  } | null>(null);

  const [busyId, setBusyId] = React.useState("");
  const [error, setError] = React.useState("");
  const [notice, setNotice] = React.useState("");

  const counts = React.useMemo(() => {
    let pending = 0;
    let verified = 0;
    let rejected = 0;
    let suspended = 0;
    for (const item of items) {
      if (item.status === "PENDING_REVIEW") pending += 1;
      else if (item.status === "VERIFIED") verified += 1;
      else if (item.status === "REJECTED") rejected += 1;
      else if (item.status === "SUSPENDED") suspended += 1;
    }
    return { pending, verified, rejected, suspended };
  }, [items]);

  const filteredItems = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((item) => {
      if (statusFilter !== "ALL" && item.status !== statusFilter) return false;
      if (typeFilter !== "ALL" && item.type !== typeFilter) return false;
      if (!q) return true;
      return (
        item.user.fullName.toLowerCase().includes(q) ||
        item.user.email.toLowerCase().includes(q) ||
        item.user.id.toLowerCase().includes(q) ||
        item.type.toLowerCase().includes(q)
      );
    });
  }, [items, query, statusFilter, typeFilter]);

  const selectedItem = React.useMemo(() => {
    if (filteredItems.length === 0) return null;
    return filteredItems.find((i) => i.id === selectedId) ?? filteredItems[0] ?? null;
  }, [filteredItems, selectedId]);

  async function executeDecision() {
    if (!confirmDecision || busyId) return;
    const { item, decision } = confirmDecision;
    const reason = (reasons[item.id] ?? "").trim();
    if (decision !== "VERIFIED" && reason.length < 8) return;

    setBusyId(item.id);
    setError("");
    setNotice("");
    try {
      const response = await fetch(
        `/api/admin/verifications/${encodeURIComponent(item.id)}`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ decision, reason }),
        }
      );
      const result = (await response.json().catch(() => ({}))) as { message?: string };
      if (!response.ok) {
        throw new Error(result.message ?? "This review decision could not be saved.");
      }

      setItems((prev) =>
        prev.map((candidate) =>
          candidate.id === item.id
            ? {
                ...candidate,
                status: decision,
                reviewedAt: new Date().toISOString(),
                decisionReason: reason || null,
              }
            : candidate
        )
      );
      setNotice(
        `${item.type} verification for ${item.user.fullName} marked ${decision.replaceAll(
          "_",
          " "
        )}.`
      );
      setConfirmDecision(null);
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "This review decision could not be saved."
      );
      setConfirmDecision(null);
    } finally {
      setBusyId("");
    }
  }

  const activeReason = selectedItem ? reasons[selectedItem.id] ?? "" : "";
  const isPendingSelected = selectedItem?.status === "PENDING_REVIEW";

  return (
    <div data-testid="business-verification-console" className="space-y-5">
      <AdminPeopleSubnav active="verifications" />

      {/* Verification Overview KPI Strip (Clickable to filter queue) */}
      <section
        aria-label="Verification queue summary"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
      >
        <button
          type="button"
          onClick={() => setStatusFilter("PENDING_REVIEW")}
          className="rounded-xl text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <AdminMetricCard
            label="Pending Review"
            value={counts.pending.toLocaleString("en-IN")}
            supportingText="Awaiting compliance decision"
            icon={<Clock className="h-4 w-4" aria-hidden="true" />}
            tone={counts.pending > 0 ? "warning" : "slate"}
            className={
              statusFilter === "PENDING_REVIEW"
                ? "border-amber-400 ring-1 ring-amber-600/20"
                : undefined
            }
          />
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter("VERIFIED")}
          className="rounded-xl text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <AdminMetricCard
            label="Verified Applications"
            value={counts.verified.toLocaleString("en-IN")}
            supportingText="Approved professional roles"
            icon={<ShieldCheck className="h-4 w-4" aria-hidden="true" />}
            tone="success"
            className={
              statusFilter === "VERIFIED"
                ? "border-emerald-400 ring-1 ring-emerald-600/20"
                : undefined
            }
          />
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter("REJECTED")}
          className="rounded-xl text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <AdminMetricCard
            label="Rejected Applications"
            value={counts.rejected.toLocaleString("en-IN")}
            supportingText="Declined with documented reason"
            icon={<XCircle className="h-4 w-4" aria-hidden="true" />}
            tone="danger"
            className={
              statusFilter === "REJECTED"
                ? "border-rose-400 ring-1 ring-rose-600/20"
                : undefined
            }
          />
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter("SUSPENDED")}
          className="rounded-xl text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <AdminMetricCard
            label="Suspended Verifications"
            value={counts.suspended.toLocaleString("en-IN")}
            supportingText="Revoked business credentials"
            icon={<ShieldAlert className="h-4 w-4" aria-hidden="true" />}
            tone="slate"
            className={
              statusFilter === "SUSPENDED"
                ? "border-burgundy-300 ring-1 ring-burgundy-700/15"
                : undefined
            }
          />
        </button>
      </section>

      {/* Outcome & Error Notices */}
      {notice ? (
        <div
          role="status"
          className="flex items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-900"
        >
          <span className="inline-flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
            <span>{notice}</span>
          </span>
          <button
            type="button"
            onClick={() => setNotice("")}
            className="text-[11px] hover:underline"
          >
            Dismiss
          </button>
        </div>
      ) : null}
      {error ? <AdminErrorPanel title="Verification decision failed" message={error} /> : null}

      {/* Filter Bar */}
      <div className="flex flex-col gap-3 rounded-xl border border-p25-neutral-200 bg-surface p-4 shadow-subtle lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-1 flex-wrap items-center gap-2.5">
          <div className="relative w-full sm:w-72">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-blue-600"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search applicant name, email, or ID..."
              aria-label="Search verification queue"
              className="h-9 w-full rounded-lg border border-p25-neutral-200 bg-ivory-50/70 pl-9 pr-3 text-xs text-p25-neutral-900 placeholder:text-slate-blue-600 focus:border-burgundy-700 focus:bg-surface focus:outline-none"
            />
          </div>

          <div
            role="tablist"
            aria-label="Verification status filter"
            className="flex flex-wrap items-center gap-1"
          >
            {(
              [
                { id: "PENDING_REVIEW", label: `Pending (${counts.pending})` },
                { id: "VERIFIED", label: `Verified (${counts.verified})` },
                { id: "REJECTED", label: `Rejected (${counts.rejected})` },
                { id: "SUSPENDED", label: `Suspended (${counts.suspended})` },
                { id: "ALL", label: `All (${items.length})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={statusFilter === tab.id}
                onClick={() => setStatusFilter(tab.id)}
                className={cn(
                  "h-8 rounded-lg border px-2.5 text-xs font-semibold transition-colors",
                  statusFilter === tab.id
                    ? "border-burgundy-700 bg-burgundy-700 text-white"
                    : "border-p25-neutral-200 bg-surface text-slate-blue-700 hover:bg-ivory-50"
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <select
          aria-label="Filter by verification type"
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value as "ALL" | "BROKER" | "BUILDER")}
          className="h-9 rounded-lg border border-p25-neutral-200 bg-surface px-3 text-xs font-semibold text-p25-neutral-900 focus:border-burgundy-700 focus:outline-none"
        >
          <option value="ALL">All Types (Broker &amp; Builder)</option>
          <option value="BROKER">Broker Applications</option>
          <option value="BUILDER">Builder Applications</option>
        </select>
      </div>

      {/* 3-Zone Enterprise Verification Review Workspace (Left Queue | Center Submission | Right Decision) */}
      {filteredItems.length === 0 ? (
        <AdminPanel
          title="Verification Review Queue"
          description="Submitted broker and builder applications matching the active filter."
          icon={<ShieldCheck className="h-4 w-4" aria-hidden="true" />}
        >
          <AdminEmptyPanel
            icon={<ShieldCheck className="h-5 w-5 text-emerald-700" aria-hidden="true" />}
            title={
              statusFilter === "PENDING_REVIEW"
                ? "No applications awaiting review"
                : "No verification records match this filter"
            }
            description={
              statusFilter === "PENDING_REVIEW"
                ? "All submitted broker and builder verification applications have been processed."
                : "Switch status tabs or clear your search query to inspect other verification records."
            }
            action={
              statusFilter !== "ALL" || query || typeFilter !== "ALL" ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setStatusFilter("ALL");
                    setTypeFilter("ALL");
                    setQuery("");
                  }}
                >
                  Show All Records
                </Button>
              ) : undefined
            }
          />
        </AdminPanel>
      ) : (
        <div className="grid gap-5 xl:grid-cols-12">
          {/* LEFT ZONE (3 cols): Scannable Applicant Queue */}
          <div className="xl:col-span-3">
            <AdminPanel
              title="Applications"
              badge={
                <span className="rounded-full bg-ivory-100 px-2 py-0.5 text-[11px] font-bold text-burgundy-700 tabular-nums">
                  {filteredItems.length}
                </span>
              }
              noPadding
            >
              <div
                role="listbox"
                aria-label="Verification applications list"
                className="max-h-[640px] divide-y divide-p25-neutral-200/80 overflow-y-auto"
              >
                {filteredItems.map((item) => {
                  const active = selectedItem?.id === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      role="option"
                      aria-selected={active}
                      data-testid={`verification-queue-item-${item.id}`}
                      onClick={() => setSelectedId(item.id)}
                      className={cn(
                        "flex w-full items-start gap-3 px-4 py-3.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
                        active ? "bg-burgundy-50/80" : "hover:bg-ivory-50/70"
                      )}
                    >
                      <span
                        aria-hidden="true"
                        className={cn(
                          "mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border text-[11px] font-bold",
                          active
                            ? "border-burgundy-300 bg-burgundy-700 text-white"
                            : "border-p25-neutral-200 bg-ivory-100 text-burgundy-700"
                        )}
                      >
                        {getPersonInitials(item.user.fullName)}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1.5">
                          <p className="truncate text-xs font-bold text-p25-neutral-900">
                            {item.user.fullName}
                          </p>
                          <span className="shrink-0 rounded border border-p25-neutral-200 bg-surface px-1.5 py-0.5 text-[9.5px] font-bold uppercase text-slate-blue-700">
                            {item.type}
                          </span>
                        </div>
                        <p className="mt-0.5 truncate text-[11px] text-slate-blue-700">
                          {item.user.email}
                        </p>
                        <div className="mt-2 flex items-center justify-between gap-2">
                          <AdminFamilyStatusBadge status={item.status} family="verification" />
                          <span className="text-[10.5px] text-slate-blue-600">
                            {formatIstShortDate(item.submittedAt)}
                          </span>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </AdminPanel>
          </div>

          {/* CENTER ZONE (5 cols): Applicant Identity & Structured Submission Inspector */}
          {selectedItem ? (
            <div className="space-y-5 xl:col-span-5">
              <AdminPanel
                testId="verification-submission-inspector"
                title={selectedItem.user.fullName}
                description={`${selectedItem.type} application · Submitted ${formatIstDateTime(
                  selectedItem.submittedAt
                )} IST`}
                icon={
                  selectedItem.type === "BUILDER" ? (
                    <HardHat className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Building2 className="h-4 w-4" aria-hidden="true" />
                  )
                }
                badge={
                  <AdminFamilyStatusBadge status={selectedItem.status} family="verification" />
                }
                action={
                  <Button asChild variant="outline" size="sm" className="h-8 gap-1 text-xs">
                    <Link href={`/admin/users/${encodeURIComponent(selectedItem.user.id)}`}>
                      <span>Full Account</span>
                      <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                    </Link>
                  </Button>
                }
              >
                <div className="space-y-4">
                  <div className="grid gap-3 rounded-xl border border-p25-neutral-200 bg-ivory-50/70 p-3.5 text-xs sm:grid-cols-2">
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-blue-700">
                        Account Contact
                      </p>
                      <p className="mt-1 font-semibold text-p25-neutral-900">
                        {selectedItem.user.email}
                      </p>
                      <p className="mt-0.5 text-slate-blue-700">
                        {maskPhoneSummary(selectedItem.user.phone)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-blue-700">
                        Account Reference
                      </p>
                      <p className="mt-1 font-mono text-[11px] font-semibold text-p25-neutral-900">
                        {selectedItem.user.id}
                      </p>
                      {selectedItem.user.status ? (
                        <div className="mt-1">
                          <AdminFamilyStatusBadge
                            status={selectedItem.user.status}
                            family="user"
                          />
                        </div>
                      ) : null}
                    </div>
                  </div>

                  <div>
                    <h3 className="mb-2.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.12em] text-burgundy-700">
                      <FileCheck2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Submitted Business Details</span>
                    </h3>
                    <VerificationDetailsViewer details={selectedItem.details} />
                  </div>
                </div>
              </AdminPanel>
            </div>
          ) : null}

          {/* RIGHT ZONE (4 cols): Review Checklist, Audit History & Decision Controls */}
          {selectedItem ? (
            <div className="space-y-5 xl:col-span-4">
              <AdminPanel
                testId="verification-decision-panel"
                title="Compliance Review & Decision"
                description="Checklist notes assist human review only and never auto-approve applications."
                icon={<ClipboardCheck className="h-4 w-4" aria-hidden="true" />}
              >
                <div className="space-y-4">
                  {/* Informational Review Checklist */}
                  <div className="space-y-2 rounded-xl border border-p25-neutral-200 bg-ivory-50/60 p-3.5">
                    <p className="text-[10.5px] font-bold uppercase tracking-wider text-slate-blue-700">
                      Human Review Checklist
                    </p>
                    {REVIEW_CHECKLIST_ITEMS.map((text, idx) => {
                      const checked = Boolean(checklistState[selectedItem.id]?.[idx]);
                      return (
                        <label
                          key={idx}
                          className="flex cursor-pointer items-start gap-2 text-xs text-p25-neutral-900"
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            disabled={!isPendingSelected}
                            onChange={(e) =>
                              setChecklistState((prev) => ({
                                ...prev,
                                [selectedItem.id]: {
                                  ...(prev[selectedItem.id] ?? {}),
                                  [idx]: e.target.checked,
                                },
                              }))
                            }
                            className="mt-0.5 h-3.5 w-3.5 rounded accent-burgundy-700"
                          />
                          <span className="leading-snug">{text}</span>
                        </label>
                      );
                    })}
                  </div>

                  {/* Existing Review History if already decided */}
                  {selectedItem.reviewedAt || selectedItem.decisionReason ? (
                    <div className="rounded-xl border border-p25-neutral-200 bg-surface p-3.5 text-xs">
                      <p className="text-[10.5px] font-bold uppercase tracking-wider text-burgundy-700">
                        Recorded Review Outcome
                      </p>
                      <p className="mt-1 text-slate-blue-700">
                        Reviewed: <strong className="text-p25-neutral-900">{formatIstDateTime(selectedItem.reviewedAt)}</strong>
                        {selectedItem.reviewedBy?.fullName
                          ? ` by ${selectedItem.reviewedBy.fullName}`
                          : ""}
                      </p>
                      {selectedItem.decisionReason ? (
                        <p className="mt-2 rounded-lg bg-ivory-50 p-2.5 text-p25-neutral-900">
                          {selectedItem.decisionReason}
                        </p>
                      ) : null}
                    </div>
                  ) : null}

                  {/* Decision Controls (Enabled strictly for PENDING_REVIEW records) */}
                  {isPendingSelected ? (
                    <div className="space-y-3 border-t border-p25-neutral-200 pt-4">
                      <label className="block space-y-1.5 text-xs font-semibold text-p25-neutral-900">
                        <span>
                          Decision Note{" "}
                          <span className="font-normal text-slate-blue-700">
                            (required min 8 chars for reject/suspend)
                          </span>
                        </span>
                        <textarea
                          rows={3}
                          maxLength={1000}
                          value={activeReason}
                          onChange={(e) =>
                            setReasons((prev) => ({
                              ...prev,
                              [selectedItem.id]: e.target.value,
                            }))
                          }
                          placeholder="Record clear compliance feedback or approval notes..."
                          className="w-full rounded-xl border border-p25-neutral-200 bg-surface px-3 py-2 text-xs text-p25-neutral-900 focus:border-burgundy-700 focus:outline-none focus:ring-2 focus:ring-ring/20"
                        />
                      </label>

                      <div className="flex flex-col gap-2">
                        <Button
                          type="button"
                          size="sm"
                          disabled={busyId === selectedItem.id}
                          onClick={() =>
                            setConfirmDecision({ item: selectedItem, decision: "VERIFIED" })
                          }
                          className="h-10 w-full bg-burgundy-700 text-xs font-semibold text-white hover:bg-burgundy-800"
                        >
                          Approve &amp; Grant {selectedItem.type} Role
                        </Button>
                        <div className="grid grid-cols-2 gap-2">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={
                              busyId === selectedItem.id || activeReason.trim().length < 8
                            }
                            onClick={() =>
                              setConfirmDecision({ item: selectedItem, decision: "REJECTED" })
                            }
                            className="h-9 border-rose-300 text-xs font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-60"
                          >
                            Reject
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={
                              busyId === selectedItem.id || activeReason.trim().length < 8
                            }
                            onClick={() =>
                              setConfirmDecision({ item: selectedItem, decision: "SUSPENDED" })
                            }
                            className="h-9 text-xs font-semibold text-p25-neutral-900 disabled:opacity-60"
                          >
                            Suspend
                          </Button>
                        </div>
                        {activeReason.trim().length < 8 ? (
                          <p className="text-[11px] text-slate-blue-700">
                            Enter at least 8 characters in the Decision Note above to enable Reject or Suspend.
                          </p>
                        ) : null}
                      </div>
                    </div>
                  ) : (
                    <p className="rounded-lg border border-p25-neutral-200 bg-ivory-50/70 p-3 text-xs text-slate-blue-700">
                      This application is already finalized as{" "}
                      <strong className="text-p25-neutral-900">
                        {selectedItem.status.replaceAll("_", " ")}
                      </strong>
                      . Server rules permit review decisions exclusively on pending applications.
                    </p>
                  )}
                </div>
              </AdminPanel>
            </div>
          ) : null}
        </div>
      )}

      {/* Confirmation Dialog before committing Verification Decision */}
      <AdminConfirmDialog
        open={Boolean(confirmDecision)}
        onOpenChange={(open) => {
          if (!open) setConfirmDecision(null);
        }}
        title={
          confirmDecision?.decision === "VERIFIED"
            ? `Approve ${confirmDecision.item.type} verification for ${confirmDecision.item.user.fullName}?`
            : `${confirmDecision?.decision === "REJECTED" ? "Reject" : "Suspend"} ${
                confirmDecision?.item.user.fullName
              }?`
        }
        description={
          confirmDecision?.decision === "VERIFIED"
            ? `Approving grants the ${confirmDecision.item.type} platform role immediately, records a compliance audit entry, and notifies the applicant.`
            : `This records your documented reason ("${(
                reasons[confirmDecision?.item.id ?? ""] ?? ""
              ).trim()}"), revokes the pending professional role, logs an audit entry, and notifies the applicant.`
        }
        confirmLabel={
          busyId
            ? "Saving decision..."
            : confirmDecision?.decision === "VERIFIED"
              ? "Confirm Approval"
              : confirmDecision?.decision === "REJECTED"
                ? "Confirm Rejection"
                : "Confirm Suspension"
        }
        destructive={confirmDecision?.decision !== "VERIFIED"}
        busy={Boolean(busyId)}
        onConfirm={() => void executeDecision()}
      />
    </div>
  );
}
