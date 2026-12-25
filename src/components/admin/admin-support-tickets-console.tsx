"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  Building2,
  CheckCircle2,
  Clock,
  Inbox,
  LifeBuoy,
  Lock,
  Mail,
  MessageSquare,
  Phone,
  RefreshCw,
  Search,
  Send,
  ShieldCheck,
  User,
  X,
} from "lucide-react";
import { AdminMetricCard } from "@/components/admin/admin-enterprise-primitives";
import {
  AdminCommsSupportSubnav,
  LockedPlatformOpsCapabilitiesCard,
  PlatformStatusBadge,
  formatPlatformIstDateTime,
} from "@/components/admin/platform-ops-primitives";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils/cn";
import type {
  SupportReplyVisibilityValue,
  SupportTicketCategoryValue,
  SupportTicketPriorityValue,
  SupportTicketStatusValue,
} from "@/validations/website-content";

export interface AdminSupportTicketRow {
  id: string;
  reference: string;
  userId: string | null;
  name: string;
  email: string;
  phone: string | null;
  category: SupportTicketCategoryValue;
  subject: string;
  message: string;
  reportedPropertyRef: string | null;
  status: SupportTicketStatusValue;
  priority: SupportTicketPriorityValue;
  assignedAdminName: string | null;
  createdAt: string;
  updatedAt: string;
  resolvedAt: string | null;
  replies: Array<{
    id: string;
    authorName: string;
    authorRoleLabel: string;
    message: string;
    visibility: SupportReplyVisibilityValue;
    createdAt: string;
  }>;
}

const CATEGORY_LABELS: Record<string, string> = {
  GENERAL_ENQUIRY: "General Enquiry",
  PROPERTY_LISTING_HELP: "Property Listing Help",
  ACCOUNT_SUPPORT: "Account Support",
  BROKER_AGENCY_SUPPORT: "Broker / Agency",
  BUILDER_SUPPORT: "Builder Support",
  TECHNICAL_SUPPORT: "Technical Support",
  REPORT_LISTING: "Listing Report",
  BUSINESS_PARTNERSHIP: "Business Partnership",
};

function formatCategoryLabel(category: string): string {
  return CATEGORY_LABELS[category] ?? category.replaceAll("_", " ");
}

