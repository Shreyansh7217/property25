"use client";

import * as React from "react";
import Link from "next/link";
import {
  BellRing,
  CalendarClock,
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  Eye,
  FilePlus2,
  Inbox,
  Loader2,
  Mail,
  MessageSquare,
  PhoneCall,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import { escapeCsvCellSafe } from "@/lib/admin/bulk-property-helpers";
import {
  AdminDataTableToolbar,
  AdminEmptyState,
  AdminErrorState,
  AdminFormField,
  AdminKpiCard,
  AdminSlideDrawer,
  AdminStatusBadge,
} from "@/components/admin/admin-primitives";
import { AdminShell } from "@/components/admin/admin-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useIsMobileViewport } from "@/hooks/use-mobile-viewport";
import type { listAdminCrmOverview } from "@/modules/crm/admin-service";
import {
  LEAD_PIPELINE_STATUSES,
  SITE_VISIT_STATUSES,
  type LeadStatusValue,
} from "@/validations/crm";

type RawOverview = Awaited<ReturnType<typeof listAdminCrmOverview>>;
export type AdminCrmOverviewPayload = Omit<RawOverview, "enquiries" | "counts"> & {
  counts?: RawOverview["counts"];
  enquiries: {
    totalCount: number;
    page: number;
    pageSize: number;
    items: Array<
      Omit<
        RawOverview["enquiries"]["items"][number],
        | "message"
        | "timelineNote"
        | "preferredCallbackTime"
        | "preferredContactMethod"
        | "adminNote"
        | "nextFollowUpAt"
      > & {
        message?: string | null;
        timelineNote?: string | null;
        preferredCallbackTime?: string | null;
        preferredContactMethod?: string | null;
        adminNote?: string | null;
        nextFollowUpAt?: string | null;
      }
    >;
  };
};

type EnquiryItem = AdminCrmOverviewPayload["enquiries"]["items"][number];
type EnquiryCategoryFilter = "ALL" | "PROPERTY_ENQUIRIES" | "CALLBACKS" | "LISTING_REQUESTS";

function formatIst(iso: string): string {
  try {
    return new Intl.DateTimeFormat("en-IN", {
      timeZone: "Asia/Kolkata",
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(iso));
  } catch {
    return iso.slice(0, 16);
  }
}

export function AdminCrmWorkspace({
  initialData,
  initialTab = "enquiries",
  initialStatus = "ALL",
  initialCategory = "ALL",
  initialQ = "",
  title,
  description,
}: {
  initialData: AdminCrmOverviewPayload;
  initialTab?: "enquiries" | "visits" | "outbox";
  initialStatus?: string;
  initialCategory?: EnquiryCategoryFilter;
  initialQ?: string;
  title: string;
  description: string;
}) {
  const [data, setData] = React.useState(initialData);
  const [tab, setTab] = React.useState<"enquiries" | "visits" | "outbox">(initialTab);
  const [q, setQ] = React.useState(initialQ);
  const [status, setStatus] = React.useState(initialStatus);
  const [category, setCategory] = React.useState<EnquiryCategoryFilter>(initialCategory);
  const [visitStatus, setVisitStatus] = React.useState("ALL");
  const [outboxStatus, setOutboxStatus] = React.useState("ALL");
  const [loading, setLoading] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);
  const [feedback, setFeedback] = React.useState<string | null>(null);
  const [revealedContacts, setRevealedContacts] = React.useState<
    Record<string, { guestName: string; guestEmail: string; guestPhone: string }>
  >({});
  const [creatingDraft, setCreatingDraft] = React.useState(false);
  const [createdDraftMap, setCreatedDraftMap] = React.useState<
    Record<string, { propertyId: string; referenceCode: string; editHref: string }>
  >({});

  // Slide-over Enquiry Detail Drawer state
  const [selectedEnquiryId, setSelectedEnquiryId] = React.useState<string | null>(null);
  const [editStatus, setEditStatus] = React.useState<LeadStatusValue>("CONTACTED");
  const [editNote, setEditNote] = React.useState("");
  const [editFollowUpDate, setEditFollowUpDate] = React.useState("");
  const [savingUpdate, setSavingUpdate] = React.useState(false);
  const isMobileViewport = useIsMobileViewport(767);

  const selectedEnquiry: EnquiryItem | null = React.useMemo(
    () => data.enquiries.items.find((item) => item.id === selectedEnquiryId) ?? null,
    [data.enquiries.items, selectedEnquiryId]
  );

  function openEnquiryDrawer(row: EnquiryItem) {
    setSelectedEnquiryId(row.id);
    setEditStatus(row.status as LeadStatusValue);
    setEditNote(row.adminNote ?? "");
    setEditFollowUpDate(row.nextFollowUpAt ? row.nextFollowUpAt.slice(0, 16) : "");
  }

  async function reload(overrides?: {
    q?: string;
    status?: string;
    category?: EnquiryCategoryFilter;
    visitStatus?: string;
    outboxStatus?: string;
  }) {
    setLoading(true);
    setErrorMsg(null);
    try {
      const params = new URLSearchParams();
      const nextQ = overrides?.q ?? q;
      const nextStatus = overrides?.status ?? status;
      const nextCategory = overrides?.category ?? category;
      const nextVisit = overrides?.visitStatus ?? visitStatus;
      const nextOutbox = overrides?.outboxStatus ?? outboxStatus;

      if (nextQ.trim()) params.set("q", nextQ.trim());
      if (nextStatus !== "ALL") params.set("status", nextStatus);
      if (nextCategory !== "ALL") params.set("category", nextCategory);
      if (nextVisit !== "ALL") params.set("visitStatus", nextVisit);
      if (nextOutbox !== "ALL") params.set("outboxStatus", nextOutbox);

      const res = await fetch(`/api/admin/crm?${params.toString()}`, { cache: "no-store" });
      if (!res.ok) {
        const errBody = await res.json().catch(() => ({}));
        setErrorMsg(errBody?.message ?? "Could not load enquiry records.");
        return;
      }
      setData(await res.json());
    } catch {
      setErrorMsg("Network error while refreshing enquiries.");
    } finally {
      setLoading(false);
    }
  }

  async function revealContact(enquiryId: string) {
    setLoading(true);
    setFeedback(null);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/admin/crm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "REVEAL_CONTACT", enquiryId }),
      });
      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(json?.error ?? json?.message ?? "Unable to reveal contact.");
        return;
      }
      setRevealedContacts((prev) => ({ ...prev, [enquiryId]: json }));
      setFeedback("Contact reveal recorded in immutable audit logs.");
    } finally {
      setLoading(false);
    }
  }

  async function updateEnquiry(
    enquiryId: string,
    payload: {
      status?: LeadStatusValue;
      adminNote?: string | null;
      nextFollowUpAt?: string | null;
    },
    closeDrawerOnSuccess = false
  ) {
    setSavingUpdate(true);
    setFeedback(null);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/admin/crm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "UPDATE_ENQUIRY",
          enquiryId,
          ...payload,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(json?.message ?? json?.error ?? "Unable to update enquiry.");
        return;
      }
      if (closeDrawerOnSuccess) setSelectedEnquiryId(null);
      setFeedback(`Enquiry updated cleanly (Status: ${json.status.replaceAll("_", " ")}).`);
      await reload();
    } finally {
      setSavingUpdate(false);
    }
  }

  async function retryOutbox(eventId?: string) {
    setLoading(true);
    setFeedback(null);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/admin/crm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "RETRY_OUTBOX", ...(eventId ? { eventId } : {}) }),
      });
      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(json?.error ?? "Retry failed.");
        return;
      }
      setFeedback(
        `Outbox processed: ${json.processed} checked (${json.sent} sent, ${json.devCaptured} dev-captured, ${json.notConfigured} not-configured, ${json.failed} failed).`
      );
      await reload();
    } finally {
      setLoading(false);
    }
  }

  async function createDraftFromListingRequest(enquiryId: string) {
    setCreatingDraft(true);
    setErrorMsg(null);
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/crm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "CREATE_DRAFT_FROM_REQUEST",
          enquiryId,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(
          json?.error ?? json?.message ?? "Could not create draft property from listing request."
        );
        return;
      }
      setCreatedDraftMap((prev) => ({
        ...prev,
        [enquiryId]: {
          propertyId: json.propertyId,
          referenceCode: json.referenceCode,
          editHref: json.editHref ?? `/admin/properties/${json.propertyId}/edit`,
        },
      }));
      setFeedback(
        json.alreadyCreated
          ? `Linked existing draft property (${json.referenceCode}). Complete details before publishing.`
          : `Created unpublished Draft Property ${json.referenceCode}. It will stay hidden from public search until verified and published.`
      );
      await reload();
    } catch {
      setErrorMsg("Network error while creating draft property.");
    } finally {
      setCreatingDraft(false);
    }
  }

  function exportCsv() {
    const headers = [
      "ID",
      "Category",
      "Enquirer Name",
      "Masked Phone",
      "Masked Email",
      "Property / Subject",
      "Reference",
      "Status",
      "Follow-Up Date",
      "Admin Note",
      "Received At (IST)",
    ];
    const rows = data.enquiries.items.map((item) => {
      const catLabel =
        item.source === "LISTING_REQUEST"
          ? "LISTING_REQUEST"
          : item.intent === "CALLBACK_REQUEST"
            ? "CALLBACK_REQUEST"
            : item.intent;
      return [
        item.id,
        catLabel,
        item.buyerName,
        item.maskedPhone,
        item.maskedEmail,
        item.propertyTitle ?? "",
        item.propertyRef ?? "",
        item.status,
        item.nextFollowUpAt ? formatIst(item.nextFollowUpAt) : "",
        (item.adminNote ?? "").replace(/\r?\n/g, " "),
        formatIst(item.createdAt),
      ]
        .map((cell) => escapeCsvCellSafe(cell))
        .join(",");
    });
    const csv = [headers.join(","), ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `property25-enquiries-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  const counts = data.counts ?? {
    totalEnquiries: data.enquiries.totalCount,
    newEnquiries: 0,
    callbackRequests: 0,
    listingRequests: 0,
  };

  const hasActiveFilters =
    Boolean(q.trim()) ||
    status !== "ALL" ||
    category !== "ALL" ||
    visitStatus !== "ALL" ||
    outboxStatus !== "ALL";

  const clearFilters = () => {
    setQ("");
    setStatus("ALL");
    setCategory("ALL");
    setVisitStatus("ALL");
    setOutboxStatus("ALL");
    void reload({
      q: "",
      status: "ALL",
      category: "ALL",
      visitStatus: "ALL",
      outboxStatus: "ALL",
    });
  };

  return (
    <AdminShell
      title={title}
      eyebrow="Enquiries, Callbacks & Listing Requests"
      description={description}
      actions={
        tab === "enquiries" && data.enquiries.items.length > 0 ? (
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={exportCsv}
            className="gap-1.5"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Export CSV</span>
          </Button>
        ) : undefined
      }
    >
      <div className="space-y-5">
        {errorMsg ? (
          <AdminErrorState
            title="Enquiry workspace error"
            message={errorMsg}
            onRetry={() => void reload()}
          />
        ) : null}

        {feedback ? (
          <div
            role="status"
            className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-900"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
            <span>{feedback}</span>
          </div>
        ) : null}

        {/* Interactive Operational Summary KPIs */}
        <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
          <AdminKpiCard
            label="Total Submissions"
            value={counts.totalEnquiries.toLocaleString("en-IN")}
            detail="All enquiries & requests"
            icon={MessageSquare}
            active={tab === "enquiries" && category === "ALL"}
            onClick={() => {
              setTab("enquiries");
              setCategory("ALL");
              void reload({ category: "ALL" });
            }}
          />
          <AdminKpiCard
            label="New / Unread"
            value={counts.newEnquiries.toLocaleString("en-IN")}
            detail="Awaiting first response"
            icon={Clock}
            tone={counts.newEnquiries > 0 ? "warning" : "default"}
            active={tab === "enquiries" && status === "NEW"}
            onClick={() => {
              setTab("enquiries");
              setStatus("NEW");
              void reload({ status: "NEW" });
            }}
          />
          <AdminKpiCard
            label="Callback Requests"
            value={counts.callbackRequests.toLocaleString("en-IN")}
            detail="Preferred callback windows"
            icon={PhoneCall}
            tone="accent"
            active={tab === "enquiries" && category === "CALLBACKS"}
            onClick={() => {
              setTab("enquiries");
              setCategory("CALLBACKS");
              void reload({ category: "CALLBACKS" });
            }}
          />
          <AdminKpiCard
            label="Listing Requests"
            value={counts.listingRequests.toLocaleString("en-IN")}
            detail="Public owner/broker intake"
            icon={Inbox}
            active={tab === "enquiries" && category === "LISTING_REQUESTS"}
            onClick={() => {
              setTab("enquiries");
              setCategory("LISTING_REQUESTS");
              void reload({ category: "LISTING_REQUESTS" });
            }}
          />
        </div>

        {/* Privacy Banner & Workspace Section Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface px-4 py-3 text-xs shadow-subtle">
          <div className="flex items-center gap-2 text-muted-foreground">
            <ShieldCheck className="h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
            <span>
              Contact phone numbers and emails are masked by default. Super Admin reveal actions are written to immutable audit logs.
            </span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            <Button
              type="button"
              size="sm"
              variant={tab === "enquiries" ? "default" : "outline"}
              onClick={() => setTab("enquiries")}
              className="h-8 text-xs"
            >
              Enquiries &amp; Requests ({data.enquiries.totalCount})
            </Button>
            <Button
              type="button"
              size="sm"
              variant={tab === "visits" ? "default" : "outline"}
              onClick={() => setTab("visits")}
              className="h-8 text-xs"
            >
              Site Visits ({data.visits.length})
            </Button>
            <Button
              type="button"
              size="sm"
              variant={tab === "outbox" ? "default" : "outline"}
              onClick={() => setTab("outbox")}
              className="h-8 text-xs"
            >
              Notification Outbox ({data.outbox.length})
            </Button>
          </div>
        </div>

        {/* Category Pills + Search & Filter Toolbar */}
        {tab === "enquiries" ? (
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: "ALL", label: "All Submissions" },
                { id: "PROPERTY_ENQUIRIES", label: "Property Enquiries" },
                { id: "CALLBACKS", label: "Callback Requests" },
                { id: "LISTING_REQUESTS", label: "Property Listing Requests" },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setCategory(item.id);
                  void reload({ category: item.id });
                }}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  category === item.id
                    ? "bg-primary text-white shadow-subtle"
                    : "border border-border bg-surface text-muted-foreground hover:border-accent/40 hover:text-primary"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        ) : null}

        <AdminDataTableToolbar
          searchValue={q}
          onSearchChange={setQ}
          onSearchSubmit={() => void reload({ q })}
          searchPlaceholder="Search name, phone, email, property title or Ref code..."
          searchLabel="Search enquiries and listing requests"
          hasActiveFilters={hasActiveFilters}
          onClearFilters={clearFilters}
          filters={
            tab === "enquiries" ? (
              <select
                aria-label="Filter by enquiry status"
                value={status}
                onChange={(e) => {
                  setStatus(e.target.value);
                  void reload({ status: e.target.value });
                }}
                className="h-9 rounded-lg border border-border bg-surface px-3 text-xs font-medium text-primary focus:border-accent focus:outline-none"
              >
                <option value="ALL">All Statuses</option>
                {LEAD_PIPELINE_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s === "CLOSED_WON" ? "Resolved" : s.replaceAll("_", " ")}
                  </option>
                ))}
              </select>
            ) : tab === "visits" ? (
              <select
                aria-label="Filter by site visit status"
                value={visitStatus}
                onChange={(e) => {
                  setVisitStatus(e.target.value);
                  void reload({ visitStatus: e.target.value });
                }}
                className="h-9 rounded-lg border border-border bg-surface px-3 text-xs font-medium text-primary focus:border-accent focus:outline-none"
              >
                <option value="ALL">All Visit Statuses</option>
                {SITE_VISIT_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s.replaceAll("_", " ")}
                  </option>
                ))}
              </select>
            ) : (
              <select
                aria-label="Filter by outbox status"
                value={outboxStatus}
                onChange={(e) => {
                  setOutboxStatus(e.target.value);
                  void reload({ outboxStatus: e.target.value });
                }}
                className="h-9 rounded-lg border border-border bg-surface px-3 text-xs font-medium text-primary focus:border-accent focus:outline-none"
              >
                <option value="ALL">All Outbox States</option>
                {["PENDING", "SENT", "DEV_CAPTURED", "NOT_CONFIGURED", "FAILED", "DEAD_LETTER"].map(
                  (s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  )
                )}
              </select>
            )
          }
          actions={
            <>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={loading}
                onClick={() => void reload()}
                className="h-9 text-xs"
              >
                {loading ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  "Search / Refresh"
                )}
              </Button>
              {tab === "outbox" ? (
                <Button
                  type="button"
                  size="sm"
                  variant="accent"
                  disabled={loading}
                  onClick={() => void retryOutbox()}
                  className="h-9 gap-1.5 text-xs"
                >
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Process Outbox Batch</span>
                </Button>
              ) : null}
            </>
          }
        />

        {/* Enquiries / Listing Requests / Callbacks Table */}
        {tab === "enquiries" ? (
          data.enquiries.items.length === 0 ? (
            <AdminEmptyState
              icon={MessageSquare}
              title="No enquiries match the current filters"
              description="Adjust your search query or reset filters to inspect all property enquiries, callback requests, and listing requests."
              primaryAction={
                hasActiveFilters
                  ? { label: "Clear Filters", onClick: clearFilters }
                  : undefined
              }
            />
          ) : (
            <Card className="overflow-hidden border-border bg-surface shadow-subtle">
              {isMobileViewport ? (
                <div
                  data-testid="admin-enquiries-mobile-cards"
                  className="divide-y divide-border"
                >
                  {data.enquiries.items.map((row) => {
                    const revealed = revealedContacts[row.id];
                    const isListingReq = row.source === "LISTING_REQUEST";
                    const isCallback = row.intent === "CALLBACK_REQUEST";
                    return (
                      <div key={row.id} className="space-y-2.5 p-4 text-xs">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="font-display text-sm font-bold text-primary">
                              {row.buyerName}
                            </p>
                            <p className="mt-0.5 font-mono text-[11px] text-muted-foreground">
                              {revealed ? revealed.guestPhone : row.maskedPhone} ·{" "}
                              {revealed ? revealed.guestEmail : row.maskedEmail}
                            </p>
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <AdminStatusBadge status={row.status} />
                            {isListingReq ? (
                              <Badge variant="accent" className="text-[10px]">
                                Listing Request
                              </Badge>
                            ) : isCallback ? (
                              <Badge variant="warning" className="text-[10px]">
                                Callback
                              </Badge>
                            ) : null}
                          </div>
                        </div>

                        <div>
                          <p className="font-semibold text-primary">
                            {row.propertyTitle ?? "General Inquiry / Listing Request"}
                          </p>
                          <p className="mt-0.5 text-[11px] text-muted-foreground">
                            {formatIst(row.createdAt)}
                            {row.propertyRef ? ` · Ref: ${row.propertyRef}` : ""}
                          </p>
                          {row.message ? (
                            <p className="mt-1 line-clamp-2 text-[11px] text-muted-foreground">
                              {row.message}
                            </p>
                          ) : null}
                        </div>

                        <div className="flex flex-wrap items-center gap-2 pt-1">
                          {data.canRevealSensitiveContacts && !revealed ? (
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              disabled={loading}
                              onClick={() => void revealContact(row.id)}
                              className="h-10 gap-1 px-3 text-xs"
                            >
                              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Reveal</span>
                            </Button>
                          ) : null}
                          {row.status === "NEW" ? (
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              disabled={savingUpdate}
                              onClick={() =>
                                void updateEnquiry(row.id, { status: "CONTACTED" })
                              }
                              className="h-10 px-3 text-xs"
                            >
                              Mark Contacted
                            </Button>
                          ) : null}
                          <Button
                            type="button"
                            size="sm"
                            variant="accent"
                            onClick={() => openEnquiryDrawer(row)}
                            className="h-10 flex-1 px-3 text-xs font-semibold"
                          >
                            View / Manage
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[920px] border-collapse text-left text-xs">
                  <thead className="border-b border-border bg-section/60 text-[11px] uppercase tracking-wider text-muted-foreground">
                    <tr>
                      <th className="px-4 py-3 font-semibold">Enquirer &amp; Contact</th>
                      <th className="px-4 py-3 font-semibold">Property / Request Details</th>
                      <th className="px-4 py-3 font-semibold">Status &amp; Follow-Up</th>
                      <th className="px-4 py-3 font-semibold">Received (IST)</th>
                      <th className="px-4 py-3 text-right font-semibold">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {data.enquiries.items.map((row) => {
                      const revealed = revealedContacts[row.id];
                      const isListingReq = row.source === "LISTING_REQUEST";
                      const isCallback = row.intent === "CALLBACK_REQUEST";

                      return (
                        <tr
                          key={row.id}
                          className="align-top transition-colors hover:bg-section/50"
                        >
                          <td className="px-4 py-3.5">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => openEnquiryDrawer(row)}
                                className="font-semibold text-primary transition-colors hover:text-accent"
                              >
                                {row.buyerName}
                              </button>
                              {isListingReq ? (
                                <Badge variant="accent" className="text-[10px]">
                                  Listing Request
                                </Badge>
                              ) : isCallback ? (
                                <Badge variant="warning" className="text-[10px]">
                                  Callback
                                </Badge>
                              ) : (
                                <Badge variant="secondary" className="text-[10px]">
                                  {row.intent.replaceAll("_", " ")}
                                </Badge>
                              )}
                            </div>
                            <p className="mt-1 font-mono text-[11px] text-muted-foreground">
                              {revealed ? revealed.guestPhone : row.maskedPhone}
                            </p>
                            <p className="text-[11px] text-muted-foreground">
                              {revealed ? revealed.guestEmail : row.maskedEmail}
                            </p>
                            {row.preferredCallbackTime ? (
                              <p className="mt-1 inline-flex items-center gap-1 text-[11px] font-medium text-accent">
                                <PhoneCall className="h-3 w-3" aria-hidden="true" />
                                <span>{row.preferredCallbackTime}</span>
                              </p>
                            ) : null}
                          </td>

                          <td className="max-w-md px-4 py-3.5">
                            <p className="font-semibold text-primary">
                              {row.propertyTitle ?? "General Inquiry / Listing Request"}
                            </p>
                            {row.propertyRef ? (
                              <p className="font-mono text-[11px] text-muted-foreground">
                                Ref: {row.propertyRef}
                              </p>
                            ) : null}
                            {row.message ? (
                              <p className="mt-1.5 line-clamp-2 whitespace-pre-line text-[11px] leading-relaxed text-muted-foreground">
                                {row.message}
                              </p>
                            ) : null}
                            {row.adminNote ? (
                              <p className="mt-1.5 rounded-lg border border-border bg-section px-2.5 py-1.5 text-[11px] text-primary">
                                <strong>Note:</strong> {row.adminNote}
                              </p>
                            ) : null}
                          </td>

                          <td className="px-4 py-3.5">
                            <div className="space-y-1.5">
                              <AdminStatusBadge status={row.status} />
                              {row.nextFollowUpAt ? (
                                <p className="text-[11px] font-medium text-accent">
                                  Follow-up: {formatIst(row.nextFollowUpAt)}
                                </p>
                              ) : null}
                            </div>
                          </td>

                          <td className="whitespace-nowrap px-4 py-3.5 text-muted-foreground">
                            {formatIst(row.createdAt)}
                          </td>

                          <td className="whitespace-nowrap px-4 py-3.5 text-right">
                            <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                              {data.canRevealSensitiveContacts && !revealed ? (
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="outline"
                                  disabled={loading}
                                  onClick={() => void revealContact(row.id)}
                                  className="h-7 gap-1 px-2 text-[11px]"
                                >
                                  <Eye className="h-3 w-3" aria-hidden="true" />
                                  <span>Reveal</span>
                                </Button>
                              ) : null}

                              {row.status === "NEW" ? (
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="outline"
                                  disabled={savingUpdate}
                                  onClick={() =>
                                    void updateEnquiry(row.id, { status: "CONTACTED" })
                                  }
                                  className="h-7 px-2 text-[11px]"
                                >
                                  Mark Contacted
                                </Button>
                              ) : null}

                              <Button
                                type="button"
                                size="sm"
                                variant="accent"
                                onClick={() => openEnquiryDrawer(row)}
                                className="h-7 px-2.5 text-[11px]"
                              >
                                View / Manage
                              </Button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                </div>
              )}
            </Card>
          )
        ) : tab === "visits" ? (
          <Card className="border-border bg-surface shadow-subtle">
            <CardHeader className="border-b border-border py-4">
              <CardTitle className="flex items-center gap-2 font-display text-base text-primary">
                <CalendarClock className="h-4 w-4 text-accent" aria-hidden="true" />
                <span>Platform Site Visits</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="divide-y divide-border p-0 text-xs">
              {data.visits.length === 0 ? (
                <div className="p-6">
                  <AdminEmptyState
                    icon={CalendarClock}
                    title="No site visits recorded yet"
                    description="Scheduled property site visits will appear here once submitted."
                  />
                </div>
              ) : (
                data.visits.map((v) => (
                  <div
                    key={v.id}
                    className="flex flex-wrap items-center justify-between gap-3 p-4 hover:bg-section/50"
                  >
                    <div>
                      <p className="font-semibold text-primary">{v.propertyTitle}</p>
                      <p className="text-[11px] text-muted-foreground">
                        {v.propertyRef} · {formatIst(v.scheduledAt)} IST
                        {v.requestedWindow ? ` (${v.requestedWindow})` : ""}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      {v.assignedAgentName ? (
                        <Badge variant="secondary">{v.assignedAgentName}</Badge>
                      ) : null}
                      <AdminStatusBadge status={v.status} />
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        ) : (
          <Card className="border-border bg-surface shadow-subtle">
            <CardHeader className="border-b border-border py-4">
              <CardTitle className="flex items-center gap-2 font-display text-base text-primary">
                <BellRing className="h-4 w-4 text-accent" aria-hidden="true" />
                <span>Durable Notification Outbox</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="divide-y divide-border p-0 text-xs">
              {data.outbox.length === 0 ? (
                <div className="p-6">
                  <AdminEmptyState
                    icon={BellRing}
                    title="No outbox events queued"
                    description="Enquiry and workflow notification deliveries will appear here."
                  />
                </div>
              ) : (
                data.outbox.map((ev) => (
                  <div
                    key={ev.id}
                    className="flex flex-wrap items-center justify-between gap-3 p-4 hover:bg-section/50"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <Badge variant="secondary">{ev.channel}</Badge>
                        <span className="font-semibold text-primary">{ev.eventType}</span>
                        <AdminStatusBadge status={ev.status} />
                      </div>
                      <p className="text-[11px] text-muted-foreground">
                        {ev.entityType} ({ev.entityId}) · Attempts: {ev.attemptCount}
                        {ev.providerName ? ` · Provider: ${ev.providerName}` : ""}
                      </p>
                      {ev.lastError ? (
                        <p className="text-[11px] text-amber-700">Detail: {ev.lastError}</p>
                      ) : null}
                    </div>
                    {(ev.status === "FAILED" ||
                      ev.status === "DEAD_LETTER" ||
                      ev.status === "NOT_CONFIGURED") ? (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={loading}
                        onClick={() => void retryOutbox(ev.id)}
                      >
                        Retry
                      </Button>
                    ) : null}
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        )}
      </div>

      {/* Enquiry & Listing Request Detail Slide Drawer */}
      <AdminSlideDrawer
        open={Boolean(selectedEnquiry)}
        onClose={() => setSelectedEnquiryId(null)}
        title={selectedEnquiry?.buyerName ?? "Enquiry Details"}
        subtitle={
          selectedEnquiry
            ? `Received ${formatIst(selectedEnquiry.createdAt)} IST · ${
                selectedEnquiry.propertyRef ?? selectedEnquiry.source
              }`
            : undefined
        }
        badge={
          selectedEnquiry ? (
            <>
              <AdminStatusBadge status={selectedEnquiry.status} />
              <Badge variant="outline" className="text-[10px]">
                {selectedEnquiry.source === "LISTING_REQUEST"
                  ? "Listing Request"
                  : selectedEnquiry.intent.replaceAll("_", " ")}
              </Badge>
            </>
          ) : null
        }
        testId="enquiry-detail-drawer"
        footer={
          selectedEnquiry ? (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setSelectedEnquiryId(null)}
              >
                Close
              </Button>
              <div className="flex flex-wrap items-center gap-2">
                {selectedEnquiry.status !== "CLOSED_WON" ? (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={savingUpdate}
                    onClick={() =>
                      void updateEnquiry(
                        selectedEnquiry.id,
                        {
                          status: "CLOSED_WON",
                          adminNote: editNote.trim() || null,
                          nextFollowUpAt: editFollowUpDate
                            ? new Date(editFollowUpDate).toISOString()
                            : null,
                        },
                        true
                      )
                    }
                  >
                    Mark Resolved
                  </Button>
                ) : null}
                <Button
                  type="button"
                  size="sm"
                  variant="accent"
                  disabled={savingUpdate}
                  onClick={() =>
                    void updateEnquiry(
                      selectedEnquiry.id,
                      {
                        status: editStatus,
                        adminNote: editNote.trim() || null,
                        nextFollowUpAt: editFollowUpDate
                          ? new Date(editFollowUpDate).toISOString()
                          : null,
                      },
                      true
                    )
                  }
                >
                  {savingUpdate ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  ) : null}
                  <span>Save Update</span>
                </Button>
              </div>
            </div>
          ) : null
        }
      >
        {selectedEnquiry ? (
          <div className="space-y-5">
            {/* Contact Info Card with Audited Reveal */}
            <div className="rounded-xl border border-border bg-section/60 p-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  Contact Information
                </h3>
                {data.canRevealSensitiveContacts && !revealedContacts[selectedEnquiry.id] ? (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={loading}
                    onClick={() => void revealContact(selectedEnquiry.id)}
                    className="h-7 gap-1 px-2.5 text-[11px]"
                  >
                    <Eye className="h-3 w-3" aria-hidden="true" />
                    <span>Reveal Contact</span>
                  </Button>
                ) : null}
              </div>

              <div className="mt-3 space-y-2 text-xs">
                <p className="flex items-center gap-2 font-mono font-semibold text-primary">
                  <PhoneCall className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                  <span>
                    {revealedContacts[selectedEnquiry.id]?.guestPhone ??
                      selectedEnquiry.maskedPhone}
                  </span>
                </p>
                <p className="flex items-center gap-2 text-muted-foreground">
                  <Mail className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                  <span>
                    {revealedContacts[selectedEnquiry.id]?.guestEmail ??
                      selectedEnquiry.maskedEmail}
                  </span>
                </p>
                {selectedEnquiry.preferredCallbackTime ? (
                  <p className="text-[11px] font-medium text-accent">
                    Preferred Callback Window: {selectedEnquiry.preferredCallbackTime}
                  </p>
                ) : null}
              </div>
            </div>

            {/* Related Property & Visitor Message */}
            <div className="space-y-3 rounded-xl border border-border bg-surface p-4 text-xs">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Related Property / Subject
                </p>
                <p className="mt-1 text-sm font-bold text-primary">
                  {selectedEnquiry.propertyTitle ?? "Listing Request / General Enquiry"}
                </p>
                {selectedEnquiry.propertyRef ? (
                  <p className="font-mono text-[11px] text-muted-foreground">
                    Ref: {selectedEnquiry.propertyRef}
                  </p>
                ) : null}
              </div>

              {selectedEnquiry.message ? (
                <div className="border-t border-border pt-3">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Submitted Message
                  </p>
                  <p className="mt-1.5 whitespace-pre-line text-xs leading-relaxed text-muted-foreground">
                    {selectedEnquiry.message}
                  </p>
                </div>
              ) : null}
            </div>

            {/* Listing Request → Unpublished Draft Conversion (UI-17 Phase 36) */}
            {selectedEnquiry.source === "LISTING_REQUEST" ? (
              <div className="space-y-3 rounded-xl border border-accent/25 bg-accent/[0.04] p-4 text-xs">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-accent">
                      Listing Request Onboarding
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                      Convert this submission into an{" "}
                      <strong className="text-primary">unpublished Draft Property</strong> for
                      verification. Drafts never appear in public search until published.
                    </p>
                  </div>
                </div>

                {(() => {
                  const createdDraft = createdDraftMap[selectedEnquiry.id];
                  const linkedPropertyId =
                    createdDraft?.propertyId ?? selectedEnquiry.propertyId;
                  if (linkedPropertyId) {
                    return (
                      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2">
                        <span className="font-semibold text-emerald-900">
                          Draft Ready
                          {createdDraft?.referenceCode
                            ? ` · ${createdDraft.referenceCode}`
                            : ""}
                        </span>
                        <Button asChild size="sm" variant="accent" className="h-8 gap-1 text-xs">
                          <Link
                            href={
                              createdDraft?.editHref ??
                              `/admin/properties/${linkedPropertyId}/edit`
                            }
                          >
                            <span>Open Draft Property Editor</span>
                            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                          </Link>
                        </Button>
                      </div>
                    );
                  }
                  return (
                    <Button
                      type="button"
                      size="sm"
                      variant="accent"
                      data-testid="create-draft-from-request-btn"
                      disabled={creatingDraft}
                      onClick={() => void createDraftFromListingRequest(selectedEnquiry.id)}
                      className="gap-1.5"
                    >
                      {creatingDraft ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                      ) : (
                        <FilePlus2 className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      <span>Create Draft Property</span>
                    </Button>
                  );
                })()}
              </div>
            ) : null}

            {/* Workflow Status, Follow-Up & Internal Notes */}
            <div className="space-y-4 rounded-xl border border-border bg-surface p-4">
              <h3 className="font-display text-sm font-bold text-primary">
                Workflow &amp; Follow-Up
              </h3>

              <AdminFormField label="Enquiry Status" htmlFor="drawer-enquiry-status">
                <select
                  id="drawer-enquiry-status"
                  value={editStatus}
                  onChange={(e) => setEditStatus(e.target.value as LeadStatusValue)}
                  className="h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm text-primary focus:border-accent focus:outline-none"
                >
                  {LEAD_PIPELINE_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s === "CLOSED_WON"
                        ? "Resolved (Closed Won)"
                        : s.replaceAll("_", " ")}
                    </option>
                  ))}
                </select>
              </AdminFormField>

              <AdminFormField
                label="Next Follow-Up Date & Time"
                htmlFor="drawer-enquiry-followup"
              >
                <input
                  id="drawer-enquiry-followup"
                  type="datetime-local"
                  value={editFollowUpDate}
                  onChange={(e) => setEditFollowUpDate(e.target.value)}
                  className="h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm text-primary focus:border-accent focus:outline-none"
                />
              </AdminFormField>

              <AdminFormField
                label="Internal Admin Note"
                htmlFor="drawer-enquiry-note"
                description="Visible only to authorized administrators."
              >
                <textarea
                  id="drawer-enquiry-note"
                  rows={4}
                  value={editNote}
                  onChange={(e) => setEditNote(e.target.value)}
                  placeholder="Record verification findings, callback outcome, or next steps..."
                  className="w-full rounded-lg border border-border bg-surface p-3 text-sm text-primary placeholder:text-muted-foreground focus:border-accent focus:outline-none"
                />
              </AdminFormField>
            </div>
          </div>
        ) : null}
      </AdminSlideDrawer>
    </AdminShell>
  );
}
