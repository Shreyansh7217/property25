"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowRightLeft,
  BarChart3,
  BellRing,
  Building2,
  CalendarClock,
  CheckCircle2,
  Clock,
  Columns3,
  Download,
  ExternalLink,
  Eye,
  FilePlus2,
  History,
  Inbox,
  Kanban,
  Loader2,
  Mail,
  MapPin,
  MessageSquare,
  PhoneCall,
  RefreshCw,
  ShieldCheck,
  Timer,
  UserCheck,
  UserX,
  Users,
} from "lucide-react";
import { escapeCsvCellSafe } from "@/lib/admin/bulk-property-helpers";
import {
  AdminDataTableToolbar,
  AdminEmptyState,
  AdminErrorState,
  AdminFormField,
  AdminSlideDrawer,
} from "@/components/admin/admin-primitives";
import {
  AdminFamilyStatusBadge,
  AdminMetricCard,
  AdminPanel,
} from "@/components/admin/admin-enterprise-primitives";
import { AdminShell } from "@/components/admin/admin-shell";
import {
  AdminCrmSubnav,
  LeadAssignmentDialog,
  LeadIdentityCell,
  LeadPipelineBoard,
  LeadSourceBreakdownTable,
  LeadStatusDistributionChart,
  LockedCrmCapabilitiesCard,
  formatCrmIstDateTime,
  formatCrmVisitTime,
  formatResponseSpeed,
  type CrmSubnavSection,
} from "@/components/admin/crm-management-primitives";
import { formatSafeIndianPrice } from "@/components/admin/property-management-primitives";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useIsMobileViewport } from "@/hooks/use-mobile-viewport";
import { useAdminUrlFilters } from "@/components/admin/use-admin-url-filters";
import { cn } from "@/lib/utils/cn";
import type { listAdminCrmOverview } from "@/modules/crm/admin-service";
import {
  LEAD_PIPELINE_STATUSES,
  SITE_VISIT_STATUSES,
  type LeadStatusValue,
} from "@/validations/crm";
import { formatCodeWords } from "@/lib/property/listing-words";

type RawOverview = Awaited<ReturnType<typeof listAdminCrmOverview>>;
type RawEnquiryItem = RawOverview["enquiries"]["items"][number];

export type AdminCrmOverviewPayload = Omit<
  RawOverview,
  "enquiries" | "counts" | "analytics"
> & {
  counts?: RawOverview["counts"];
  analytics?: RawOverview["analytics"];
  enquiries: {
    totalCount: number;
    page: number;
    pageSize: number;
    items: Array<
      Omit<
        RawEnquiryItem,
        | "message"
        | "timelineNote"
        | "preferredCallbackTime"
        | "preferredContactMethod"
        | "adminNote"
        | "nextFollowUpAt"
        | "propertyPrice"
        | "propertyCity"
        | "propertyLocality"
        | "assignedAgentId"
        | "preferredLocality"
        | "budgetNote"
        | "respondedAt"
        | "leadNotes"
      > & {
        message?: string | null;
        timelineNote?: string | null;
        preferredCallbackTime?: string | null;
        preferredContactMethod?: string | null;
        adminNote?: string | null;
        nextFollowUpAt?: string | null;
        propertyPrice?: number | null;
        propertyCity?: string | null;
        propertyLocality?: string | null;
        assignedAgentId?: string | null;
        preferredLocality?: string | null;
        budgetNote?: string | null;
        respondedAt?: string | null;
        leadNotes?: Array<{
          id: string;
          content: string;
          authorName: string;
          createdAt: string;
        }>;
      }
    >;
  };
};

type EnquiryItem = AdminCrmOverviewPayload["enquiries"]["items"][number];
type EnquiryCategoryFilter =
  | "ALL"
  | "PROPERTY_ENQUIRIES"
  | "CALLBACKS"
  | "LISTING_REQUESTS";
type AssignmentFilter = "ALL" | "ASSIGNED" | "UNASSIGNED";
type DateRangeFilter = "ALL" | "7d" | "30d" | "90d";
export type AdminCrmWorkspaceTab =
  | "enquiries"
  | "pipeline"
  | "followups"
  | "visits"
  | "analytics"
  | "outbox";

