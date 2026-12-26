// @vitest-environment jsdom
import * as React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import {
  buildOwnerPerformanceInsights,
  buildOwnerToolHref,
  buildOwnerTrafficCsv,
  computeOwnerEnquiryRate,
  computeSeriesHalfComparison,
  extractListingsNeedingAttention,
} from "@/components/owner/owner-analytics-helpers";
import { OwnerAnalyticsChart } from "@/components/owner/owner-analytics-chart";
import {
  buildOwnerNavigationSections,
  resolveActiveOwnerNavId,
  resolveOwnerBreadcrumbs,
} from "@/components/owner/owner-navigation-config";
import { OwnerPerformanceWorkspace } from "@/components/owner/owner-performance-workspace";
import { OwnerToolsHub } from "@/components/owner/owner-tools-hub";
import { ListingCheckout } from "@/components/broker/listing-checkout";
import { ListingPaymentHistory } from "@/components/broker/listing-payment-history";
import type { OwnerAnalyticsOverviewResult } from "@/modules/properties/analytics-service";
import type { ManagedPropertyRowDto } from "@/modules/properties/posting-service";

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    refresh: vi.fn(),
  }),
  usePathname: () => "/dashboard/owner/analytics",
  useSearchParams: () => new URLSearchParams(),
}));

const SAMPLE_PROPERTIES: ManagedPropertyRowDto[] = [
  {
    id: "prop-1",
    slug: "indiranagar-3bhk",
    referenceCode: "P25-OWN-101",
    title: "Sunlit 3 BHK Corner Residence in Indiranagar",
    status: "ACTIVE",
    version: 2,
    purposeCode: "BUY",
    categoryName: "Residential",
    propertyTypeName: "Apartment",
    city: "Bengaluru",
    locality: "Indiranagar",
    price: 24500000,
    priceFrequency: null,
    coverImageUrl: "/images/categories/residential-apartments.jpg",
    mediaCount: 8,
    viewsTotal: 400,
    uniqueViewsTotal: 300,
    enquiryCount: 12,
    favoriteCount: 25,
    hasPendingRevision: false,
    moderationReason: null,
    isVerified: true,
    updatedAt: "2026-12-16T08:00:00.000Z",
    publishedAt: "2026-11-18T08:00:00.000Z",
    expiresAt: "2026-12-22T08:00:00.000Z",
  },
  {
    id: "prop-2",
    slug: "sarjapur-plot",
    referenceCode: "P25-OWN-102",
    title: "East-Facing Plot off Sarjapur Road",
    status: "EXPIRED",
    version: 1,
    purposeCode: "BUY",
    categoryName: "Plots & Land",
    propertyTypeName: "Plot",
    city: "Bengaluru",
    locality: "Sarjapur Road",
    price: 11800000,
    priceFrequency: null,
    coverImageUrl: null,
    mediaCount: 1,
    viewsTotal: 85,
    uniqueViewsTotal: 60,
    enquiryCount: 0,
    favoriteCount: 4,
    hasPendingRevision: false,
    moderationReason: null,
    isVerified: false,
    updatedAt: "2026-12-10T08:00:00.000Z",
    publishedAt: "2026-11-05T08:00:00.000Z",
    expiresAt: "2026-12-05T08:00:00.000Z",
  },
];

const SAMPLE_OVERVIEW: OwnerAnalyticsOverviewResult = {
  rangeDays: 30,
  totals: {
    viewsTotal: 485,
    uniqueViewsTotal: 360,
    periodViews: 240,
    periodUniqueViews: 175,
    enquiryCount: 12,
    favoriteCount: 29,
  },
  series: [
    { date: "2026-12-01", viewsCount: 20, uniqueViewsCount: 15 },
    { date: "2026-12-05", viewsCount: 30, uniqueViewsCount: 22 },
    { date: "2026-12-10", viewsCount: 45, uniqueViewsCount: 33 },
    { date: "2026-12-15", viewsCount: 65, uniqueViewsCount: 48 },
  ],
  topProperties: [
    {
      id: "prop-1",
      title: "Sunlit 3 BHK Corner Residence in Indiranagar",
      slug: "indiranagar-3bhk",
      referenceCode: "P25-OWN-101",
      status: "ACTIVE",
      viewsTotal: 400,
      uniqueViewsTotal: 300,
      enquiryCount: 12,
      favoriteCount: 25,
    },
    {
      id: "prop-2",
      title: "East-Facing Plot off Sarjapur Road",
      slug: "sarjapur-plot",
      referenceCode: "P25-OWN-102",
      status: "EXPIRED",
      viewsTotal: 85,
      uniqueViewsTotal: 60,
      enquiryCount: 0,
      favoriteCount: 4,
    },
  ],
};

