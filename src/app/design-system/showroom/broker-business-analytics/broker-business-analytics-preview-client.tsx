"use client";

import * as React from "react";
import { BrokerAnalyticsSkeleton } from "@/components/broker/broker-analytics-charts";
import {
  BrokerAnalyticsView,
  type AnalyticsRangeDays,
  type BrokerAnalyticsData,
  type BrokerCrmAnalyticsData,
} from "@/components/broker/broker-analytics-view";
import { BrokerDashboardShell } from "@/components/broker/broker-shell";
import {
  computeCommercialExpenditureSummary,
  type BrokerCommercialExpenditureSummary,
} from "@/lib/analytics/broker-metric-dictionary";

export type AnalyticsQaScenario =
  | "overview"
  | "leads"
  | "properties"
  | "expenditure"
  | "empty"
  | "error"
  | "skeleton";

function buildDeterministicSeries(days: AnalyticsRangeDays) {
  return Array.from({ length: days }, (_, idx) => {
    const d = new Date(Date.UTC(2026, 11, 16 - (days - 1 - idx)));
    const wave = ((idx * 7) % 13) + Math.floor((idx / days) * 18);
    const viewsCount = 24 + wave * 3;
    const uniqueViewsCount = Math.round(viewsCount * 0.71);
    return {
      date: d.toISOString().slice(0, 10),
      viewsCount,
      uniqueViewsCount,
    };
  });
}

function buildPreviewAnalytics(days: AnalyticsRangeDays): BrokerAnalyticsData {
  const series = buildDeterministicSeries(days);
  const periodViews = series.reduce((s, p) => s + p.viewsCount, 0);
  const periodUniqueViews = series.reduce((s, p) => s + p.uniqueViewsCount, 0);

  return {
    rangeDays: days,
    totals: {
      activeListings: 18,
      viewsTotal: 6420,
      uniqueViewsTotal: 4590,
      periodViews,
      periodUniqueViews,
      enquiryCount: 142,
      favoriteCount: 318,
    },
    series,
    topProperties: [
      {
        id: "prop_1",
        slug: "dlf-camellias-4bhk",
        title: "4 BHK Golf-Facing Residence, DLF Phase 5",
        referenceCode: "P25-GGM-1042",
        status: "ACTIVE",
        viewsTotal: 1640,
        uniqueViewsTotal: 1185,
        enquiryCount: 54,
        favoriteCount: 112,
        assignedToName: "Meera Kapoor",
      },
      {
        id: "prop_2",
        slug: "lodha-world-towers-worli",
        title: "3 BHK Sea-Facing Sky Residence, Worli",
        referenceCode: "P25-MUM-1189",
        status: "ACTIVE",
        viewsTotal: 1410,
        uniqueViewsTotal: 1020,
        enquiryCount: 41,
        favoriteCount: 94,
        assignedToName: "Vikram Sethi",
      },
      {
        id: "prop_3",
        slug: "cyber-city-office-suite",
        title: "Grade-A Furnished Commercial Office Suite, 4,800 sq.ft.",
        referenceCode: "P25-GGM-2091",
        status: "ACTIVE",
        viewsTotal: 890,
        uniqueViewsTotal: 642,
        enquiryCount: 22,
        favoriteCount: 48,
        assignedToName: "Rohan Verma",
      },
      {
        id: "prop_4",
        slug: "godrej-woods-sector-43",
        title: "3 BHK Park-View Residence for Lease, Sector 43",
        referenceCode: "P25-NOI-4102",
        status: "PAUSED",
        viewsTotal: 620,
        uniqueViewsTotal: 458,
        enquiryCount: 19,
        favoriteCount: 36,
        assignedToName: "Vikram Sethi",
      },
    ],
    byAgentSummary: [
      { userId: "ag_1", fullName: "Meera Kapoor", assignedCount: 9, viewsTotal: 2980 },
      { userId: "ag_2", fullName: "Vikram Sethi", assignedCount: 6, viewsTotal: 2150 },
      { userId: "ag_3", fullName: "Rohan Verma", assignedCount: 3, viewsTotal: 1290 },
    ],
  };
}

