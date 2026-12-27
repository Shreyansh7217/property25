"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowDownWideNarrow,
  ArrowRight,
  Building2,
  Calendar,
  CalendarClock,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Columns3,
  Eye,
  Filter,
  Loader2,
  Mail,
  MessageSquareText,
  Phone,
  RefreshCw,
  Search,
  ShieldAlert,
  SlidersHorizontal,
  Table2,
  Tag,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import {
  BrokerLeadDetailDrawer,
  LeadIdentityCell,
  LeadPriorityBadge,
  LeadRequirementCell,
  LeadSourceBadge,
  LeadTableSkeleton,
  formatCrmTimestampIst,
  formatLeadSourceLabel,
  formatLeadStageLabel,
  formatPropertyAskingPrice,
  type BrokerLeadDetailDto,
} from "@/components/broker/broker-crm-primitives";
import {
  BrokerStatusBadge,
  BusinessMetricCard,
  DashboardPageHeader,
} from "@/components/broker/broker-dashboard-primitives";
import {
  BrokerFollowUpsWorkspace,
  FollowUpScheduleDialog,
} from "@/components/broker/broker-follow-ups-workspace";
import {
  BrokerKanbanBoard,
  PipelineSkeleton,
  type KanbanLeadItem,
} from "@/components/broker/broker-kanban-board";
import { BrokerSalesCalendar } from "@/components/broker/broker-sales-calendar";
import { BrokerSiteVisitsWorkspace } from "@/components/broker/broker-site-visits-workspace";
import type { VisitRespondHandler } from "@/components/broker/broker-visit-actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from "@/components/ui/sheet";
import { BROKER_OFFER } from "@/lib/broker/listing-offer";
import {
  VISIT_ACTION_COPY,
  VISIT_STATUS_LABELS,
  submitVisitResponse,
  visitGroup,
} from "@/lib/broker/visit-actions";
import { cn } from "@/lib/utils/cn";
import type { BrokerLeadItemDto } from "@/modules/broker/service";
import type {
  BrokerCallbackItem,
  BrokerSiteVisitItem,
} from "@/modules/crm/broker-schedule-service";
import type {
  listBrokerCrmLeads,
  listBrokerFollowUpsWorkspace,
} from "@/modules/crm/lead-crm-service";
import {
  DEFAULT_CRM_PORTALS_CMS_CONFIG,
  LEAD_PIPELINE_STATUSES,
  LEAD_PRIORITIES,
  type CrmPortalsConfigPayload,
  type LeadStatusValue,
} from "@/validations/crm";

export type BrokerCrmLeadsPayload = Awaited<ReturnType<typeof listBrokerCrmLeads>>;
export type BrokerFollowUpsPayload = Awaited<ReturnType<typeof listBrokerFollowUpsWorkspace>>;

const COLUMN_PREFS_STORAGE_KEY = "p25.broker.crmColumns";

const STAGE_TABS = [
  "ALL",
  "NEW",
  "CONTACTED",
  "QUALIFIED",
  "INTERESTED",
  "SITE_VISIT_SCHEDULED",
  "NEGOTIATION",
  "CLOSED_WON",
  "CLOSED_LOST",
] as const;

const LEGACY_PIPELINE = [
  "NEW",
  "CONTACTED",
  "SITE_VISIT_SCHEDULED",
  "NEGOTIATION",
  "CLOSED_WON",
  "CLOSED_LOST",
] as const;

const LEAD_SOURCE_OPTIONS = [
  { value: "ALL", label: "All Sources" },
  { value: "PROPERTY_DETAIL", label: "Property Page" },
  { value: "SEARCH_LISTING", label: "Search Listing" },
  { value: "PROJECT_DETAIL", label: "Project Page" },
  { value: "CALLBACK_FORM", label: "Callback Form" },
  { value: "WHATSAPP", label: "WhatsApp" },
] as const;

const DATE_PRESETS = [
  { value: "ALL", label: "Any Received Date" },
  { value: "TODAY", label: "Today" },
  { value: "7D", label: "Last 7 Days" },
  { value: "30D", label: "Last 30 Days" },
  { value: "MONTH", label: "This Month" },
  { value: "CUSTOM", label: "Custom Range" },
] as const;

type DatePresetValue = (typeof DATE_PRESETS)[number]["value"];

export interface OptionalColumnVisibility {
  source: boolean;
  agent: boolean;
  followUp: boolean;
  activity: boolean;
}

const DEFAULT_OPTIONAL_COLUMNS: OptionalColumnVisibility = {
  source: true,
  agent: true,
  followUp: true,
  activity: false,
};

function resolveDatePresetBounds(
  preset: DatePresetValue,
  customFrom: string,
  customTo: string
): { dateFrom?: string; dateTo?: string } {
  if (preset === "ALL") return {};
  if (preset === "CUSTOM") {
    return {
      ...(customFrom ? { dateFrom: new Date(`${customFrom}T00:00:00+05:30`).toISOString() } : {}),
      ...(customTo ? { dateTo: new Date(`${customTo}T23:59:59+05:30`).toISOString() } : {}),
    };
  }
  const now = new Date();
  if (preset === "TODAY") {
    const start = new Date(now);
    start.setHours(0, 0, 0, 0);
    return { dateFrom: start.toISOString() };
  }
  if (preset === "7D") {
    return { dateFrom: new Date(now.getTime() - 7 * 86_400_000).toISOString() };
  }
  if (preset === "30D") {
    return { dateFrom: new Date(now.getTime() - 30 * 86_400_000).toISOString() };
  }
  if (preset === "MONTH") {
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    return { dateFrom: monthStart.toISOString() };
  }
  return {};
}

export type BrokerCrmTab = "pipeline" | "followups" | "visits" | "calendar";

export interface BrokerLeadUrlFilters {
  q: string;
  status: string;
  priority: string;
  assignedToUserId: string;
  followUpFilter: string;
  source: string;
  city: string;
}

const NO_URL_FILTERS: BrokerLeadUrlFilters = {
  q: "",
  status: "ALL",
  priority: "ALL",
  assignedToUserId: "ALL",
  followUpFilter: "ALL",
  source: "ALL",
  city: "",
};

const URL_FILTER_KEYS = Object.keys(NO_URL_FILTERS) as Array<keyof BrokerLeadUrlFilters>;

function readUrlFilters(search: string): BrokerLeadUrlFilters {
  const params = new URLSearchParams(search);
  const next = { ...NO_URL_FILTERS };
  for (const key of URL_FILTER_KEYS) {
    const value = params.get(key);
    if (value) next[key] = value;
  }
  return next;
}

const CRM_TAB_LINKS: ReadonlyArray<{ id: BrokerCrmTab; label: string; href: string }> = [
  { id: "pipeline", label: "Leads", href: "/dashboard/broker/leads" },
  { id: "followups", label: "Follow-ups", href: "/dashboard/broker/follow-ups" },
  { id: "visits", label: "Site visits", href: "/dashboard/broker/site-visits" },
  { id: "calendar", label: "Calendar", href: "/dashboard/broker/calendar" },
];

export interface BrokerLeadsConsoleProps {
  initialData?: {
    items: BrokerLeadItemDto[];
    totalCount: number;
    page: number;
    pageSize: number;
    totalPages: number;
    canAssignLeads: boolean;
  };
  crmInitialData?: BrokerCrmLeadsPayload;
  initialFollowUps?: BrokerFollowUpsPayload;
  eligibleAgents: Array<{ userId: string; fullName: string; roleLabel: string }>;
  crmHeading: string;
  crmIntro: string;
  crmEmptyTitle: string;
  crmEmptyDescription: string;
  crmPortalsCms?: CrmPortalsConfigPayload;
  /** Optional detail loader override for isolated tests & dev showroom */
  onFetchLeadDetail?: (leadId: string, signal: AbortSignal) => Promise<BrokerLeadDetailDto>;
  /** Optional list loader override for dev showroom preview */
  onFetchLeadList?: (params: URLSearchParams) => Promise<BrokerCrmLeadsPayload>;
  /** Optional initial workspace mode & view mode for dev showroom previews & tests */
  initialWorkspaceTab?: BrokerCrmTab;
  initialViewMode?: "table" | "kanban";
  /** Real pages: tabs become links and the lead filters are kept in the address bar. */
  routed?: boolean;
  initialFilters?: BrokerLeadUrlFilters;
  visits?: BrokerSiteVisitItem[];
  callbacks?: BrokerCallbackItem[];
  /** Optional stage-move mutation override for isolated tests & dev showroom */
  onMoveLeadStage?: (
    lead: KanbanLeadItem,
    targetStage: LeadStatusValue,
    reason?: string | null
  ) => Promise<{ status: LeadStatusValue; version: number }>;
}

export function BrokerLeadsConsole({
  initialData,
  crmInitialData,
  initialFollowUps,
  eligibleAgents,
  crmHeading,
  crmIntro,
  crmEmptyTitle,
  crmEmptyDescription,
  crmPortalsCms = DEFAULT_CRM_PORTALS_CMS_CONFIG,
  onFetchLeadDetail,
  onFetchLeadList,
  initialWorkspaceTab = "pipeline",
  initialViewMode = "table",
  routed = false,
  initialFilters = NO_URL_FILTERS,
  visits,
  callbacks,
  onMoveLeadStage,
}: BrokerLeadsConsoleProps) {
  if (crmInitialData) {
    return (
      <FullBrokerCrmConsole
        crmInitialData={crmInitialData}
        initialFollowUps={initialFollowUps}
        eligibleAgents={eligibleAgents}
        crmHeading={crmHeading}
        crmIntro={crmIntro}
        crmEmptyTitle={crmEmptyTitle}
        crmEmptyDescription={crmEmptyDescription}
        crmPortalsCms={crmPortalsCms}
        onFetchLeadDetail={onFetchLeadDetail}
        onFetchLeadList={onFetchLeadList}
        initialWorkspaceTab={initialWorkspaceTab}
        initialViewMode={initialViewMode}
        routed={routed}
        initialFilters={initialFilters}
        visits={visits}
        callbacks={callbacks}
        onMoveLeadStage={onMoveLeadStage}
      />
    );
  }

  return (
    <LegacyBrokerLeadsConsole
      initialData={
        initialData ?? {
          items: [],
          totalCount: 0,
          page: 1,
          pageSize: 20,
          totalPages: 0,
          canAssignLeads: false,
        }
      }
      eligibleAgents={eligibleAgents}
      crmHeading={crmHeading}
      crmIntro={crmIntro}
      crmEmptyTitle={crmEmptyTitle}
      crmEmptyDescription={crmEmptyDescription}
    />
  );
}

interface FilterSnapshot {
  q: string;
  status: string;
  priority: string;
  assignedToUserId: string;
  followUpFilter: string;
  source: string;
  city: string;
  datePreset: DatePresetValue;
  customDateFrom: string;
  customDateTo: string;
  page: number;
  pageSize: number;
}