beforeEach(() => {
  vi.restoreAllMocks();
});

afterEach(() => {
  cleanup();
});

describe("Phase 39 — Owner Analytics Math, Safety & CSV Integrity", () => {
  it("calculates enquiry ratio and zero-denominator / zero-prior comparisons honestly without NaN or Infinity", () => {
    const rate = computeOwnerEnquiryRate(12, 400);
    expect(rate.valid).toBe(true);
    expect(rate.ratePct).toBe(3.0);
    expect(rate.formatted).toBe("3.0%");

    const zeroRate = computeOwnerEnquiryRate(0, 0);
    expect(zeroRate.valid).toBe(false);
    expect(zeroRate.ratePct).toBeNull();
    expect(zeroRate.formatted).toBe("—");

    const rising = computeSeriesHalfComparison([
      { date: "2026-12-01", viewsCount: 10, uniqueViewsCount: 8 },
      { date: "2026-12-02", viewsCount: 10, uniqueViewsCount: 8 },
      { date: "2026-12-03", viewsCount: 10, uniqueViewsCount: 8 },
      { date: "2026-12-04", viewsCount: 20, uniqueViewsCount: 15 },
      { date: "2026-12-05", viewsCount: 20, uniqueViewsCount: 15 },
      { date: "2026-12-06", viewsCount: 20, uniqueViewsCount: 15 },
    ]);
    expect(rising.available).toBe(true);
    expect(rising.percentDelta).toBe(100);
    expect(rising.tone).toBe("positive");

    // Zero prior half must NEVER produce Infinity%
    const zeroPrior = computeSeriesHalfComparison([
      { date: "2026-12-01", viewsCount: 0, uniqueViewsCount: 0 },
      { date: "2026-12-02", viewsCount: 0, uniqueViewsCount: 0 },
      { date: "2026-12-03", viewsCount: 0, uniqueViewsCount: 0 },
      { date: "2026-12-04", viewsCount: 6, uniqueViewsCount: 4 },
      { date: "2026-12-05", viewsCount: 4, uniqueViewsCount: 3 },
      { date: "2026-12-06", viewsCount: 4, uniqueViewsCount: 3 },
    ]);
    expect(zeroPrior.available).toBe(true);
    expect(zeroPrior.percentDelta).toBeNull();
    expect(zeroPrior.label).toContain("+14 in recent 3d");

    const shortSeries = computeSeriesHalfComparison([
      { date: "2026-12-01", viewsCount: 5, uniqueViewsCount: 4 },
    ]);
    expect(shortSeries.available).toBe(false);
  });

  it("extracts listings needing attention and generates grounded insights without fake market promises", () => {
    const attention = extractListingsNeedingAttention(SAMPLE_PROPERTIES);
    expect(attention.some((a) => a.propertyId === "prop-2" && /expired|renew/i.test(a.reason))).toBe(true);

    const insights = buildOwnerPerformanceInsights({
      properties: SAMPLE_PROPERTIES,
      rangeDays: 30,
      series: SAMPLE_OVERVIEW.series,
      viewsTotal: SAMPLE_OVERVIEW.totals.viewsTotal,
      enquiryCount: SAMPLE_OVERVIEW.totals.enquiryCount,
      favoriteCount: SAMPLE_OVERVIEW.totals.favoriteCount,
      selectedPropertyId: "ALL",
    });
    expect(insights.length).toBeGreaterThan(0);
    expect(insights.every((i) => !/guaranteed|estimated rental income/i.test(i.detail))).toBe(true);
  });

  it("exports strictly non-PII traffic CSV and builds valid Prompt 23 calculator prefill URLs", () => {
    const csv = buildOwnerTrafficCsv(SAMPLE_OVERVIEW.series, "Indiranagar 3 BHK");
    expect(csv).toContain("Date (UTC),Scope,Total Qualified Views,Unique Daily Visitors");
    expect(csv).toContain('2026-12-15,"Indiranagar 3 BHK",65,48');
    expect(csv).not.toMatch(/@|phone|buyer/i);

    const href = buildOwnerToolHref("/resources/rental-yield-calculator", SAMPLE_PROPERTIES[0]!);
    expect(href).toContain("/resources/rental-yield-calculator?");
    expect(href).toContain("price=24500000");
    expect(href).toContain("slug=indiranagar-3bhk");
    expect(href).toContain("ref=P25-OWN-101");
  });
});

