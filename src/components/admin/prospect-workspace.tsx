"use client";
import { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
type Lead = {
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
}: {
  initial: { items: Lead[]; total: number; page: number };
  canManage?: boolean;
}) {
  const [data, setData] = useState(initial);
  const [detail, setDetail] = useState<{
    lead: Lead;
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
  return (
    <div className="space-y-5" aria-busy={busy}>
      <div className="flex flex-wrap justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Potential user leads</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Registered users, property interest and launch registrations.
            Qualification is an explicit staff decision.
          </p>
        </div>
        <Link href="/admin/leads" className="underline">
          Enquiry CRM
        </Link>
      </div>
      <form
        className="flex flex-wrap gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          void load();
        }}
      >
        <input
          aria-label="Search leads"
          placeholder="Name, email or phone"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          className="rounded-lg border p-2"
        />
        <select
          aria-label="Lead status"
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="rounded-lg border p-2"
        >
          <option value="">All statuses</option>
          {["NEW", "CONTACTED", "QUALIFIED", "CONVERTED", "INACTIVE"].map(
            (s) => (
              <option key={s}>{s}</option>
            ),
          )}
        </select>
        {(
          [
            ["propertyId", "Viewed property ID"],
            ["city", "Searched city"],
            ["since", "Registered from"],
            ["until", "Registered through"],
          ] as const
        ).map(([key, label]) => (
          <label key={key} className="text-sm">
            {label}
            <input
              type={key === "since" || key === "until" ? "date" : "text"}
              className="ml-2 rounded-lg border p-2"
              value={filters[key]}
              onChange={(e) =>
                setFilters({ ...filters, [key]: e.target.value })
              }
            />
          </label>
        ))}
        <select
          aria-label="Searched purpose"
          value={filters.purpose}
          onChange={(e) => setFilters({ ...filters, purpose: e.target.value })}
          className="rounded border p-2"
        >
          <option value="">All purposes</option>
          <option value="BUY">Sale</option>
          <option value="RENT">Rent</option>
          <option value="LEASE">Lease</option>
        </select>
        <Button type="submit" disabled={busy}>
          {busy ? "Loading…" : "Search"}
        </Button>
        <Button type="button" variant="outline" onClick={exportPage}>
          Export current page
        </Button>
      </form>
      {error && <p role="alert">{error}</p>}
      {message && <p role="status">{message}</p>}
      <div className="overflow-auto rounded-xl border">
        <table className="w-full text-left text-sm">
          <thead>
            <tr>
              {[
                "Name",
                "Email",
                "Phone",
                "Account",
                "Status",
                "Interest",
              ].map((h) => (
                <th key={h} className="p-3">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.items.map((l) => (
              <tr key={l._id} className="border-t">
                <td className="p-3">
                  <button onClick={() => open(l._id)} className="underline">
                    {l.name}
                  </button>
                </td>
                <td className="p-3">{l.email}</td>
                <td className="p-3">{l.phone ?? "—"}</td>
                <td className="p-3">{l.accountType === "WAITLIST" ? "Launch waitlist" : l.accountType}</td>
                <td className="p-3">{l.status}</td>
                <td className="p-3">{l.viewedPropertyIds.length} properties</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex justify-between">
        <Button
          disabled={busy || data.page <= 1}
          onClick={() => load(data.page - 1)}
        >
          Previous
        </Button>
        <span>{data.total} potential leads</span>
        <Button
          disabled={busy || data.page * 25 >= data.total}
          onClick={() => load(data.page + 1)}
        >
          Next
        </Button>
      </div>
      {detail && (
        <section className="space-y-4 rounded-xl border p-6">
          <div className="flex justify-between gap-3">
            <h2 className="text-xl font-semibold">{detail.lead.name}</h2>
            <Button variant="outline" onClick={() => setDetail(null)}>
              Close
            </Button>
          </div>
          <p className="text-sm">
            Registered:{" "}
            {detail.lead.registrationDate
              ? new Date(detail.lead.registrationDate).toLocaleString("en-IN", {
                  timeZone: "Asia/Kolkata",
                })
              : "Not recorded"}{" "}
            · Last login:{" "}
            {detail.lead.lastLogin
              ? new Date(detail.lead.lastLogin).toLocaleString("en-IN", {
                  timeZone: "Asia/Kolkata",
                })
              : "Not recorded"}{" "}
            · Provider: {detail.lead.provider ?? "Not recorded"}
          </p>
          {detail.lead.accountType === "WAITLIST" && (
            <div className="space-y-1 rounded-lg border border-border bg-section/60 p-3 text-sm">
              <p><strong>Preferred city:</strong> {detail.lead.preferredCity || "Not provided"}</p>
              <p><strong>Launch contact consent:</strong> {detail.lead.launchWaitlistConsent ? "Given" : "Not recorded"}</p>
              <p><strong>Consent recorded:</strong> {detail.lead.launchWaitlistConsentAt ? new Date(detail.lead.launchWaitlistConsentAt).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" }) : "Not recorded"}</p>
              {detail.lead.launchWaitlistConsentText ? (
                <p className="pt-1 text-xs leading-5 text-muted-foreground">{detail.lead.launchWaitlistConsentText}</p>
              ) : null}
            </div>
          )}
          {canManage && (
            <>
              <label>
                Qualification
                <select
                  className="ml-3 rounded border p-2"
                  value={detail.lead.status}
                  onChange={(e) => update({ status: e.target.value })}
                >
                  {[
                    "NEW",
                    "CONTACTED",
                    "QUALIFIED",
                    "CONVERTED",
                    "INACTIVE",
                  ].map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </label>
              <label className="block text-sm">
                Assigned internal staff
                <select
                  value={detail.lead.assignedToUserId ?? ""}
                  disabled={busy}
                  onChange={(e) =>
                    update({ assignedToUserId: e.target.value || null })
                  }
                  className="ml-3 rounded border p-2"
                >
                  <option value="">Unassigned</option>
                  {detail.assignees.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.fullName}
                    </option>
                  ))}
                </select>
              </label>
              <textarea
                maxLength={2000}
                aria-label="Internal follow-up note"
                placeholder="Internal follow-up note"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className="block w-full rounded border p-3"
              />
              <Button
                disabled={busy || !note.trim()}
                onClick={() => update({ note })}
              >
                Add internal note
              </Button>
            </>
          )}
          {detail.lead.notes.map((n, i) => (
            <p key={i} className="text-sm">
              {n}
            </p>
          ))}
          <h3 className="font-semibold">Properties viewed</h3>
          <div className="flex flex-wrap gap-3">
            {detail.lead.viewedPropertyIds.map((id) => (
              <Link
                key={id}
                className="break-all text-sm underline"
                href={`/admin/properties/${encodeURIComponent(id)}`}
              >
                {id}
              </Link>
            ))}
          </div>
          <h3 className="font-semibold">Property activity</h3>
          {detail.activity.map((a) => (
            <p key={a._id} className="text-sm">
              {a.event} · {new Date(a.createdAt).toLocaleString("en-IN")}
              {a.propertyId && (
                <Link
                  className="ml-3 underline"
                  href={`/admin/properties/${a.propertyId}`}
                >
                  Open property
                </Link>
              )}
            </p>
          ))}
          <h3 className="font-semibold">Enquiry history</h3>
          {detail.enquiries.map((e) => (
            <p key={e.id}>
              {e.status} · {e.propertyId}
            </p>
          ))}
        </section>
      )}
    </div>
  );
}
