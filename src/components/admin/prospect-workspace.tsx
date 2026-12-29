"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Building2,
  CheckCircle2,
  Download,
  Eye,
  Search,
  ShieldCheck,
  Sparkles,
  UserCheck,
  UsersRound,
} from "lucide-react";
import {
  AdminFamilyStatusBadge,
  AdminMetricCard,
  AdminPanel,
} from "@/components/admin/admin-enterprise-primitives";
import {
  AdminCrmSubnav,
  LeadIdentityCell,
} from "@/components/admin/crm-management-primitives";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export type ProspectLead = {
  _id: string;
  name?: string;
  phone?: string;
  email?: string;
  status: string;
  accountType?: string;
  lastLogin?: string;
  registrationDate?: string;
  preferredCity?: string;
  launchWaitlistConsent?: boolean;
  launchWaitlistConsentAt?: string;
  launchWaitlistConsentText?: string;
  assignedToUserId?: string;
  provider?: string;
  viewedPropertyIds: string[];
  notes: string[];
};

export function ProspectWorkspace({
  initial,
  canManage = false,
  showSubnav = true,
}: {
  initial: { items: ProspectLead[]; total: number; page: number };
  canManage?: boolean;
  showSubnav?: boolean;
}) {
  const [data, setData] = useState(initial);
  const [detail, setDetail] = useState<{
    lead: ProspectLead;
    activity: {
      _id: string;
      event: string;
      propertyId?: string;
      createdAt: string;
    }[];
    enquiries: { id: string; propertyId: string; status: string }[];
    assignees: { id: string; fullName: string }[];
  } | null>(null);
  const [error, setError] = useState("");
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [filters, setFilters] = useState({
    propertyId: "",
    city: "",
    purpose: "",
    since: "",
    until: "",
  });

  async function request<T>(url: string, options?: RequestInit): Promise<T> {
    const res = await fetch(url, { cache: "no-store", ...options });
    const body = await res.json();
    if (!res.ok)
      throw new Error(body.message ?? "Could not complete this request.");
    return body;
  }

  async function load(page = 1) {
    setBusy(true);
    setError("");
    try {
      const query = new URLSearchParams({
        ...filters,
        q,
        status,
        page: String(page),
      });
      setData(await request(`/api/admin/prospects?${query}`));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function open(id: string) {
    setBusy(true);
    setError("");
    try {
      setDetail(await request(`/api/admin/prospects/${id}`));
      setNote("");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function update(value: unknown) {
    if (!detail || busy) return;
    setBusy(true);
    setError("");
    setMessage("");
    try {
      await request(`/api/admin/prospects/${detail.lead._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(value),
      });
      setDetail(await request(`/api/admin/prospects/${detail.lead._id}`));
      const query = new URLSearchParams({
        ...filters,
        q,
        status,
        page: String(data.page),
      });
      setData(await request(`/api/admin/prospects?${query}`));
      setNote("");
      setMessage("Lead updated.");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  function exportPage() {
    const cell = (value: unknown) =>
      `"${String(value ?? "")
        .replace(/^[=+@-]/, "'$&")
        .replaceAll('"', '""')}"`;
    const csv = [
      ["Name", "Email", "Phone", "Status", "Account", "Launch contact consent"],
      ...data.items.map((l) => [
        l.name,
        l.email,
        l.phone,
        l.status,
        l.accountType,
        l.launchWaitlistConsent ? "Yes" : "No",
      ]),
    ]
      .map((r) => r.map(cell).join(","))
      .join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "property25-potential-leads.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  const waitlistCount = data.items.filter((i) => i.accountType === "WAITLIST").length;
  const activeInterestCount = data.items.filter((i) => i.viewedPropertyIds.length > 0).length;
  const qualifiedOnPage = data.items.filter(
    (i) => i.status === "QUALIFIED" || i.status === "CONVERTED"
  ).length;

  return (
    <div className="space-y-5" aria-busy={busy}>
      {showSubnav ? <AdminCrmSubnav active="captured" /> : null}

      <section
        aria-label="Potential user leads summary"
        className="grid grid-cols-2 gap-3.5 lg:grid-cols-4"
      >
        <AdminMetricCard
          label="Total Potential Leads"
          value={data.total.toLocaleString("en-IN")}
          supportingText="Registered users & waitlist"
          icon={<UsersRound className="h-4 w-4" aria-hidden="true" />}
          tone="brand"
        />
        <AdminMetricCard
          label="Launch Waitlist (Page)"
          value={waitlistCount.toLocaleString("en-IN")}
          supportingText="With explicit waitlist consent"
          icon={<Sparkles className="h-4 w-4" aria-hidden="true" />}
          tone="slate"
        />
        <AdminMetricCard
          label="Active Property Views"
          value={activeInterestCount.toLocaleString("en-IN")}
          supportingText="Viewed at least 1 listing"
          icon={<Eye className="h-4 w-4" aria-hidden="true" />}
          tone="slate"
        />
        <AdminMetricCard
          label="Qualified / Converted"
          value={qualifiedOnPage.toLocaleString("en-IN")}
          supportingText="Explicit staff qualification"
          icon={<CheckCircle2 className="h-4 w-4" aria-hidden="true" />}
          tone="success"
        />
      </section>

      <AdminPanel
        title="Potential User Leads Directory"
        description="Registered users and sign-ups, with the properties they looked at. Staff decide who becomes a lead."
        icon={<UsersRound className="h-4 w-4" aria-hidden="true" />}
        noPadding
        action={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={exportPage}
              className="gap-1.5 text-xs"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Export Current Page</span>
            </Button>
          </div>
        }
      >
        <form
          className="grid grid-cols-1 gap-2.5 border-b border-p25-neutral-200 bg-ivory-50/50 p-4 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-6"
          onSubmit={(e) => {
            e.preventDefault();
            void load();
          }}
        >
          <div className="relative sm:col-span-2">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-blue-600"
              aria-hidden="true"
            />
            <input
              aria-label="Search leads"
              placeholder="Name, email or phone"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              className="h-9 w-full rounded-lg border border-p25-neutral-200 bg-surface pl-8 pr-3 text-xs text-p25-neutral-900 focus:border-burgundy-700 focus:outline-none"
            />
          </div>

          <select
            aria-label="Lead status"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="h-9 rounded-lg border border-p25-neutral-200 bg-surface px-2.5 text-xs font-medium text-p25-neutral-900 focus:border-burgundy-700 focus:outline-none"
          >
            <option value="">All statuses</option>
            {["NEW", "CONTACTED", "QUALIFIED", "CONVERTED", "INACTIVE"].map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <select
            aria-label="Searched purpose"
            value={filters.purpose}
            onChange={(e) => setFilters({ ...filters, purpose: e.target.value })}
            className="h-9 rounded-lg border border-p25-neutral-200 bg-surface px-2.5 text-xs font-medium text-p25-neutral-900 focus:border-burgundy-700 focus:outline-none"
          >
            <option value="">All purposes</option>
            <option value="BUY">Sale</option>
            <option value="RENT">Rent</option>
            <option value="LEASE">Lease</option>
          </select>

          <input
            aria-label="Searched city"
            placeholder="Searched city"
            value={filters.city}
            onChange={(e) => setFilters({ ...filters, city: e.target.value })}
            className="h-9 rounded-lg border border-p25-neutral-200 bg-surface px-2.5 text-xs text-p25-neutral-900 focus:border-burgundy-700 focus:outline-none"
          />

          <Button
            type="submit"
            size="sm"
            disabled={busy}
            className="h-9 bg-burgundy-700 text-xs font-semibold text-white hover:bg-burgundy-800"
          >
            {busy ? "Loading…" : "Apply Filters"}
          </Button>

          <input
            aria-label="Viewed property ID"
            placeholder="Viewed property ID"
            value={filters.propertyId}
            onChange={(e) => setFilters({ ...filters, propertyId: e.target.value })}
            className="h-9 rounded-lg border border-p25-neutral-200 bg-surface px-2.5 text-xs text-p25-neutral-900 focus:border-burgundy-700 focus:outline-none sm:col-span-2"
          />
          <label className="flex items-center gap-2 text-[11px] font-medium text-slate-blue-700 sm:col-span-2">
            <span className="shrink-0">From</span>
            <input
              type="date"
              aria-label="Registered from"
              className="h-9 w-full rounded-lg border border-p25-neutral-200 bg-surface px-2 text-xs text-p25-neutral-900"
              value={filters.since}
              onChange={(e) => setFilters({ ...filters, since: e.target.value })}
            />
          </label>
          <label className="flex items-center gap-2 text-[11px] font-medium text-slate-blue-700 sm:col-span-2">
            <span className="shrink-0">Through</span>
            <input
              type="date"
              aria-label="Registered through"
              className="h-9 w-full rounded-lg border border-p25-neutral-200 bg-surface px-2 text-xs text-p25-neutral-900"
              value={filters.until}
              onChange={(e) => setFilters({ ...filters, until: e.target.value })}
            />
          </label>
        </form>

        {error ? (
          <p
            role="alert"
            className="border-b border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-medium text-rose-900"
          >
            {error}
          </p>
        ) : null}
        {message ? (
          <p
            role="status"
            className="border-b border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-900"
          >
            {message}
          </p>
        ) : null}

        <div className="overflow-x-auto">
          <table role="table" className="p25-card-table w-full min-w-[780px] border-collapse text-left text-xs">
            <thead className="border-b border-p25-neutral-200 bg-ivory-50 text-[10.5px] uppercase tracking-wider text-slate-blue-700">
              <tr>
                <th className="px-4 py-3 font-semibold">Lead Identity</th>
                <th className="px-4 py-3 font-semibold">Account Type</th>
                <th className="px-4 py-3 font-semibold">Qualification Status</th>
                <th className="px-4 py-3 font-semibold">Property Interest</th>
                <th className="px-4 py-3 text-right font-semibold">Inspect</th>
              </tr>
            </thead>
            <tbody role="rowgroup" className="divide-y divide-p25-neutral-200">
              {data.items.length === 0 ? (
                <tr role="row">
                  <td role="cell" colSpan={5} className="px-4 py-10 text-center text-xs text-slate-blue-700">
                    No potential user leads match the current search filters.
                  </td>
                </tr>
              ) : (
                data.items.map((l) => (
                  <tr role="row" key={l._id} className="transition-colors hover:bg-ivory-50/60">
                    <td role="cell" className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => void open(l._id)}
                        className="text-left focus-visible:outline-none"
                      >
                        <LeadIdentityCell
                          buyerName={l.name || "Unnamed User"}
                          contactSubtitle={l.phone ?? "No phone recorded"}
                          secondaryContact={l.email ?? "No email"}
                        />
                      </button>
                    </td>
                    <td role="cell" data-label="Account Type" className="px-4 py-3">
                      <Badge variant="outline" className="text-[10.5px]">
                        {l.accountType === "WAITLIST" ? "Launch waitlist" : l.accountType || "USER"}
                      </Badge>
                    </td>
                    <td role="cell" data-label="Qualification Status" className="px-4 py-3">
                      <AdminFamilyStatusBadge status={l.status} family="lead" />
                    </td>
                    <td role="cell" data-label="Property Interest" className="px-4 py-3 font-medium text-p25-neutral-900">
                      {l.viewedPropertyIds.length}{" "}
                      {l.viewedPropertyIds.length === 1 ? "property" : "properties"}
                    </td>
                    <td role="cell" className="px-4 py-3 text-right">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => void open(l._id)}
                        className="h-7 px-2.5 text-[11px]"
                      >
                        Inspect Record
                      </Button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-p25-neutral-200 bg-ivory-50/40 px-4 py-3 text-xs">
          <span className="text-slate-blue-700">
            {data.total.toLocaleString("en-IN")} potential leads · Page {data.page}
          </span>
          <div className="flex gap-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={busy || data.page <= 1}
              onClick={() => void load(data.page - 1)}
            >
              Previous
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={busy || data.page * 25 >= data.total}
              onClick={() => void load(data.page + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      </AdminPanel>

      {detail ? (
        <AdminPanel
          title={detail.lead.name || "Lead Record"}
          description={`Provider: ${detail.lead.provider ?? "Not recorded"} · Registered: ${
            detail.lead.registrationDate
              ? new Date(detail.lead.registrationDate).toLocaleString("en-IN", {
                  timeZone: "Asia/Kolkata",
                })
              : "Not recorded"
          }`}
          icon={<UserCheck className="h-4 w-4" aria-hidden="true" />}
          action={
            <Button type="button" size="sm" variant="outline" onClick={() => setDetail(null)}>
              Close
            </Button>
          }
        >
          <div className="space-y-4 text-xs">
            <p className="text-slate-blue-700">
              Last login:{" "}
              <strong className="text-p25-neutral-900">
                {detail.lead.lastLogin
                  ? new Date(detail.lead.lastLogin).toLocaleString("en-IN", {
                      timeZone: "Asia/Kolkata",
                    })
                  : "Not recorded"}
              </strong>
            </p>

            {detail.lead.accountType === "WAITLIST" ? (
              <div className="space-y-1.5 rounded-xl border border-p25-neutral-200 bg-ivory-50/70 p-3.5">
                <div className="flex items-center gap-1.5 font-bold text-burgundy-700">
                  <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Launch Waitlist Consent Audit</span>
                </div>
                <p>
                  <strong>Preferred city:</strong> {detail.lead.preferredCity || "Not provided"}
                </p>
                <p>
                  <strong>Launch contact consent:</strong>{" "}
                  {detail.lead.launchWaitlistConsent ? "Given" : "Not recorded"}
                </p>
                <p>
                  <strong>Consent recorded:</strong>{" "}
                  {detail.lead.launchWaitlistConsentAt
                    ? new Date(detail.lead.launchWaitlistConsentAt).toLocaleString("en-IN", {
                        timeZone: "Asia/Kolkata",
                      })
                    : "Not recorded"}
                </p>
                {detail.lead.launchWaitlistConsentText ? (
                  <p className="pt-1 text-[11px] leading-relaxed text-slate-blue-700">
                    {detail.lead.launchWaitlistConsentText}
                  </p>
                ) : null}
              </div>
            ) : null}

            {canManage ? (
              <div className="grid grid-cols-1 gap-3 rounded-xl border border-p25-neutral-200 bg-surface p-4 sm:grid-cols-2">
                <label className="space-y-1 font-semibold text-p25-neutral-900">
                  <span>Qualification</span>
                  <select
                    className="h-9 w-full rounded-lg border border-p25-neutral-200 bg-surface px-2.5 text-xs font-medium"
                    value={detail.lead.status}
                    onChange={(e) => void update({ status: e.target.value })}
                  >
                    {["NEW", "CONTACTED", "QUALIFIED", "CONVERTED", "INACTIVE"].map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="space-y-1 font-semibold text-p25-neutral-900">
                  <span>Assigned internal staff</span>
                  <select
                    value={detail.lead.assignedToUserId ?? ""}
                    disabled={busy}
                    onChange={(e) =>
                      void update({ assignedToUserId: e.target.value || null })
                    }
                    className="h-9 w-full rounded-lg border border-p25-neutral-200 bg-surface px-2.5 text-xs font-medium"
                  >
                    <option value="">Unassigned</option>
                    {detail.assignees.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.fullName}
                      </option>
                    ))}
                  </select>
                </label>
                <div className="space-y-2 sm:col-span-2">
                  <textarea
                    maxLength={2000}
                    rows={2}
                    aria-label="Internal follow-up note"
                    placeholder="Internal follow-up note"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    className="block w-full rounded-lg border border-p25-neutral-200 bg-surface p-2.5 text-xs text-p25-neutral-900 focus:border-burgundy-700 focus:outline-none"
                  />
                  <Button
                    type="button"
                    size="sm"
                    disabled={busy || !note.trim()}
                    onClick={() => void update({ note })}
                    className="bg-burgundy-700 text-xs text-white hover:bg-burgundy-800"
                  >
                    Add internal note
                  </Button>
                </div>
              </div>
            ) : null}

            {detail.lead.notes.length > 0 ? (
              <div className="space-y-1.5">
                <h3 className="font-bold text-p25-neutral-900">Internal Notes</h3>
                {detail.lead.notes.map((n, i) => (
                  <p
                    key={i}
                    className="rounded-lg border border-p25-neutral-200 bg-ivory-50/70 px-3 py-2 text-p25-neutral-900"
                  >
                    {n}
                  </p>
                ))}
              </div>
            ) : null}

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="space-y-2 rounded-xl border border-p25-neutral-200 bg-surface p-3.5">
                <h3 className="flex items-center gap-1.5 font-bold text-p25-neutral-900">
                  <Building2 className="h-3.5 w-3.5 text-burgundy-700" aria-hidden="true" />
                  <span>Properties Viewed ({detail.lead.viewedPropertyIds.length})</span>
                </h3>
                <div className="flex flex-wrap gap-2">
                  {detail.lead.viewedPropertyIds.length === 0 ? (
                    <span className="text-slate-blue-700">None recorded</span>
                  ) : (
                    detail.lead.viewedPropertyIds.map((id) => (
                      <Link
                        key={id}
                        className="rounded-md border border-p25-neutral-200 bg-ivory-50 px-2 py-0.5 font-mono text-[11px] text-burgundy-700 hover:underline"
                        href={`/admin/properties/${encodeURIComponent(id)}`}
                      >
                        {id}
                      </Link>
                    ))
                  )}
                </div>
              </div>

              <div className="space-y-2 rounded-xl border border-p25-neutral-200 bg-surface p-3.5">
                <h3 className="font-bold text-p25-neutral-900">
                  Property Activity &amp; Enquiries
                </h3>
                {detail.activity.length === 0 && detail.enquiries.length === 0 ? (
                  <p className="text-slate-blue-700">No logged activity or enquiries yet.</p>
                ) : (
                  <div className="space-y-1.5 text-[11px]">
                    {detail.activity.map((a) => (
                      <p key={a._id} className="text-slate-blue-700">
                        <strong className="text-p25-neutral-900">{a.event}</strong> ·{" "}
                        {new Date(a.createdAt).toLocaleString("en-IN")}
                        {a.propertyId ? (
                          <Link
                            className="ml-2 font-semibold text-burgundy-700 hover:underline"
                            href={`/admin/properties/${a.propertyId}`}
                          >
                            Open property
                          </Link>
                        ) : null}
                      </p>
                    ))}
                    {detail.enquiries.map((e) => (
                      <p key={e.id} className="text-slate-blue-700">
                        Enquiry: <strong className="text-p25-neutral-900">{e.status}</strong> ·{" "}
                        {e.propertyId}
                      </p>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </AdminPanel>
      ) : null}
    </div>
  );
}