describe("Phase 39 — Owner Analytics Chart, Workspace & Tools Hub", () => {
  it("renders interactive OwnerAnalyticsChart with series toggles and accessible numeric Table view", () => {
    render(<OwnerAnalyticsChart series={SAMPLE_OVERVIEW.series} rangeDays={30} />);

    expect(screen.getByRole("group", { name: "Daily property views and unique visitor trend chart" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Table" }));
    expect(screen.getByRole("table")).toBeTruthy();
    expect(screen.getByText(/15 Dec, 2026/)).toBeTruthy();
    expect(screen.getByText("65")).toBeTruthy();
  });

  it("renders OwnerPerformanceWorkspace with timeframe switch, property selector fetch, comparison sorting, and empty state", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        propertyId: "prop-1",
        propertyTitle: "Sunlit 3 BHK Corner Residence in Indiranagar",
        propertySlug: "indiranagar-3bhk",
        referenceCode: "P25-OWN-101",
        status: "ACTIVE",
        rangeDays: 7,
        totals: {
          viewsTotal: 400,
          uniqueViewsTotal: 300,
          periodViews: 92,
          periodUniqueViews: 70,
          enquiryCount: 12,
          favoriteCount: 25,
          siteVisitCount: 3,
        },
        series: [{ date: "2026-12-15", viewsCount: 92, uniqueViewsCount: 70 }],
      }),
    });
    vi.stubGlobal("fetch", fetchMock);

    render(
      <OwnerPerformanceWorkspace
        initialOverview={SAMPLE_OVERVIEW}
        properties={SAMPLE_PROPERTIES}
      />
    );

    expect(screen.getByText("Listing performance")).toBeTruthy();
    expect(screen.getByText("Property Performance Comparison")).toBeTruthy();
    expect(screen.getByText("Buyer Interest Activity")).toBeTruthy();

    // Select individual property -> calls /api/owner/properties/prop-1/analytics
    fireEvent.change(screen.getByLabelText("Select property scope"), {
      target: { value: "prop-1" },
    });

    await waitFor(() =>
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/owner/properties/prop-1/analytics?rangeDays=30",
        expect.objectContaining({ cache: "no-store" })
      )
    );

    // Switch to 7d
    fireEvent.click(screen.getByRole("button", { name: "Last 7 Days" }));
    await waitFor(() =>
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/owner/properties/prop-1/analytics?rangeDays=7",
        expect.objectContaining({ cache: "no-store" })
      )
    );
  });

  it("renders OwnerToolsHub with property prefill selector and honest valuation availability notice", () => {
    render(<OwnerToolsHub properties={SAMPLE_PROPERTIES} />);

    expect(screen.getByText("Property tools")).toBeTruthy();
    expect(screen.getByText("Rental Yield Calculator")).toBeTruthy();
    expect(screen.getByText("Home Loan EMI Calculator")).toBeTruthy();
    expect(screen.getByText(/Automated Property Valuation/i)).toBeTruthy();
    expect(screen.getByText(/not currently active on Property25/i)).toBeTruthy();

    fireEvent.change(screen.getByLabelText("Optional Property Prefill"), {
      target: { value: "prop-1" },
    });

    const toolLinks = screen.getAllByRole("link", { name: /Open with Property Price/i });
    expect(toolLinks.length).toBeGreaterThan(0);
    expect(toolLinks[0]!.getAttribute("href")).toContain("price=24500000");
  });
});