function buildPreviewCrm(days: AnalyticsRangeDays): BrokerCrmAnalyticsData {
  // Exact reconciled counts per range so totalLeads === sum(byStatus) === sum(bySource) === sum(byAgent)
  const presets = {
    7: {
      newLeads: 5,
      contactedLeads: 4,
      qualifiedLeads: 4,
      interestedLeads: 3,
      closedWon: 4,
      closedLost: 2,
      visitsRequested: 8,
      visitsConfirmed: 6,
      visitsCompleted: 5,
      sources: [12, 5, 3, 2],
      agents: [
        { totalLeads: 10, closedWon: 2 },
        { totalLeads: 8, closedWon: 1 },
        { totalLeads: 4, closedWon: 1 },
      ],
    },
    30: {
      newLeads: 14,
      contactedLeads: 12,
      qualifiedLeads: 10,
      interestedLeads: 8,
      closedWon: 11,
      closedLost: 9,
      visitsRequested: 22,
      visitsConfirmed: 18,
      visitsCompleted: 14,
      sources: [36, 14, 9, 5],
      agents: [
        { totalLeads: 30, closedWon: 6 },
        { totalLeads: 22, closedWon: 3 },
        { totalLeads: 12, closedWon: 2 },
      ],
    },
    90: {
      newLeads: 34,
      contactedLeads: 29,
      qualifiedLeads: 24,
      interestedLeads: 19,
      closedWon: 26,
      closedLost: 22,
      visitsRequested: 54,
      visitsConfirmed: 43,
      visitsCompleted: 35,
      sources: [86, 34, 22, 12],
      agents: [
        { totalLeads: 72, closedWon: 14 },
        { totalLeads: 53, closedWon: 7 },
        { totalLeads: 29, closedWon: 5 },
      ],
    },
  } as const;

  const p = presets[days];
  const totalLeads =
    p.newLeads +
    p.contactedLeads +
    p.qualifiedLeads +
    p.interestedLeads +
    p.closedWon +
    p.closedLost;

  return {
    rangeDays: days,
    agencyName: "Apex Realty Partners",
    summary: {
      totalLeads,
      newLeads: p.newLeads,
      contactedLeads: p.contactedLeads,
      qualifiedLeads: p.qualifiedLeads,
      interestedLeads: p.interestedLeads,
      visitsRequested: p.visitsRequested,
      visitsConfirmed: p.visitsConfirmed,
      visitsCompleted: p.visitsCompleted,
      closedWon: p.closedWon,
      closedLost: p.closedLost,
      overdueFollowUps: 3,
      conversionRatePct:
        totalLeads > 0 ? Math.round((p.closedWon / totalLeads) * 1000) / 10 : 0,
      visitCompletionRatePct:
        p.visitsRequested > 0
          ? Math.round((p.visitsCompleted / p.visitsRequested) * 1000) / 10
          : 0,
    },
    byStatus: [
      { status: "NEW", count: p.newLeads },
      { status: "CONTACTED", count: p.contactedLeads },
      { status: "QUALIFIED", count: p.qualifiedLeads },
      { status: "INTERESTED", count: p.interestedLeads },
      { status: "CLOSED_WON", count: p.closedWon },
      { status: "CLOSED_LOST", count: p.closedLost },
    ],
    bySource: [
      { source: "PROPERTY_DETAIL", count: p.sources[0] },
      { source: "PROJECT_DETAIL", count: p.sources[1] },
      { source: "WHATSAPP", count: p.sources[2] },
      { source: "DIRECT", count: p.sources[3] },
    ],
    byAgent: [
      {
        agentId: "ag_1",
        agentName: "Meera Kapoor",
        totalLeads: p.agents[0].totalLeads,
        closedWon: p.agents[0].closedWon,
      },
      {
        agentId: "ag_2",
        agentName: "Vikram Sethi",
        totalLeads: p.agents[1].totalLeads,
        closedWon: p.agents[1].closedWon,
      },
      {
        agentId: "ag_3",
        agentName: "Rohan Verma",
        totalLeads: p.agents[2].totalLeads,
        closedWon: p.agents[2].closedWon,
      },
    ],
  };
}

const PREVIEW_ORDERS = [
  {
    status: "CAPTURED",
    purchaseKind: "INITIAL",
    totalPaise: 12500,
    createdAt: "2026-12-15T10:00:00.000Z",
    capturedAt: "2026-12-15T10:02:00.000Z",
  },
  {
    status: "CAPTURED",
    purchaseKind: "RENEWAL",
    totalPaise: 14700,
    createdAt: "2026-12-11T10:00:00.000Z",
    capturedAt: "2026-12-11T10:02:00.000Z",
  },
  {
    status: "CAPTURED",
    purchaseKind: "INITIAL",
    totalPaise: 25000,
    createdAt: "2026-11-28T10:00:00.000Z",
    capturedAt: "2026-11-28T10:01:00.000Z",
  },
  {
    status: "REFUNDED",
    purchaseKind: "RENEWAL",
    totalPaise: 4900,
    createdAt: "2026-12-09T09:15:00.000Z",
  },
];

const PREVIEW_EXPENDITURE_BY_RANGE: Record<
  AnalyticsRangeDays,
  BrokerCommercialExpenditureSummary
> = {
  7: computeCommercialExpenditureSummary(
    PREVIEW_ORDERS,
    7,
    new Date("2026-12-16T12:00:00.000Z")
  ),
  30: computeCommercialExpenditureSummary(
    PREVIEW_ORDERS,
    30,
    new Date("2026-12-16T12:00:00.000Z")
  ),
  90: computeCommercialExpenditureSummary(
    PREVIEW_ORDERS,
    90,
    new Date("2026-12-16T12:00:00.000Z")
  ),
};

const EMPTY_ANALYTICS: BrokerAnalyticsData = {
  rangeDays: 30,
  totals: {
    activeListings: 0,
    viewsTotal: 0,
    uniqueViewsTotal: 0,
    periodViews: 0,
    periodUniqueViews: 0,
    enquiryCount: 0,
    favoriteCount: 0,
  },
  series: [],
  topProperties: [],
  byAgentSummary: [],
};

