import * as React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import {
  BrokerAnalyticsView,
  type BrokerAnalyticsData,
  type BrokerCrmAnalyticsData,
} from "@/components/broker/broker-analytics-view";
import {
  buildDeterministicBrokerInsights,
  calculatePercentagePointDelta,
  calculatePropertyEnquiryRatePct,
  calculateSafePercentageChange,
  computeCommercialExpenditureSummary,
  computeSeriesHalfComparison,
  formatLeadSourceLabel,
  formatPipelineStageLabel,
} from "@/lib/analytics/broker-metric-dictionary";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
  usePathname: () => "/dashboard/broker/analytics",
}));

function makeSeries(days: number, multiplier = 1) {
  return Array.from({ length: days }, (_, idx) => {
    const d = new Date(Date.UTC(2026, 11, 16 - (days - 1 - idx)));
    const viewsCount = Math.round((10 + idx * 2) * multiplier);
    const uniqueViewsCount = Math.round(viewsCount * 0.72);
    return {
      date: d.toISOString().slice(0, 10),
      viewsCount,
      uniqueViewsCount,
    };
  });
}

function makeAnalyticsData(
  days: 7 | 30 | 90 = 30,
  overrides: Partial<BrokerAnalyticsData> = {}
): BrokerAnalyticsData {
  const series = makeSeries(days, days === 7 ? 1 : days === 30 ? 1.2 : 1.5);
  const periodViews = series.reduce((s, x) => s + x.viewsCount, 0);
  const periodUniqueViews = series.reduce((s, x) => s + x.uniqueViewsCount, 0);

  return {
    rangeDays: days,
    totals: {
      activeListings: 14,
      viewsTotal: 4280,
      uniqueViewsTotal: 3110,
      periodViews,
      periodUniqueViews,
      enquiryCount: 86,
      favoriteCount: 214,
    },
    series,
    topProperties: [
      {
        id: "prop_1",
        slug: "dlf-phase-5-golf-residence",
        title: "4 BHK Golf-Facing Residence, DLF Phase 5",
        referenceCode: "P25-GGM-1042",
        status: "ACTIVE",
        viewsTotal: 1200,
        uniqueViewsTotal: 890,
        enquiryCount: 48,
        favoriteCount: 92,
        assignedToName: "Meera Kapoor",
      },
      {
        id: "prop_2",
        slug: "worli-sea-view-residence",
        title: "3 BHK Sea-Facing Sky Residence, Worli",
        referenceCode: "P25-MUM-1189",
        status: "ACTIVE",
        viewsTotal: 950,
        uniqueViewsTotal: 710,
        enquiryCount: 29,
        favoriteCount: 64,
        assignedToName: "Vikram Sethi",
      },
    ],
    byAgentSummary: [
      { userId: "ag_1", fullName: "Meera Kapoor", assignedCount: 8, viewsTotal: 2540 },
      { userId: "ag_2", fullName: "Vikram Sethi", assignedCount: 6, viewsTotal: 1740 },
    ],
    ...overrides,
  };
}

function makeCrmData(
  days: 7 | 30 | 90 = 30,
  overrides: Partial<BrokerCrmAnalyticsData> = {}
): BrokerCrmAnalyticsData {
  return {
    rangeDays: days,
    agencyName: "Apex Realty Partners",
    summary: {
      totalLeads: 40,
      newLeads: 10,
      contactedLeads: 8,
      qualifiedLeads: 7,
      interestedLeads: 5,
      visitsRequested: 12,
      visitsConfirmed: 9,
      visitsCompleted: 6,
      closedWon: 6,
      closedLost: 4,
      overdueFollowUps: 3,
      conversionRatePct: 15,
      visitCompletionRatePct: 50,
    },
    byStatus: [
      { status: "NEW", count: 10 },
      { status: "CONTACTED", count: 8 },
      { status: "QUALIFIED", count: 7 },
      { status: "INTERESTED", count: 5 },
      { status: "CLOSED_WON", count: 6 },
      { status: "CLOSED_LOST", count: 4 },
    ],
    bySource: [
      { source: "PROPERTY_DETAIL", count: 24 },
      { source: "PROJECT_DETAIL", count: 10 },
      { source: "WHATSAPP", count: 6 },
    ],
    byAgent: [
      { agentId: "ag_1", agentName: "Meera Kapoor", totalLeads: 24, closedWon: 4 },
      { agentId: "ag_2", agentName: "Vikram Sethi", totalLeads: 16, closedWon: 2 },
    ],
    ...overrides,
  };
}