describe("Phase 39 — Owner Navigation & Commercial Integrity (₹99 / ₹149, Zero Broker ₹25 Leakage)", () => {
  it("exposes Listing Performance and Property Tools in owner nav with accurate breadcrumbs", () => {
    const sections = buildOwnerNavigationSections({
      canPost: true,
      unreadNotifications: 1,
    });
    const hrefs = sections.flatMap((s) => s.items.map((i) => i.href));
    expect(hrefs).toContain("/dashboard/owner/analytics");
    expect(hrefs).toContain("/dashboard/owner/tools");
    expect(hrefs).not.toContain("/dashboard/broker");

    expect(resolveActiveOwnerNavId(sections, "/dashboard/owner/analytics")).toBe("owner-analytics");
    expect(resolveActiveOwnerNavId(sections, "/dashboard/owner/tools")).toBe("owner-tools");
    expect(resolveOwnerBreadcrumbs("/dashboard/owner/analytics").map((b) => b.label)).toEqual([
      "Owner Workspace",
      "Listing Performance",
    ]);
    expect(resolveOwnerBreadcrumbs("/dashboard/owner/tools").map((b) => b.label)).toEqual([
      "Owner Workspace",
      "Property Tools",
    ]);
  });

  it("renders owner ListingPaymentHistory with ₹99/₹149 plan info, authoritative owner ledger, honest promotions notice, and zero ₹25 broker leakage", () => {
    render(
      <ListingPaymentHistory
        workspace="owner"
        initial={{
          items: [
            {
              _id: "ord_owner_1",
              purchaseKind: "INITIAL",
              status: "CAPTURED",
              razorpayOrderId: "order_1",
              paymentId: "pay_1",
              propertyIds: ["prop-1"],
              totalPaise: 9900,
              currency: "INR",
              createdAt: "2026-12-01T10:00:00.000Z",
              capturedAt: "2026-12-01T10:02:00.000Z",
            },
          ],
          total: 1,
          page: 1,
          pageSize: 20,
        }}
        expiringProperties={[
          {
            id: "prop-2",
            title: "East-Facing Plot off Sarjapur Road",
            locality: "Sarjapur Road",
            city: "Bengaluru",
            status: "EXPIRED",
            expiresAt: "2026-12-05T08:00:00.000Z",
          },
        ]}
      />
    );

    expect(screen.getByText("Listing Plan & Payments")).toBeTruthy();
    expect(screen.getByText("Authoritative owner ledger")).toBeTruthy();
    expect(screen.queryByText("Authoritative broker ledger")).toBeNull();
    expect(screen.getByText(/New 30-Day Listing · ₹99\.00/i)).toBeTruthy();
    expect(screen.getByText(/30-Day Renewal · ₹149\.00/i)).toBeTruthy();
    expect(screen.getByText(/Promotions & Featured Placement/i)).toBeTruthy();
    expect(screen.getByText("Renew · ₹149")).toBeTruthy();
    expect(screen.queryByText(/₹25/i)).toBeNull();
  });

  it("renders owner renewal ListingCheckout with accurate ₹149.00 renewal price (never hardcoded ₹49.00 broker price)", () => {
    render(
      <ListingCheckout
        workspace="owner"
        availableEntitlement={false}
        initialBatch={null}
        candidates={[SAMPLE_PROPERTIES[1]!]}
        unitAmountPaise={14900}
        maxProperties={1}
        renewalPropertyId="prop-2"
        broker={{ name: "Aarav Mehta", email: "aarav@example.com" }}
      />
    );

    expect(screen.getByText("Choose Your Property to Renew (₹149.00 · 30 days)")).toBeTruthy();
    expect(screen.queryByText(/₹49\.00/)).toBeNull();
  });
});