const EMPTY_CRM: BrokerCrmAnalyticsData = {
  rangeDays: 30,
  agencyName: "Apex Realty Partners",
  summary: {
    totalLeads: 0,
    newLeads: 0,
    contactedLeads: 0,
    qualifiedLeads: 0,
    interestedLeads: 0,
    visitsRequested: 0,
    visitsConfirmed: 0,
    visitsCompleted: 0,
    closedWon: 0,
    closedLost: 0,
    overdueFollowUps: 0,
    conversionRatePct: 0,
    visitCompletionRatePct: 0,
  },
  byStatus: [],
  bySource: [],
  byAgent: [],
};

export function BrokerAnalyticsPreviewClient({
  initialScenario,
  bare = false,
}: {
  initialScenario: AnalyticsQaScenario;
  bare?: boolean;
}) {
  const [scenario, setScenario] =
    React.useState<AnalyticsQaScenario>(initialScenario);
  const errorFailOnceRef = React.useRef(true);

  const simulateSwitch = React.useCallback(async (days: AnalyticsRangeDays) => {
    return {
      analytics: buildPreviewAnalytics(days),
      crm: buildPreviewCrm(days),
    };
  }, []);

  const simulateErrorThenRecoverSwitch = React.useCallback(
    async (days: AnalyticsRangeDays) => {
      if (errorFailOnceRef.current) {
        errorFailOnceRef.current = false;
        throw new Error(
          "Analytics data refresh timed out. Showing last verified snapshot — click Retry to sync again."
        );
      }
      return {
        analytics: buildPreviewAnalytics(days),
        crm: buildPreviewCrm(days),
      };
    },
    []
  );

  return (
    <BrokerDashboardShell
      fullName="Meera Kapoor"
      email="meera@apexrealty.in"
      emailVerified={true}
      roles={["BROKER", "AGENCY_ADMIN"]}
      activeRole="AGENCY_ADMIN"
      canPost={true}
      brokerAgency={{
        id: "org_1",
        name: "Apex Realty Partners",
        status: "VERIFIED",
        role: "OWNER",
      }}
      isAdmin={false}
      unreadNotifications={4}
      initialPathname="/dashboard/broker/analytics"
    >
      {!bare ? (
        <div className="mb-4 flex flex-wrap items-center gap-1.5 rounded-xl border border-border bg-surface p-2 text-xs">
          <span className="px-2 font-bold uppercase tracking-wider text-muted-foreground">
            QA Scenario:
          </span>
          {(
            [
              { id: "overview", label: "Executive Overview" },
              { id: "leads", label: "Leads & Pipeline" },
              { id: "properties", label: "Property Performance" },
              { id: "expenditure", label: "Commercial Spend" },
              { id: "empty", label: "Empty Analytics" },
              { id: "error", label: "Error Recovery" },
              { id: "skeleton", label: "Loading Skeleton" },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                if (item.id === "error") {
                  errorFailOnceRef.current = true;
                }
                setScenario(item.id);
              }}
              className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${
                scenario === item.id
                  ? "bg-primary text-primary-foreground"
                  : "bg-warm text-foreground hover:bg-primary-subtle"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      ) : null}

      {scenario === "skeleton" ? (
        <BrokerAnalyticsSkeleton />
      ) : scenario === "empty" ? (
        <BrokerAnalyticsView
          key="empty"
          initialData={EMPTY_ANALYTICS}
          initialCrmAnalytics={EMPTY_CRM}
          initialExpenditureByRange={null}
          heading="Business Analytics"
          metricsNote="Recorded traffic, leads, and commercial activity across your authorized brokerage scope."
          emptyDescription="Publish your first listing to begin tracking deduplicated buyer traffic and enquiries."
        />
      ) : scenario === "error" ? (
        <BrokerAnalyticsView
          key="error"
          initialData={buildPreviewAnalytics(30)}
          initialCrmAnalytics={buildPreviewCrm(30)}
          initialExpenditureByRange={PREVIEW_EXPENDITURE_BY_RANGE}
          heading="Business Analytics"
          metricsNote="Recorded property views, CRM lead funnel, site visits, and verified Razorpay listing expenditure."
          emptyDescription="No views recorded in this window."
          initialTab="overview"
          onSwitchRange={simulateErrorThenRecoverSwitch}
        />
      ) : (
        <BrokerAnalyticsView
          key={scenario}
          initialData={buildPreviewAnalytics(30)}
          initialCrmAnalytics={buildPreviewCrm(30)}
          initialExpenditureByRange={PREVIEW_EXPENDITURE_BY_RANGE}
          heading="Business Analytics"
          metricsNote="Recorded property views, CRM lead funnel, site visits, and verified Razorpay listing expenditure."
          emptyDescription="No views recorded in this window."
          initialTab={scenario}
          onSwitchRange={simulateSwitch}
        />
      )}
    </BrokerDashboardShell>
  );
}
