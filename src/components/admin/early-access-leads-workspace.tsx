"use client";

import * as React from "react";
import { Download, ExternalLink, MessageCircle, Phone, RefreshCw, Search, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface EarlyAccessLeadRow {
  _id: string;
  name: string;
  phone: string;
  countryCode: string;
  propertiesCount: string;
  profession: string | null;
  city: string | null;
  offerPrice: number;
  consentStatus: boolean;
  consentAt: string | Date | null;
  consentTextVersion: string | null;
  consentText: string | null;
  source: string;
  campaignId: string;
  landingPage: string;
  utmSource: string | null;
  utmMedium: string | null;
  utmCampaign: string | null;
  registeredAt: string | Date;
  updatedAt?: string | Date;
  submissionCount: number;
  leadStatus: "NEW" | "CONTACTED" | "INTERESTED" | "CONVERTED";
  followUpStatus: "NOT_SCHEDULED" | "SCHEDULED" | "COMPLETED";
  followUpAt: string | Date | null;
  internalNotes: Array<{ text: string; createdAt: string | Date; createdByUserId: string }>;
}

interface EarlyAccessDashboardData {
  items: EarlyAccessLeadRow[];
  total: number;
  page: number;
  pageSize: number;
  campaigns: string[];
  leadStatuses: EarlyAccessLeadRow["leadStatus"][];
  summary: {
    total: number;
    new: number;
    contacted: number;
    interested: number;
    converted: number;
    consentReceived: number;
    impressions: number;
    offerClicks: number;
    formStarts: number;
    successfulRegistrations: number;
    clickThroughRate: number;
    conversionRate: number;
  };
}

function displayDate(value: string | Date | null | undefined) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function dateTimeLocalValue(value: string | Date | null | undefined) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 16);
}

function statusLabel(status: string) {
  return status.charAt(0) + status.slice(1).toLowerCase();
}