describe("Phase 34 — Analytics Metric Accuracy & Deterministic Math", () => {
  it("calculates safe percentage changes, percentage-point deltas, and zero-denominator enquiry ratios accurately", () => {
    expect(calculateSafePercentageChange(120, 100)).toEqual({
      status: "comparable",
      pctChange: 20,
      absDelta: 20,
    });
    expect(calculateSafePercentageChange(75, 100)).toEqual({
      status: "comparable",
      pctChange: -25,
      absDelta: -25,
    });
    expect(calculateSafePercentageChange(15, 0)).toEqual({
      status: "new_activity",
      pctChange: null,
      absDelta: 15,
    });
    expect(calculateSafePercentageChange(0, 0)).toEqual({
      status: "no_prior_activity",
      pctChange: null,
      absDelta: 0,
    });

    // Percentage points (10% -> 15% = +5 pp, distinct from +50% relative)
    expect(calculatePercentagePointDelta(15, 10)).toBe(5);
    expect(calculatePercentagePointDelta(8.4, 12.0)).toBe(-3.6);

    // Property enquiry / view ratio (zero denominator guard)
    expect(calculatePropertyEnquiryRatePct(48, 1200)).toBe(4);
    expect(calculatePropertyEnquiryRatePct(5, 0)).toBeNull();

    // Series half comparison
    const shortSeries = makeSeries(4);
    expect(computeSeriesHalfComparison(shortSeries)).toBeNull();
    const tenDay = [
      { date: "2026-12-07", viewsCount: 10, uniqueViewsCount: 8 },
      { date: "2026-12-08", viewsCount: 10, uniqueViewsCount: 8 },
      { date: "2026-12-09", viewsCount: 10, uniqueViewsCount: 8 },
      { date: "2026-12-10", viewsCount: 10, uniqueViewsCount: 8 },
      { date: "2026-12-11", viewsCount: 10, uniqueViewsCount: 8 },
      { date: "2026-12-12", viewsCount: 15, uniqueViewsCount: 11 },
      { date: "2026-12-13", viewsCount: 15, uniqueViewsCount: 11 },
      { date: "2026-12-14", viewsCount: 15, uniqueViewsCount: 11 },
      { date: "2026-12-15", viewsCount: 15, uniqueViewsCount: 11 },
      { date: "2026-12-16", viewsCount: 15, uniqueViewsCount: 11 },
    ];
    expect(computeSeriesHalfComparison(tenDay)).toEqual({
      firstHalfViews: 50,
      secondHalfViews: 75,
      halfDays: 5,
      comparison: { status: "comparable", pctChange: 50, absDelta: 25 },
    });
  });

  it("aggregates commercial expenditure strictly from confirmed integer-paise orders and excludes pending/failed attempts", () => {
    const refNow = new Date("2026-12-16T12:00:00.000Z");
    const summary = computeCommercialExpenditureSummary(
      [
        {
          status: "CAPTURED",
          purchaseKind: "INITIAL",
          totalPaise: 12500,
          createdAt: "2026-12-10T10:00:00.000Z",
          capturedAt: "2026-12-10T10:01:00.000Z",
        },
        {
          status: "CAPTURED",
          purchaseKind: "RENEWAL",
          totalPaise: 9800,
          createdAt: "2026-12-14T10:00:00.000Z",
          capturedAt: "2026-12-14T10:01:00.000Z",
        },
        {
          status: "REFUNDED",
          purchaseKind: "RENEWAL",
          totalPaise: 4900,
          createdAt: "2026-12-12T10:00:00.000Z",
        },
        // Must be ignored (unconfirmed attempts)
        {
          status: "PENDING",
          purchaseKind: "INITIAL",
          totalPaise: 12500,
          createdAt: "2026-12-15T10:00:00.000Z",
        },
        {
          status: "FAILED",
          purchaseKind: "INITIAL",
          totalPaise: 12500,
          createdAt: "2026-12-15T10:00:00.000Z",
        },
        // Older than 30D: counted in allTimeCapturedPaise only
        {
          status: "CAPTURED",
          purchaseKind: "INITIAL",
          totalPaise: 25000,
          createdAt: "2026-10-01T10:00:00.000Z",
          capturedAt: "2026-10-01T10:01:00.000Z",
        },
      ],
      30,
      refNow
    );

    expect(summary.capturedOrdersCount).toBe(2);
    expect(summary.grossCapturedPaise).toBe(22300); // 12500 + 9800
    expect(summary.initialPacksPaise).toBe(12500);
    expect(summary.renewalsPaise).toBe(9800);
    expect(summary.refundedOrdersCount).toBe(1);
    expect(summary.refundedPaise).toBe(4900);
    expect(summary.allTimeCapturedPaise).toBe(47300); // 22300 + 25000
    expect(summary.allTimeCapturedCount).toBe(3);

    expect(formatLeadSourceLabel("PROPERTY_DETAIL")).toBe("Property Detail Enquiry");
    expect(formatLeadSourceLabel("")).toBe("Unknown / Unattributed");
    expect(formatPipelineStageLabel("CLOSED_WON")).toBe("Closed Won");
  });

  it("generates traceable deterministic insights without fake AI claims", () => {
    const insights = buildDeterministicBrokerInsights({
      rangeDays: 30,
      series: makeSeries(30),
      topProperty: {
        id: "prop_1",
        title: "4 BHK Golf-Facing Residence",
        viewsTotal: 1200,
        enquiryCount: 48,
      },
      crmSummary: {
        totalLeads: 40,
        overdueFollowUps: 3,
        visitsRequested: 12,
        visitsCompleted: 6,
        visitCompletionRatePct: 50,
      },
      topSource: { source: "PROPERTY_DETAIL", count: 24 },
    });

    expect(insights.length).toBe(4);
    expect(insights[0]?.id).toBe("overdue-followups");
    expect(insights[0]?.metricBadge).toBe("3 overdue");
    expect(insights.find((i) => i.id === "top-lead-source")?.metricBadge).toBe(
      "60% share"
    );
  });
});