export function AdminCrmWorkspace({
  initialData,
  initialTab = "enquiries",
  initialStatus = "ALL",
  initialCategory = "ALL",
  initialAssignment = "ALL",
  initialDateRange = "ALL",
  initialQ = "",
  activeSubnav = "leads",
  skipShell = false,
  title,
  description,
}: {
  initialData: AdminCrmOverviewPayload;
  initialTab?: AdminCrmWorkspaceTab;
  initialStatus?: string;
  initialCategory?: EnquiryCategoryFilter;
  initialAssignment?: AssignmentFilter;
  initialDateRange?: DateRangeFilter;
  initialQ?: string;
  activeSubnav?: CrmSubnavSection;
  skipShell?: boolean;
  title: string;
  description: string;
}) {
  const [data, setData] = React.useState(initialData);
  const [tab, setTab] = React.useState<AdminCrmWorkspaceTab>(initialTab);
  const [q, setQ] = React.useState(initialQ);
  const [status, setStatus] = React.useState(initialStatus);
  const [category, setCategory] = React.useState<EnquiryCategoryFilter>(initialCategory);
  const [assignment, setAssignment] = React.useState<AssignmentFilter>(initialAssignment);
  const [dateRange, setDateRange] = React.useState<DateRangeFilter>(initialDateRange);
  const [visitStatus, setVisitStatus] = React.useState("ALL");
  const [outboxStatus, setOutboxStatus] = React.useState("ALL");
  const [showExtraColumns, setShowExtraColumns] = React.useState(false);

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
  const [movingStageId, setMovingStageId] = React.useState<string | null>(null);

  // Controlled Lead Assignment Dialog state
  const [assignTarget, setAssignTarget] = React.useState<{
    enquiryId: string;
    buyerName: string;
    propertyTitle: string;
    currentAgentId: string | null;
    currentAgentName: string | null;
  } | null>(null);
  const [assignBusy, setAssignBusy] = React.useState(false);

  const isMobileViewport = useIsMobileViewport(767);

  useAdminUrlFilters(
    {
      tab: activeSubnav === "leads" && tab !== "enquiries" ? tab : null,
      q: q.trim(),
      status: status === "ALL" ? null : status,
      category: activeSubnav === "enquiries" && category !== "ALL" ? category : null,
      assignment: assignment === "ALL" ? null : assignment,
      dateRange: activeSubnav === "leads" && dateRange !== "ALL" ? dateRange : null,
    },
    !skipShell,
    (saved) => {
      const restored = {
        q: saved.q ?? "",
        status: saved.status ?? "ALL",
        category: (saved.category ?? "ALL") as EnquiryCategoryFilter,
        assignment: (saved.assignment ?? "ALL") as AssignmentFilter,
        dateRange: (saved.dateRange ?? "ALL") as DateRangeFilter,
      };
      if (saved.tab) setTab(saved.tab as AdminCrmWorkspaceTab);
      setQ(restored.q);
      setStatus(restored.status);
      setCategory(restored.category);
      setAssignment(restored.assignment);
      setDateRange(restored.dateRange);
      void reload(restored);
    }
  );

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

  function openAssignDialog(row: EnquiryItem) {
    setAssignTarget({
      enquiryId: row.id,
      buyerName: row.buyerName,
      propertyTitle: row.propertyTitle ?? "General Inquiry / Listing Request",
      currentAgentId: row.assignedAgentId ?? null,
      currentAgentName: row.assignedAgentName ?? null,
    });
  }

  const reloadIdRef = React.useRef(0);

  async function reload(overrides?: {
    q?: string;
    status?: string;
    category?: EnquiryCategoryFilter;
    assignment?: AssignmentFilter;
    dateRange?: DateRangeFilter;
    visitStatus?: string;
    outboxStatus?: string;
  }) {
    const requestId = ++reloadIdRef.current;
    setLoading(true);
    setErrorMsg(null);
    try {
      const params = new URLSearchParams();
      const nextQ = overrides?.q ?? q;
      const nextStatus = overrides?.status ?? status;
      const nextCategory = overrides?.category ?? category;
      const nextAssignment = overrides?.assignment ?? assignment;
      const nextDateRange = overrides?.dateRange ?? dateRange;
      const nextVisit = overrides?.visitStatus ?? visitStatus;
      const nextOutbox = overrides?.outboxStatus ?? outboxStatus;

      if (nextQ.trim()) params.set("q", nextQ.trim());
      if (nextStatus !== "ALL") params.set("status", nextStatus);
      if (nextCategory !== "ALL") params.set("category", nextCategory);
      if (nextAssignment !== "ALL") params.set("assignment", nextAssignment);
      if (nextDateRange !== "ALL") params.set("dateRange", nextDateRange);
      if (nextVisit !== "ALL") params.set("visitStatus", nextVisit);
      if (nextOutbox !== "ALL") params.set("outboxStatus", nextOutbox);

      const res = await fetch(`/api/admin/crm?${params.toString()}`, { cache: "no-store" });
      // A newer filter or search has already replaced this request.
      if (requestId !== reloadIdRef.current) return;
      if (!res.ok) {
        const errBody = await res.json().catch(() => ({}));
        setErrorMsg(errBody?.message ?? "Could not load enquiry records.");
        return;
      }
      const nextData = await res.json();
      if (requestId !== reloadIdRef.current) return;
      if (nextData && nextData.enquiries && Array.isArray(nextData.enquiries.items)) {
        setData(nextData);
      }
    } catch {
      if (requestId === reloadIdRef.current) {
        setErrorMsg("Could not refresh the enquiries. Check your connection and try again.");
      }
    } finally {
      if (requestId === reloadIdRef.current) setLoading(false);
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
        setErrorMsg(json?.message ?? json?.error ?? "Unable to reveal contact.");
        return;
      }
      setRevealedContacts((prev) => ({ ...prev, [enquiryId]: json }));
      setFeedback("Contact shown. This was recorded in the audit log.");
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
    setMovingStageId(enquiryId);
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
      setFeedback(`Enquiry updated (Status: ${formatCodeWords(String(json.status))}).`);
      await reload();
    } catch {
      setErrorMsg("Network error while updating lead stage.");
    } finally {
      setSavingUpdate(false);
      setMovingStageId(null);
    }
  }

  async function confirmLeadAssignment(assignedAgentId: string | null, note: string) {
    if (!assignTarget) return;
    setAssignBusy(true);
    setErrorMsg(null);
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/crm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "ASSIGN_LEAD",
          enquiryId: assignTarget.enquiryId,
          assignedAgentId,
          note: note || undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(json?.message ?? json?.error ?? "Unable to update lead assignment.");
        return;
      }
      setAssignTarget(null);
      setFeedback(
        json.assignedAgentName
          ? `Lead assigned to ${json.assignedAgentName} and synchronized across dashboards.`
          : "Lead returned to Unassigned queue (historical assignment preserved)."
      );
      await reload();
    } catch {
      setErrorMsg("Network error while updating lead assignment.");
    } finally {
      setAssignBusy(false);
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
        setErrorMsg(json?.message ?? json?.error ?? "Retry failed.");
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
          json?.message ?? json?.error ?? "Could not create draft property from listing request."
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
      "Assigned Rep",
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
        item.assignedAgentName ?? "Unassigned",
        item.status,
        item.nextFollowUpAt ? formatCrmIstDateTime(item.nextFollowUpAt) : "",
        (item.adminNote ?? "").replace(/\r?\n/g, " "),
        formatCrmIstDateTime(item.createdAt),
      ]
        .map((cell) => escapeCsvCellSafe(cell))
        .join(",");
    });
    const csv = [headers.join(","), ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `property25-crm-leads-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  const counts = data.counts ?? {
    totalEnquiries: data.enquiries.totalCount,
    newEnquiries: 0,
    callbackRequests: 0,
    listingRequests: 0,
  };

  const analytics = data.analytics;
  const fallbackAssigned = data.enquiries.items.filter((i) => Boolean(i.assignedAgentName)).length;
  const fallbackUnassigned = data.enquiries.items.length - fallbackAssigned;
  const fallbackConverted = data.enquiries.items.filter((i) => i.status === "CLOSED_WON").length;

  const assignedCount = analytics?.assignedCount ?? fallbackAssigned;
  const unassignedCount = analytics?.unassignedCount ?? fallbackUnassigned;
  const closedWonCount = analytics?.closedWonCount ?? fallbackConverted;
  const followUpCounts = analytics?.followUpCounts ?? {
    overdue: 0,
    dueToday: 0,
    upcoming: data.enquiries.items.filter((i) => Boolean(i.nextFollowUpAt)).length,
    completed: 0,
  };
  const followUpsDueCount = followUpCounts.overdue + followUpCounts.dueToday;

  // Combine persisted LeadFollowUp records with enquiries having nextFollowUpAt
  const combinedFollowUpRows = React.useMemo(() => {
    const persisted = analytics?.followUps ?? [];
    const seenEnquiryIds = new Set(
      persisted.map((f) => f.enquiryId).filter((id): id is string => Boolean(id))
    );
    const fallbackFromEnquiries = data.enquiries.items
      .filter((e) => Boolean(e.nextFollowUpAt) && !seenEnquiryIds.has(e.id))
      .map((e) => ({
        id: `enq-fu-${e.id}`,
        leadId: e.leadId ?? e.id,
        enquiryId: e.id,
        buyerName: e.buyerName,
        propertyTitle: e.propertyTitle ?? "General Inquiry",
        type: e.intent === "CALLBACK_REQUEST" ? "CALL" : "FOLLOW_UP",
        status: e.status === "CLOSED_WON" ? "COMPLETED" : "SCHEDULED",
        dueAt: e.nextFollowUpAt!,
        note: e.adminNote ?? null,
        assignedToName: e.assignedAgentName ?? null,
      }));
    return [...persisted, ...fallbackFromEnquiries];
  }, [analytics?.followUps, data.enquiries.items]);

  const hasActiveFilters =
    Boolean(q.trim()) ||
    status !== "ALL" ||
    category !== "ALL" ||
    assignment !== "ALL" ||
    dateRange !== "ALL" ||
    visitStatus !== "ALL" ||
    outboxStatus !== "ALL";

  const clearFilters = () => {
    setQ("");
    setStatus("ALL");
    setCategory("ALL");
    setAssignment("ALL");
    setDateRange("ALL");
    setVisitStatus("ALL");
    setOutboxStatus("ALL");
    void reload({
      q: "",
      status: "ALL",
      category: "ALL",
      assignment: "ALL",
      dateRange: "ALL",
      visitStatus: "ALL",
      outboxStatus: "ALL",
    });
  };

  const eligibleAgents = analytics?.eligibleAgents ?? [];
  const canAssignLeads = eligibleAgents.length > 0 || data.canRevealSensitiveContacts;

  const content = (
    <div className="space-y-5">
      <AdminCrmSubnav active={activeSubnav} newBadgeCount={counts.newEnquiries} />

      {errorMsg ? (
        <AdminErrorState
          title="CRM workspace error"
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

      {/* 6 Honest CRM Operational KPI Cards */}
      <section
        aria-label="Central CRM summary metrics"
        className="grid grid-cols-2 gap-3.5 lg:grid-cols-3 2xl:grid-cols-6"
      >
        <AdminMetricCard
          label="Total Leads"
          value={counts.totalEnquiries.toLocaleString("en-IN")}
          supportingText={`${counts.callbackRequests} callbacks · ${counts.listingRequests} listings`}
          icon={<MessageSquare className="h-4 w-4" aria-hidden="true" />}
          tone="brand"
          testId="crm-kpi-total"
        />
        <AdminMetricCard
          label="New Leads"
          value={counts.newEnquiries.toLocaleString("en-IN")}
          supportingText="Awaiting first outreach"
          icon={<Clock className="h-4 w-4" aria-hidden="true" />}
          tone={counts.newEnquiries > 0 ? "warning" : "slate"}
          testId="crm-kpi-new"
        />
        <AdminMetricCard
          label="Unassigned"
          value={unassignedCount.toLocaleString("en-IN")}
          supportingText={`${assignedCount.toLocaleString("en-IN")} assigned to reps`}
          icon={<UserX className="h-4 w-4" aria-hidden="true" />}
          tone={unassignedCount > 0 ? "warning" : "slate"}
          testId="crm-kpi-unassigned"
        />
        <AdminMetricCard
          label="Follow-ups Due"
          value={followUpsDueCount.toLocaleString("en-IN")}
          supportingText={`${followUpCounts.overdue} overdue · ${followUpCounts.dueToday} today`}
          icon={<CalendarClock className="h-4 w-4" aria-hidden="true" />}
          tone={followUpCounts.overdue > 0 ? "danger" : "slate"}
          testId="crm-kpi-followups"
        />
        <AdminMetricCard
          label="Converted"
          value={closedWonCount.toLocaleString("en-IN")}
          supportingText={
            analytics
              ? analytics.conversionRatePct !== null
                ? `${analytics.conversionRatePct}% of ${analytics.eligibleDenominator} eligible`
                : "No eligible leads yet"
              : "Resolved leads"
          }
          icon={<CheckCircle2 className="h-4 w-4" aria-hidden="true" />}
          tone="success"
          testId="crm-kpi-converted"
        />
        <AdminMetricCard
          label={analytics ? "Avg Response" : "Listing Requests"}
          value={
            analytics
              ? formatResponseSpeed(analytics.avgResponseMinutes)
              : counts.listingRequests.toLocaleString("en-IN")
          }
          supportingText={
            analytics
              ? analytics.avgResponseMinutes !== null
                ? "Recorded enquiry responses"
                : "No response timestamps yet"
              : "Owner & broker intake"
          }
          icon={
            analytics ? (
              <Timer className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Inbox className="h-4 w-4" aria-hidden="true" />
            )
          }
          tone="slate"
          testId="crm-kpi-response"
        />
      </section>

      {/* Privacy Notice & Single-Row 6-Tab Workspace Switcher */}
      <div className="space-y-2.5 rounded-xl border border-p25-neutral-200 bg-surface p-3.5 shadow-subtle">
        <div
          role="tablist"
          aria-label="CRM workspace views"
          className="flex flex-wrap items-center gap-1.5"
        >
          {(
            [
              { id: "enquiries", label: `Leads & Enquiries (${data.enquiries.totalCount})`, icon: Users },
              { id: "pipeline", label: "Pipeline Board", icon: Kanban },
              { id: "followups", label: `Follow-ups (${combinedFollowUpRows.length})`, icon: CalendarClock },
              { id: "visits", label: `Site Visits (${data.visits.length})`, icon: MapPin },
              { id: "analytics", label: "Distribution & Analytics", icon: BarChart3 },
              { id: "outbox", label: `Outbox (${data.outbox.length})`, icon: BellRing },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTab(item.id)}
                className={cn(
                  "inline-flex h-8 items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  active
                    ? "border-burgundy-700 bg-burgundy-700 text-white shadow-subtle"
                    : "border-p25-neutral-200 bg-ivory-50/60 text-slate-blue-700 hover:border-burgundy-300 hover:text-p25-neutral-900"
                )}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-start gap-2 border-t border-p25-neutral-100 pt-2.5 text-[11.5px] text-slate-blue-700 sm:items-center">
          <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-burgundy-700 sm:mt-0" aria-hidden="true" />
          <span>
            Contact details are hidden until you ask to see them. Every reveal and reassignment is recorded.
          </span>
        </div>
      </div>

      {/* Quick Operational Segments (Leads & Pipeline Views) */}
      {tab === "enquiries" || tab === "pipeline" ? (
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              {
                id: "ALL_SUBMISSIONS",
                label: "All Leads & Enquiries",
                isActive: category === "ALL" && assignment === "ALL" && status === "ALL",
                onClick: () => {
                  setCategory("ALL");
                  setAssignment("ALL");
                  setStatus("ALL");
                  void reload({ category: "ALL", assignment: "ALL", status: "ALL" });
                },
              },
              {
                id: "UNASSIGNED",
                label: `Unassigned Queue (${unassignedCount})`,
                isActive: assignment === "UNASSIGNED",
                onClick: () => {
                  setAssignment("UNASSIGNED");
                  void reload({ assignment: "UNASSIGNED" });
                },
              },
              {
                id: "NEW_ONLY",
                label: `New / Uncontacted (${counts.newEnquiries})`,
                isActive: status === "NEW",
                onClick: () => {
                  setStatus("NEW");
                  void reload({ status: "NEW" });
                },
              },
              {
                id: "PROPERTY_ENQUIRIES",
                label: "Property Enquiries",
                isActive: category === "PROPERTY_ENQUIRIES",
                onClick: () => {
                  setCategory("PROPERTY_ENQUIRIES");
                  void reload({ category: "PROPERTY_ENQUIRIES" });
                },
              },
              {
                id: "CALLBACKS",
                label: "Callback Requests",
                isActive: category === "CALLBACKS",
                onClick: () => {
                  setCategory("CALLBACKS");
                  void reload({ category: "CALLBACKS" });
                },
              },
              {
                id: "LISTING_REQUESTS",
                label: "Property Listing Requests",
                isActive: category === "LISTING_REQUESTS",
                onClick: () => {
                  setCategory("LISTING_REQUESTS");
                  void reload({ category: "LISTING_REQUESTS" });
                },
              },
              {
                id: "CONVERTED",
                label: "Converted",
                isActive: status === "CLOSED_WON",
                onClick: () => {
                  setStatus("CLOSED_WON");
                  void reload({ status: "CLOSED_WON" });
                },
              },
            ] as const
          ).map((pill) => (
            <button
              key={pill.id}
              type="button"
              onClick={pill.onClick}
              className={cn(
                "rounded-full px-3 py-1.5 text-xs font-semibold transition-colors",
                pill.isActive
                  ? "bg-burgundy-700 text-white shadow-subtle"
                  : "border border-p25-neutral-200 bg-surface text-slate-blue-700 hover:border-burgundy-300 hover:text-p25-neutral-900"
              )}
            >
              {pill.label}
            </button>
          ))}
        </div>
      ) : null}

      {/* Unified Search & Filter Toolbar */}
      {tab !== "followups" && tab !== "analytics" ? (
        <AdminDataTableToolbar
          searchValue={q}
          onSearchChange={setQ}
          onSearchSubmit={() => void reload({ q })}
          searchPlaceholder="Search lead name, phone, email, property title or Ref code..."
          searchLabel="Search enquiries and leads"
          hasActiveFilters={hasActiveFilters}
          onClearFilters={clearFilters}
          filters={
            tab === "enquiries" || tab === "pipeline" ? (
              <>
                <select
                  aria-label="Filter by enquiry status"
                  value={status}
                  onChange={(e) => {
                    setStatus(e.target.value);
                    void reload({ status: e.target.value });
                  }}
                  className="h-9 rounded-lg border border-p25-neutral-200 bg-surface px-2.5 text-xs font-medium text-p25-neutral-900 focus:border-burgundy-700 focus:outline-none"
                >
                  <option value="ALL">All Statuses</option>
                  {LEAD_PIPELINE_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s === "CLOSED_WON" ? "Resolved / Won" : formatCodeWords(s)}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Filter by assignment status"
                  value={assignment}
                  onChange={(e) => {
                    const next = e.target.value as AssignmentFilter;
                    setAssignment(next);
                    void reload({ assignment: next });
                  }}
                  className="h-9 rounded-lg border border-p25-neutral-200 bg-surface px-2.5 text-xs font-medium text-p25-neutral-900 focus:border-burgundy-700 focus:outline-none"
                >
                  <option value="ALL">All Assignments</option>
                  <option value="ASSIGNED">Assigned Only</option>
                  <option value="UNASSIGNED">Unassigned Only</option>
                </select>
                <select
                  aria-label="Filter by date range"
                  value={dateRange}
                  onChange={(e) => {
                    const next = e.target.value as DateRangeFilter;
                    setDateRange(next);
                    void reload({ dateRange: next });
                  }}
                  className="h-9 rounded-lg border border-p25-neutral-200 bg-surface px-2.5 text-xs font-medium text-p25-neutral-900 focus:border-burgundy-700 focus:outline-none"
                >
                  <option value="ALL">All Time</option>
                  <option value="7d">Last 7 Days</option>
                  <option value="30d">Last 30 Days</option>
                  <option value="90d">Last 90 Days</option>
                </select>
              </>
            ) : tab === "visits" ? (
              <select
                aria-label="Filter by site visit status"
                value={visitStatus}
                onChange={(e) => {
                  setVisitStatus(e.target.value);
                  void reload({ visitStatus: e.target.value });
                }}
                className="h-9 rounded-lg border border-p25-neutral-200 bg-surface px-2.5 text-xs font-medium text-p25-neutral-900 focus:border-burgundy-700 focus:outline-none"
              >
                <option value="ALL">All Visit Statuses</option>
                {SITE_VISIT_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {formatCodeWords(s)}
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
                className="h-9 rounded-lg border border-p25-neutral-200 bg-surface px-2.5 text-xs font-medium text-p25-neutral-900 focus:border-burgundy-700 focus:outline-none"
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
              {tab === "enquiries" ? (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => setShowExtraColumns((prev) => !prev)}
                  className="hidden h-9 gap-1.5 text-xs lg:inline-flex"
                >
                  <Columns3 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{showExtraColumns ? "Compact Columns" : "Extra Columns"}</span>
                </Button>
              ) : null}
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
                  "Refresh"
                )}
              </Button>
              {tab === "outbox" ? (
                <Button
                  type="button"
                  size="sm"
                  disabled={loading}
                  onClick={() => void retryOutbox()}
                  className="h-9 gap-1.5 bg-burgundy-700 text-xs text-white hover:bg-burgundy-800"
                >
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Process Outbox Batch</span>
                </Button>
              ) : null}
            </>
          }
        />
      ) : null}

      {/* TAB 1: LEADS & ENQUIRIES TABLE */}
      {tab === "enquiries" ? (
        data.enquiries.items.length === 0 ? (
          <AdminEmptyState
            icon={MessageSquare}
            title="No leads or enquiries match the current filters"
            description="Try another search or clear the filters."
            primaryAction={
              hasActiveFilters
                ? { label: "Clear Filters", onClick: clearFilters }
                : undefined
            }
          />
        ) : (
          <Card className="overflow-hidden border-p25-neutral-200 bg-surface shadow-subtle">
            {isMobileViewport ? (
              <div
                data-testid="admin-enquiries-mobile-cards"
                className="divide-y divide-p25-neutral-200"
              >
                {data.enquiries.items.map((row) => {
                  const revealed = revealedContacts[row.id];
                  const isListingReq = row.source === "LISTING_REQUEST";
                  const isCallback = row.intent === "CALLBACK_REQUEST";
                  const phoneText = revealed ? revealed.guestPhone : row.maskedPhone;
                  const emailText = revealed ? revealed.guestEmail : row.maskedEmail;
                  return (
                    <div key={row.id} className="space-y-3 p-4 text-xs">
                      <div className="flex items-start justify-between gap-2">
                        <LeadIdentityCell
                          buyerName={row.buyerName}
                          contactSubtitle={phoneText}
                          secondaryContact={emailText}
                          priority={row.leadPriority}
                        />
                        <AdminFamilyStatusBadge
                          status={row.status}
                          family="lead"
                          className="shrink-0"
                        />
                      </div>

                      <div className="rounded-lg border border-p25-neutral-200 bg-ivory-50/70 p-2.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <p className="font-semibold text-p25-neutral-900">
                            {row.propertyTitle ?? "General Inquiry / Listing Request"}
                          </p>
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
                        <p className="mt-1 text-[11px] text-slate-blue-700">
                          {formatCrmIstDateTime(row.createdAt)} IST
                          {row.propertyRef ? ` · Ref: ${row.propertyRef}` : ""}
                        </p>
                        <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px] text-slate-blue-700">
                          <span className="inline-flex items-center gap-1 font-medium text-p25-neutral-900">
                            <UserCheck className="h-3 w-3 text-burgundy-700" aria-hidden="true" />
                            {row.assignedAgentName ?? "Unassigned"}
                          </span>
                          {row.budgetNote || row.propertyPrice ? (
                            <span>
                              ·{" "}
                              {row.budgetNote ||
                                (row.propertyPrice
                                  ? formatSafeIndianPrice(row.propertyPrice)
                                  : "")}
                            </span>
                          ) : null}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {canAssignLeads ? (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => openAssignDialog(row)}
                            className="h-10 gap-1 px-3 text-xs"
                          >
                            <ArrowRightLeft className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>{row.assignedAgentName ? "Reassign" : "Assign"}</span>
                          </Button>
                        ) : null}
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
                        <Button
                          type="button"
                          size="sm"
                          onClick={() => openEnquiryDrawer(row)}
                          className="h-10 flex-1 bg-burgundy-700 px-3 text-xs font-semibold text-white hover:bg-burgundy-800"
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
                <table role="table" className="p25-card-table w-full min-w-[1040px] border-collapse text-left text-xs">
                  <thead className="border-b border-p25-neutral-200 bg-ivory-50 text-[10.5px] uppercase tracking-wider text-slate-blue-700">
                    <tr>
                      <th className="w-[215px] px-4 py-3 font-semibold">Contact</th>
                      <th className="min-w-[280px] px-4 py-3 font-semibold">Property &amp; message</th>
                      {showExtraColumns ? (
                        <th className="px-4 py-3 font-semibold">Source &amp; Budget</th>
                      ) : null}
                      <th className="px-4 py-3 font-semibold">Assigned to</th>
                      <th className="px-4 py-3 font-semibold">Status &amp; Follow-up</th>
                      <th className="px-4 py-3 font-semibold">Received (IST)</th>
                      <th className="px-4 py-3 text-right font-semibold">Actions</th>
                    </tr>
                  </thead>
                  <tbody role="rowgroup" className="divide-y divide-p25-neutral-200">
                    {data.enquiries.items.map((row) => {
                      const revealed = revealedContacts[row.id];
                      const isListingReq = row.source === "LISTING_REQUEST";
                      const isCallback = row.intent === "CALLBACK_REQUEST";
                      const phoneText = revealed ? revealed.guestPhone : row.maskedPhone;
                      const emailText = revealed ? revealed.guestEmail : row.maskedEmail;

                      return (
                        <tr role="row"
                          key={row.id}
                          className="align-top transition-colors hover:bg-ivory-50/60"
                        >
                          <td role="cell" className="px-4 py-3.5">
                            <button
                              type="button"
                              onClick={() => openEnquiryDrawer(row)}
                              className="block max-w-[260px] text-left focus-visible:outline-none"
                            >
                              <LeadIdentityCell
                                buyerName={row.buyerName}
                                contactSubtitle={phoneText}
                                secondaryContact={emailText}
                                priority={row.leadPriority}
                              />
                            </button>
                            {row.preferredCallbackTime ? (
                              <p className="mt-1.5 inline-flex items-center gap-1 rounded bg-ivory-100 px-1.5 py-0.5 text-[10.5px] font-medium text-burgundy-700">
                                <PhoneCall className="h-3 w-3" aria-hidden="true" />
                                <span>{row.preferredCallbackTime}</span>
                              </p>
                            ) : null}
                          </td>

                          <td role="cell" data-label="Property & message" className="max-w-sm px-4 py-3.5">
                            <div className="flex flex-wrap items-center gap-1.5">
                              {row.propertyId ? (
                                <Link
                                  href={`/admin/properties/${row.propertyId}`}
                                  className="font-semibold text-p25-neutral-900 hover:text-burgundy-700 hover:underline"
                                >
                                  {row.propertyTitle ?? "Linked Property"}
                                </Link>
                              ) : (
                                <p className="font-semibold text-p25-neutral-900">
                                  {row.propertyTitle ?? "General Inquiry / Listing Request"}
                                </p>
                              )}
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
                                  {formatCodeWords(row.intent)}
                                </Badge>
                              )}
                            </div>
                            <p className="mt-0.5 text-[11px] text-slate-blue-700">
                              {row.propertyRef ? (
                                <span className="font-mono">Ref: {row.propertyRef}</span>
                              ) : null}
                              {row.propertyCity
                                ? `${row.propertyRef ? " · " : ""}${
                                    row.propertyLocality ? `${row.propertyLocality}, ` : ""
                                  }${row.propertyCity}`
                                : ""}
                              {row.propertyPrice
                                ? ` · ${formatSafeIndianPrice(row.propertyPrice)}`
                                : ""}
                            </p>
                            {row.message ? (
                              <p className="mt-1 line-clamp-2 whitespace-pre-line text-[11px] leading-relaxed text-slate-blue-700">
                                {row.message}
                              </p>
                            ) : null}
                            {row.adminNote ? (
                              <p
                                title={row.adminNote}
                                className="mt-1.5 line-clamp-1 rounded-lg border border-p25-neutral-200 bg-ivory-50 px-2.5 py-1 text-[11px] text-p25-neutral-900"
                              >
                                <strong className="text-burgundy-700">Note:</strong> {row.adminNote}
                              </p>
                            ) : null}
                          </td>

                          {showExtraColumns ? (
                            <td role="cell" data-label="Source & Budget" className="px-4 py-3.5 text-[11px] text-slate-blue-700">
                              <p className="font-semibold text-p25-neutral-900">
                                {formatCodeWords(row.source)}
                              </p>
                              <p className="mt-0.5">
                                {row.budgetNote ||
                                  (row.propertyPrice
                                    ? formatSafeIndianPrice(row.propertyPrice)
                                    : "Budget not stated")}
                              </p>
                              {row.preferredLocality ? (
                                <p className="mt-0.5 truncate text-[10.5px]">
                                  Loc: {row.preferredLocality}
                                </p>
                              ) : null}
                            </td>
                          ) : null}

                          <td role="cell" data-label="Assigned to" className="px-4 py-3.5">
                            <div className="space-y-1">
                              {row.assignedAgentName ? (
                                <p className="inline-flex items-center gap-1.5 font-semibold text-p25-neutral-900">
                                  <UserCheck
                                    className="h-3.5 w-3.5 shrink-0 text-emerald-700"
                                    aria-hidden="true"
                                  />
                                  <span>{row.assignedAgentName}</span>
                                </p>
                              ) : (
                                <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10.5px] font-semibold text-amber-900">
                                  Unassigned
                                </span>
                              )}
                              {row.organizationName ? (
                                <p className="text-[11px] text-slate-blue-700">
                                  {row.organizationName}
                                </p>
                              ) : null}
                              {canAssignLeads ? (
                                <button
                                  type="button"
                                  onClick={() => openAssignDialog(row)}
                                  className="block text-[11px] font-semibold text-burgundy-700 hover:underline"
                                >
                                  {row.assignedAgentName ? "Reassign" : "Assign Rep"}
                                </button>
                              ) : null}
                            </div>
                          </td>

                          <td role="cell" data-label="Status & Follow-up" className="px-4 py-3.5">
                            <div className="space-y-1.5">
                              <AdminFamilyStatusBadge status={row.status} family="lead" />
                              {row.nextFollowUpAt ? (
                                <p className="text-[11px] font-medium text-burgundy-700">
                                  Due: {formatCrmIstDateTime(row.nextFollowUpAt)}
                                </p>
                              ) : null}
                            </div>
                          </td>

                          <td role="cell" data-label="Received (IST)" className="whitespace-nowrap px-4 py-3.5 text-slate-blue-700">
                            <p>{formatCrmIstDateTime(row.createdAt)}</p>
                            {row.respondedAt ? (
                              <p className="mt-0.5 text-[10.5px] font-medium text-emerald-800">
                                Responded
                              </p>
                            ) : null}
                          </td>

                          <td role="cell" className="whitespace-nowrap px-4 py-3.5 text-right">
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
                                onClick={() => openEnquiryDrawer(row)}
                                className="h-7 bg-burgundy-700 px-2.5 text-[11px] font-semibold text-white hover:bg-burgundy-800"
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
      ) : tab === "pipeline" ? (
        /* TAB 2: LEAD PIPELINE KANBAN BOARD */
        <AdminPanel
          title="Central Lead Pipeline Board"
          description="Change a lead's stage. The assigned broker or owner sees it too."
          icon={<Kanban className="h-4 w-4" aria-hidden="true" />}
          badge={
            <Badge variant="outline" className="text-[10.5px]">
              {data.enquiries.items.length} visible leads
            </Badge>
          }
        >
          <LeadPipelineBoard
            items={data.enquiries.items.map((item) => ({
              id: item.id,
              leadId: item.leadId,
              buyerName: item.buyerName,
              propertyTitle: item.propertyTitle ?? "General Inquiry / Listing Request",
              propertyPrice: item.propertyPrice ?? null,
              preferredLocality: item.preferredLocality ?? null,
              budgetNote: item.budgetNote ?? null,
              status: item.status,
              leadPriority: item.leadPriority,
              assignedAgentName: item.assignedAgentName ?? null,
              nextFollowUpAt: item.nextFollowUpAt ?? null,
              createdAt: item.createdAt,
            }))}
            busyEnquiryId={movingStageId}
            onInspect={(enquiryId) => {
              const found = data.enquiries.items.find((i) => i.id === enquiryId);
              if (found) openEnquiryDrawer(found);
            }}
            onMoveStage={(enquiryId, nextStatus) =>
              void updateEnquiry(enquiryId, { status: nextStatus })
            }
          />
        </AdminPanel>
      ) : tab === "followups" ? (
        /* TAB 3: FOLLOW-UP OPERATIONS */
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-xl border border-rose-200 bg-rose-50/70 p-3.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-rose-800">
                Overdue
              </p>
              <p className="mt-1 font-display text-2xl font-bold text-rose-900 tabular-nums">
                {followUpCounts.overdue.toLocaleString("en-IN")}
              </p>
            </div>
            <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-amber-900">
                Due Today (IST)
              </p>
              <p className="mt-1 font-display text-2xl font-bold text-amber-900 tabular-nums">
                {followUpCounts.dueToday.toLocaleString("en-IN")}
              </p>
            </div>
            <div className="rounded-xl border border-p25-neutral-200 bg-surface p-3.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-blue-700">
                Upcoming
              </p>
              <p className="mt-1 font-display text-2xl font-bold text-p25-neutral-900 tabular-nums">
                {followUpCounts.upcoming.toLocaleString("en-IN")}
              </p>
            </div>
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-800">
                Completed
              </p>
              <p className="mt-1 font-display text-2xl font-bold text-emerald-900 tabular-nums">
                {followUpCounts.completed.toLocaleString("en-IN")}
              </p>
            </div>
          </div>

          <AdminPanel
            title="Scheduled Follow-up Operations"
            description="Follow-ups and callbacks by date. All times are in IST."
            icon={<CalendarClock className="h-4 w-4" aria-hidden="true" />}
            noPadding
          >
            {combinedFollowUpRows.length === 0 ? (
              <div className="p-6">
                <AdminEmptyState
                  icon={CalendarClock}
                  title="No follow-ups scheduled yet"
                  description="Open a lead and set its next follow-up. It will show here."
                />
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table role="table" className="p25-card-table w-full min-w-[780px] border-collapse text-left text-xs">
                  <thead className="border-b border-p25-neutral-200 bg-ivory-50 text-[10.5px] uppercase tracking-wider text-slate-blue-700">
                    <tr>
                      <th className="px-4 py-2.5 font-semibold">Lead &amp; Property</th>
                      <th className="px-4 py-2.5 font-semibold">Type &amp; Status</th>
                      <th className="px-4 py-2.5 font-semibold">Due Date (IST)</th>
                      <th className="px-4 py-2.5 font-semibold">Assigned Rep</th>
                      <th className="px-4 py-2.5 font-semibold">Note</th>
                      <th className="px-4 py-2.5 text-right font-semibold">Inspect</th>
                    </tr>
                  </thead>
                  <tbody role="rowgroup" className="divide-y divide-p25-neutral-200">
                    {combinedFollowUpRows.map((fu) => {
                      const matchingEnq = fu.enquiryId
                        ? data.enquiries.items.find((e) => e.id === fu.enquiryId)
                        : null;
                      return (
                        <tr role="row" key={fu.id} className="hover:bg-ivory-50/60">
                          <td role="cell" className="px-4 py-3">
                            <p className="font-semibold text-p25-neutral-900">{fu.buyerName}</p>
                            <p className="mt-0.5 text-[11px] text-slate-blue-700">
                              {fu.propertyTitle}
                            </p>
                          </td>
                          <td role="cell" data-label="Type & Status" className="px-4 py-3">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <Badge variant="outline" className="text-[10px]">
                                {fu.type}
                              </Badge>
                              <AdminFamilyStatusBadge status={fu.status} family="lead" />
                            </div>
                          </td>
                          <td role="cell" data-label="Due Date (IST)" className="whitespace-nowrap px-4 py-3 font-medium text-p25-neutral-900">
                            {formatCrmIstDateTime(fu.dueAt)}
                          </td>
                          <td role="cell" data-label="Assigned Rep" className="px-4 py-3 text-slate-blue-700">
                            {fu.assignedToName ?? "Unassigned"}
                          </td>
                          <td role="cell" data-label="Note" className="max-w-xs px-4 py-3 text-slate-blue-700">
                            <span className="line-clamp-2">{fu.note ?? "—"}</span>
                          </td>
                          <td role="cell" className="px-4 py-3 text-right">
                            {matchingEnq ? (
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                onClick={() => openEnquiryDrawer(matchingEnq)}
                                className="h-7 px-2.5 text-[11px]"
                              >
                                Open Lead
                              </Button>
                            ) : (
                              <span className="text-[11px] text-slate-blue-600">—</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </AdminPanel>
        </div>
      ) : tab === "visits" ? (
        /* TAB 4: SITE VISITS */
        <AdminPanel
          title="Platform Site Visits"
          description="A requested visit is not confirmed until the advertiser accepts it."
          icon={<CalendarClock className="h-4 w-4" aria-hidden="true" />}
          noPadding
        >
          {data.visits.length === 0 ? (
            <div className="p-6">
              <AdminEmptyState
                icon={CalendarClock}
                title="No site visits recorded yet"
                description="Visits requested by buyers and tenants will appear here."
              />
            </div>
          ) : (
            <div className="divide-y divide-p25-neutral-200 text-xs">
              {data.visits.map((v) => (
                <div
                  key={v.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 transition-colors hover:bg-ivory-50/60"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-p25-neutral-900">{v.propertyTitle}</p>
                    <p className="mt-0.5 text-[11px] text-slate-blue-700">
                      {v.propertyRef ? <span className="font-mono">{v.propertyRef} · </span> : null}
                      {formatCrmVisitTime(v.scheduledAt, v.requestedWindow, v.status)}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {v.assignedAgentName ? (
                      <span className="inline-flex items-center gap-1 rounded-full border border-p25-neutral-200 bg-ivory-50 px-2.5 py-0.5 text-[11px] font-medium text-p25-neutral-900">
                        <UserCheck className="h-3 w-3 text-burgundy-700" aria-hidden="true" />
                        {v.assignedAgentName}
                      </span>
                    ) : (
                      <span className="rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10.5px] font-semibold text-amber-900">
                        Unassigned
                      </span>
                    )}
                    <AdminFamilyStatusBadge status={v.status} family="lead" />
                  </div>
                </div>
              ))}
            </div>
          )}
        </AdminPanel>
      ) : tab === "analytics" ? (
        /* TAB 5: DISTRIBUTION, SOURCE & CONVERSION ANALYTICS */
        <div className="space-y-5">
          <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
            <AdminPanel
              title="Pipeline Status Distribution"
              description="How many leads are in each stage now."
              icon={<BarChart3 className="h-4 w-4" aria-hidden="true" />}
            >
              <LeadStatusDistributionChart
                distribution={analytics?.statusDistribution ?? {}}
                totalLeads={analytics?.totalLeads ?? 0}
              />
            </AdminPanel>

            <AdminPanel
              title="Lead Source Performance"
              description="Where enquiries came from."
              icon={<Users className="h-4 w-4" aria-hidden="true" />}
            >
              <LeadSourceBreakdownTable rows={analytics?.sourceBreakdown ?? []} />
            </AdminPanel>
          </div>

          <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
            <AdminPanel
              title="Broker Lead Distribution Workload"
              description="Assigned, contacted and converted leads for each person."
              icon={<UserCheck className="h-4 w-4" aria-hidden="true" />}
              className="xl:col-span-2"
              noPadding
            >
              {(analytics?.brokerDistribution ?? []).length === 0 ? (
                <div className="p-6">
                  <AdminEmptyState
                    icon={UserCheck}
                    title="No broker lead assignments yet"
                    description="Assign leads to see how they are shared out."
                  />
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table role="table" className="p25-card-table w-full min-w-[540px] border-collapse text-left text-xs">
                    <thead className="border-b border-p25-neutral-200 bg-ivory-50 text-[10.5px] uppercase tracking-wider text-slate-blue-700">
                      <tr>
                        <th className="px-4 py-2.5 font-semibold">Representative</th>
                        <th className="px-4 py-2.5 font-semibold">Agency</th>
                        <th className="px-4 py-2.5 text-right font-semibold">Assigned</th>
                        <th className="px-4 py-2.5 text-right font-semibold">Contacted</th>
                        <th className="px-4 py-2.5 text-right font-semibold">Converted</th>
                        <th className="px-4 py-2.5 text-right font-semibold">Conv. Share</th>
                      </tr>
                    </thead>
                    <tbody role="rowgroup" className="divide-y divide-p25-neutral-200">
                      {(analytics?.brokerDistribution ?? []).map((b) => {
                        const conv =
                          b.assignedCount > 0
                            ? `${((b.convertedCount / b.assignedCount) * 100).toFixed(1)}%`
                            : "—";
                        return (
                          <tr role="row" key={b.agentId} className="hover:bg-ivory-50/60">
                            <td role="cell" className="px-4 py-3 font-semibold text-p25-neutral-900">
                              {b.agentName}
                            </td>
                            <td role="cell" data-label="Agency" className="px-4 py-3 text-slate-blue-700">
                              {b.agencyName ?? "Independent / Direct"}
                            </td>
                            <td role="cell" data-label="Assigned" className="px-4 py-3 text-right font-semibold tabular-nums text-p25-neutral-900">
                              {b.assignedCount.toLocaleString("en-IN")}
                            </td>
                            <td role="cell" data-label="Contacted" className="px-4 py-3 text-right tabular-nums text-slate-blue-700">
                              {b.contactedCount.toLocaleString("en-IN")}
                            </td>
                            <td role="cell" data-label="Converted" className="px-4 py-3 text-right font-semibold tabular-nums text-emerald-800">
                              {b.convertedCount.toLocaleString("en-IN")}
                            </td>
                            <td role="cell" data-label="Conv. Share" className="px-4 py-3 text-right font-mono tabular-nums text-p25-neutral-900">
                              {conv}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </AdminPanel>

            <AdminPanel
              title="Assignment Audit History"
              description="Latest assignments and reassignments."
              icon={<History className="h-4 w-4" aria-hidden="true" />}
              noPadding
            >
              {(analytics?.assignmentHistory ?? []).length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-blue-700">
                  No assignment history recorded yet.
                </div>
              ) : (
                <ul className="divide-y divide-p25-neutral-200 text-xs">
                  {(analytics?.assignmentHistory ?? []).slice(0, 8).map((entry) => (
                    <li key={entry.id} className="space-y-1 px-4 py-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-p25-neutral-900">
                          {entry.assignedToName}
                        </span>
                        <span
                          className={cn(
                            "rounded-full px-2 py-0.5 text-[10px] font-bold",
                            entry.isActive
                              ? "bg-emerald-50 text-emerald-800"
                              : "bg-p25-neutral-100 text-slate-blue-700"
                          )}
                        >
                          {entry.isActive ? "Active" : "Previous"}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-blue-700">
                        By {entry.assignedByName ?? "Admin"} · {formatCrmIstDateTime(entry.createdAt)}
                      </p>
                      {entry.note ? (
                        <p className="text-[11px] text-p25-neutral-900">{entry.note}</p>
                      ) : null}
                    </li>
                  ))}
                </ul>
              )}
            </AdminPanel>
          </div>

          <LockedCrmCapabilitiesCard />
        </div>
      ) : (
        /* TAB 6: DURABLE NOTIFICATION OUTBOX */
        <AdminPanel
          title="Durable Notification Outbox"
          description="Email and WhatsApp messages about enquiries, and whether they were delivered."
          icon={<BellRing className="h-4 w-4" aria-hidden="true" />}
          noPadding
        >
          {data.outbox.length === 0 ? (
            <div className="p-6">
              <AdminEmptyState
                icon={BellRing}
                title="No outbox events queued"
                description="Messages about enquiries will appear here."
              />
            </div>
          ) : (
            <div className="divide-y divide-p25-neutral-200 text-xs">
              {data.outbox.map((ev) => (
                <div
                  key={ev.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 transition-colors hover:bg-ivory-50/60"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="secondary">{ev.channel}</Badge>
                      <span className="font-semibold text-p25-neutral-900">{ev.eventType}</span>
                      <AdminFamilyStatusBadge status={ev.status} family="support" />
                    </div>
                    <p className="text-[11px] text-slate-blue-700">
                      {ev.entityType} ({ev.entityId}) · Attempts: {ev.attemptCount}
                      {ev.providerName ? ` · Provider: ${ev.providerName}` : ""}
                    </p>
                    {ev.lastError ? (
                      <p className="text-[11px] text-amber-800">Detail: {ev.lastError}</p>
                    ) : null}
                  </div>
                  {ev.status === "FAILED" ||
                  ev.status === "DEAD_LETTER" ||
                  ev.status === "NOT_CONFIGURED" ? (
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
              ))}
            </div>
          )}
        </AdminPanel>
      )}

      {/* Enquiry & Lead Detail Slide Drawer */}
      <AdminSlideDrawer
        open={Boolean(selectedEnquiry)}
        onClose={() => setSelectedEnquiryId(null)}
        title={selectedEnquiry?.buyerName ?? "Enquiry Details"}
        subtitle={
          selectedEnquiry
            ? `Received ${formatCrmIstDateTime(selectedEnquiry.createdAt)} IST · ${
                selectedEnquiry.propertyRef || selectedEnquiry.source
              }`
            : undefined
        }
        badge={
          selectedEnquiry ? (
            <>
              <AdminFamilyStatusBadge status={selectedEnquiry.status} family="lead" />
              <Badge variant="outline" className="text-[10px]">
                {selectedEnquiry.source === "LISTING_REQUEST"
                  ? "Listing Request"
                  : formatCodeWords(selectedEnquiry.intent)}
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
                  className="bg-burgundy-700 text-white hover:bg-burgundy-800"
                >
                  {savingUpdate ? (
                    <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  ) : null}
                  <span>Save Update</span>
                </Button>
              </div>
            </div>
          ) : null
        }
      >
        {selectedEnquiry ? (
          <div className="space-y-4">
            {/* Contact Info Card with Audited Reveal */}
            <div className="rounded-xl border border-p25-neutral-200 bg-ivory-50/70 p-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-blue-700">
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
                <p className="flex items-center gap-2 font-mono font-semibold text-p25-neutral-900">
                  <PhoneCall className="h-3.5 w-3.5 text-burgundy-700" aria-hidden="true" />
                  <span>
                    {revealedContacts[selectedEnquiry.id]?.guestPhone ??
                      selectedEnquiry.maskedPhone}
                  </span>
                </p>
                <p className="flex items-center gap-2 text-slate-blue-700">
                  <Mail className="h-3.5 w-3.5 text-burgundy-700" aria-hidden="true" />
                  <span>
                    {revealedContacts[selectedEnquiry.id]?.guestEmail ??
                      selectedEnquiry.maskedEmail}
                  </span>
                </p>
                {selectedEnquiry.preferredCallbackTime ? (
                  <p className="text-[11px] font-medium text-burgundy-700">
                    Preferred Callback Window: {selectedEnquiry.preferredCallbackTime}
                  </p>
                ) : null}
              </div>
            </div>

            {/* Lead Ownership & Controlled Assignment Card */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-p25-neutral-200 bg-surface p-4 text-xs">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-blue-700">
                  Assigned Representative
                </p>
                <p className="mt-1 font-semibold text-p25-neutral-900">
                  {selectedEnquiry.assignedAgentName ?? "Unassigned"}
                </p>
                {selectedEnquiry.organizationName ? (
                  <p className="text-[11px] text-slate-blue-700">
                    Agency: {selectedEnquiry.organizationName}
                  </p>
                ) : null}
              </div>
              {canAssignLeads ? (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => openAssignDialog(selectedEnquiry)}
                  className="gap-1.5 text-xs"
                >
                  <ArrowRightLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{selectedEnquiry.assignedAgentName ? "Reassign" : "Assign Rep"}</span>
                </Button>
              ) : null}
            </div>

            {/* Related Property, Requirement & Visitor Message */}
            <div className="space-y-3 rounded-xl border border-p25-neutral-200 bg-surface p-4 text-xs">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-blue-700">
                    Related Property / Requirement
                  </p>
                  <p className="mt-1 text-sm font-bold text-p25-neutral-900">
                    {selectedEnquiry.propertyTitle ?? "Listing Request / General Enquiry"}
                  </p>
                  <div className="mt-1 flex flex-wrap gap-2 text-[11px] text-slate-blue-700">
                    {selectedEnquiry.propertyRef ? (
                      <span className="font-mono">Ref: {selectedEnquiry.propertyRef}</span>
                    ) : null}
                    {selectedEnquiry.propertyPrice ? (
                      <span className="font-semibold text-p25-neutral-900">
                        · {formatSafeIndianPrice(selectedEnquiry.propertyPrice)}
                      </span>
                    ) : null}
                    {selectedEnquiry.propertyCity ? (
                      <span>
                        ·{" "}
                        {selectedEnquiry.propertyLocality
                          ? `${selectedEnquiry.propertyLocality}, `
                          : ""}
                        {selectedEnquiry.propertyCity}
                      </span>
                    ) : null}
                  </div>
                </div>
                {selectedEnquiry.propertyId ? (
                  <Button asChild size="sm" variant="outline" className="h-7 shrink-0 gap-1 text-[11px]">
                    <Link href={`/admin/properties/${selectedEnquiry.propertyId}`}>
                      <Building2 className="h-3 w-3" aria-hidden="true" />
                      <span>Listing</span>
                    </Link>
                  </Button>
                ) : null}
              </div>

              {selectedEnquiry.budgetNote || selectedEnquiry.preferredLocality ? (
                <div className="grid grid-cols-2 gap-2 border-t border-p25-neutral-100 pt-2.5 text-[11px]">
                  <div>
                    <span className="text-slate-blue-700">Stated Budget:</span>{" "}
                    <strong className="text-p25-neutral-900">
                      {selectedEnquiry.budgetNote ?? "Not stated"}
                    </strong>
                  </div>
                  <div>
                    <span className="text-slate-blue-700">Preferred Locality:</span>{" "}
                    <strong className="text-p25-neutral-900">
                      {selectedEnquiry.preferredLocality ?? "Any"}
                    </strong>
                  </div>
                </div>
              ) : null}

              {selectedEnquiry.message ? (
                <div className="border-t border-p25-neutral-200 pt-3">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-blue-700">
                    Submitted Message
                  </p>
                  <p className="mt-1.5 whitespace-pre-line text-xs leading-relaxed text-slate-blue-700">
                    {selectedEnquiry.message}
                  </p>
                </div>
              ) : null}
            </div>

            {/* Listing Request -> Unpublished Draft Conversion (UI-17 Phase 36) */}
            {selectedEnquiry.source === "LISTING_REQUEST" ? (
              <div className="space-y-3 rounded-xl border border-burgundy-200 bg-ivory-50 p-4 text-xs">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-burgundy-700">
                    Listing Request Onboarding
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-blue-700">
                    Convert this submission into an{" "}
                    <strong className="text-p25-neutral-900">unpublished Draft Property</strong> for
                    verification. Drafts never appear in public search until published.
                  </p>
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
                        <Button
                          asChild
                          size="sm"
                          className="h-8 gap-1 bg-burgundy-700 text-xs text-white hover:bg-burgundy-800"
                        >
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
                      data-testid="create-draft-from-request-btn"
                      disabled={creatingDraft}
                      onClick={() => void createDraftFromListingRequest(selectedEnquiry.id)}
                      className="gap-1.5 bg-burgundy-700 text-white hover:bg-burgundy-800"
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
            <div className="space-y-4 rounded-xl border border-p25-neutral-200 bg-surface p-4">
              <h3 className="font-display text-sm font-bold text-p25-neutral-900">
                Workflow &amp; Follow-Up
              </h3>

              <AdminFormField label="Enquiry Status" htmlFor="drawer-enquiry-status">
                <select
                  id="drawer-enquiry-status"
                  value={editStatus}
                  onChange={(e) => setEditStatus(e.target.value as LeadStatusValue)}
                  className="h-10 w-full rounded-lg border border-p25-neutral-200 bg-surface px-3 text-sm text-p25-neutral-900 focus:border-burgundy-700 focus:outline-none"
                >
                  {LEAD_PIPELINE_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s === "CLOSED_WON"
                        ? "Resolved (Closed Won)"
                        : formatCodeWords(s)}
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
                  className="h-10 w-full rounded-lg border border-p25-neutral-200 bg-surface px-3 text-sm text-p25-neutral-900 focus:border-burgundy-700 focus:outline-none"
                />
              </AdminFormField>

              <AdminFormField
                label="Internal Admin Note"
                htmlFor="drawer-enquiry-note"
                description="Only admins can see this."
              >
                <textarea
                  id="drawer-enquiry-note"
                  rows={3}
                  value={editNote}
                  onChange={(e) => setEditNote(e.target.value)}
                  placeholder="What was discussed, or what to do next..."
                  className="w-full rounded-lg border border-p25-neutral-200 bg-surface p-3 text-sm text-p25-neutral-900 placeholder:text-slate-blue-600 focus:border-burgundy-700 focus:outline-none"
                />
              </AdminFormField>

              {selectedEnquiry.leadNotes && selectedEnquiry.leadNotes.length > 0 ? (
                <div className="border-t border-p25-neutral-200 pt-3">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-blue-700">
                    Recorded Internal Notes
                  </p>
                  <ul className="mt-2 space-y-2 text-xs">
                    {selectedEnquiry.leadNotes.map((n) => (
                      <li
                        key={n.id}
                        className="rounded-lg border border-p25-neutral-200 bg-ivory-50/70 p-2.5"
                      >
                        <p className="text-p25-neutral-900">{n.content}</p>
                        <p className="mt-1 text-[10.5px] text-slate-blue-700">
                          {n.authorName} · {formatCrmIstDateTime(n.createdAt)} IST
                        </p>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </div>
          </div>
        ) : null}
      </AdminSlideDrawer>

      {/* Controlled Lead Assignment Dialog */}
      <LeadAssignmentDialog
        open={Boolean(assignTarget)}
        onOpenChange={(open) => {
          if (!open) setAssignTarget(null);
        }}
        leadSummary={assignTarget}
        eligibleAgents={eligibleAgents}
        busy={assignBusy}
        onConfirm={(agentId, note) => void confirmLeadAssignment(agentId, note)}
      />
    </div>
  );

  if (skipShell) return content;

  return (
    <AdminShell
      title={title}
      eyebrow="Operations"
      description={description}
      actions={
        (tab === "enquiries" || tab === "pipeline") && data.enquiries.items.length > 0 ? (
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={exportCsv}
            className="gap-1.5"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Export Masked CSV</span>
          </Button>
        ) : undefined
      }
    >
      {content}
    </AdminShell>
  );
}