export function EarlyAccessLeadsWorkspace({
  initialData,
  canManage,
}: {
  initialData: EarlyAccessDashboardData;
  canManage: boolean;
}) {
  const [data, setData] = React.useState(initialData);
  const [query, setQuery] = React.useState("");
  const [status, setStatus] = React.useState("");
  const [campaign, setCampaign] = React.useState("");
  const [page, setPage] = React.useState(1);
  const [noteDrafts, setNoteDrafts] = React.useState<Record<string, string>>({});
  const [followUpDrafts, setFollowUpDrafts] = React.useState<Record<string, string>>({});
  const [busyLeadId, setBusyLeadId] = React.useState<string | null>(null);
  const [busyExport, setBusyExport] = React.useState(false);
  const [notice, setNotice] = React.useState("");
  const initialRender = React.useRef(true);
  const refreshRequest = React.useRef(0);

  const queryString = React.useMemo(() => {
    const params = new URLSearchParams();
    if (query.trim()) params.set("q", query.trim());
    if (status) params.set("status", status);
    if (campaign) params.set("campaign", campaign);
    if (page > 1) params.set("page", String(page));
    return params.toString();
  }, [campaign, page, query, status]);

  const refresh = React.useCallback(async (showLoading = false) => {
    const requestId = ++refreshRequest.current;
    if (showLoading) setNotice("Refreshing leads…");
    try {
      const response = await fetch(`/api/admin/early-access-leads${queryString ? `?${queryString}` : ""}`, { cache: "no-store" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message ?? "Could not load leads.");
      if (requestId !== refreshRequest.current) return;
      setData(result as EarlyAccessDashboardData);
      setNotice("");
    } catch (error) {
      if (requestId !== refreshRequest.current) return;
      setNotice(error instanceof Error ? error.message : "Could not load leads.");
    }
  }, [queryString]);

  React.useEffect(() => {
    const refreshVisible = () => {
      if (document.visibilityState === "visible") void refresh();
    };
    const interval = window.setInterval(refreshVisible, 15_000);
    window.addEventListener("focus", refreshVisible);
    document.addEventListener("visibilitychange", refreshVisible);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener("focus", refreshVisible);
      document.removeEventListener("visibilitychange", refreshVisible);
      refreshRequest.current += 1;
    };
  }, [refresh]);

  React.useEffect(() => {
    if (initialRender.current) {
      initialRender.current = false;
      return;
    }
    const timeout = window.setTimeout(() => void refresh(), query.trim() ? 250 : 0);
    return () => window.clearTimeout(timeout);
  }, [query, status, campaign, page, refresh]);

  async function updateLead(id: string, update: Record<string, unknown>, successMessage: string) {
    setBusyLeadId(id);
    setNotice("");
    try {
      const response = await fetch("/api/admin/early-access-leads", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, update }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message ?? "Could not update this lead.");
      setNotice(successMessage);
      await refresh();
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Could not update this lead.");
    } finally {
      setBusyLeadId(null);
    }
  }

  async function exportCsv() {
    setBusyExport(true);
    setNotice("");
    try {
      const response = await fetch(`/api/admin/early-access-leads/export${queryString ? `?${queryString}` : ""}`, { cache: "no-store" });
      if (!response.ok) {
        const result = await response.json().catch(() => ({}));
        throw new Error(result.message ?? "Could not export leads.");
      }
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `property25-early-access-leads-${new Date().toISOString().slice(0, 10)}.csv`;
      anchor.click();
      URL.revokeObjectURL(url);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Could not export leads.");
    } finally {
      setBusyExport(false);
    }
  }

  const summaryCards = [
    { label: "Total registrations", value: data.summary.total, note: "For selected campaign" },
    { label: "New leads", value: data.summary.new, note: "Awaiting first contact" },
    { label: "Contacted", value: data.summary.contacted, note: "First follow-up recorded" },
    { label: "Interested", value: data.summary.interested, note: "Qualified for next step" },
    { label: "Converted", value: data.summary.converted, note: "Marked converted" },
    { label: "Consent received", value: data.summary.consentReceived, note: "Explicit checkbox consent" },
  ];

  return (
    <div className="space-y-6">
      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3" aria-label="Early access lead summary">
        {summaryCards.map((card) => (
          <article key={card.label} className="rounded-xl border border-border bg-surface p-4 shadow-subtle">
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">{card.label}</p>
            <p className="mt-2 font-display text-3xl font-bold text-foreground">{card.value.toLocaleString("en-IN")}</p>
            <p className="mt-1 text-xs text-muted-foreground">{card.note}</p>
          </article>
        ))}
      </section>

      <section className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface p-4">
        <div>
          <p className="font-semibold text-foreground">Campaign performance</p>
          <p className="mt-1 text-xs text-muted-foreground">Privacy-safe, session-level events. Names and phone numbers are excluded.</p>
        </div>
        <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
          <p><span className="font-semibold">Impressions</span> {data.summary.impressions.toLocaleString("en-IN")}</p>
          <p><span className="font-semibold">CTA rate</span> {data.summary.clickThroughRate}%</p>
          <p><span className="font-semibold">Registration rate</span> {data.summary.conversionRate}%</p>
        </div>
      </section>

      <section className="overflow-hidden rounded-xl border border-border bg-surface shadow-subtle">
        <div className="flex flex-col gap-3 border-b border-border p-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="font-semibold text-foreground">Registrations</h2>
            <p className="mt-1 text-xs text-muted-foreground">{data.total.toLocaleString("en-IN")} matching leads · sorted newest first · updates every 15 seconds</p>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <label className="relative min-w-52">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
              <Input value={query} onChange={(event) => { setPage(1); setQuery(event.target.value); }} placeholder="Search name, phone or city" aria-label="Search early access leads" className="pl-9" />
            </label>
            <select value={status} onChange={(event) => { setPage(1); setStatus(event.target.value); }} aria-label="Filter by lead status" className="h-10 rounded-md border border-input bg-background px-3 text-sm">
              <option value="">All statuses</option>
              {data.leadStatuses.map((item) => <option key={item} value={item}>{statusLabel(item)}</option>)}
            </select>
            <select value={campaign} onChange={(event) => { setPage(1); setCampaign(event.target.value); }} aria-label="Filter by campaign" className="h-10 rounded-md border border-input bg-background px-3 text-sm">
              <option value="">All campaigns</option>
              {data.campaigns.map((item) => <option key={item} value={item}>{item}</option>)}
            </select>
            <Button type="button" variant="outline" onClick={exportCsv} disabled={!canManage || busyExport}>
              <Download className="mr-2 size-4" aria-hidden="true" />
              {busyExport ? "Preparing…" : "Export CSV"}
            </Button>
            <Button type="button" variant="outline" onClick={() => void refresh(true)}>
              <RefreshCw className="mr-2 size-4" aria-hidden="true" /> Refresh
            </Button>
          </div>
        </div>

        {notice ? <p className="border-b border-border bg-section px-4 py-2 text-sm text-muted-foreground" role="status">{notice}</p> : null}

        <div className="overflow-x-auto">
          <table className="w-full min-w-[1120px] border-collapse text-left text-sm">
            <thead className="bg-section text-xs uppercase tracking-[0.08em] text-muted-foreground">
              <tr>
                <th className="px-4 py-3 font-semibold">Name / Mobile</th>
                <th className="px-4 py-3 font-semibold">Properties</th>
                <th className="px-4 py-3 font-semibold">Profession / City</th>
                <th className="px-4 py-3 font-semibold">Registered</th>
                <th className="px-4 py-3 font-semibold">Consent</th>
                <th className="px-4 py-3 font-semibold">Lead status</th>
                <th className="px-4 py-3 font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {data.items.map((lead) => {
                const digits = lead.phone.replace(/\D/g, "");
                const isBusy = busyLeadId === lead._id;
                return (
                  <tr key={lead._id} className="align-top hover:bg-section/50">
                    <td className="px-4 py-4">
                      <p className="font-semibold text-foreground">{lead.name}</p>
                      <p className="mt-1 text-muted-foreground">{lead.phone}</p>
                      <details className="mt-2 text-xs">
                        <summary className="cursor-pointer font-semibold text-primary">View submitted details</summary>
                        <dl className="mt-2 max-w-xs space-y-2 break-words text-muted-foreground">
                          {[
                            ["Offer", `₹${lead.offerPrice.toLocaleString("en-IN")}`],
                            ["Campaign", lead.campaignId],
                            ["Source", lead.source],
                            ["Landing page", lead.landingPage],
                            ["UTM source", lead.utmSource || "—"],
                            ["UTM medium", lead.utmMedium || "—"],
                            ["UTM campaign", lead.utmCampaign || "—"],
                            ["Submissions", String(lead.submissionCount ?? 1)],
                            ["Last updated", displayDate(lead.updatedAt ?? lead.registeredAt)],
                            ["Consent text", lead.consentText || "—"],
                          ].map(([label, value]) => (
                            <div key={label}><dt className="font-semibold text-foreground">{label}</dt><dd>{value}</dd></div>
                          ))}
                        </dl>
                      </details>
                      <div className="mt-2 flex gap-3 text-xs">
                        <a className="inline-flex items-center gap-1 font-semibold text-primary hover:underline" href={`tel:${lead.phone}`}><Phone className="size-3.5" aria-hidden="true" /> Call</a>
                        <a className="inline-flex items-center gap-1 font-semibold text-primary hover:underline" href={`https://wa.me/${digits}`} target="_blank" rel="noreferrer"><MessageCircle className="size-3.5" aria-hidden="true" /> WhatsApp <ExternalLink className="size-3" aria-hidden="true" /></a>
                      </div>
                    </td>
                    <td className="px-4 py-4">{lead.propertiesCount}</td>
                    <td className="px-4 py-4">
                      <p>{lead.profession || "—"}</p>
                      <p className="mt-1 text-xs text-muted-foreground">{lead.city || "—"}</p>
                    </td>
                    <td className="px-4 py-4 text-xs text-muted-foreground">{displayDate(lead.registeredAt)}</td>
                    <td className="px-4 py-4">
                      <span className={lead.consentStatus ? "rounded-full bg-emerald-50 px-2 py-1 text-xs font-semibold text-emerald-800" : "rounded-full bg-red-50 px-2 py-1 text-xs font-semibold text-red-800"}>{lead.consentStatus ? "Received" : "Missing"}</span>
                      {lead.consentAt ? <p className="mt-2 text-[11px] text-muted-foreground">{displayDate(lead.consentAt)}</p> : null}
                    </td>
                    <td className="px-4 py-4">
                      <select value={lead.leadStatus} disabled={!canManage || isBusy} onChange={(event) => void updateLead(lead._id, { action: "status", leadStatus: event.target.value }, `Lead marked ${statusLabel(event.target.value)}.`)} aria-label={`Lead status for ${lead.name}`} className="h-9 rounded-md border border-input bg-background px-2 text-xs">
                        {data.leadStatuses.map((item) => <option key={item} value={item}>{statusLabel(item)}</option>)}
                      </select>
                      {lead.followUpAt ? <p className="mt-2 text-[11px] text-muted-foreground">Follow-up: {displayDate(lead.followUpAt)}</p> : null}
                    </td>
                    <td className="px-4 py-4">
                      {canManage ? (
                        <div className="space-y-2">
                          {lead.leadStatus === "NEW" ? (
                            <Button type="button" size="sm" variant="outline" disabled={isBusy} onClick={() => void updateLead(lead._id, { action: "status", leadStatus: "CONTACTED" }, "Lead marked Contacted.")}>
                              Mark as contacted
                            </Button>
                          ) : null}
                          <details className="group">
                          <summary className="flex cursor-pointer list-none items-center gap-2 rounded-md border border-border px-3 py-2 text-xs font-semibold text-foreground hover:bg-section">
                            <Users className="size-3.5 text-primary" aria-hidden="true" /> Lead actions
                          </summary>
                          <div className="mt-2 w-64 space-y-3 rounded-lg border border-border bg-background p-3 shadow-modal">
                            <div className="space-y-1.5">
                              <label htmlFor={`follow-up-${lead._id}`} className="text-xs font-medium">Schedule follow-up</label>
                              <Input id={`follow-up-${lead._id}`} type="datetime-local" min={dateTimeLocalValue(new Date())} value={followUpDrafts[lead._id] ?? dateTimeLocalValue(lead.followUpAt)} onChange={(event) => setFollowUpDrafts((current) => ({ ...current, [lead._id]: event.target.value }))} />
                              <Button type="button" size="sm" variant="outline" disabled={isBusy || !(followUpDrafts[lead._id] ?? dateTimeLocalValue(lead.followUpAt))} onClick={() => {
                                const value = followUpDrafts[lead._id] ?? dateTimeLocalValue(lead.followUpAt);
                                if (!value) return;
                                void updateLead(lead._id, { action: "follow_up", followUpAt: new Date(value).toISOString() }, "Follow-up scheduled.");
                              }}>Save follow-up</Button>
                            </div>
                            <div className="space-y-1.5">
                              <label htmlFor={`lead-note-${lead._id}`} className="text-xs font-medium">Internal follow-up note</label>
                              <textarea id={`lead-note-${lead._id}`} rows={3} maxLength={2000} value={noteDrafts[lead._id] ?? ""} onChange={(event) => setNoteDrafts((current) => ({ ...current, [lead._id]: event.target.value }))} className="w-full resize-y rounded-md border border-input bg-background px-3 py-2 text-xs outline-none focus-visible:ring-2 focus-visible:ring-ring" placeholder="Add a note for your team" />
                              <Button type="button" size="sm" variant="outline" disabled={isBusy || !noteDrafts[lead._id]?.trim()} onClick={() => {
                                const note = noteDrafts[lead._id]?.trim();
                                if (!note) return;
                                void updateLead(lead._id, { action: "note", note }, "Internal note saved.");
                                setNoteDrafts((current) => ({ ...current, [lead._id]: "" }));
                              }}>Add note</Button>
                            </div>
                            {lead.internalNotes.length ? (
                              <div className="border-t border-border pt-2">
                                <p className="mb-1 text-[11px] font-semibold uppercase text-muted-foreground">Previous notes</p>
                                <ul className="max-h-24 space-y-1 overflow-y-auto text-xs text-muted-foreground">
                                  {lead.internalNotes.slice(-4).reverse().map((note, index) => <li key={`${lead._id}-note-${index}`}>{note.text} <span className="block text-[10px]">{displayDate(note.createdAt)}</span></li>)}
                                </ul>
                              </div>
                            ) : null}
                          </div>
                          </details>
                        </div>
                      ) : <span className="text-xs text-muted-foreground">View only</span>}
                    </td>
                  </tr>
                );
              })}
              {data.items.length === 0 ? (
                <tr><td colSpan={7} className="px-4 py-12 text-center text-sm text-muted-foreground">No early access registrations match these filters.</td></tr>
              ) : null}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between border-t border-border px-4 py-3 text-sm">
          <p className="text-muted-foreground">Page {data.page} · {data.total.toLocaleString("en-IN")} records</p>
          <div className="flex gap-2">
            <Button type="button" size="sm" variant="outline" disabled={page <= 1} onClick={() => setPage((current) => Math.max(1, current - 1))}>Previous</Button>
            <Button type="button" size="sm" variant="outline" disabled={page * data.pageSize >= data.total} onClick={() => setPage((current) => current + 1)}>Next</Button>
          </div>
        </div>
      </section>
    </div>
  );
}
