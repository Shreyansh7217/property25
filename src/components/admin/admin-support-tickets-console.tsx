"use client";

import { useCallback, useEffect, useState } from "react";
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

export function AdminSupportTicketsConsole({
  initialTickets = [],
}: {
  initialTickets?: AdminSupportTicketRow[];
}) {
  const [tickets, setTickets] = useState<AdminSupportTicketRow[]>(initialTickets);
  const [selectedId, setSelectedId] = useState<string>(initialTickets[0]?.id ?? "");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [categoryFilter, setCategoryFilter] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState<string>("");

  const [replyMessage, setReplyMessage] = useState<string>("");
  const [replyVisibility, setReplyVisibility] =
    useState<SupportReplyVisibilityValue>("PUBLIC_THREAD");
  const [busy, setBusy] = useState<boolean>(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadTickets = useCallback(async () => {
    try {
      const params = new URLSearchParams();
      if (statusFilter !== "ALL") params.set("status", statusFilter);
      if (categoryFilter !== "ALL") params.set("category", categoryFilter);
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
    }
  }, [statusFilter, categoryFilter, searchQuery, selectedId]);

  useEffect(() => {
    if (initialTickets.length === 0) {
      void loadTickets();
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const selectedTicket = tickets.find((t) => t.id === selectedId) ?? tickets[0] ?? null;

  async function handleStatusOrPriorityChange(patch: {
    status?: SupportTicketStatusValue;
    priority?: SupportTicketPriorityValue;
  }) {
    if (!selectedTicket) return;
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

      setTickets((prev) =>
        prev.map((t) => (t.id === selectedTicket.id ? { ...t, ...patch } : t))
      );
      setNotice(`Updated ticket ${selectedTicket.reference}.`);
    } finally {
      setBusy(false);
    }
  }

  async function handleAddReply(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedTicket || !replyMessage.trim()) return;
    setBusy(true);
    setError(null);
    setNotice(null);

    try {
      const res = await fetch("/api/admin/support/tickets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ticketId: selectedTicket.id,
          message: replyMessage,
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
                replies: [...t.replies, added],
              }
            : t
        )
      );
      setReplyMessage("");
      setNotice(
        replyVisibility === "INTERNAL_ADMIN_NOTE"
          ? "Saved internal admin note (hidden from customer)."
          : "Sent public support reply to customer thread."
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-brand-primary">
            Support & Trust Operations
          </span>
          <h2 className="font-heading text-2xl font-bold text-slate-900">
            Support Tickets & Listing Reports Queue ({tickets.length})
          </h2>
          <p className="text-xs text-slate-600">
            Review customer inquiries, listing reports, and privacy grievances. Internal notes remain strictly isolated from customer views.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search reference, email, subject..."
            className="rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-900"
          />
          <select
            aria-label="Filter by Status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800"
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
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800"
          >
            <option value="ALL">All Categories</option>
            <option value="GENERAL_ENQUIRY">General Enquiry</option>
            <option value="PROPERTY_LISTING_HELP">Property Listing Help</option>
            <option value="ACCOUNT_SUPPORT">Account Support</option>
            <option value="BROKER_AGENCY_SUPPORT">Broker / Agency</option>
            <option value="BUILDER_SUPPORT">Builder Support</option>
            <option value="TECHNICAL_SUPPORT">Technical</option>
            <option value="REPORT_LISTING">Report Listing</option>
            <option value="BUSINESS_PARTNERSHIP">Business Partnership</option>
          </select>
          <button
            type="button"
            onClick={() => void loadTickets()}
            className="rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-bold text-white"
          >
            Apply Filters
          </button>
        </div>
      </div>

      {notice ? (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-900">
          {notice}
        </div>
      ) : null}
      {error ? (
        <div
          role="alert"
          className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-800"
        >
          {error}
        </div>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Ticket Queue Sidebar */}
        <div className="space-y-2.5 lg:col-span-5">
          {tickets.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-xs text-slate-500">
              No support tickets matched the current filters.
            </div>
          ) : (
            tickets.map((t) => {
              const isSelected = selectedTicket?.id === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setSelectedId(t.id)}
                  className={`w-full rounded-2xl border p-4 text-left transition ${
                    isSelected
                      ? "border-brand-primary bg-blue-50/40 shadow-sm"
                      : "border-slate-200 bg-white hover:border-slate-300"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-bold text-brand-primary">
                      {t.reference}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`rounded px-2 py-0.5 text-[10px] font-bold uppercase ${
                          t.priority === "HIGH" || t.priority === "URGENT"
                            ? "bg-rose-100 text-rose-800"
                            : "bg-slate-100 text-slate-700"
                        }`}
                      >
                        {t.priority}
                      </span>
                      <span className="rounded-full bg-blue-100 px-2 py-0.5 text-[10px] font-bold uppercase text-blue-900">
                        {t.status.replaceAll("_", " ")}
                      </span>
                    </div>
                  </div>
                  <h2 className="mt-1.5 font-heading text-sm font-bold text-slate-900">
                    {t.subject}
                  </h2>
                  <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-500">
                    <span>
                      {t.name} ({t.email})
                    </span>
                    <span>{t.category.replaceAll("_", " ")}</span>
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Active Ticket Inspector */}
        {selectedTicket ? (
          <div className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-7">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <span className="font-mono text-xs font-bold text-brand-primary">
                  {selectedTicket.reference}
                </span>
                <h2 className="mt-1 font-heading text-xl font-bold text-slate-900">
                  {selectedTicket.subject}
                </h2>
                <p className="mt-1 text-xs text-slate-600">
                  From: <strong>{selectedTicket.name}</strong> ({selectedTicket.email}
                  {selectedTicket.phone ? ` • ${selectedTicket.phone}` : ""})
                </p>
                {selectedTicket.reportedPropertyRef ? (
                  <p className="mt-1 text-xs font-semibold text-rose-700">
                    Reported Listing Reference: {selectedTicket.reportedPropertyRef}
                  </p>
                ) : null}
              </div>

              <div className="flex flex-wrap gap-2">
                <select
                  aria-label="Ticket Status"
                  value={selectedTicket.status}
                  disabled={busy}
                  onChange={(e) =>
                    void handleStatusOrPriorityChange({
                      status: e.target.value as SupportTicketStatusValue,
                    })
                  }
                  className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-800"
                >
                  <option value="OPEN">OPEN</option>
                  <option value="IN_PROGRESS">IN PROGRESS</option>
                  <option value="WAITING_FOR_CUSTOMER">WAITING FOR CUSTOMER</option>
                  <option value="RESOLVED">RESOLVED</option>
                  <option value="CLOSED">CLOSED</option>
                </select>

                <select
                  aria-label="Ticket Priority"
                  value={selectedTicket.priority}
                  disabled={busy}
                  onChange={(e) =>
                    void handleStatusOrPriorityChange({
                      priority: e.target.value as SupportTicketPriorityValue,
                    })
                  }
                  className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-800"
                >
                  <option value="LOW">LOW</option>
                  <option value="MEDIUM">MEDIUM</option>
                  <option value="HIGH">HIGH</option>
                  <option value="URGENT">URGENT</option>
                </select>
              </div>
            </div>

            {/* Customer Initial Message */}
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <p className="text-xs font-bold text-slate-700">Customer Description</p>
              <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-slate-800">
                {selectedTicket.message}
              </p>
            </div>

            {/* Thread History (Public + Internal Notes) */}
            <div className="space-y-3">
              <h3 className="font-heading text-xs font-bold uppercase tracking-wider text-slate-500">
                Ticket Thread & Internal Notes ({selectedTicket.replies.length})
              </h3>
              {selectedTicket.replies.map((reply) => (
                <div
                  key={reply.id}
                  className={`rounded-2xl border p-4 ${
                    reply.visibility === "INTERNAL_ADMIN_NOTE"
                      ? "border-amber-300 bg-amber-50/80"
                      : "border-slate-200 bg-white"
                  }`}
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-900">
                      {reply.authorName}{" "}
                      <span
                        className={`ml-1.5 rounded px-2 py-0.5 text-[10px] font-bold uppercase ${
                          reply.visibility === "INTERNAL_ADMIN_NOTE"
                            ? "bg-amber-200 text-amber-950"
                            : "bg-blue-100 text-blue-900"
                        }`}
                      >
                        {reply.visibility === "INTERNAL_ADMIN_NOTE"
                          ? "Internal Note (Admin Only)"
                          : reply.authorRoleLabel}
                      </span>
                    </span>
                    <span className="text-slate-500">{reply.createdAt.slice(0, 10)}</span>
                  </div>
                  <p className="mt-2 whitespace-pre-line text-sm text-slate-800">
                    {reply.message}
                  </p>
                </div>
              ))}
            </div>

            {/* Admin Reply / Internal Note Form */}
            <form onSubmit={handleAddReply} className="space-y-3 border-t border-slate-100 pt-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label
                  htmlFor="admin-reply-textarea"
                  className="text-xs font-bold text-slate-800"
                >
                  Add Response or Internal Moderation Note
                </label>
                <div className="flex items-center gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => setReplyVisibility("PUBLIC_THREAD")}
                    className={`rounded-lg px-3 py-1 font-bold ${
                      replyVisibility === "PUBLIC_THREAD"
                        ? "bg-brand-primary text-white"
                        : "bg-slate-100 text-slate-700"
                    }`}
                  >
                    Public Customer Reply
                  </button>
                  <button
                    type="button"
                    onClick={() => setReplyVisibility("INTERNAL_ADMIN_NOTE")}
                    className={`rounded-lg px-3 py-1 font-bold ${
                      replyVisibility === "INTERNAL_ADMIN_NOTE"
                        ? "bg-amber-600 text-white"
                        : "bg-slate-100 text-slate-700"
                    }`}
                  >
                    Internal Admin Note
                  </button>
                </div>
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
                    ? "Write an internal note visible only to support & moderation staff..."
                    : "Write a customer-facing response..."
                }
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900"
              />
              <button
                type="submit"
                disabled={busy}
                className="rounded-xl bg-brand-primary px-5 py-2 text-xs font-bold text-white hover:bg-brand-primary-hover disabled:opacity-50"
              >
                {replyVisibility === "INTERNAL_ADMIN_NOTE"
                  ? "Save Internal Note"
                  : "Send Customer Reply"}
              </button>
            </form>
          </div>
        ) : null}
      </div>
    </div>
  );
}