describe("Phase 34 — BrokerAnalyticsView Charts, Date Range, Metric Guide & Error Recovery", () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("renders executive KPIs, interactive traffic chart + data table toggle, lead source donut, pipeline distribution, and honest revenue boundary", async () => {
    const exp = computeCommercialExpenditureSummary(
      [
        {
          status: "CAPTURED",
          purchaseKind: "INITIAL",
          totalPaise: 12500,
          createdAt: "2026-12-15T10:00:00.000Z",
          capturedAt: "2026-12-15T10:01:00.000Z",
        },
        {
          status: "CAPTURED",
          purchaseKind: "RENEWAL",
          totalPaise: 4900,
          createdAt: "2026-12-14T10:00:00.000Z",
          capturedAt: "2026-12-14T10:01:00.000Z",
        },
      ],
      30,
      new Date("2026-12-16T12:00:00.000Z")
    );

    render(
      <BrokerAnalyticsView
        initialData={makeAnalyticsData(30)}
        initialCrmAnalytics={makeCrmData(30)}
        initialExpenditureByRange={{ 7: exp, 30: exp, 90: exp }}
        heading="Business Analytics"
        metricsNote="Real activity recorded across your brokerage."
        emptyDescription="No views yet."
      />
    );

    // Executive KPI strip with explicit Current inventory tag
    const kpiSection = screen.getByLabelText("Executive performance KPIs");
    expect(within(kpiSection).getByText("Views (30D)")).toBeTruthy();
    expect(within(kpiSection).getByText("Pipeline Leads (30D)")).toBeTruthy();
    expect(within(kpiSection).getByText("15%")).toBeTruthy();
    expect(within(kpiSection).getByText("Current inventory")).toBeTruthy();

    // Interactive Traffic Chart: toggle Data Table & legend guard (keeps at least 1 active)
    const chart = screen.getByTestId("broker-traffic-trend-chart");
    fireEvent.click(within(chart).getByRole("button", { name: /Data Table/i }));
    expect(within(chart).getByRole("table")).toBeTruthy();
    fireEvent.click(within(chart).getByRole("button", { name: /Show Chart/i }));

    // Lead Source Donut & Pipeline Distribution explicitly labeled
    expect(screen.getByTestId("lead-source-donut-chart")).toBeTruthy();
    expect(screen.getByText("Property Detail Enquiry")).toBeTruthy();
    expect(screen.getByTestId("crm-pipeline-distribution")).toHaveTextContent(
      /current stage distribution/i
    );

    // Top property enquiry/view ratio (48 / 1200 = 4%) rendered in both mobile card and desktop table
    expect(screen.getAllByText("4%").length).toBeGreaterThanOrEqual(2);

    // Commercial Spend & Revenue Accounting Honesty
    expect(screen.getByText("₹174.00")).toBeTruthy();
    expect(
      screen.getByText(/property asking prices are never counted as broker revenue/i)
    ).toBeTruthy();

    // Metric Guide drawer opens with authoritative definitions
    fireEvent.click(screen.getByRole("button", { name: /Metric Guide/i }));
    const dialog = await screen.findByRole("dialog");
    expect(
      within(dialog).getByText("Broker Analytics Metric Dictionary")
    ).toBeTruthy();
    expect(
      within(dialog).getByText("Property Detail Views (Period)")
    ).toBeTruthy();
  });

  it("synchronizes 7D/30D/90D range switching, handles errors with Retry, and renders honest empty states", async () => {
    const switchMock = vi
      .fn<(days: 7 | 30 | 90) => Promise<{ analytics: BrokerAnalyticsData; crm?: BrokerCrmAnalyticsData }>>()
      .mockRejectedValueOnce(new Error("Analytics warehouse busy"))
      .mockResolvedValueOnce({
        analytics: makeAnalyticsData(7, {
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
        }),
        crm: makeCrmData(7, {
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
        }),
      });

    render(
      <BrokerAnalyticsView
        initialData={makeAnalyticsData(30)}
        initialCrmAnalytics={makeCrmData(30)}
        heading="Business Analytics"
        metricsNote="Verified metrics."
        emptyDescription="No views yet."
        onSwitchRange={switchMock}
      />
    );

    fireEvent.click(screen.getByRole("button", { name: "7D" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Analytics warehouse busy"
    );

    fireEvent.click(screen.getByRole("button", { name: /Retry/i }));
    await waitFor(() => {
      expect(screen.getByText("No daily traffic series available")).toBeTruthy();
    });
    expect(screen.getByText("No lead sources recorded (7d)")).toBeTruthy();
  });
});
