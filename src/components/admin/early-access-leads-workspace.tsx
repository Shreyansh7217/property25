"use client";

import * as React from "react";
import {
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  MessageCircle,
  Phone,
  Search,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  UserCheck,
  Users,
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
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useIsMobileViewport } from "@/hooks/use-mobile-viewport";

export interface EarlyAccessLeadRow {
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
  campaignId: string;
  landingPage: string;
  utmSource: string | null;
  utmMedium: string | null;
  utmCampaign: string | null;
  registeredAt: string | Date;
  leadStatus: "NEW" | "CONTACTED" | "INTERESTED" | "CONVERTED";
  followUpStatus: "NOT_SCHEDULED" | "SCHEDULED" | "COMPLETED";
  followUpAt: string | Date | null;
  internalNotes: Array<{ text: string; createdAt: string | Date; createdByUserId: string }>;
}

export interface EarlyAccessDashboardData {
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
  return Number.isNaN(date.getTime())
    ? "—"
    : new Intl.DateTimeFormat("en-IN", {
        timeZone: "Asia/Kolkata",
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
  showSubnav = true,
}: {
  initialData: EarlyAccessDashboardData;
  canManage: boolean;
  showSubnav?: boolean;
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
  const isMobileViewport = useIsMobileViewport(767);

  const queryString = React.useMemo(() => {
    const params = new URLSearchParams();
    if (query.trim()) params.set("q", query.trim());
    if (status) params.set("status", status);
    if (campaign) params.set("campaign", campaign);
    if (page > 1) params.set("page", String(page));
    return params.toString();
  }, [campaign, page, query, status]);

  const refresh = React.useCallback(
    async (showLoading = false) => {
      if (showLoading) setNotice("Refreshing leads…");
      try {
        const response = await fetch(
          `/api/admin/early-access-leads${queryString ? `?${queryString}` : ""}`,
          { cache: "no-store" }
        );
        const result = await response.json();
        if (!response.ok) throw new Error(result.message ?? "Could not load leads.");
        setData(result as EarlyAccessDashboardData);
        setNotice("");
      } catch (error) {
        setNotice(error instanceof Error ? error.message : "Could not load leads.");
      }
    },
    [queryString]
  );

  React.useEffect(() => {
    if (initialRender.current) {
      initialRender.current = false;
      return;
    }
    const timeout = window.setTimeout(() => void refresh(), query.trim() ? 250 : 0);
    return () => window.clearTimeout(timeout);
  }, [query, status, campaign, page, refresh]);

  async function updateLead(
    id: string,
    update: Record<string, unknown>,
    successMessage: string
  ) {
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
      const response = await fetch(
        `/api/admin/early-access-leads/export${queryString ? `?${queryString}` : ""}`,
        { cache: "no-store" }
      );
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

  return (
    <div className="space-y-5">
      {showSubnav ? <AdminCrmSubnav active="early-access" /> : null}

      {/* 6 Honest ₹25 Campaign Registration KPI Cards */}
      <section
        className="grid grid-cols-2 gap-3.5 lg:grid-cols-3 2xl:grid-cols-6"
        aria-label="Early access lead summary"
      >
        <AdminMetricCard
          label="Registrations"
          value={data.summary.total.toLocaleString("en-IN")}
          supportingText="Selected ₹25 campaign"
          icon={<Sparkles className="h-4 w-4" aria-hidden="true" />}
          tone="brand"
        />
        <AdminMetricCard
          label="New Leads"
          value={data.summary.new.toLocaleString("en-IN")}
          supportingText="Awaiting first contact"
          icon={<Clock className="h-4 w-4" aria-hidden="true" />}
          tone={data.summary.new > 0 ? "warning" : "slate"}
        />
        <AdminMetricCard
          label="Contacted"
          value={data.summary.contacted.toLocaleString("en-IN")}
          supportingText="First outreach recorded"
          icon={<Phone className="h-4 w-4" aria-hidden="true" />}
          tone="slate"
        />
        <AdminMetricCard
          label="Interested"
          value={data.summary.interested.toLocaleString("en-IN")}
          supportingText="Qualified for onboarding"
          icon={<UserCheck className="h-4 w-4" aria-hidden="true" />}
          tone="slate"
        />
        <AdminMetricCard
          label="Converted"
          value={data.summary.converted.toLocaleString("en-IN")}
          supportingText="Marked converted"
          icon={<CheckCircle2 className="h-4 w-4" aria-hidden="true" />}
          tone="success"
        />
        <AdminMetricCard
          label="Consented"
          value={data.summary.consentReceived.toLocaleString("en-IN")}
          supportingText="Explicit checkbox consent"
          icon={<ShieldCheck className="h-4 w-4" aria-hidden="true" />}
          tone="success"
        />
      </section>

      {/* Privacy-Safe Session Funnel Performance Bar */}
      <section className="flex flex-col gap-3 rounded-xl border border-p25-neutral-200 bg-ivory-50/70 p-4 shadow-subtle lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-start gap-2.5">
          <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-burgundy-200 bg-surface text-burgundy-700">
            <TrendingUp className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <p className="text-sm font-bold text-p25-neutral-900">
              ₹25 Campaign Funnel Performance
            </p>
            <p className="mt-0.5 text-xs text-slate-blue-700">
              Privacy-safe, session-level events. Personal names and phone numbers are excluded from analytics counters.
            </p>
          </div>
        </div>
        <div className="grid grid-cols-3 gap-3 sm:flex sm:flex-wrap sm:items-center sm:gap-5">
          <div className="rounded-lg border border-p25-neutral-200 bg-surface px-3 py-1.5 text-xs">
            <span className="block text-[10px] font-semibold uppercase tracking-wider text-slate-blue-700">
              Impressions
            </span>
            <span className="font-display text-base font-bold text-p25-neutral-900 tabular-nums">
              {data.summary.impressions.toLocaleString("en-IN")}
            </span>
          </div>
          <div className="rounded-lg border border-p25-neutral-200 bg-surface px-3 py-1.5 text-xs">
            <span className="block text-[10px] font-semibold uppercase tracking-wider text-slate-blue-700">
              CTA Rate
            </span>
            <span className="font-display text-base font-bold text-burgundy-700 tabular-nums">
              {data.summary.clickThroughRate}%
            </span>
          </div>
          <div className="rounded-lg border border-p25-neutral-200 bg-surface px-3 py-1.5 text-xs">
            <span className="block text-[10px] font-semibold uppercase tracking-wider text-slate-blue-700">
              Registration Rate
            </span>
            <span className="font-display text-base font-bold text-emerald-800 tabular-nums">
              {data.summary.conversionRate}%
            </span>
          </div>
        </div>
      </section>

      <AdminPanel
        title="Consented ₹25 Campaign Registrations"
        description={`${data.total.toLocaleString("en-IN")} matching leads · sorted newest first · explicit consent audit preserved`}
        icon={<Users className="h-4 w-4" aria-hidden="true" />}
        noPadding
        action={
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={exportCsv}
            disabled={!canManage || busyExport}
            className="gap-1.5 text-xs"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{busyExport ? "Preparing…" : "Export CSV"}</span>
          </Button>
        }
      >
        <div className="flex flex-col gap-2.5 border-b border-p25-neutral-200 bg-ivory-50/40 p-4 sm:flex-row sm:flex-wrap sm:items-center">
          <label htmlFor="early-access-leads-workspace-placeholder-search-name-phone-or-city-ari" className="relative min-w-0 flex-1 sm:min-w-[220px]">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-blue-600"
              aria-hidden="true"
            />
            <Input
              value={query}
              onChange={(event) => {
                setPage(1);
                setQuery(event.target.value);
              }}
              placeholder="Search name, phone or city"
              aria-label="Search early access leads"
              className="h-9 border-p25-neutral-200 bg-surface pl-9 text-xs"
            />
          </label>
          <select id="early-access-leads-workspace-placeholder-search-name-phone-or-city-ari"
            value={status}
            onChange={(event) => {
              setPage(1);
              setStatus(event.target.value);
            }}
            aria-label="Filter by lead status"
            className="h-9 rounded-lg border border-p25-neutral-200 bg-surface px-3 text-xs font-medium text-p25-neutral-900 focus:border-burgundy-700 focus:outline-none"
          >
            <option value="">All statuses</option>
            {data.leadStatuses.map((item) => (
              <option key={item} value={item}>
                {statusLabel(item)}
              </option>
            ))}
          </select>
          <select
            value={campaign}
            onChange={(event) => {
              setPage(1);
              setCampaign(event.target.value);
            }}
            aria-label="Filter by campaign"
            className="h-9 rounded-lg border border-p25-neutral-200 bg-surface px-3 text-xs font-medium text-p25-neutral-900 focus:border-burgundy-700 focus:outline-none"
          >
            <option value="">All campaigns</option>
            {data.campaigns.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </div>

        {notice ? (
          <p
            className="border-b border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-900"
            role="status"
          >
            {notice}
          </p>
        ) : null}

        {isMobileViewport ? (
          <div className="divide-y divide-p25-neutral-200 text-xs">
            {data.items.length === 0 ? (
              <p className="px-4 py-10 text-center text-xs text-slate-blue-700">
                No early access registrations match these filters.
              </p>
            ) : (
              data.items.map((lead) => {
                const digits = lead.phone.replace(/\D/g, "");
                const isBusy = busyLeadId === lead._id;
                return (
                  <div key={lead._id} className="space-y-3 p-4">
                    <div className="flex items-start justify-between gap-2">
                      <LeadIdentityCell
                        buyerName={lead.name}
                        contactSubtitle={lead.phone}
                        secondaryContact={`${lead.profession || "Role N/A"} · ${lead.city || "City N/A"}`}
                      />
                      <AdminFamilyStatusBadge status={lead.leadStatus} family="lead" />
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-blue-700">
                      <span className="rounded-md border border-p25-neutral-200 bg-ivory-50 px-2 py-0.5 font-semibold text-p25-neutral-900">
                        Properties: {lead.propertiesCount}
                      </span>
                      <span
                        className={
                          lead.consentStatus
                            ? "rounded-full bg-emerald-50 px-2 py-0.5 font-semibold text-emerald-800"
                            : "rounded-full bg-rose-50 px-2 py-0.5 font-semibold text-rose-800"
                        }
                      >
                        Consent: {lead.consentStatus ? "Received" : "Missing"}
                      </span>
                      <span>{displayDate(lead.registeredAt)}</span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <a
                        className="inline-flex h-9 items-center gap-1 rounded-lg border border-p25-neutral-200 bg-surface px-3 font-semibold text-p25-neutral-900"
                        href={`tel:${lead.phone}`}
                      >
                        <Phone className="size-3.5 text-burgundy-700" aria-hidden="true" /> Call
                      </a>
                      <a
                        className="inline-flex h-9 items-center gap-1 rounded-lg border border-p25-neutral-200 bg-surface px-3 font-semibold text-p25-neutral-900"
                        href={`https://wa.me/${digits}`}
                        target="_blank"
                        rel="noreferrer"
                      >
                        <MessageCircle className="size-3.5 text-emerald-700" aria-hidden="true" />{" "}
                        WhatsApp
                      </a>
                      {canManage && lead.leadStatus === "NEW" ? (
                        <Button
                          type="button"
                          size="sm"
                          disabled={isBusy}
                          onClick={() =>
                            void updateLead(
                              lead._id,
                              { action: "status", leadStatus: "CONTACTED" },
                              "Lead marked Contacted."
                            )
                          }
                          className="h-9 bg-burgundy-700 text-xs text-white hover:bg-burgundy-800"
                        >
                          Mark Contacted
                        </Button>
                      ) : null}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table role="table" className="p25-card-table w-full min-w-[1080px] border-collapse text-left text-xs">
              <thead className="border-b border-p25-neutral-200 bg-ivory-50 text-[10.5px] uppercase tracking-wider text-slate-blue-700">
                <tr>
                  <th className="px-4 py-3 font-semibold">Registrant &amp; Mobile</th>
                  <th className="px-4 py-3 font-semibold">Portfolio Size</th>
                  <th className="px-4 py-3 font-semibold">Profession &amp; City</th>
                  <th className="px-4 py-3 font-semibold">Registered (IST)</th>
                  <th className="px-4 py-3 font-semibold">Consent Audit</th>
                  <th className="px-4 py-3 font-semibold">Lead Status</th>
                  <th className="px-4 py-3 font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody role="rowgroup" className="divide-y divide-p25-neutral-200">
                {data.items.map((lead) => {
                  const digits = lead.phone.replace(/\D/g, "");
                  const isBusy = busyLeadId === lead._id;
                  return (
                    <tr role="row" key={lead._id} className="align-top transition-colors hover:bg-ivory-50/60">
                      <td role="cell" className="px-4 py-3.5">
                        <LeadIdentityCell buyerName={lead.name} contactSubtitle={lead.phone} />
                        <div className="mt-2 flex gap-3 pl-11 text-[11px]">
                          <a
                            className="inline-flex items-center gap-1 font-semibold text-burgundy-700 hover:underline"
                            href={`tel:${lead.phone}`}
                          >
                            <Phone className="size-3" aria-hidden="true" /> Call
                          </a>
                          <a
                            className="inline-flex items-center gap-1 font-semibold text-slate-blue-700 hover:text-burgundy-700 hover:underline"
                            href={`https://wa.me/${digits}`}
                            target="_blank"
                            rel="noreferrer"
                          >
                            <MessageCircle className="size-3" aria-hidden="true" /> WhatsApp{" "}
                            <ExternalLink className="size-2.5" aria-hidden="true" />
                          </a>
                        </div>
                      </td>
                      <td role="cell" data-label="Portfolio Size" className="px-4 py-3.5 font-semibold text-p25-neutral-900">
                        {lead.propertiesCount}
                      </td>
                      <td role="cell" data-label="Profession & City" className="px-4 py-3.5">
                        <p className="font-medium text-p25-neutral-900">{lead.profession || "—"}</p>
                        <p className="mt-0.5 text-[11px] text-slate-blue-700">{lead.city || "—"}</p>
                      </td>
                      <td role="cell" data-label="Registered (IST)" className="whitespace-nowrap px-4 py-3.5 text-[11px] text-slate-blue-700">
                        {displayDate(lead.registeredAt)}
                      </td>
                      <td role="cell" data-label="Consent Audit" className="px-4 py-3.5">
                        <span
                          className={
                            lead.consentStatus
                              ? "inline-flex rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10.5px] font-semibold text-emerald-800"
                              : "inline-flex rounded-full border border-rose-200 bg-rose-50 px-2 py-0.5 text-[10.5px] font-semibold text-rose-800"
                          }
                        >
                          {lead.consentStatus ? "Received" : "Missing"}
                        </span>
                        {lead.consentAt ? (
                          <p className="mt-1.5 text-[10.5px] text-slate-blue-700">
                            {displayDate(lead.consentAt)}
                          </p>
                        ) : null}
                      </td>
                      <td role="cell" data-label="Lead Status" className="px-4 py-3.5">
                        <select
                          value={lead.leadStatus}
                          disabled={!canManage || isBusy}
                          onChange={(event) =>
                            void updateLead(
                              lead._id,
                              { action: "status", leadStatus: event.target.value },
                              `Lead marked ${statusLabel(event.target.value)}.`
                            )
                          }
                          aria-label={`Lead status for ${lead.name}`}
                          className="h-8 rounded-lg border border-p25-neutral-200 bg-surface px-2 text-xs font-medium text-p25-neutral-900 focus:border-burgundy-700 focus:outline-none"
                        >
                          {data.leadStatuses.map((item) => (
                            <option key={item} value={item}>
                              {statusLabel(item)}
                            </option>
                          ))}
                        </select>
                        {lead.followUpAt ? (
                          <p className="mt-1.5 text-[10.5px] font-medium text-burgundy-700">
                            Follow-up: {displayDate(lead.followUpAt)}
                          </p>
                        ) : null}
                      </td>
                      <td role="cell" className="px-4 py-3.5">
                        {canManage ? (
                          <div className="space-y-1.5">
                            {lead.leadStatus === "NEW" ? (
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                disabled={isBusy}
                                onClick={() =>
                                  void updateLead(
                                    lead._id,
                                    { action: "status", leadStatus: "CONTACTED" },
                                    "Lead marked Contacted."
                                  )
                                }
                                className="h-7 px-2.5 text-[11px]"
                              >
                                Mark as contacted
                              </Button>
                            ) : null}
                            <details className="group">
                              <summary className="flex cursor-pointer list-none items-center gap-1.5 rounded-lg border border-p25-neutral-200 bg-ivory-50/70 px-2.5 py-1.5 text-[11px] font-semibold text-p25-neutral-900 hover:border-burgundy-300">
                                <Users className="size-3 text-burgundy-700" aria-hidden="true" />{" "}
                                Lead actions
                              </summary>
                              <div className="mt-2 w-64 space-y-3 rounded-xl border border-p25-neutral-200 bg-surface p-3 shadow-modal">
                                <div className="space-y-1.5">
                                  <label
                                    htmlFor={`follow-up-${lead._id}`}
                                    className="text-[11px] font-semibold text-p25-neutral-900"
                                  >
                                    Schedule follow-up
                                  </label>
                                  <Input
                                    id={`follow-up-${lead._id}`}
                                    type="datetime-local"
                                    min={dateTimeLocalValue(new Date())}
                                    value={
                                      followUpDrafts[lead._id] ?? dateTimeLocalValue(lead.followUpAt)
                                    }
                                    onChange={(event) =>
                                      setFollowUpDrafts((current) => ({
                                        ...current,
                                        [lead._id]: event.target.value,
                                      }))
                                    }
                                    className="h-8 text-xs"
                                  />
                                  <Button
                                    type="button"
                                    size="sm"
                                    variant="outline"
                                    disabled={
                                      isBusy ||
                                      !(
                                        followUpDrafts[lead._id] ??
                                        dateTimeLocalValue(lead.followUpAt)
                                      )
                                    }
                                    onClick={() => {
                                      const value =
                                        followUpDrafts[lead._id] ??
                                        dateTimeLocalValue(lead.followUpAt);
                                      if (!value) return;
                                      void updateLead(
                                        lead._id,
                                        {
                                          action: "follow_up",
                                          followUpAt: new Date(value).toISOString(),
                                        },
                                        "Follow-up scheduled."
                                      );
                                    }}
                                    className="h-7 text-[11px]"
                                  >
                                    Save follow-up
                                  </Button>
                                </div>
                                <div className="space-y-1.5">
                                  <label
                                    htmlFor={`lead-note-${lead._id}`}
                                    className="text-[11px] font-semibold text-p25-neutral-900"
                                  >
                                    Internal follow-up note
                                  </label>
                                  <textarea
                                    id={`lead-note-${lead._id}`}
                                    rows={3}
                                    maxLength={2000}
                                    value={noteDrafts[lead._id] ?? ""}
                                    onChange={(event) =>
                                      setNoteDrafts((current) => ({
                                        ...current,
                                        [lead._id]: event.target.value,
                                      }))
                                    }
                                    className="w-full resize-y rounded-lg border border-p25-neutral-200 bg-surface px-2.5 py-2 text-xs text-p25-neutral-900 outline-none focus-visible:ring-2 focus-visible:ring-ring"
                                    placeholder="Add a note for your team"
                                  />
                                  <Button
                                    type="button"
                                    size="sm"
                                    disabled={isBusy || !noteDrafts[lead._id]?.trim()}
                                    onClick={() => {
                                      const note = noteDrafts[lead._id]?.trim();
                                      if (!note) return;
                                      void updateLead(
                                        lead._id,
                                        { action: "note", note },
                                        "Internal note saved."
                                      );
                                      setNoteDrafts((current) => ({ ...current, [lead._id]: "" }));
                                    }}
                                    className="h-7 bg-burgundy-700 text-[11px] text-white hover:bg-burgundy-800"
                                  >
                                    Add note
                                  </Button>
                                </div>
                                {lead.internalNotes.length ? (
                                  <div className="border-t border-p25-neutral-200 pt-2">
                                    <p className="mb-1 text-[10.5px] font-bold uppercase text-slate-blue-700">
                                      Previous notes
                                    </p>
                                    <ul className="max-h-24 space-y-1 overflow-y-auto text-[11px] text-slate-blue-700">
                                      {lead.internalNotes
                                        .slice(-4)
                                        .reverse()
                                        .map((note, index) => (
                                          <li key={`${lead._id}-note-${index}`}>
                                            {note.text}{" "}
                                            <span className="block text-[10px]">
                                              {displayDate(note.createdAt)}
                                            </span>
                                          </li>
                                        ))}
                                    </ul>
                                  </div>
                                ) : null}
                              </div>
                            </details>
                          </div>
                        ) : (
                          <span className="text-[11px] text-slate-blue-700">View only</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
                {data.items.length === 0 ? (
                  <tr role="row">
                    <td role="cell" colSpan={7} className="px-4 py-12 text-center text-xs text-slate-blue-700">
                      No early access registrations match these filters.
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-p25-neutral-200 bg-ivory-50/40 px-4 py-3 text-xs">
          <p className="text-slate-blue-700">
            Page {data.page} · {data.total.toLocaleString("en-IN")} records
          </p>
          <div className="flex gap-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={page <= 1}
              onClick={() => setPage((current) => Math.max(1, current - 1))}
            >
              Previous
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={page * data.pageSize >= data.total}
              onClick={() => setPage((current) => current + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      </AdminPanel>
    </div>
  );
}