function FullBrokerCrmConsole({
  crmInitialData,
  initialFollowUps,
  eligibleAgents,
  crmHeading,
  crmIntro,
  crmEmptyTitle,
  crmEmptyDescription,
  crmPortalsCms,
  onFetchLeadDetail,
  onFetchLeadList,
  initialWorkspaceTab = "pipeline",
  initialViewMode = "table",
  routed,
  initialFilters,
  visits,
  callbacks,
  onMoveLeadStage,
}: {
  crmInitialData: BrokerCrmLeadsPayload;
  initialFollowUps?: BrokerFollowUpsPayload;
  eligibleAgents: Array<{ userId: string; fullName: string; roleLabel: string }>;
  crmHeading: string;
  crmIntro: string;
  crmEmptyTitle: string;
  crmEmptyDescription: string;
  crmPortalsCms: CrmPortalsConfigPayload;
  onFetchLeadDetail?: (leadId: string, signal: AbortSignal) => Promise<BrokerLeadDetailDto>;
  onFetchLeadList?: (params: URLSearchParams) => Promise<BrokerCrmLeadsPayload>;
  initialWorkspaceTab?: BrokerCrmTab;
  initialViewMode?: "table" | "kanban";
  routed: boolean;
  initialFilters: BrokerLeadUrlFilters;
  visits?: BrokerSiteVisitItem[];
  callbacks?: BrokerCallbackItem[];
  onMoveLeadStage?: (
    lead: KanbanLeadItem,
    targetStage: LeadStatusValue,
    reason?: string | null
  ) => Promise<{ status: LeadStatusValue; version: number }>;
}) {
  const router = useRouter();
  const [crmData, setCrmData] = React.useState(crmInitialData);
  const [followUps, setFollowUps] = React.useState<BrokerFollowUpsPayload | undefined>(
    initialFollowUps
  );
  const [workspaceTab, setWorkspaceTab] = React.useState<BrokerCrmTab>(initialWorkspaceTab);
  const [viewMode, setViewMode] = React.useState<"table" | "kanban">(initialViewMode);
  const [pendingStageLeadIds, setPendingStageLeadIds] = React.useState<Set<string>>(new Set());
  const [quickScheduleLead, setQuickScheduleLead] = React.useState<{
    id: string;
    contactName: string;
    property: { title: string; referenceCode: string } | null;
  } | null>(null);

  // Active filters
  const [q, setQ] = React.useState(initialFilters.q);
  const [status, setStatus] = React.useState(initialFilters.status);
  const [priority, setPriority] = React.useState(initialFilters.priority);
  const [assignedToUserId, setAssignedToUserId] = React.useState(initialFilters.assignedToUserId);
  const [followUpFilter, setFollowUpFilter] = React.useState(initialFilters.followUpFilter);
  const [source, setSource] = React.useState(initialFilters.source);
  const [city, setCity] = React.useState(initialFilters.city);
  const [datePreset, setDatePreset] = React.useState<DatePresetValue>("ALL");
  const [customDateFrom, setCustomDateFrom] = React.useState("");
  const [customDateTo, setCustomDateTo] = React.useState("");
  const [page, setPage] = React.useState(crmInitialData.page || 1);
  const [pageSize, setPageSize] = React.useState(crmInitialData.pageSize || 20);

  // Mobile filter draft state (applied only on explicit "Apply Filters")
  const [mobileFilterOpen, setMobileFilterOpen] = React.useState(false);
  const [draftFilters, setDraftFilters] = React.useState({
    status: "ALL",
    priority: "ALL",
    assignedToUserId: "ALL",
    followUpFilter: "ALL",
    source: "ALL",
    city: "",
    datePreset: "ALL" as DatePresetValue,
    customDateFrom: "",
    customDateTo: "",
  });

  // Mobile viewport detection (avoids duplicate desktop table + mobile card DOM nodes)
  const [isMobileViewport, setIsMobileViewport] = React.useState(false);
  React.useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return;
    const mq = window.matchMedia("(max-width: 767px)");
    if (!mq || typeof mq.matches !== "boolean") return;
    const sync = () => setIsMobileViewport(mq.matches);
    sync();
    if (typeof mq.addEventListener === "function") {
      mq.addEventListener("change", sync);
      return () => mq.removeEventListener("change", sync);
    }
    return undefined;
  }, []);

  // Column visibility preferences
  const [visibleColumns, setVisibleColumns] = React.useState<OptionalColumnVisibility>(
    DEFAULT_OPTIONAL_COLUMNS
  );

  // Selection & bulk assign (only when authorized agency manager)
  const [selectedIds, setSelectedIds] = React.useState<string[]>([]);
  const [bulkAgentId, setBulkAgentId] = React.useState("");
  const [bulkNote, setBulkNote] = React.useState("");
  const [bulkBusy, setBulkBusy] = React.useState(false);

  // Slide-over detail drawer
  const [drawerLeadId, setDrawerLeadId] = React.useState<string | null>(null);
  const [drawerOpen, setDrawerOpen] = React.useState(false);

  // Async state
  const [busy, setBusy] = React.useState(false);
  const [fetchError, setFetchError] = React.useState<string | null>(null);
  const [feedback, setFeedback] = React.useState<{ type: "success" | "error"; text: string } | null>(
    null
  );

  const listRequestSeqRef = React.useRef(0);
  const listAbortRef = React.useRef<AbortController | null>(null);

  // Hydrate column visibility safely (non-sensitive UI preferences only)
  React.useEffect(() => {
    try {
      const raw = window.localStorage.getItem(COLUMN_PREFS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<OptionalColumnVisibility>;
        setVisibleColumns((prev) => ({
          source: typeof parsed.source === "boolean" ? parsed.source : prev.source,
          agent: typeof parsed.agent === "boolean" ? parsed.agent : prev.agent,
          followUp: typeof parsed.followUp === "boolean" ? parsed.followUp : prev.followUp,
          activity: typeof parsed.activity === "boolean" ? parsed.activity : prev.activity,
        }));
      }
    } catch {
      // Ignore storage access errors
    }
  }, []);

  const toggleColumn = React.useCallback((col: keyof OptionalColumnVisibility) => {
    setVisibleColumns((prev) => {
      const next = { ...prev, [col]: !prev[col] };
      try {
        window.localStorage.setItem(COLUMN_PREFS_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage write errors
      }
      return next;
    });
  }, []);

  const fetchLeads = React.useCallback(
    async (overrides?: Partial<FilterSnapshot>) => {
      const next: FilterSnapshot = {
        q: overrides?.q ?? q,
        status: overrides?.status ?? status,
        priority: overrides?.priority ?? priority,
        assignedToUserId: overrides?.assignedToUserId ?? assignedToUserId,
        followUpFilter: overrides?.followUpFilter ?? followUpFilter,
        source: overrides?.source ?? source,
        city: overrides?.city ?? city,
        datePreset: overrides?.datePreset ?? datePreset,
        customDateFrom: overrides?.customDateFrom ?? customDateFrom,
        customDateTo: overrides?.customDateTo ?? customDateTo,
        page: overrides?.page ?? page,
        pageSize: overrides?.pageSize ?? pageSize,
      };

      const seq = ++listRequestSeqRef.current;
      listAbortRef.current?.abort();
      const controller = new AbortController();
      listAbortRef.current = controller;

      setBusy(true);
      setFetchError(null);

      try {
        const params = new URLSearchParams({
          view: "crm",
          page: String(next.page),
          pageSize: String(next.pageSize),
        });
        if (next.q.trim()) params.set("q", next.q.trim());
        if (next.status !== "ALL") params.set("status", next.status);
        if (next.priority !== "ALL") params.set("priority", next.priority);
        if (next.assignedToUserId !== "ALL") params.set("assignedToUserId", next.assignedToUserId);
        if (next.followUpFilter !== "ALL") params.set("followUpFilter", next.followUpFilter);
        if (next.source !== "ALL") params.set("source", next.source);
        if (next.city.trim()) params.set("city", next.city.trim());

        const { dateFrom, dateTo } = resolveDatePresetBounds(
          next.datePreset,
          next.customDateFrom,
          next.customDateTo
        );
        if (dateFrom) params.set("dateFrom", dateFrom);
        if (dateTo) params.set("dateTo", dateTo);

        let payload: BrokerCrmLeadsPayload;
        if (onFetchLeadList) {
          payload = await onFetchLeadList(params);
        } else {
          const res = await fetch(`/api/broker/leads?${params.toString()}`, {
            cache: "no-store",
            signal: controller.signal,
          });
          if (!res.ok) {
            throw new Error(
              res.status === 401
                ? "Your session expired. Sign in again to view broker leads."
                : "Unable to refresh lead records right now."
            );
          }
          payload = (await res.json()) as BrokerCrmLeadsPayload;
        }

        if (seq !== listRequestSeqRef.current) return;
        setCrmData(payload);
        if (routed && initialWorkspaceTab === "pipeline") {
          const url = new URL(window.location.href);
          for (const key of URL_FILTER_KEYS) {
            const value = next[key].trim();
            if (value && value !== "ALL") url.searchParams.set(key, value);
            else url.searchParams.delete(key);
          }
          window.history.replaceState(window.history.state, "", url);
        }
        setPage(next.page);
        setPageSize(next.pageSize);
        setSelectedIds([]);
      } catch (err) {
        if ((err as Error)?.name === "AbortError" || seq !== listRequestSeqRef.current) return;
        setFetchError(err instanceof Error ? err.message : "Network error refreshing leads.");
      } finally {
        if (seq === listRequestSeqRef.current) setBusy(false);
      }
    },
    [
      q,
      status,
      priority,
      assignedToUserId,
      followUpFilter,
      source,
      city,
      datePreset,
      customDateFrom,
      customDateTo,
      page,
      pageSize,
      onFetchLeadList,
      routed,
      initialWorkspaceTab,
    ]
  );

  // Coming back from a lead can restore an older page than the address bar describes. The address
  // bar holds the filters that were last used, so it wins.
  React.useEffect(() => {
    if (!routed || initialWorkspaceTab !== "pipeline") return;
    const fromUrl = readUrlFilters(window.location.search);
    if (URL_FILTER_KEYS.every((key) => fromUrl[key] === initialFilters[key])) return;
    setQ(fromUrl.q);
    setStatus(fromUrl.status);
    setPriority(fromUrl.priority);
    setAssignedToUserId(fromUrl.assignedToUserId);
    setFollowUpFilter(fromUrl.followUpFilter);
    setSource(fromUrl.source);
    setCity(fromUrl.city);
    void fetchLeads({ ...fromUrl, page: 1 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const respondToVisit: VisitRespondHandler = async (visitId, action, extra) => {
    setBusy(true);
    setFeedback(null);
    try {
      await submitVisitResponse(visitId, action, extra);
      setFeedback({ type: "success", text: VISIT_ACTION_COPY[action].done });
      router.refresh();
    } finally {
      setBusy(false);
    }
  };

  const changeViewMode = (next: "table" | "kanban") => {
    setViewMode(next);
    // The board needs more than one table page of leads to be useful.
    const wanted = next === "kanban" ? 50 : 20;
    if (routed) {
      const url = new URL(window.location.href);
      if (next === "kanban") url.searchParams.set("view", "board");
      else url.searchParams.delete("view");
      window.history.replaceState(window.history.state, "", url);
      if (crmData.pageSize !== wanted && crmData.totalCount > Math.min(wanted, crmData.pageSize)) {
        void fetchLeads({ pageSize: wanted, page: 1 });
      }
    }
  };

  // Debounced search query fetch (skip initial mount)
  const searchMountedRef = React.useRef(false);
  React.useEffect(() => {
    if (!searchMountedRef.current) {
      searchMountedRef.current = true;
      return;
    }
    const timer = window.setTimeout(() => {
      void fetchLeads({ q, page: 1 });
    }, 320);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  const resetAllFilters = React.useCallback(() => {
    setQ("");
    setStatus("ALL");
    setPriority("ALL");
    setAssignedToUserId("ALL");
    setFollowUpFilter("ALL");
    setSource("ALL");
    setCity("");
    setDatePreset("ALL");
    setCustomDateFrom("");
    setCustomDateTo("");
    setPage(1);
    void fetchLeads({
      q: "",
      status: "ALL",
      priority: "ALL",
      assignedToUserId: "ALL",
      followUpFilter: "ALL",
      source: "ALL",
      city: "",
      datePreset: "ALL",
      customDateFrom: "",
      customDateTo: "",
      page: 1,
    });
  }, [fetchLeads]);

  const refreshFollowUpsWorkspace = React.useCallback(async () => {
    try {
      const freshFu = await fetch("/api/broker/follow-ups", { cache: "no-store" });
      if (freshFu.ok) {
        setFollowUps(await freshFu.json());
      }
    } catch {
      // Keep last confirmed follow-up list on transient network error
    }
  }, []);

  async function createFollowUpFromWorkspace(payload: {
    leadId: string;
    dueAt: string;
    note: string | null;
    assignedToUserId?: string;
  }) {
    setBusy(true);
    setFeedback(null);
    try {
      const res = await fetch(`/api/broker/leads/${payload.leadId}/follow-ups`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          dueAt: payload.dueAt,
          note: payload.note,
          ...(payload.assignedToUserId ? { assignedToUserId: payload.assignedToUserId } : {}),
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(json?.message ?? json?.error ?? "Unable to schedule follow-up.");
      }
      await refreshFollowUpsWorkspace();
      await fetchLeads();
      setFeedback({ type: "success", text: "Follow-up scheduled." });
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function completeFollowUpFromQueue(
    leadId: string,
    followUpId: string,
    outcome = "Completed from Follow-Up Queue"
  ) {
    setBusy(true);
    setFeedback(null);
    try {
      const res = await fetch(`/api/broker/leads/${leadId}/follow-ups/${followUpId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "COMPLETE", outcome }),
      });
      if (!res.ok) {
        const json = await res.json().catch(() => ({}));
        setFeedback({ type: "error", text: json?.message ?? json?.error ?? "Unable to complete follow-up." });
        return;
      }
      await refreshFollowUpsWorkspace();
      await fetchLeads();
      setFeedback({ type: "success", text: "Follow-up marked completed." });
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function rescheduleFollowUpFromQueue(
    leadId: string,
    followUpId: string,
    newDueIso: string
  ) {
    setBusy(true);
    setFeedback(null);
    try {
      const res = await fetch(`/api/broker/leads/${leadId}/follow-ups/${followUpId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "RESCHEDULE", dueAt: newDueIso }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(json?.message ?? json?.error ?? "Unable to reschedule follow-up.");
      }
      await refreshFollowUpsWorkspace();
      await fetchLeads();
      setFeedback({ type: "success", text: "Follow-up moved to the new time." });
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function cancelFollowUpFromQueue(leadId: string, followUpId: string) {
    setBusy(true);
    setFeedback(null);
    try {
      const res = await fetch(`/api/broker/leads/${leadId}/follow-ups/${followUpId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "CANCEL" }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setFeedback({ type: "error", text: json?.message ?? json?.error ?? "Unable to cancel follow-up." });
        return;
      }
      await refreshFollowUpsWorkspace();
      await fetchLeads();
      setFeedback({ type: "success", text: "Follow-up cancelled." });
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  // Optimistic Kanban Stage Transition with Server Reconciliation & Rollback on Error / 409 Conflict
  async function handleKanbanStageMove(
    lead: KanbanLeadItem,
    targetStage: LeadStatusValue,
    reason?: string | null
  ) {
    if (pendingStageLeadIds.has(lead.id)) return;
    const prevStage = lead.status;
    if (prevStage === targetStage) return;

    const snapshot = crmData;
    setPendingStageLeadIds((prev) => new Set(prev).add(lead.id));
    setFeedback(null);

    // Optimistic state update
    setCrmData((curr) => ({
      ...curr,
      items: curr.items.map((item) =>
        item.id === lead.id ? { ...item, status: targetStage } : item
      ),
      statusCounts: {
        ...curr.statusCounts,
        [prevStage]: Math.max(0, Number(curr.statusCounts[prevStage] ?? 1) - 1),
        [targetStage]: Number(curr.statusCounts[targetStage] ?? 0) + 1,
      },
    }));

    try {
      let confirmed: { status: LeadStatusValue; version: number };
      if (onMoveLeadStage) {
        confirmed = await onMoveLeadStage(lead, targetStage, reason);
      } else {
        const res = await fetch(`/api/broker/leads/${encodeURIComponent(lead.id)}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "STATUS",
            status: targetStage,
            reason: reason?.trim() || null,
            expectedVersion: lead.version,
          }),
        });
        const json = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(
            res.status === 409
              ? "Lead was modified in another session. Pipeline restored — refresh to see the latest stage."
              : json?.message ?? json?.error ?? "Stage transition was rejected."
          );
        }
        confirmed = {
          status: (json.status as LeadStatusValue) ?? targetStage,
          version: typeof json.version === "number" ? json.version : lead.version + 1,
        };
      }

      setCrmData((curr) => ({
        ...curr,
        items: curr.items.map((item) =>
          item.id === lead.id
            ? {
                ...item,
                status: confirmed.status,
                version: confirmed.version,
                lastActivityAt: new Date().toISOString(),
              }
            : item
        ),
      }));
      setFeedback({
        type: "success",
        text: `Moved ${lead.contactName} to ${formatLeadStageLabel(confirmed.status)}.`,
      });
      router.refresh();
    } catch (err) {
      // Exact rollback to last confirmed server state
      setCrmData(snapshot);
      setFeedback({
        type: "error",
        text:
          err instanceof Error
            ? err.message
            : "Could not save stage change. Restored previous pipeline stage.",
      });
    } finally {
      setPendingStageLeadIds((prev) => {
        const next = new Set(prev);
        next.delete(lead.id);
        return next;
      });
    }
  }

  async function submitBulkAssign(e: React.FormEvent) {
    e.preventDefault();
    if (selectedIds.length === 0) return;
    setBulkBusy(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/broker/leads/bulk-assign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          leadIds: selectedIds,
          assignedToUserId: bulkAgentId || null,
          note: bulkNote.trim() || null,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setFeedback({
          type: "error",
          text: json?.message ?? json?.error ?? "Bulk assignment failed.",
        });
        return;
      }
      const targetName =
        eligibleAgents.find((a) => a.userId === bulkAgentId)?.fullName ?? "Agency Queue";
      const assignedCount = selectedIds.length;
      setSelectedIds([]);
      setBulkNote("");
      await fetchLeads();
      setFeedback({
        type: "success",
        text: `Assigned ${assignedCount} lead${assignedCount === 1 ? "" : "s"} to ${targetName}.`,
      });
      router.refresh();
    } catch {
      setFeedback({ type: "error", text: "Network error during bulk lead assignment." });
    } finally {
      setBulkBusy(false);
    }
  }

  const openLeadDrawer = (leadId: string) => {
    setDrawerLeadId(leadId);
    setDrawerOpen(true);
  };

  const canBulkAssign = Boolean(
    crmData.canManageAgency && !crmData.isViewerStaff && eligibleAgents.length > 0
  );
  const pageLeadIds = crmData.items.map((item) => item.id);
  const allPageSelected =
    pageLeadIds.length > 0 && pageLeadIds.every((id) => selectedIds.includes(id));

  const toggleSelectAllOnPage = () => {
    if (allPageSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(pageLeadIds);
    }
  };

  const toggleRowSelection = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const totalFollowUpsOpen =
    (followUps?.overdue.length ?? 0) +
    (followUps?.today.length ?? 0) +
    (followUps?.upcoming.length ?? 0);

  const totalAllStageScope = Object.values(crmData.statusCounts).reduce(
    (sum, n) => sum + Number(n || 0),
    0
  );

  // Build Active Filter Chips
  const activeChips: Array<{ id: string; label: string; onRemove: () => void }> = [];
  if (q.trim()) {
    activeChips.push({
      id: "q",
      label: `Search: "${q.trim()}"`,
      onRemove: () => {
        setQ("");
        void fetchLeads({ q: "", page: 1 });
      },
    });
  }
  if (status !== "ALL") {
    activeChips.push({
      id: "status",
      label: `Stage: ${formatLeadStageLabel(status)}`,
      onRemove: () => {
        setStatus("ALL");
        void fetchLeads({ status: "ALL", page: 1 });
      },
    });
  }
  if (priority !== "ALL") {
    activeChips.push({
      id: "priority",
      label: `Priority: ${priority}`,
      onRemove: () => {
        setPriority("ALL");
        void fetchLeads({ priority: "ALL", page: 1 });
      },
    });
  }
  if (assignedToUserId !== "ALL") {
    const agentLabel =
      assignedToUserId === "__UNASSIGNED__"
        ? "Unassigned"
        : eligibleAgents.find((a) => a.userId === assignedToUserId)?.fullName ?? "Agent";
    activeChips.push({
      id: "agent",
      label: `Agent: ${agentLabel}`,
      onRemove: () => {
        setAssignedToUserId("ALL");
        void fetchLeads({ assignedToUserId: "ALL", page: 1 });
      },
    });
  }
  if (followUpFilter !== "ALL") {
    activeChips.push({
      id: "followup",
      label: `Follow-up: ${followUpFilter === "DUE_TODAY" ? "Due today" : followUpFilter === "OVERDUE" ? "Overdue" : "Upcoming"}`,
      onRemove: () => {
        setFollowUpFilter("ALL");
        void fetchLeads({ followUpFilter: "ALL", page: 1 });
      },
    });
  }
  if (source !== "ALL") {
    activeChips.push({
      id: "source",
      label: `Source: ${formatLeadSourceLabel(source)}`,
      onRemove: () => {
        setSource("ALL");
        void fetchLeads({ source: "ALL", page: 1 });
      },
    });
  }
  if (city.trim()) {
    activeChips.push({
      id: "city",
      label: `City: ${city.trim()}`,
      onRemove: () => {
        setCity("");
        void fetchLeads({ city: "", page: 1 });
      },
    });
  }
  if (datePreset !== "ALL") {
    const presetLabel =
      DATE_PRESETS.find((p) => p.value === datePreset)?.label ?? datePreset;
    activeChips.push({
      id: "date",
      label: `Received: ${presetLabel}`,
      onRemove: () => {
        setDatePreset("ALL");
        setCustomDateFrom("");
        setCustomDateTo("");
        void fetchLeads({
          datePreset: "ALL",
          customDateFrom: "",
          customDateTo: "",
          page: 1,
        });
      },
    });
  }

  const hasActiveFilters = activeChips.length > 0;
  const secondaryFilterCount =
    (source !== "ALL" ? 1 : 0) + (city.trim() ? 1 : 0) + (datePreset !== "ALL" ? 1 : 0);

  const rangeStart = crmData.totalCount === 0 ? 0 : (crmData.page - 1) * crmData.pageSize + 1;
  const rangeEnd = Math.min(crmData.totalCount, crmData.page * crmData.pageSize);

  const openMobileFilters = () => {
    setDraftFilters({
      status,
      priority,
      assignedToUserId,
      followUpFilter,
      source,
      city,
      datePreset,
      customDateFrom,
      customDateTo,
    });
    setMobileFilterOpen(true);
  };

  const applyMobileFilters = () => {
    setStatus(draftFilters.status);
    setPriority(draftFilters.priority);
    setAssignedToUserId(draftFilters.assignedToUserId);
    setFollowUpFilter(draftFilters.followUpFilter);
    setSource(draftFilters.source);
    setCity(draftFilters.city);
    setDatePreset(draftFilters.datePreset);
    setCustomDateFrom(draftFilters.customDateFrom);
    setCustomDateTo(draftFilters.customDateTo);
    setMobileFilterOpen(false);
    void fetchLeads({ ...draftFilters, page: 1 });
  };

  return (
    <div className="space-y-4">
      {/* 1. Compact Architectural CRM Workspace Header */}
      <DashboardPageHeader
        eyebrow={crmData.agencyName ? `${crmData.agencyName} · Lead CRM` : "Broker Lead CRM"}
        title={
          workspaceTab === "followups"
            ? "Follow-ups"
            : workspaceTab === "visits"
              ? "Site visits and callbacks"
              : workspaceTab === "calendar"
                ? "Calendar"
                : crmPortalsCms.brokerWelcomeHeading || crmHeading
        }
        badges={
          workspaceTab === "pipeline" ? <Badge variant="outline" className="bg-warm/70 text-[11px] font-semibold tabular-nums">
            {crmData.totalCount.toLocaleString("en-IN")} lead
            {crmData.totalCount === 1 ? "" : "s"} in view
          </Badge> : null
        }
        description={
          <p>
            {workspaceTab === "followups"
              ? "Calls and messages you planned with buyers, with the overdue ones first."
              : workspaceTab === "visits"
                ? "Answer visit requests, keep track of confirmed visits and plan the calls buyers asked for."
                : workspaceTab === "calendar"
                  ? "Your follow-ups and site visits by date. All times are Indian Standard Time."
                  : crmPortalsCms.brokerCrmInstructions || crmIntro}
          </p>
        }
        actions={
          <div className="flex max-w-full items-center gap-2 overflow-x-auto">
            {routed ? (
              <nav
                aria-label="Lead CRM pages"
                className="inline-flex shrink-0 rounded-xl border border-border bg-warm/70 p-1"
              >
                {CRM_TAB_LINKS.map((item) => (
                  <Link
                    key={item.id}
                    href={item.href}
                    aria-current={workspaceTab === item.id ? "page" : undefined}
                    className={cn(
                      "inline-flex min-h-9 items-center whitespace-nowrap rounded-lg px-3 text-xs font-semibold transition-colors",
                      workspaceTab === item.id
                        ? "bg-primary text-primary-foreground shadow-subtle"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {item.label}
                  </Link>
                ))}
              </nav>
            ) : (
            <div
              role="group"
              aria-label="CRM workspace mode"
              className="inline-flex shrink-0 rounded-xl border border-border bg-warm/70 p-1"
            >
              <button
                type="button"
                aria-pressed={workspaceTab === "pipeline"}
                onClick={() => setWorkspaceTab("pipeline")}
                className={cn(
                  "whitespace-nowrap rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition-colors sm:px-3 sm:text-xs",
                  workspaceTab === "pipeline"
                    ? "bg-primary text-primary-foreground shadow-subtle"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                Lead Pipeline ({crmData.totalCount})
              </button>
              <button
                type="button"
                aria-pressed={workspaceTab === "followups"}
                onClick={() => setWorkspaceTab("followups")}
                className={cn(
                  "inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition-colors sm:px-3 sm:text-xs",
                  workspaceTab === "followups"
                    ? "bg-primary text-primary-foreground shadow-subtle"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Follow-Ups ({totalFollowUpsOpen})</span>
              </button>
              <button
                type="button"
                aria-pressed={workspaceTab === "calendar"}
                onClick={() => setWorkspaceTab("calendar")}
                className={cn(
                  "inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition-colors sm:px-3 sm:text-xs",
                  workspaceTab === "calendar"
                    ? "bg-primary text-primary-foreground shadow-subtle"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <Calendar className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Calendar</span>
              </button>
            </div>
            )}
          </div>
        }
      />

      {/* 2. Compact Interactive Lead Summary Strip (Pipeline mode only — avoids stacking with Follow-Up KPIs) */}
      {workspaceTab === "pipeline" ? (
      <section aria-label="Lead summary metrics">
        <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
          <button
            type="button"
            onClick={() => {
              setWorkspaceTab("pipeline");
              resetAllFilters();
            }}
            className="text-left focus-visible:rounded-2xl"
          >
            <BusinessMetricCard
              label="All leads"
              value={totalAllStageScope || crmData.totalCount}
              supportingText={`${crmData.statusCounts.NEW ?? 0} new · ${crmData.statusCounts.CLOSED_WON ?? 0} won`}
              icon={<Users className="h-4 w-4" />}
              tone="slate"
              className={cn(
                !hasActiveFilters && workspaceTab === "pipeline" && "border-primary/40"
              )}
            />
          </button>

          <button
            type="button"
            onClick={() => {
              setWorkspaceTab("pipeline");
              setFollowUpFilter("DUE_TODAY");
              void fetchLeads({ followUpFilter: "DUE_TODAY", page: 1 });
            }}
            className="text-left focus-visible:rounded-2xl"
          >
            <BusinessMetricCard
              label="Due today"
              value={crmData.dueSummary.dueToday}
              supportingText="Follow-ups planned for today"
              icon={<Clock className="h-4 w-4" />}
              tone="primary"
              className={cn(followUpFilter === "DUE_TODAY" && "border-primary/50")}
            />
          </button>

          <button
            type="button"
            onClick={() => {
              setWorkspaceTab("pipeline");
              setFollowUpFilter("OVERDUE");
              void fetchLeads({ followUpFilter: "OVERDUE", page: 1 });
            }}
            className="text-left focus-visible:rounded-2xl"
          >
            <BusinessMetricCard
              label="Overdue follow-ups"
              value={crmData.dueSummary.overdue}
              supportingText="Past the planned time"
              icon={<AlertCircle className="h-4 w-4" />}
              tone={crmData.dueSummary.overdue > 0 ? "destructive" : "slate"}
              className={cn(followUpFilter === "OVERDUE" && "border-destructive/50")}
            />
          </button>

          <button
            type="button"
            onClick={() => {
              setWorkspaceTab("pipeline");
              setAssignedToUserId("__UNASSIGNED__");
              void fetchLeads({ assignedToUserId: "__UNASSIGNED__", page: 1 });
            }}
            className="text-left focus-visible:rounded-2xl"
          >
            <BusinessMetricCard
              label="Unassigned"
              value={crmData.dueSummary.unassigned}
              supportingText="No agent chosen yet"
              icon={<UserCheck className="h-4 w-4" />}
              tone={crmData.dueSummary.unassigned > 0 ? "warning" : "slate"}
              className={cn(assignedToUserId === "__UNASSIGNED__" && "border-warning/50")}
            />
          </button>
        </div>
      </section>
      ) : null}

      {/* Staff Contact Protection Banner */}
      {crmData.isViewerStaff ? (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-xl border border-warning/35 bg-warning/10 px-4 py-3 text-xs font-medium text-foreground"
        >
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-warning" aria-hidden="true" />
          <span>
            <strong>Agency Staff View:</strong> buyer phone numbers and emails are hidden,
            and only a broker, manager or the assigned agent can change a lead.
          </span>
        </div>
      ) : null}

      {/* Feedback Banner */}
      {feedback ? (
        <div
          role={feedback.type === "error" ? "alert" : "status"}
          className={cn(
            "flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-xs font-medium",
            feedback.type === "error"
              ? "border-destructive/30 bg-destructive/10 text-destructive"
              : "border-success/30 bg-success/10 text-success"
          )}
        >
          <span>{feedback.text}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            aria-label="Dismiss notification"
            className="rounded p-1 hover:bg-black/5"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      ) : null}

      {/* Follow-Ups Queue OR Sales Calendar Workspace Tab */}
      {workspaceTab === "followups" ? (
        <BrokerFollowUpsWorkspace
          followUps={followUps}
          leadsForSelection={crmData.items.map((item) => ({
            id: item.id,
            contactName: item.contactName,
            propertyTitle: item.property?.title ?? "Property Enquiry",
            propertyRef: item.property?.referenceCode,
          }))}
          eligibleAgents={eligibleAgents}
          isViewerStaff={crmData.isViewerStaff}
          isMobileViewport={isMobileViewport}
          busy={busy}
          onOpenLead={openLeadDrawer}
          onRefresh={refreshFollowUpsWorkspace}
          onCreateFollowUp={createFollowUpFromWorkspace}
          onCompleteFollowUp={completeFollowUpFromQueue}
          onRescheduleFollowUp={rescheduleFollowUpFromQueue}
          onCancelFollowUp={cancelFollowUpFromQueue}
        />
      ) : workspaceTab === "visits" ? (
        <BrokerSiteVisitsWorkspace
          visits={visits ?? []}
          callbacks={callbacks ?? []}
          isViewerStaff={crmData.isViewerStaff}
          isMobileViewport={isMobileViewport}
          busy={busy}
          onRespond={respondToVisit}
          onOpenLead={openLeadDrawer}
          onScheduleCallback={(item) =>
            setQuickScheduleLead({
              id: item.leadId,
              contactName: item.contactName,
              property: item.propertyTitle
                ? { title: item.propertyTitle, referenceCode: item.propertyRef ?? "" }
                : null,
            })
          }
        />
      ) : workspaceTab === "calendar" ? (
        <BrokerSalesCalendar
          visits={visits}
          onRespondVisit={respondToVisit}
          followUps={followUps}
          leadsWithVisits={crmData.items}
          leadsForSelection={crmData.items.map((item) => ({
            id: item.id,
            contactName: item.contactName,
            propertyTitle: item.property?.title ?? "Property Enquiry",
            propertyRef: item.property?.referenceCode,
          }))}
          eligibleAgents={eligibleAgents}
          isViewerStaff={crmData.isViewerStaff}
          isMobileViewport={isMobileViewport}
          isRefreshing={busy}
          onOpenLead={openLeadDrawer}
          onCreateFollowUp={createFollowUpFromWorkspace}
          onCompleteFollowUp={completeFollowUpFromQueue}
          onRescheduleFollowUp={rescheduleFollowUpFromQueue}
          onCancelFollowUp={cancelFollowUpFromQueue}
        />
      ) : (
        <div className="space-y-3.5">
          {/* 3. Compact Pipeline Stage Tabs (Table mode only — Kanban columns already display all stages) */}
          {viewMode === "table" ? (
          <div className="overflow-x-auto rounded-2xl border border-border bg-surface px-3 pt-1 shadow-subtle">
            <div
              role="tablist"
              aria-label="Filter leads by pipeline stage"
              className="flex min-w-max items-center gap-1"
            >
              {STAGE_TABS.map((stage) => {
                const isSelected = status === stage;
                const count =
                  stage === "ALL"
                    ? totalAllStageScope || crmData.totalCount
                    : crmData.statusCounts[stage] ?? 0;

                return (
                  <button
                    key={stage}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => {
                      setStatus(stage);
                      void fetchLeads({ status: stage, page: 1 });
                    }}
                    className={cn(
                      "relative inline-flex items-center gap-1.5 whitespace-nowrap px-3 py-2.5 text-xs font-semibold transition-colors",
                      isSelected
                        ? "text-primary"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    <span>{stage === "ALL" ? "All Leads" : formatLeadStageLabel(stage)}</span>
                    <span
                      className={cn(
                        "rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-nums",
                        isSelected
                          ? "bg-primary-subtle text-primary"
                          : "bg-surface-muted text-muted-foreground"
                      )}
                    >
                      {count}
                    </span>
                    {isSelected ? (
                      <span
                        aria-hidden="true"
                        className="absolute inset-x-2 bottom-0 h-[2px] rounded-t-full bg-primary"
                      />
                    ) : null}
                  </button>
                );
              })}
            </div>
          </div>
          ) : null}

          {/* 4. Attio-Style Two-Tier Filter Toolbar */}
          <section
            aria-label="Lead search and filters"
            className="space-y-3 rounded-2xl border border-border bg-surface p-3.5 shadow-subtle sm:p-4"
          >
            {/* Tier 1: Search + View/Column/Sort Controls */}
            <div className="flex flex-col gap-2.5 md:flex-row md:items-center md:justify-between">
              <div className="flex min-w-0 flex-1 items-center gap-2">
                <div className="relative min-w-0 flex-1 md:max-w-[340px]">
                  <Search
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-blue-700"
                    aria-hidden="true"
                  />
                  <input
                    type="text"
                    role="searchbox"
                    value={q}
                    onChange={(e) => setQ(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") void fetchLeads({ q: e.currentTarget.value, page: 1 });
                    }}
                    placeholder={
                      crmData.isViewerStaff
                        ? "Search buyer name, property, or ref code…"
                        : "Search buyer, phone, property, or ref code…"
                    }
                    aria-label="Search leads"
                    className="h-9 w-full rounded-lg border border-border bg-warm/40 pl-9 pr-8 text-xs text-foreground placeholder:text-muted-foreground focus:border-primary focus:bg-surface focus:outline-none"
                  />
                  {q ? (
                    <button
                      type="button"
                      onClick={() => {
                        setQ("");
                        void fetchLeads({ q: "", page: 1 });
                      }}
                      aria-label="Clear search query"
                      className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-muted-foreground hover:bg-surface-muted hover:text-foreground"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  ) : null}
                </div>

                {/* Mobile Filter Sheet Trigger */}
                <Button
                  type="button"
                  size="compact"
                  variant="outline"
                  onClick={openMobileFilters}
                  className="h-9 shrink-0 gap-1.5 text-xs md:hidden"
                >
                  <Filter className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Filters</span>
                  {activeChips.length > 0 ? (
                    <span className="rounded-full bg-primary px-1.5 py-0.5 text-[10px] font-bold text-primary-foreground">
                      {activeChips.length}
                    </span>
                  ) : null}
                </Button>
              </div>

              {/* Right: Honest Sort Readout + Columns Menu + Table/Kanban Toggle */}
              <div className="flex flex-wrap items-center justify-between gap-2 md:justify-end">
                <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-[11px] font-medium text-muted-foreground">
                  {busy ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" aria-hidden="true" />
                  ) : (
                    <ArrowDownWideNarrow className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
                  )}
                  <span>Sorted by Latest Activity</span>
                </span>

                {/* Column Visibility Menu (Desktop Table Mode) */}
                {viewMode === "table" ? (
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        type="button"
                        size="compact"
                        variant="outline"
                        className="hidden h-9 gap-1.5 px-2.5 text-xs md:inline-flex"
                      >
                        <SlidersHorizontal className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
                        <span>Columns</span>
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent align="end" className="w-52 p-3 text-xs">
                      <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.14em] text-muted-foreground">
                        Optional Table Columns
                      </p>
                      <div className="space-y-1.5">
                        {(
                          [
                            { key: "source", label: "Lead Source" },
                            { key: "agent", label: "Assigned Agent" },
                            { key: "followUp", label: "Follow-Up & Visit" },
                            { key: "activity", label: "Last Activity" },
                          ] as const
                        ).map((col) => (
                          <label
                            key={col.key}
                            className="flex cursor-pointer items-center gap-2 rounded-md px-1.5 py-1 hover:bg-warm"
                          >
                            <input
                              type="checkbox"
                              checked={visibleColumns[col.key]}
                              onChange={() => toggleColumn(col.key)}
                              className="h-3.5 w-3.5 rounded border-border accent-primary"
                            />
                            <span className="font-medium text-foreground">{col.label}</span>
                          </label>
                        ))}
                      </div>
                    </PopoverContent>
                  </Popover>
                ) : null}

                {/* Table vs Kanban Switcher */}
                <div className="inline-flex shrink-0 rounded-lg border border-border bg-warm/60 p-0.5">
                  <button
                    type="button"
                    aria-pressed={viewMode === "table"}
                    onClick={() => changeViewMode("table")}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold transition-colors",
                      viewMode === "table"
                        ? "bg-surface text-primary shadow-subtle"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    <Table2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Table</span>
                  </button>
                  <button
                    type="button"
                    aria-pressed={viewMode === "kanban"}
                    onClick={() => changeViewMode("kanban")}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold transition-colors",
                      viewMode === "kanban"
                        ? "bg-surface text-primary shadow-subtle"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    <Columns3 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Kanban Pipeline</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Tier 2: Desktop Inline Filter Strip */}
            <div className="hidden flex-wrap items-center gap-2 border-t border-border/70 pt-2.5 md:flex">
              <select
                aria-label="Filter by priority"
                value={priority}
                onChange={(e) => {
                  setPriority(e.target.value);
                  void fetchLeads({ priority: e.target.value, page: 1 });
                }}
                className="h-8 rounded-lg border border-border bg-surface px-2.5 text-xs font-medium text-foreground focus:border-primary focus:outline-none"
              >
                <option value="ALL">All Priorities</option>
                {LEAD_PRIORITIES.map((p) => (
                  <option key={p} value={p}>
                    {p.charAt(0) + p.slice(1).toLowerCase()} priority
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter by assigned agent"
                value={assignedToUserId}
                onChange={(e) => {
                  setAssignedToUserId(e.target.value);
                  void fetchLeads({ assignedToUserId: e.target.value, page: 1 });
                }}
                className="h-8 rounded-lg border border-border bg-surface px-2.5 text-xs font-medium text-foreground focus:border-primary focus:outline-none"
              >
                <option value="ALL">All Agents</option>
                <option value="__UNASSIGNED__">Unassigned Only</option>
                {eligibleAgents.map((a) => (
                  <option key={a.userId} value={a.userId}>
                    {a.fullName}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter by follow-up window"
                value={followUpFilter}
                onChange={(e) => {
                  setFollowUpFilter(e.target.value);
                  void fetchLeads({ followUpFilter: e.target.value, page: 1 });
                }}
                className="h-8 rounded-lg border border-border bg-surface px-2.5 text-xs font-medium text-foreground focus:border-primary focus:outline-none"
              >
                <option value="ALL">Any Follow-Up</option>
                <option value="OVERDUE">Overdue Follow-Up</option>
                <option value="DUE_TODAY">Due Today (IST)</option>
                <option value="UPCOMING">Upcoming Follow-Up</option>
              </select>

              {/* More Filters Popover (Source, City, Received Date Range) */}
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    type="button"
                    size="compact"
                    variant="outline"
                    className="h-8 gap-1.5 px-3 text-xs"
                  >
                    <Filter className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
                    <span>More Filters</span>
                    {secondaryFilterCount > 0 ? (
                      <span className="rounded-full bg-primary px-1.5 py-0.5 text-[10px] font-bold text-primary-foreground">
                        {secondaryFilterCount}
                      </span>
                    ) : null}
                  </Button>
                </PopoverTrigger>
                <PopoverContent align="start" className="w-80 space-y-3 p-4 text-xs">
                  <div className="flex items-center justify-between">
                    <p className="font-display text-sm font-bold text-foreground">
                      Additional Filters
                    </p>
                    {secondaryFilterCount > 0 ? (
                      <button
                        type="button"
                        onClick={() => {
                          setSource("ALL");
                          setCity("");
                          setDatePreset("ALL");
                          setCustomDateFrom("");
                          setCustomDateTo("");
                          void fetchLeads({
                            source: "ALL",
                            city: "",
                            datePreset: "ALL",
                            customDateFrom: "",
                            customDateTo: "",
                            page: 1,
                          });
                        }}
                        className="text-[11px] font-semibold text-primary hover:underline"
                      >
                        Clear these
                      </button>
                    ) : null}
                  </div>

                  <div className="space-y-1">
                    <label
                      htmlFor="crm-filter-source"
                      className="block text-[11px] font-semibold text-muted-foreground"
                    >
                      Lead Source
                    </label>
                    <select
                      id="crm-filter-source"
                      value={source}
                      onChange={(e) => {
                        setSource(e.target.value);
                        void fetchLeads({ source: e.target.value, page: 1 });
                      }}
                      className="h-9 w-full rounded-lg border border-border bg-surface px-2.5 text-xs text-foreground"
                    >
                      {LEAD_SOURCE_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label
                      htmlFor="crm-filter-city"
                      className="block text-[11px] font-semibold text-muted-foreground"
                    >
                      Property City
                    </label>
                    <div className="flex gap-1.5">
                      <input
                        id="crm-filter-city"
                        type="text"
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            void fetchLeads({ city: e.currentTarget.value, page: 1 });
                          }
                        }}
                        placeholder="e.g. Gurugram, Noida…"
                        className="h-9 flex-1 rounded-lg border border-border bg-surface px-2.5 text-xs text-foreground"
                      />
                      <Button
                        type="button"
                        size="compact"
                        variant="outline"
                        className="h-9 px-2.5 text-xs"
                        onClick={() => void fetchLeads({ city, page: 1 })}
                      >
                        Apply
                      </Button>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label
                      htmlFor="crm-filter-date"
                      className="block text-[11px] font-semibold text-muted-foreground"
                    >
                      Received Date Window
                    </label>
                    <select
                      id="crm-filter-date"
                      value={datePreset}
                      onChange={(e) => {
                        const nextPreset = e.target.value as DatePresetValue;
                        setDatePreset(nextPreset);
                        if (nextPreset !== "CUSTOM") {
                          void fetchLeads({ datePreset: nextPreset, page: 1 });
                        }
                      }}
                      className="h-9 w-full rounded-lg border border-border bg-surface px-2.5 text-xs text-foreground"
                    >
                      {DATE_PRESETS.map((preset) => (
                        <option key={preset.value} value={preset.value}>
                          {preset.label}
                        </option>
                      ))}
                    </select>

                    {datePreset === "CUSTOM" ? (
                      <div className="mt-2 space-y-2 rounded-lg border border-border bg-warm/40 p-2.5">
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label
                              htmlFor="crm-date-from"
                              className="block text-[10px] text-muted-foreground"
                            >
                              From
                            </label>
                            <input
                              id="crm-date-from"
                              type="date"
                              value={customDateFrom}
                              onChange={(e) => setCustomDateFrom(e.target.value)}
                              className="mt-0.5 h-8 w-full rounded border border-border bg-surface px-1.5 text-[11px]"
                            />
                          </div>
                          <div>
                            <label
                              htmlFor="crm-date-to"
                              className="block text-[10px] text-muted-foreground"
                            >
                              To
                            </label>
                            <input
                              id="crm-date-to"
                              type="date"
                              value={customDateTo}
                              onChange={(e) => setCustomDateTo(e.target.value)}
                              className="mt-0.5 h-8 w-full rounded border border-border bg-surface px-1.5 text-[11px]"
                            />
                          </div>
                        </div>
                        <Button
                          type="button"
                          size="compact"
                          className="h-8 w-full text-xs"
                          onClick={() =>
                            void fetchLeads({
                              datePreset: "CUSTOM",
                              customDateFrom,
                              customDateTo,
                              page: 1,
                            })
                          }
                        >
                          Apply Date Range
                        </Button>
                      </div>
                    ) : null}
                  </div>
                </PopoverContent>
              </Popover>
            </div>

            {/* Active Filter Chips Row */}
            {hasActiveFilters ? (
              <div className="flex flex-wrap items-center gap-1.5 border-t border-border pt-2.5">
                <span className="text-[11px] font-semibold text-muted-foreground">Active:</span>
                {activeChips.map((chip) => (
                  <span
                    key={chip.id}
                    className="inline-flex items-center gap-1 rounded-full border border-primary/20 bg-primary-subtle px-2.5 py-0.5 text-[11px] font-semibold text-primary"
                  >
                    <span>{chip.label}</span>
                    <button
                      type="button"
                      onClick={chip.onRemove}
                      aria-label={`Remove filter ${chip.label}`}
                      className="rounded-full p-0.5 hover:bg-primary/15"
                    >
                      <X className="h-3 w-3" aria-hidden="true" />
                    </button>
                  </span>
                ))}
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="ml-1 text-[11px] font-semibold text-slate-blue-700 underline-offset-4 hover:text-foreground hover:underline"
                >
                  Clear all
                </button>
              </div>
            ) : null}
          </section>

          {/* 5. Contextual Bulk Selection & Assignment Bar (Agency Managers Only) */}
          {canBulkAssign && selectedIds.length > 0 ? (
            <form
              onSubmit={submitBulkAssign}
              aria-label="Bulk lead assignment"
              className="flex flex-col gap-3 rounded-2xl border border-primary/30 bg-primary-subtle/60 px-4 py-3 text-xs lg:flex-row lg:items-center lg:justify-between"
            >
              <div className="flex items-center gap-2">
                <span className="inline-flex h-6 min-w-6 items-center justify-center rounded-full bg-primary px-2 text-[11px] font-bold tabular-nums text-primary-foreground">
                  {selectedIds.length}
                </span>
                <span className="font-semibold text-foreground">
                  {selectedIds.length} lead{selectedIds.length === 1 ? "" : "s"} selected on this
                  page
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedIds([])}
                  className="ml-1 font-medium text-slate-blue-700 underline-offset-4 hover:underline"
                >
                  Clear selection
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  aria-label="Bulk assign target agent"
                  value={bulkAgentId}
                  onChange={(e) => setBulkAgentId(e.target.value)}
                  className="h-9 rounded-lg border border-border bg-surface px-2.5 text-xs text-foreground"
                >
                  <option value="">Unassign (Agency Pool)</option>
                  {eligibleAgents.map((agent) => (
                    <option key={agent.userId} value={agent.userId}>
                      Assign to {agent.fullName} ({agent.roleLabel})
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={bulkNote}
                  onChange={(e) => setBulkNote(e.target.value)}
                  placeholder="Optional handover note…"
                  className="h-9 w-48 rounded-lg border border-border bg-surface px-2.5 text-xs text-foreground"
                />
                <Button type="submit" size="compact" disabled={bulkBusy} className="h-9 px-3.5">
                  {bulkBusy ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  ) : (
                    "Apply Bulk Assign"
                  )}
                </Button>
              </div>
            </form>
          ) : null}

          {/* 6. Error Recovery Banner (Preserves Last Confirmed Data) */}
          {fetchError ? (
            <div
              role="alert"
              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-xs text-destructive"
            >
              <span className="inline-flex items-center gap-2 font-medium">
                <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{fetchError}</span>
              </span>
              <Button
                type="button"
                size="compact"
                variant="outline"
                onClick={() => void fetchLeads()}
                className="h-8 gap-1.5 border-destructive/30 bg-surface text-destructive hover:bg-destructive/5"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                Retry
              </Button>
            </div>
          ) : null}

          {/* 7. Lead Results Workspace (Skeleton / Empty / Kanban / Desktop Table + Mobile Cards) */}
          {busy && crmData.items.length === 0 ? (
            viewMode === "kanban" ? (
              <PipelineSkeleton columns={5} />
            ) : (
              <LeadTableSkeleton rows={6} />
            )
          ) : crmData.items.length === 0 ? (
            <section className="rounded-2xl border border-border bg-surface px-6 py-12 text-center shadow-subtle">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-border bg-warm text-slate-blue-700">
                <MessageSquareText className="h-6 w-6" aria-hidden="true" />
              </div>
              <h2 className="mt-4 font-display text-lg font-bold text-foreground">
                {hasActiveFilters ? "No leads match your current filters" : crmEmptyTitle}
              </h2>
              <p className="mx-auto mt-1.5 max-w-lg text-sm leading-relaxed text-muted-foreground">
                {hasActiveFilters
                  ? "Adjust or clear your active search and filter selections to view more broker leads."
                  : crmPortalsCms.brokerEmptyDescription || crmEmptyDescription}
              </p>

              <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
                {hasActiveFilters ? (
                  <Button type="button" size="default" onClick={resetAllFilters}>
                    Clear All Filters
                  </Button>
                ) : (
                  <>
                    <Button asChild size="default">
                      <Link href="/dashboard/broker/properties">Go to your properties</Link>
                    </Button>
                    <Button asChild size="default" variant="outline" className="gap-1.5">
                      <Link href="/dashboard/broker/listing-checkout">
                        <Tag className="h-4 w-4 text-primary" aria-hidden="true" />
                        <span>{BROKER_OFFER.newPrice} Listing Pack Checkout</span>
                      </Link>
                    </Button>
                  </>
                )}
              </div>

              {!hasActiveFilters ? (
                <p className="mx-auto mt-4 max-w-md text-xs text-muted-foreground">
                  Buyers contact you from your published listings. New listings cost{" "}
                  {BROKER_OFFER.newPrice} each for {BROKER_OFFER.days} days, with at least{" "}
                  {BROKER_OFFER.minListings} in the first payment.
                </p>
              ) : null}
            </section>
          ) : viewMode === "kanban" ? (
            <>
            <BrokerKanbanBoard
              items={crmData.items}
              statusCounts={crmData.statusCounts}
              isViewerStaff={crmData.isViewerStaff}
              isMobileViewport={isMobileViewport}
              pendingLeadIds={pendingStageLeadIds}
              onOpenLead={openLeadDrawer}
              onRequestStageMove={handleKanbanStageMove}
              onScheduleFollowUp={(lead) => setQuickScheduleLead(lead)}
            />
            {crmData.totalPages > 1 ? (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface px-4 py-3 text-xs">
                <span className="tabular-nums text-muted-foreground">
                  The board shows leads {rangeStart}–{rangeEnd} of{" "}
                  {crmData.totalCount.toLocaleString("en-IN")}, latest activity first.
                </span>
                <div className="flex gap-2">
                  <Button
                    type="button"
                    size="compact"
                    variant="outline"
                    disabled={busy || crmData.page <= 1}
                    onClick={() => void fetchLeads({ page: crmData.page - 1 })}
                    className="h-9 px-3 text-xs"
                  >
                    Previous
                  </Button>
                  <Button
                    type="button"
                    size="compact"
                    variant="outline"
                    disabled={busy || crmData.page >= crmData.totalPages}
                    onClick={() => void fetchLeads({ page: crmData.page + 1 })}
                    className="h-9 px-3 text-xs"
                  >
                    Next
                  </Button>
                </div>
              </div>
            ) : null}
            </>
          ) : (
            <div className="space-y-4">
              {!isMobileViewport ? (
                /* Desktop Attio-Grade Operational Table (md+) */
                <div className="overflow-hidden rounded-2xl border border-border bg-surface shadow-subtle">
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-left text-xs">
                    <thead>
                      <tr className="h-11 border-b border-border bg-warm/50 text-[11px] font-bold uppercase tracking-[0.11em] text-muted-foreground">
                        {canBulkAssign ? (
                          <th className="w-9 pl-4 pr-2 py-2.5">
                            <input
                              type="checkbox"
                              checked={allPageSelected}
                              onChange={toggleSelectAllOnPage}
                              aria-label="Select all leads on this page"
                              className="h-4 w-4 rounded border-border accent-primary"
                            />
                          </th>
                        ) : null}
                        <th className="px-3 py-2.5">Lead / Customer</th>
                        <th className="px-3 py-2.5">Property &amp; Asking Price</th>
                        <th className="px-3 py-2.5">Stage &amp; Priority</th>
                        {visibleColumns.source ? (
                          <th className="hidden px-3 py-2.5 xl:table-cell">Source</th>
                        ) : null}
                        {visibleColumns.agent ? <th className="px-3 py-2.5">Owner</th> : null}
                        {visibleColumns.followUp ? (
                          <th className="px-3 py-2.5">Follow-Up / Visit</th>
                        ) : null}
                        {visibleColumns.activity ? (
                          <th className="px-3 py-2.5">Latest Activity</th>
                        ) : null}
                        <th className="sticky right-0 border-l border-border/60 bg-warm px-3 py-2.5 text-right">
                          Actions
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {crmData.items.map((lead) => {
                        const isSelected = selectedIds.includes(lead.id);
                        return (
                          <tr
                            key={lead.id}
                            onClick={() => openLeadDrawer(lead.id)}
                            className={cn(
                              "group cursor-pointer transition-colors duration-fast",
                              isSelected
                                ? "bg-primary-subtle/40 hover:bg-primary-subtle/55"
                                : "hover:bg-warm/45"
                            )}
                          >
                            {canBulkAssign ? (
                              <td
                                className="pl-4 pr-2 py-3 align-top"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <input
                                  type="checkbox"
                                  checked={isSelected}
                                  onChange={() => toggleRowSelection(lead.id)}
                                  aria-label={`Select lead ${lead.contactName}`}
                                  className="mt-1 h-4 w-4 rounded border-border accent-primary"
                                />
                              </td>
                            ) : null}

                            <td className="min-w-[210px] max-w-[260px] px-3 py-3 align-top">
                              <LeadIdentityCell
                                name={lead.contactName}
                                intent={lead.intent}
                                preferredContactMethod={lead.preferredContactMethod}
                                isProtected={crmData.isViewerStaff || (!lead.contactPhone && !lead.contactEmail)}
                                subtitle={
                                  crmData.isViewerStaff
                                    ? "Contact protected"
                                    : lead.preferredCallbackTime ?? null
                                }
                                href={`/dashboard/broker/leads/${lead.id}`}
                              />
                            </td>

                            <td className="min-w-[220px] max-w-[300px] px-3 py-3 align-top">
                              <LeadRequirementCell property={lead.property} />
                            </td>

                            <td className="px-3 py-3 align-top">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <BrokerStatusBadge
                                  status={lead.status}
                                  customLabel={formatLeadStageLabel(lead.status)}
                                />
                                <LeadPriorityBadge priority={lead.priority} />
                              </div>
                              <p className="mt-1 whitespace-nowrap text-[11px] tabular-nums text-muted-foreground">
                                {lead.counts.notes} {lead.counts.notes === 1 ? "note" : "notes"} ·{" "}
                                {lead.counts.followUps}{" "}
                                {lead.counts.followUps === 1 ? "follow-up" : "follow-ups"}
                              </p>
                            </td>

                            {visibleColumns.source ? (
                              <td className="hidden px-3 py-3 align-top xl:table-cell">
                                <LeadSourceBadge source={lead.source} />
                              </td>
                            ) : null}

                            {visibleColumns.agent ? (
                              <td className="px-3 py-3 align-top">
                                {lead.assignedAgent ? (
                                  <span className="inline-flex items-center gap-1.5 whitespace-nowrap font-medium text-foreground">
                                    <UserCheck className="h-3.5 w-3.5 shrink-0 text-slate-blue-700" aria-hidden="true" />
                                    <span className="max-w-[120px] truncate">
                                      {lead.assignedAgent.fullName}
                                    </span>
                                  </span>
                                ) : (
                                  <span className="inline-flex whitespace-nowrap rounded-full border border-border bg-surface-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                                    Unassigned
                                  </span>
                                )}
                              </td>
                            ) : null}

                            {visibleColumns.followUp ? (
                              <td className="px-3 py-3 align-top">
                                <div className="space-y-1 text-[11px]">
                                  {lead.nextFollowUpAt ? (
                                    <p
                                      suppressHydrationWarning
                                      className="inline-flex items-center gap-1 whitespace-nowrap font-semibold tabular-nums text-foreground"
                                    >
                                      <Clock className="h-3 w-3 shrink-0 text-primary" aria-hidden="true" />
                                      <span>{formatCrmTimestampIst(lead.nextFollowUpAt)}</span>
                                    </p>
                                  ) : (
                                    <p className="whitespace-nowrap text-muted-foreground">No follow-up</p>
                                  )}
                                  {lead.nextVisit ? (
                                    <p
                                      className={cn(
                                        "flex items-center gap-1 whitespace-nowrap font-medium",
                                        visitGroup(lead.nextVisit.status) === "AWAITING"
                                          ? "text-warning"
                                          : visitGroup(lead.nextVisit.status) === "BOOKED"
                                            ? "text-success"
                                            : "text-muted-foreground"
                                      )}
                                    >
                                      <CalendarClock className="h-3 w-3 shrink-0" aria-hidden="true" />
                                      <span>
                                        Visit:{" "}
                                        {VISIT_STATUS_LABELS[lead.nextVisit.status] ??
                                          lead.nextVisit.status}
                                      </span>
                                    </p>
                                  ) : null}
                                </div>
                              </td>
                            ) : null}

                            {visibleColumns.activity ? (
                              <td className="whitespace-nowrap px-3 py-3 align-top text-[11px] tabular-nums text-muted-foreground">
                                <span suppressHydrationWarning>
                                  {formatCrmTimestampIst(lead.lastActivityAt)} IST
                                </span>
                              </td>
                            ) : null}

                            <td
                              className={cn(
                                "sticky right-0 border-l border-border/50 px-3 py-3 text-right align-top shadow-[-8px_0_12px_-10px_rgba(30,41,54,0.16)] transition-colors",
                                isSelected
                                  ? "bg-primary-subtle group-hover:bg-primary-subtle"
                                  : "bg-surface group-hover:bg-warm"
                              )}
                              onClick={(e) => e.stopPropagation()}
                            >
                              <div className="inline-flex items-center justify-end gap-1">
                                <Button
                                  type="button"
                                  size="compact"
                                  variant="ghost"
                                  aria-label={`Quick view ${lead.contactName}`}
                                  onClick={() => openLeadDrawer(lead.id)}
                                  className="h-8 gap-1 px-2 text-xs text-slate-blue-700 hover:text-primary"
                                >
                                  <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                                  <span className="hidden 2xl:inline">Inspect</span>
                                </Button>
                                <Button
                                  asChild
                                  size="compact"
                                  variant="outline"
                                  className="h-8 gap-1 px-2.5 text-xs"
                                >
                                  <Link href={`/dashboard/broker/leads/${lead.id}`}>
                                    <span>Open</span>
                                    <ArrowRight className="h-3 w-3" aria-hidden="true" />
                                  </Link>
                                </Button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Pagination & Page Size Footer */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border bg-warm/35 px-4 py-3 text-xs">
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="tabular-nums text-muted-foreground">
                      Showing <strong className="text-foreground">{rangeStart}</strong>–
                      <strong className="text-foreground">{rangeEnd}</strong> of{" "}
                      <strong className="text-foreground">
                        {crmData.totalCount.toLocaleString("en-IN")}
                      </strong>{" "}
                      leads
                    </span>
                    <label className="inline-flex items-center gap-1.5 text-muted-foreground">
                      <span>Rows:</span>
                      <select
                        aria-label="Rows per page"
                        value={pageSize}
                        onChange={(e) => {
                          const nextSize = Number(e.target.value);
                          setPageSize(nextSize);
                          void fetchLeads({ pageSize: nextSize, page: 1 });
                        }}
                        className="h-7 rounded-md border border-border bg-surface px-1.5 text-xs font-semibold text-foreground"
                      >
                        <option value={10}>10</option>
                        <option value={20}>20</option>
                        <option value={50}>50</option>
                      </select>
                    </label>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="tabular-nums text-muted-foreground">
                      Page {crmData.page} of {Math.max(1, crmData.totalPages)}
                    </span>
                    <Button
                      type="button"
                      size="compact"
                      variant="outline"
                      disabled={busy || crmData.page <= 1}
                      onClick={() => void fetchLeads({ page: crmData.page - 1 })}
                      className="h-8 gap-1 px-2.5 text-xs"
                    >
                      <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Previous</span>
                    </Button>
                    <Button
                      type="button"
                      size="compact"
                      variant="outline"
                      disabled={busy || crmData.page >= crmData.totalPages}
                      onClick={() => void fetchLeads({ page: crmData.page + 1 })}
                      className="h-8 gap-1 px-2.5 text-xs"
                    >
                      <span>Next</span>
                      <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Button>
                  </div>
                </div>
              </div>
              ) : (
              /* Purpose-Built Mobile Lead Cards (< 768px) */
              <div className="space-y-3">
                {crmData.items.map((lead) => (
                  <article
                    key={lead.id}
                    className="rounded-2xl border border-border bg-surface p-4 shadow-subtle"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <LeadIdentityCell
                        name={lead.contactName}
                        intent={lead.intent}
                        preferredContactMethod={lead.preferredContactMethod}
                        isProtected={crmData.isViewerStaff || (!lead.contactPhone && !lead.contactEmail)}
                        href={`/dashboard/broker/leads/${lead.id}`}
                      />
                      <LeadPriorityBadge priority={lead.priority} />
                    </div>

                    <div className="mt-3 flex flex-wrap items-center gap-1.5">
                      <BrokerStatusBadge
                        status={lead.status}
                        customLabel={formatLeadStageLabel(lead.status)}
                      />
                      <LeadSourceBadge source={lead.source} />
                    </div>

                    {lead.property ? (
                      <div className="mt-3 rounded-xl border border-border bg-warm/45 p-3 text-xs">
                        <p className="font-semibold text-foreground">{lead.property.title}</p>
                        <p className="mt-0.5 text-[11px] text-muted-foreground">
                          {lead.property.locality}, {lead.property.city} ·{" "}
                          <strong className="tabular-nums text-foreground">
                            {formatPropertyAskingPrice(
                              lead.property.price,
                              lead.property.priceFrequency
                            )}
                          </strong>
                        </p>
                      </div>
                    ) : null}

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-2.5 text-[11px] text-muted-foreground">
                      <span>{lead.assignedAgent?.fullName ?? "Unassigned"}</span>
                      <span suppressHydrationWarning>
                        {lead.nextFollowUpAt
                          ? `Follow-Up: ${formatCrmTimestampIst(lead.nextFollowUpAt)}`
                          : `Updated ${formatCrmTimestampIst(lead.lastActivityAt)}`}
                      </span>
                    </div>

                    <div className="mt-3 grid grid-cols-2 gap-2">
                      <Button
                        type="button"
                        size="default"
                        variant="outline"
                        onClick={() => openLeadDrawer(lead.id)}
                        className="h-11 gap-1.5 text-xs"
                      >
                        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Quick View</span>
                      </Button>
                      <Button asChild size="default" className="h-11 gap-1.5 text-xs">
                        <Link href={`/dashboard/broker/leads/${lead.id}`}>
                          <span>Open lead</span>
                          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </Link>
                      </Button>
                    </div>
                  </article>
                ))}

                {/* Mobile Pagination Controls */}
                {crmData.totalPages > 1 ? (
                  <div className="flex items-center justify-between rounded-xl border border-border bg-surface px-4 py-3 text-xs">
                    <span className="tabular-nums text-muted-foreground">
                      Page {crmData.page} / {crmData.totalPages}
                    </span>
                    <div className="flex gap-2">
                      <Button
                        type="button"
                        size="compact"
                        variant="outline"
                        disabled={busy || crmData.page <= 1}
                        onClick={() => void fetchLeads({ page: crmData.page - 1 })}
                        className="h-10 px-3"
                      >
                        Previous
                      </Button>
                      <Button
                        type="button"
                        size="compact"
                        variant="outline"
                        disabled={busy || crmData.page >= crmData.totalPages}
                        onClick={() => void fetchLeads({ page: crmData.page + 1 })}
                        className="h-10 px-3"
                      >
                        Next
                      </Button>
                    </div>
                  </div>
                ) : null}
              </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Mobile Lead Filter Sheet (Draft selections + Explicit Reset & Apply) */}
      <Sheet open={mobileFilterOpen} onOpenChange={setMobileFilterOpen}>
        <SheetContent
          side="right"
          closeLabel="Close lead filters"
          className="property25-theme property25-broker-shell flex w-full max-w-[360px] flex-col gap-0 p-0"
        >
          <div className="border-b border-border px-5 py-4 pr-12">
            <SheetTitle className="font-display text-base font-bold text-foreground">
              Filter Broker Leads
            </SheetTitle>
            <SheetDescription className="text-xs text-muted-foreground">
              Refine leads by stage, priority, agent, source, city, or received date.
            </SheetDescription>
          </div>

          <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4 text-xs">
            <div className="space-y-1.5">
              <label htmlFor="mob-stage" className="block font-semibold text-foreground">
                Pipeline Stage
              </label>
              <select
                id="mob-stage"
                value={draftFilters.status}
                onChange={(e) => setDraftFilters((d) => ({ ...d, status: e.target.value }))}
                className="h-11 w-full rounded-lg border border-border bg-surface px-3 text-xs"
              >
                <option value="ALL">All Stages</option>
                {LEAD_PIPELINE_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {formatLeadStageLabel(st)} ({crmData.statusCounts[st] ?? 0})
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="mob-priority" className="block font-semibold text-foreground">
                Priority
              </label>
              <select
                id="mob-priority"
                value={draftFilters.priority}
                onChange={(e) => setDraftFilters((d) => ({ ...d, priority: e.target.value }))}
                className="h-11 w-full rounded-lg border border-border bg-surface px-3 text-xs"
              >
                <option value="ALL">All Priorities</option>
                {LEAD_PRIORITIES.map((p) => (
                  <option key={p} value={p}>
                    {p.charAt(0) + p.slice(1).toLowerCase()}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="mob-agent" className="block font-semibold text-foreground">
                Assigned Agent
              </label>
              <select
                id="mob-agent"
                value={draftFilters.assignedToUserId}
                onChange={(e) =>
                  setDraftFilters((d) => ({ ...d, assignedToUserId: e.target.value }))
                }
                className="h-11 w-full rounded-lg border border-border bg-surface px-3 text-xs"
              >
                <option value="ALL">All Agents</option>
                <option value="__UNASSIGNED__">Unassigned Only</option>
                {eligibleAgents.map((a) => (
                  <option key={a.userId} value={a.userId}>
                    {a.fullName}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="mob-fu" className="block font-semibold text-foreground">
                Follow-Up Window
              </label>
              <select
                id="mob-fu"
                value={draftFilters.followUpFilter}
                onChange={(e) =>
                  setDraftFilters((d) => ({ ...d, followUpFilter: e.target.value }))
                }
                className="h-11 w-full rounded-lg border border-border bg-surface px-3 text-xs"
              >
                <option value="ALL">Any Follow-Up</option>
                <option value="OVERDUE">Overdue Follow-Up</option>
                <option value="DUE_TODAY">Due Today (IST)</option>
                <option value="UPCOMING">Upcoming Follow-Up</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="mob-source" className="block font-semibold text-foreground">
                Lead Source
              </label>
              <select
                id="mob-source"
                value={draftFilters.source}
                onChange={(e) => setDraftFilters((d) => ({ ...d, source: e.target.value }))}
                className="h-11 w-full rounded-lg border border-border bg-surface px-3 text-xs"
              >
                {LEAD_SOURCE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="mob-city" className="block font-semibold text-foreground">
                Property City
              </label>
              <input
                id="mob-city"
                type="text"
                value={draftFilters.city}
                onChange={(e) => setDraftFilters((d) => ({ ...d, city: e.target.value }))}
                placeholder="e.g. Gurugram, Noida…"
                className="h-11 w-full rounded-lg border border-border bg-surface px-3 text-xs"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="mob-date" className="block font-semibold text-foreground">
                Received Date Window
              </label>
              <select
                id="mob-date"
                value={draftFilters.datePreset}
                onChange={(e) =>
                  setDraftFilters((d) => ({
                    ...d,
                    datePreset: e.target.value as DatePresetValue,
                  }))
                }
                className="h-11 w-full rounded-lg border border-border bg-surface px-3 text-xs"
              >
                {DATE_PRESETS.map((preset) => (
                  <option key={preset.value} value={preset.value}>
                    {preset.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5 border-t border-border bg-warm/50 p-4">
            <Button
              type="button"
              variant="outline"
              size="default"
              className="h-11"
              onClick={() => {
                setMobileFilterOpen(false);
                resetAllFilters();
              }}
            >
              Reset
            </Button>
            <Button
              type="button"
              size="default"
              className="h-11"
              onClick={applyMobileFilters}
            >
              Apply Filters
            </Button>
          </div>
        </SheetContent>
      </Sheet>

      {/* Slide-Over Lead Detail Drawer */}
      <BrokerLeadDetailDrawer
        leadId={drawerLeadId}
        open={drawerOpen}
        onOpenChange={setDrawerOpen}
        onLoadDetail={onFetchLeadDetail}
        onLeadMutated={() => {
          void fetchLeads();
          void refreshFollowUpsWorkspace();
          router.refresh();
        }}
      />

      {/* Quick Schedule Follow-Up Dialog launched from Kanban Card Context Menu */}
      <FollowUpScheduleDialog
        open={Boolean(quickScheduleLead)}
        onOpenChange={(open) => !open && setQuickScheduleLead(null)}
        preselectedLeadId={quickScheduleLead?.id ?? null}
        leads={
          quickScheduleLead
            ? [
                {
                  id: quickScheduleLead.id,
                  contactName: quickScheduleLead.contactName,
                  propertyTitle: quickScheduleLead.property?.title ?? "Property Enquiry",
                  propertyRef: quickScheduleLead.property?.referenceCode,
                },
              ]
            : []
        }
        eligibleAgents={eligibleAgents}
        onSubmitFollowUp={createFollowUpFromWorkspace}
      />
    </div>
  );
}

/* Preserved lightweight adapter for Prompt 12 isolated unit/UI test calls */
function LegacyBrokerLeadsConsole({
  initialData,
  eligibleAgents,
  crmHeading,
  crmIntro,
  crmEmptyTitle,
  crmEmptyDescription,
}: {
  initialData: {
    items: BrokerLeadItemDto[];
    totalCount: number;
    page: number;
    pageSize: number;
    totalPages: number;
    canAssignLeads: boolean;
  };
  eligibleAgents: Array<{ userId: string; fullName: string; roleLabel: string }>;
  crmHeading: string;
  crmIntro: string;
  crmEmptyTitle: string;
  crmEmptyDescription: string;
}) {
  const router = useRouter();
  const [data, setData] = React.useState(initialData);
  const [statusFilter, setStatusFilter] = React.useState("ALL");
  const [selectedId, setSelectedId] = React.useState<string | null>(
    initialData.items[0]?.id ?? null
  );
  const [busy, setBusy] = React.useState(false);
  const [feedback, setFeedback] = React.useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  async function reload(nextStatus = statusFilter) {
    setBusy(true);
    try {
      const res = await fetch(`/api/broker/leads?status=${encodeURIComponent(nextStatus)}`, {
        cache: "no-store",
      });
      if (res.ok) {
        const body = await res.json();
        setData(body);
        setSelectedId(body.items[0]?.id ?? null);
      }
    } finally {
      setBusy(false);
    }
  }

  async function assignSelectedLead(enquiryId: string, assignedToUserId: string | null) {
    setBusy(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/broker/leads", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ enquiryId, assignedToUserId }),
      });
      const json = await res.json();
      if (!res.ok) {
        setFeedback({ type: "error", text: json?.message ?? json?.error ?? "Unable to assign lead." });
        return;
      }
      setFeedback({ type: "success", text: "Lead assignment updated." });
      await reload(statusFilter);
      router.refresh();
    } catch {
      setFeedback({ type: "error", text: "Network error assigning lead." });
    } finally {
      setBusy(false);
    }
  }

  const selected = data.items.find((item) => item.id === selectedId) ?? data.items[0] ?? null;

  return (
    <div className="space-y-6">
      <DashboardPageHeader
        eyebrow="Agency CRM & Pipeline"
        title={crmHeading}
        description={<p>{crmIntro}</p>}
      />

      {!data.canAssignLeads ? (
        <div className="flex items-center gap-2 rounded-xl border border-warning/35 bg-warning/10 px-4 py-3 text-xs font-medium text-foreground">
          <ShieldAlert className="h-4 w-4 shrink-0 text-warning" aria-hidden="true" />
          <span>
            Showing enquiries scoped to your personal listings and assigned leads.
          </span>
        </div>
      ) : null}

      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-border bg-surface p-3 shadow-subtle">
        <button
          type="button"
          onClick={() => {
            setStatusFilter("ALL");
            void reload("ALL");
          }}
          className={
            statusFilter === "ALL"
              ? "rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground"
              : "rounded-lg px-3 py-1.5 text-xs text-muted-foreground hover:text-foreground"
          }
        >
          All Leads
        </button>
        {LEGACY_PIPELINE.map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => {
              setStatusFilter(st);
              void reload(st);
            }}
            className={
              statusFilter === st
                ? "rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground"
                : "rounded-lg px-3 py-1.5 text-xs text-muted-foreground hover:text-foreground"
            }
          >
            {st.replaceAll("_", " ")}
          </button>
        ))}
        {busy ? <Loader2 className="ml-auto h-4 w-4 animate-spin text-muted-foreground" /> : null}
      </div>

      {feedback ? (
        <div
          className={
            feedback.type === "error"
              ? "rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-xs font-medium text-destructive"
              : "flex items-center gap-2 rounded-xl border border-success/30 bg-success/10 px-4 py-3 text-xs font-medium text-success"
          }
        >
          {feedback.type === "success" ? <CheckCircle2 className="h-4 w-4" /> : null}
          <span>{feedback.text}</span>
        </div>
      ) : null}

      {data.items.length === 0 ? (
        <Card className="border-border bg-surface p-8 text-center shadow-subtle">
          <MessageSquareText className="mx-auto h-10 w-10 text-muted-foreground/60" />
          <h2 className="mt-3 font-display text-lg font-bold text-foreground">{crmEmptyTitle}</h2>
          <p className="mx-auto mt-1.5 max-w-lg text-sm text-muted-foreground">
            {crmEmptyDescription}
          </p>
          <div className="mt-5">
            <Button asChild>
              <Link href="/dashboard/broker/properties">Go to your properties</Link>
            </Button>
          </div>
        </Card>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <Card className="border-border bg-surface shadow-subtle">
            <CardHeader className="border-b border-border pb-3">
              <CardTitle className="font-display text-base">
                Scoped Enquiries ({data.totalCount})
              </CardTitle>
            </CardHeader>
            <CardContent className="divide-y divide-border p-0">
              {data.items.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedId(item.id)}
                  className={
                    selected?.id === item.id
                      ? "block w-full bg-primary-subtle/50 p-4 text-left"
                      : "block w-full p-4 text-left hover:bg-warm/45"
                  }
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-foreground">{item.senderDisplayName}</span>
                    <div className="flex items-center gap-1.5">
                      {item.assignedToName ? (
                        <Badge variant="outline" className="text-[10px]">
                          {item.assignedToName}
                        </Badge>
                      ) : null}
                      <BrokerStatusBadge status={item.status} />
                    </div>
                  </div>
                  {item.propertyTitle ? (
                    <p className="mt-1 truncate text-xs font-medium text-primary">
                      {item.propertyTitle}
                    </p>
                  ) : null}
                  <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{item.message}</p>
                </button>
              ))}
            </CardContent>
          </Card>

          {selected ? (
            <Card className="h-fit border-border bg-surface shadow-subtle">
              <CardHeader className="border-b border-border pb-4">
                <div className="flex items-center justify-between">
                  <CardTitle className="font-display text-lg">
                    {selected.senderDisplayName}
                  </CardTitle>
                  <Badge variant="outline">{selected.intent}</Badge>
                </div>
                <p suppressHydrationWarning className="text-xs text-muted-foreground">
                  Source: {selected.source} · {formatCrmTimestampIst(selected.createdAt)} IST
                </p>
              </CardHeader>
              <CardContent className="space-y-4 p-5 text-sm">
                <div className="rounded-xl border border-border bg-warm/45 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Requirement Summary
                  </p>
                  <p className="mt-1 whitespace-pre-wrap text-foreground">{selected.message}</p>
                </div>

                {selected.senderContactSummary ? (
                  <div className="flex items-center gap-2 rounded-xl border border-border bg-warm/45 px-4 py-3 text-xs">
                    {selected.senderContactSummary.includes("@") ? (
                      <Mail className="h-4 w-4 text-primary" />
                    ) : (
                      <Phone className="h-4 w-4 text-primary" />
                    )}
                    <span className="font-medium text-foreground">
                      {selected.senderContactSummary}
                    </span>
                  </div>
                ) : null}

                {data.canAssignLeads ? (
                  <div className="rounded-xl border border-border bg-warm/45 p-4 text-xs">
                    <p className="font-semibold text-foreground">Lead Owner Assignment</p>
                    <select
                      value={selected.assignedToUserId ?? ""}
                      disabled={busy}
                      onChange={(e) =>
                        void assignSelectedLead(selected.id, e.target.value || null)
                      }
                      className="mt-2 h-9 w-full rounded-lg border border-border bg-surface px-2.5 text-xs"
                    >
                      <option value="">Unassigned (Agency Queue)</option>
                      {eligibleAgents.map((agent) => (
                        <option key={agent.userId} value={agent.userId}>
                          {agent.fullName} ({agent.roleLabel})
                        </option>
                      ))}
                    </select>
                  </div>
                ) : null}

                {selected.propertyId ? (
                  <div className="flex items-center justify-between rounded-xl border border-border bg-warm/45 p-3.5 text-xs">
                    <div className="flex min-w-0 items-center gap-2">
                      <Building2 className="h-4 w-4 shrink-0 text-primary" />
                      <span className="truncate font-semibold text-foreground">
                        {selected.propertyTitle}
                      </span>
                    </div>
                    <Link
                      href={`/dashboard/broker/properties/${selected.propertyId}`}
                      className="ml-2 shrink-0 font-semibold text-primary hover:underline"
                    >
                      Open Listing
                    </Link>
                  </div>
                ) : null}
              </CardContent>
            </Card>
          ) : null}
        </div>
      )}
    </div>
  );
}