export function AdminSupportTicketsConsole({
  initialTickets = [],
}: {
  initialTickets?: AdminSupportTicketRow[];
}) {
  const [tickets, setTickets] = React.useState<AdminSupportTicketRow[]>(initialTickets);
  const [selectedId, setSelectedId] = React.useState<string>(initialTickets[0]?.id ?? "");
  const [mobileShowDetail, setMobileShowDetail] = React.useState<boolean>(false);

  const [statusFilter, setStatusFilter] = React.useState<string>("ALL");
  const [categoryFilter, setCategoryFilter] = React.useState<string>("ALL");
  const [priorityFilter, setPriorityFilter] = React.useState<string>("ALL");
  const [searchQuery, setSearchQuery] = React.useState<string>("");

  const [replyMessage, setReplyMessage] = React.useState<string>("");
  const [replyVisibility, setReplyVisibility] =
    React.useState<SupportReplyVisibilityValue>("PUBLIC_THREAD");
  const [busy, setBusy] = React.useState<boolean>(false);
  const [loadingQueue, setLoadingQueue] = React.useState<boolean>(false);
  const [notice, setNotice] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  const loadTickets = React.useCallback(async () => {
    setLoadingQueue(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (statusFilter !== "ALL") params.set("status", statusFilter);
      if (categoryFilter !== "ALL") params.set("category", categoryFilter);
      if (priorityFilter !== "ALL") params.set("priority", priorityFilter);
      if (searchQuery.trim()) params.set("q", searchQuery.trim());

      const res = await fetch(`/api/admin/support/tickets?${params.toString()}`, {
        cache: "no-store",
      });
      const body = await res.json();
      if (res.ok && body?.data?.items) {
        setTickets(body.data.items);
        if (!selectedId && body.data.items[0]?.id) {
          setSelectedId(body.data.items[0].id);
        }
      }
    } catch {
      // Ignore in offline tests
    } finally {
      setLoadingQueue(false);
    }
  }, [statusFilter, categoryFilter, priorityFilter, searchQuery, selectedId]);

  React.useEffect(() => {
    if (initialTickets.length === 0) {
      void loadTickets();
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const filteredTickets = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return tickets.filter((t) => {
      if (statusFilter !== "ALL" && t.status !== statusFilter) return false;
      if (categoryFilter !== "ALL" && t.category !== categoryFilter) return false;
      if (priorityFilter !== "ALL" && t.priority !== priorityFilter) return false;
      if (!q) return true;
      return (
        t.reference.toLowerCase().includes(q) ||
        t.subject.toLowerCase().includes(q) ||
        t.name.toLowerCase().includes(q) ||
        t.email.toLowerCase().includes(q) ||
        (t.reportedPropertyRef ?? "").toLowerCase().includes(q)
      );
    });
  }, [tickets, statusFilter, categoryFilter, priorityFilter, searchQuery]);

  const selectedTicket =
    filteredTickets.find((t) => t.id === selectedId) ??
    tickets.find((t) => t.id === selectedId) ??
    filteredTickets[0] ??
    null;

  const summary = React.useMemo(() => {
    let open = 0;
    let inProgress = 0;
    let waiting = 0;
    let urgentOrHigh = 0;
    let resolvedOrClosed = 0;

    for (const t of tickets) {
      if (t.status === "OPEN") open += 1;
      else if (t.status === "IN_PROGRESS") inProgress += 1;
      else if (t.status === "WAITING_FOR_CUSTOMER") waiting += 1;
      else if (t.status === "RESOLVED" || t.status === "CLOSED") resolvedOrClosed += 1;
      if (
        (t.priority === "URGENT" || t.priority === "HIGH") &&
        t.status !== "RESOLVED" &&
        t.status !== "CLOSED"
      ) {
        urgentOrHigh += 1;
      }
    }
    return { open, inProgress, waiting, urgentOrHigh, resolvedOrClosed };
  }, [tickets]);

  const hasActiveFilters =
    statusFilter !== "ALL" ||
    categoryFilter !== "ALL" ||
    priorityFilter !== "ALL" ||
    searchQuery.trim().length > 0;

  async function handleStatusOrPriorityChange(patch: {
    status?: SupportTicketStatusValue;
    priority?: SupportTicketPriorityValue;
  }) {
    if (!selectedTicket || busy) return;
    setBusy(true);
    setError(null);
    setNotice(null);

    try {
      const res = await fetch("/api/admin/support/tickets", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ticketId: selectedTicket.id,
          ...patch,
        }),
      });
      const body = await res.json();
      if (!res.ok) {
        setError(body?.error?.message ?? "Failed to update support ticket.");
        return;
      }

      const nowIso = new Date().toISOString();
      setTickets((prev) =>
        prev.map((t) =>
          t.id === selectedTicket.id
            ? {
                ...t,
                ...patch,
                updatedAt: nowIso,
                resolvedAt:
                  patch.status === "RESOLVED" || patch.status === "CLOSED"
                    ? nowIso
                    : t.resolvedAt,
              }
            : t
        )
      );
      setNotice(`Updated ticket ${selectedTicket.reference}.`);
    } catch {
      setError("Network error while updating ticket.");
    } finally {
      setBusy(false);
    }
  }

  async function handleAddReply(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedTicket || !replyMessage.trim() || busy) return;
    setBusy(true);
    setError(null);
    setNotice(null);

    try {
      const res = await fetch("/api/admin/support/tickets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ticketId: selectedTicket.id,
          message: replyMessage.trim(),
          visibility: replyVisibility,
        }),
      });
      const body = await res.json();
      if (!res.ok) {
        setError(body?.error?.message ?? "Failed to post reply.");
        return;
      }

      const added = body.data;
      setTickets((prev) =>
        prev.map((t) =>
          t.id === selectedTicket.id
            ? {
                ...t,
                status:
                  replyVisibility === "PUBLIC_THREAD" && t.status === "OPEN"
                    ? "WAITING_FOR_CUSTOMER"
                    : t.status,
                updatedAt: new Date().toISOString(),
                replies: [...t.replies, added],
              }
            : t
        )
      );
      setReplyMessage("");
      setNotice(
        replyVisibility === "INTERNAL_ADMIN_NOTE"
          ? "Saved internal admin note (strictly hidden from customer)."
          : "Sent public support reply to customer thread."
      );
    } catch {
      setError("Network error while submitting response.");
    } finally {
      setBusy(false);
    }
  }

  function resetFilters() {
    setStatusFilter("ALL");
    setCategoryFilter("ALL");
    setPriorityFilter("ALL");
    setSearchQuery("");
  }

  return (
    <div className="space-y-5" data-testid="admin-support-inbox">
      <AdminCommsSupportSubnav
        active="support-inbox"
        openTicketsBadgeCount={summary.open + summary.inProgress}
        rightSlot={
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-8 gap-1.5 text-xs"
            disabled={loadingQueue}
            onClick={() => void loadTickets()}
          >
            <RefreshCw
              className={cn("h-3.5 w-3.5", loadingQueue && "animate-spin")}
              aria-hidden="true"
            />
            <span>Refresh Queue</span>
          </Button>
        }
      />

      {/* Support Queue KPI Overview (Balanced 4-card grid across desktop, 2x2 on tablet, clean stack on 360px) */}
      <section
        aria-label="Support inbox metrics"
        className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4"
      >
        <AdminMetricCard
          label="Open Tickets"
          value={summary.open}
          supportingText="Awaiting initial admin triage"
          icon={<Inbox className="h-4 w-4" aria-hidden="true" />}
          tone="brand"
        />
        <AdminMetricCard
          label="In Progress & Waiting"
          value={summary.inProgress + summary.waiting}
          supportingText={`${summary.inProgress} active · ${summary.waiting} waiting on user`}
          icon={<Clock className="h-4 w-4" aria-hidden="true" />}
          tone="warning"
        />
        <AdminMetricCard
          label="Urgent / High Active"
          value={summary.urgentOrHigh}
          supportingText="Priority escalations & listing reports"
          icon={<AlertTriangle className="h-4 w-4" aria-hidden="true" />}
          tone="danger"
        />
        <AdminMetricCard
          label="Resolved & Closed"
          value={summary.resolvedOrClosed}
          supportingText={`${tickets.length} total tickets in queue`}
          icon={<CheckCircle2 className="h-4 w-4" aria-hidden="true" />}
          tone="success"
        />
      </section>

      {/* Search & Filter Toolbar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-p25-neutral-200 bg-surface p-4 shadow-subtle lg:flex-row lg:items-center lg:justify-between">
        <div className="relative flex-1 lg:max-w-md">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-blue-600"
            aria-hidden="true"
          />
          <input
            type="search"
            aria-label="Search support tickets"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search reference, customer name, email, or subject..."
            className="h-9 w-full rounded-xl border border-p25-neutral-200 bg-ivory-50/40 pl-9 pr-3 text-xs text-p25-neutral-900 placeholder:text-slate-blue-600 focus:border-burgundy-700 focus:bg-surface focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filter by Status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-9 rounded-xl border border-p25-neutral-200 bg-surface px-3 text-xs font-semibold text-p25-neutral-900"
          >
            <option value="ALL">All Statuses</option>
            <option value="OPEN">Open</option>
            <option value="IN_PROGRESS">In Progress</option>
            <option value="WAITING_FOR_CUSTOMER">Waiting for Customer</option>
            <option value="RESOLVED">Resolved</option>
            <option value="CLOSED">Closed</option>
          </select>

          <select
            aria-label="Filter by Category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="h-9 rounded-xl border border-p25-neutral-200 bg-surface px-3 text-xs font-semibold text-p25-neutral-900"
          >
            <option value="ALL">All Categories</option>
            <option value="GENERAL_ENQUIRY">General Enquiry</option>
            <option value="PROPERTY_LISTING_HELP">Property Listing Help</option>
            <option value="ACCOUNT_SUPPORT">Account Support</option>
            <option value="BROKER_AGENCY_SUPPORT">Broker / Agency</option>
            <option value="BUILDER_SUPPORT">Builder Support</option>
            <option value="TECHNICAL_SUPPORT">Technical Support</option>
            <option value="REPORT_LISTING">Report Listing</option>
            <option value="BUSINESS_PARTNERSHIP">Business Partnership</option>
          </select>

          <select
            aria-label="Filter by Priority"
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="h-9 rounded-xl border border-p25-neutral-200 bg-surface px-3 text-xs font-semibold text-p25-neutral-900"
          >
            <option value="ALL">All Priorities</option>
            <option value="URGENT">Urgent</option>
            <option value="HIGH">High</option>
            <option value="MEDIUM">Medium</option>
            <option value="LOW">Low</option>
          </select>

          {hasActiveFilters ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-9 gap-1 px-2.5 text-xs text-slate-blue-700"
              onClick={resetFilters}
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Clear</span>
            </Button>
          ) : null}

          <Button
            type="button"
            size="sm"
            onClick={() => void loadTickets()}
            disabled={loadingQueue}
            className="h-9 bg-burgundy-700 text-xs font-semibold text-white hover:bg-burgundy-800"
          >
            Apply Filters
          </Button>
        </div>
      </div>

      {notice ? (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-900"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
          <span>{notice}</span>
        </div>
      ) : null}
      {error ? (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-800"
        >
          <AlertTriangle className="h-4 w-4 shrink-0 text-rose-700" aria-hidden="true" />
          <span>{error}</span>
        </div>
      ) : null}

      {/* Enterprise 3-Pane Split-View Support Inbox */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        {/* PANE 1: Ticket Queue */}
        <section
          aria-label="Support ticket queue"
          className={cn(
            "flex flex-col rounded-2xl border border-p25-neutral-200 bg-surface shadow-subtle xl:col-span-4",
            mobileShowDetail && selectedTicket ? "hidden xl:flex" : "flex"
          )}
        >
          <div className="flex items-center justify-between border-b border-p25-neutral-200 px-4 py-3">
            <div>
              <h2 className="font-display text-sm font-bold text-p25-neutral-900">
                Support Queue ({filteredTickets.length})
              </h2>
              <p className="text-[11px] text-slate-blue-700">
                Select a ticket to inspect conversation &amp; internal notes.
              </p>
            </div>
          </div>

          <div className="divide-y divide-p25-neutral-200 xl:max-h-[780px] xl:overflow-y-auto">
            {filteredTickets.length === 0 ? (
              <div className="p-8 text-center">
                <Inbox
                  className="mx-auto h-7 w-7 text-slate-blue-500"
                  aria-hidden="true"
                />
                <p className="mt-2 text-xs font-semibold text-p25-neutral-900">
                  No support tickets match the active filters
                </p>
                <p className="mt-1 text-[11px] text-slate-blue-700">
                  Reset search or status filters to inspect all recorded tickets.
                </p>
                {hasActiveFilters ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="mt-3 h-8 text-xs"
                    onClick={resetFilters}
                  >
                    Reset Filters
                  </Button>
                ) : null}
              </div>
            ) : (
              filteredTickets.map((t) => {
                const isSelected = selectedTicket?.id === t.id;
                const internalCount = t.replies.filter(
                  (r) => r.visibility === "INTERNAL_ADMIN_NOTE"
                ).length;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      setSelectedId(t.id);
                      setMobileShowDetail(true);
                    }}
                    className={cn(
                      "w-full border-l-[3px] px-4 py-3.5 text-left transition-colors",
                      isSelected
                        ? "border-l-burgundy-700 bg-ivory-50"
                        : "border-l-transparent bg-surface hover:bg-ivory-50/50"
                    )}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                      <span className="font-mono text-[11px] font-bold text-burgundy-700">
                        {t.reference}
                      </span>
                      <div className="flex flex-wrap items-center gap-1">
                        <PlatformStatusBadge status={t.priority} className="px-2 py-0 text-[10px]" />
                        <PlatformStatusBadge status={t.status} className="px-2 py-0 text-[10px]" />
                      </div>
                    </div>

                    <h3 className="mt-1.5 line-clamp-2 font-display text-sm font-bold text-p25-neutral-900">
                      {t.subject}
                    </h3>

                    <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-blue-700">
                      <span className="truncate font-medium">
                        {t.name} · {t.email}
                      </span>
                      <span className="shrink-0 rounded bg-ivory-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-blue-800">
                        {formatCategoryLabel(t.category)}
                      </span>
                    </div>

                    <div className="mt-2 flex items-center justify-between text-[10px] text-slate-blue-600">
                      <span className="inline-flex items-center gap-2">
                        <span className="inline-flex items-center gap-1">
                          <MessageSquare className="h-3 w-3" aria-hidden="true" />
                          {t.replies.length} {t.replies.length === 1 ? "entry" : "entries"}
                        </span>
                        {internalCount > 0 ? (
                          <span className="inline-flex items-center gap-0.5 font-semibold text-amber-800">
                            <Lock className="h-2.5 w-2.5" aria-hidden="true" />
                            {internalCount} internal
                          </span>
                        ) : null}
                      </span>
                      <span>{formatPlatformIstDateTime(t.updatedAt)}</span>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </section>

        {/* PANE 2 & 3: Conversation Thread + Context Sidebar */}
        {selectedTicket ? (
          <div
            className={cn(
              "grid grid-cols-1 gap-5 xl:col-span-8 xl:grid-cols-8",
              mobileShowDetail ? "grid" : "hidden xl:grid"
            )}
          >
            {/* Mobile back button */}
            <div className="xl:hidden">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-8 gap-1.5 text-xs"
                onClick={() => setMobileShowDetail(false)}
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Back to Ticket Queue</span>
              </Button>
            </div>

            {/* PANE 2: Active Ticket Conversation & Composer */}
            <section
              aria-label="Ticket conversation thread"
              className="flex flex-col rounded-2xl border border-p25-neutral-200 bg-surface shadow-subtle xl:col-span-5"
            >
              <div className="border-b border-p25-neutral-200 px-5 py-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-bold text-burgundy-700">
                    {selectedTicket.reference}
                  </span>
                  <PlatformStatusBadge status={selectedTicket.status} />
                  <PlatformStatusBadge status={selectedTicket.priority} />
                </div>
                <h2 className="mt-1.5 font-display text-lg font-bold text-p25-neutral-900">
                  {selectedTicket.subject}
                </h2>
                <p className="mt-1 text-xs text-slate-blue-700">
                  Category: <strong className="text-p25-neutral-900">{formatCategoryLabel(selectedTicket.category)}</strong> · Opened{" "}
                  {formatPlatformIstDateTime(selectedTicket.createdAt)}
                </p>
              </div>

              <div className="flex-1 space-y-4 p-5">
                {/* Original Customer Message */}
                <div className="rounded-xl border border-p25-neutral-200 bg-ivory-50/80 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="inline-flex items-center gap-1.5 font-bold text-p25-neutral-900">
                      <User className="h-3.5 w-3.5 text-burgundy-700" aria-hidden="true" />
                      <span>{selectedTicket.name}</span>
                      <span className="rounded-full border border-p25-neutral-200 bg-surface px-2 py-0.5 text-[10px] font-semibold text-slate-blue-700">
                        Customer Inquiry
                      </span>
                    </span>
                    <span className="text-[11px] text-slate-blue-600">
                      {formatPlatformIstDateTime(selectedTicket.createdAt)}
                    </span>
                  </div>
                  <p className="mt-2.5 whitespace-pre-line text-sm leading-relaxed text-p25-neutral-900">
                    {selectedTicket.message}
                  </p>
                </div>

                {/* Thread History */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-blue-700">
                      Conversation Thread &amp; Internal Notes ({selectedTicket.replies.length})
                    </h3>
                  </div>

                  {selectedTicket.replies.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-p25-neutral-200 p-5 text-center text-xs text-slate-blue-700">
                      No admin replies or internal notes recorded yet on this ticket.
                    </div>
                  ) : (
                    selectedTicket.replies.map((reply) => {
                      const isInternal = reply.visibility === "INTERNAL_ADMIN_NOTE";
                      return (
                        <div
                          key={reply.id}
                          className={cn(
                            "rounded-xl border p-4",
                            isInternal
                              ? "border-amber-300 bg-amber-50/80"
                              : "border-p25-neutral-200 bg-surface"
                          )}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                            <span className="flex flex-wrap items-center gap-1.5 font-bold text-p25-neutral-900">
                              <span>{reply.authorName}</span>
                              <span
                                className={cn(
                                  "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase",
                                  isInternal
                                    ? "border border-amber-300 bg-amber-200/80 text-amber-950"
                                    : "border border-burgundy-200 bg-burgundy-50 text-burgundy-800"
                                )}
                              >
                                {isInternal ? (
                                  <Lock className="h-2.5 w-2.5" aria-hidden="true" />
                                ) : null}
                                <span>
                                  {isInternal
                                    ? "Internal Note (Admin Only)"
                                    : reply.authorRoleLabel}
                                </span>
                              </span>
                            </span>
                            <span className="text-[11px] text-slate-blue-600">
                              {formatPlatformIstDateTime(reply.createdAt)}
                            </span>
                          </div>
                          <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-p25-neutral-900">
                            {reply.message}
                          </p>
                        </div>
                      );
                    })
                  )}
                </div>

                {/* Safe Reply & Internal Note Composer */}
                <form
                  onSubmit={handleAddReply}
                  className="space-y-3 border-t border-p25-neutral-200 pt-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label
                      htmlFor="admin-reply-textarea"
                      className="text-xs font-bold text-p25-neutral-900"
                    >
                      Compose Response
                    </label>
                    <div
                      role="group"
                      aria-label="Response visibility mode"
                      className="inline-flex rounded-xl border border-p25-neutral-200 bg-ivory-50 p-0.5 text-xs"
                    >
                      <button
                        type="button"
                        onClick={() => setReplyVisibility("PUBLIC_THREAD")}
                        className={cn(
                          "rounded-lg px-3 py-1.5 text-xs font-semibold transition",
                          replyVisibility === "PUBLIC_THREAD"
                            ? "bg-burgundy-700 text-white shadow-subtle"
                            : "text-slate-blue-700 hover:text-p25-neutral-900"
                        )}
                      >
                        Public Customer Reply
                      </button>
                      <button
                        type="button"
                        onClick={() => setReplyVisibility("INTERNAL_ADMIN_NOTE")}
                        className={cn(
                          "inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold transition",
                          replyVisibility === "INTERNAL_ADMIN_NOTE"
                            ? "bg-amber-700 text-white shadow-subtle"
                            : "text-slate-blue-700 hover:text-p25-neutral-900"
                        )}
                      >
                        <Lock className="h-3 w-3" aria-hidden="true" />
                        <span>Internal Admin Note</span>
                      </button>
                    </div>
                  </div>

                  <div
                    className={cn(
                      "rounded-lg border px-3 py-2 text-[11px] font-medium",
                      replyVisibility === "INTERNAL_ADMIN_NOTE"
                        ? "border-amber-300 bg-amber-50 text-amber-950"
                        : "border-slate-blue-200 bg-slate-blue-50/70 text-slate-blue-900"
                    )}
                  >
                    {replyVisibility === "INTERNAL_ADMIN_NOTE"
                      ? "Private staff note: visible strictly to authorized Property25 support & moderation admins, never shown to the customer."
                      : "Customer-visible reply: appended to the customer's support thread and updates open tickets to Waiting on Customer."}
                  </div>

                  <textarea
                    id="admin-reply-textarea"
                    rows={3}
                    required
                    minLength={3}
                    value={replyMessage}
                    onChange={(e) => setReplyMessage(e.target.value)}
                    placeholder={
                      replyVisibility === "INTERNAL_ADMIN_NOTE"
                        ? "Record an internal investigation note visible only to support staff..."
                        : "Write a clear, helpful response to the customer..."
                    }
                    className={cn(
                      "w-full rounded-xl border p-3 text-sm text-p25-neutral-900 focus:outline-none",
                      replyVisibility === "INTERNAL_ADMIN_NOTE"
                        ? "border-amber-300 bg-amber-50/30 focus:border-amber-600"
                        : "border-p25-neutral-200 bg-surface focus:border-burgundy-700"
                    )}
                  />

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] text-slate-blue-600">
                      All support replies and status changes are audit-logged.
                    </span>
                    <Button
                      type="submit"
                      size="sm"
                      disabled={busy || replyMessage.trim().length < 3}
                      className={cn(
                        "gap-1.5 text-xs font-semibold text-white",
                        replyVisibility === "INTERNAL_ADMIN_NOTE"
                          ? "bg-amber-700 hover:bg-amber-800"
                          : "bg-burgundy-700 hover:bg-burgundy-800"
                      )}
                    >
                      {replyVisibility === "INTERNAL_ADMIN_NOTE" ? (
                        <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : (
                        <Send className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      <span>
                        {busy
                          ? "Saving..."
                          : replyVisibility === "INTERNAL_ADMIN_NOTE"
                            ? "Save Internal Note"
                            : "Send Customer Reply"}
                      </span>
                    </Button>
                  </div>
                </form>
              </div>
            </section>

            {/* PANE 3: Customer Context & Workflow Controls */}
            <aside
              aria-label="Customer and ticket details"
              className="space-y-4 xl:col-span-3"
            >
              {/* Workflow Status & Priority */}
              <div className="rounded-2xl border border-p25-neutral-200 bg-surface p-4 shadow-subtle">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-blue-700">
                  Workflow &amp; Triage
                </h3>

                <div className="mt-3 space-y-3">
                  <div className="space-y-1">
                    <label
                      htmlFor="inspector-ticket-status"
                      className="block text-[11px] font-semibold text-p25-neutral-900"
                    >
                      Ticket Status
                    </label>
                    <select
                      id="inspector-ticket-status"
                      aria-label="Ticket Status"
                      value={selectedTicket.status}
                      disabled={busy}
                      onChange={(e) =>
                        void handleStatusOrPriorityChange({
                          status: e.target.value as SupportTicketStatusValue,
                        })
                      }
                      className="h-9 w-full rounded-xl border border-p25-neutral-200 bg-surface px-3 text-xs font-semibold text-p25-neutral-900"
                    >
                      <option value="OPEN">OPEN</option>
                      <option value="IN_PROGRESS">IN PROGRESS</option>
                      <option value="WAITING_FOR_CUSTOMER">WAITING FOR CUSTOMER</option>
                      <option value="RESOLVED">RESOLVED</option>
                      <option value="CLOSED">CLOSED</option>
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label
                      htmlFor="inspector-ticket-priority"
                      className="block text-[11px] font-semibold text-p25-neutral-900"
                    >
                      Priority Level
                    </label>
                    <select
                      id="inspector-ticket-priority"
                      aria-label="Ticket Priority"
                      value={selectedTicket.priority}
                      disabled={busy}
                      onChange={(e) =>
                        void handleStatusOrPriorityChange({
                          priority: e.target.value as SupportTicketPriorityValue,
                        })
                      }
                      className="h-9 w-full rounded-xl border border-p25-neutral-200 bg-surface px-3 text-xs font-semibold text-p25-neutral-900"
                    >
                      <option value="LOW">LOW</option>
                      <option value="MEDIUM">MEDIUM</option>
                      <option value="HIGH">HIGH</option>
                      <option value="URGENT">URGENT</option>
                    </select>
                  </div>

                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {selectedTicket.status !== "IN_PROGRESS" ? (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={busy}
                        className="h-7 flex-1 text-[11px]"
                        onClick={() =>
                          void handleStatusOrPriorityChange({ status: "IN_PROGRESS" })
                        }
                      >
                        Start Triage
                      </Button>
                    ) : null}
                    {selectedTicket.status !== "RESOLVED" ? (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={busy}
                        className="h-7 flex-1 border-emerald-200 bg-emerald-50/70 text-[11px] text-emerald-900 hover:bg-emerald-100"
                        onClick={() =>
                          void handleStatusOrPriorityChange({ status: "RESOLVED" })
                        }
                      >
                        Mark Resolved
                      </Button>
                    ) : (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={busy}
                        className="h-7 flex-1 text-[11px]"
                        onClick={() =>
                          void handleStatusOrPriorityChange({ status: "OPEN" })
                        }
                      >
                        Reopen Ticket
                      </Button>
                    )}
                  </div>
                </div>
              </div>

              {/* Requester Identity */}
              <div className="rounded-2xl border border-p25-neutral-200 bg-surface p-4 shadow-subtle">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-blue-700">
                  Requester Details
                </h3>
                <dl className="mt-3 space-y-2.5 text-xs">
                  <div>
                    <dt className="text-[10px] font-semibold uppercase tracking-wide text-slate-blue-600">
                      Customer Name
                    </dt>
                    <dd className="mt-0.5 font-semibold text-p25-neutral-900">
                      {selectedTicket.name}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[10px] font-semibold uppercase tracking-wide text-slate-blue-600">
                      Email
                    </dt>
                    <dd className="mt-0.5 flex items-center gap-1.5 break-all text-slate-blue-800">
                      <Mail className="h-3.5 w-3.5 shrink-0 text-slate-blue-600" aria-hidden="true" />
                      <span>{selectedTicket.email}</span>
                    </dd>
                  </div>
                  {selectedTicket.phone ? (
                    <div>
                      <dt className="text-[10px] font-semibold uppercase tracking-wide text-slate-blue-600">
                        Phone
                      </dt>
                      <dd className="mt-0.5 flex items-center gap-1.5 text-slate-blue-800">
                        <Phone className="h-3.5 w-3.5 shrink-0 text-slate-blue-600" aria-hidden="true" />
                        <span>{selectedTicket.phone}</span>
                      </dd>
                    </div>
                  ) : null}
                  <div>
                    <dt className="text-[10px] font-semibold uppercase tracking-wide text-slate-blue-600">
                      Assigned Owner
                    </dt>
                    <dd className="mt-0.5 flex items-center gap-1.5 font-medium text-p25-neutral-900">
                      <ShieldCheck className="h-3.5 w-3.5 text-burgundy-700" aria-hidden="true" />
                      <span>{selectedTicket.assignedAdminName ?? "Unassigned Queue"}</span>
                    </dd>
                  </div>
                </dl>
              </div>

              {/* Reported Property Context (when applicable) */}
              {selectedTicket.reportedPropertyRef ? (
                <div className="rounded-2xl border border-rose-200 bg-rose-50/70 p-4">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-rose-900">
                    <Building2 className="h-4 w-4 text-rose-700" aria-hidden="true" />
                    <span>Reported Listing Reference</span>
                  </div>
                  <p className="mt-1.5 break-all font-mono text-xs font-semibold text-rose-950">
                    {selectedTicket.reportedPropertyRef}
                  </p>
                  <Button
                    asChild
                    variant="outline"
                    size="sm"
                    className="mt-3 h-8 w-full border-rose-200 bg-surface text-xs text-rose-900 hover:bg-rose-50"
                  >
                    <Link href="/admin/properties">Review in Property Queue</Link>
                  </Button>
                </div>
              ) : null}

              {/* Ticket Audit Timestamps */}
              <div className="rounded-2xl border border-p25-neutral-200 bg-ivory-50/60 p-4 text-[11px] text-slate-blue-700">
                <div className="flex flex-col gap-0.5 py-1">
                  <span className="text-[10px] font-semibold uppercase tracking-wide text-slate-blue-600">
                    Opened
                  </span>
                  <span className="whitespace-nowrap font-mono font-semibold text-p25-neutral-900">
                    {formatPlatformIstDateTime(selectedTicket.createdAt)}
                  </span>
                </div>
                <div className="flex flex-col gap-0.5 border-t border-p25-neutral-200 py-1.5">
                  <span className="text-[10px] font-semibold uppercase tracking-wide text-slate-blue-600">
                    Last Updated
                  </span>
                  <span className="whitespace-nowrap font-mono font-semibold text-p25-neutral-900">
                    {formatPlatformIstDateTime(selectedTicket.updatedAt)}
                  </span>
                </div>
                {selectedTicket.resolvedAt ? (
                  <div className="flex flex-col gap-0.5 border-t border-p25-neutral-200 py-1.5">
                    <span className="text-[10px] font-semibold uppercase tracking-wide text-slate-blue-600">
                      Resolved
                    </span>
                    <span className="whitespace-nowrap font-mono font-semibold text-emerald-800">
                      {formatPlatformIstDateTime(selectedTicket.resolvedAt)}
                    </span>
                  </div>
                ) : null}
              </div>
            </aside>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-p25-neutral-200 bg-surface p-12 text-center shadow-subtle xl:col-span-8">
            <LifeBuoy className="h-9 w-9 text-slate-blue-500" aria-hidden="true" />
            <h3 className="mt-3 font-display text-base font-bold text-p25-neutral-900">
              Select a Ticket to Inspect
            </h3>
            <p className="mt-1 max-w-md text-xs text-slate-blue-700">
              Choose any customer inquiry or listing report from the left queue to review its full conversation history and reply securely.
            </p>
          </div>
        )}
      </div>

      <LockedPlatformOpsCapabilitiesCard domain="support" />
    </div>
  );
}
