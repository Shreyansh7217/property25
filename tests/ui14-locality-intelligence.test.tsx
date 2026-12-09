import * as React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import {
  buildLocalityComparisonRows,
  buildLocalityMarketIntelligence,
  type LocalityComparisonTarget,
  type LocalityPoiItemDto,
  type PriceTrendPointDto,
} from "@/lib/locality/intelligence-engine";
import {
  LocalityInventorySnapshot,
  LocalityMarketInsightsSection,
  LocalityPriceTrendChart,
} from "@/components/locality/locality-market-insights";
import { LocalityInteractiveMap } from "@/components/locality/locality-interactive-map";
import { LocalityConnectivitySection } from "@/components/locality/locality-connectivity-and-pois";
import { LocalityCompareWorkspace } from "@/components/locality/locality-compare-workspace";
import { LocalitySearch } from "@/components/discovery/city-discovery-ui";
import type { PropertySummary } from "@/types";

const pushMock = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: pushMock, replace: vi.fn(), prefetch: vi.fn() }),
  usePathname: () => "/cities/bengaluru/whitefield-bengaluru",
  useSearchParams: () => new URLSearchParams(),
}));

const BASE_LOC = {
  id: "loc-wf",
  slug: "bengaluru-whitefield",
  city: "Bengaluru",
  state: "Karnataka",
  locality: "Whitefield",
  pincode: "560066",
  latitude: 12.9698,
  longitude: 77.75,
};

function makeProp(overrides: Partial<PropertySummary>): PropertySummary {
  return {
    id: overrides.id ?? "p-1",
    slug: overrides.slug ?? "prop-slug-1",
    referenceCode: overrides.referenceCode ?? "LSF-1",
    title: overrides.title ?? "4 BHK Contemporary Garden Villa",
    transactionType: overrides.transactionType ?? "BUY",
    listingPurposeCode: overrides.listingPurposeCode ?? "BUY",
    category: overrides.category ?? "RESIDENTIAL",
    propertyType: overrides.propertyType ?? "VILLA",
    status: overrides.status ?? "ACTIVE",
    price: overrides.price ?? 42000000,
    pricePerSqft: overrides.pricePerSqft ?? null,
    securityDeposit: overrides.securityDeposit ?? null,
    maintenanceMonthly: overrides.maintenanceMonthly ?? null,
    isPriceNegotiable: false,
    bedrooms: overrides.bedrooms ?? 4,
    carpetAreaSqft: overrides.carpetAreaSqft ?? 2750,
    plotAreaSqft: overrides.plotAreaSqft ?? null,
    furnishingStatus: overrides.furnishingStatus ?? "SEMI_FURNISHED",
    possessionStatus: "READY_TO_MOVE",
    isVerified: true,
    isFeatured: false,
    isExclusive: false,
    publishedAt: "2026-10-15T00:00:00.000Z",
    listerName: "Verified Builder",
    listerType: "BUILDER",
    location: BASE_LOC,
    media: [],
  };
}

describe("UI-14 Locality Intelligence, Market Transparency & Locality Comparison", () => {
  beforeEach(() => {
    pushMock.mockReset();
  });

  describe("1. Truthful Market Aggregation Engine", () => {
    it("excludes non-active drafts, separates Sale/Rent and Residential/Plot/PG categories, and hides unsupported yield/charts", () => {
      const listings: PropertySummary[] = [
        makeProp({ id: "villa-1", price: 42000000, propertyType: "VILLA", carpetAreaSqft: 2750 }),
        makeProp({
          id: "plot-1",
          price: 16500000,
          transactionType: "PLOT",
          listingPurposeCode: "BUY",
          category: "PLOT_LAND",
          propertyType: "RESIDENTIAL_PLOT",
          bedrooms: null,
          carpetAreaSqft: null,
          plotAreaSqft: 2400,
        }),
        makeProp({
          id: "pg-1",
          price: 24000,
          transactionType: "PG",
          listingPurposeCode: "RENT",
          category: "PG_COLIVING",
          propertyType: "PG_ACCOMMODATION",
          bedrooms: null,
          carpetAreaSqft: null,
          securityDeposit: 48000,
        }),
        makeProp({
          id: "draft-1",
          status: "DRAFT",
          price: 99000000,
        }),
      ];

      const intel = buildLocalityMarketIntelligence(listings, {
        cityName: "Bengaluru",
        localityName: "Whitefield",
      });

      // Draft excluded strictly!
      expect(intel.inventory.totalActive).toBe(3);
      expect(intel.inventory.forSaleCount).toBe(2);
      expect(intel.inventory.forRentCount).toBe(1);

      // Sale insights separated strictly into Residential vs Plots (never combined!)
      expect(intel.saleInsights).toHaveLength(2);
      const resSale = intel.saleInsights.find((s) => s.categoryKey === "RESIDENTIAL_HOMES")!;
      const plotSale = intel.saleInsights.find((s) => s.categoryKey === "PLOTS_LAND")!;
      expect(resSale.medianAskingPrice).toBe(42000000);
      expect(resSale.areaBasisRates[0]?.basisLabel).toBe("Carpet Area");
      expect(resSale.status).toBe("LIMITED_SAMPLE");
      expect(plotSale.medianAskingPrice).toBe(16500000);
      expect(plotSale.areaBasisRates[0]?.basisLabel).toBe("Plot Area");

      // Rental insights separated & deposits independent
      expect(intel.rentalInsights).toHaveLength(1);
      expect(intel.rentalInsights[0]?.medianMonthlyRent).toBe(24000);
      expect(intel.rentalInsights[0]?.depositRange?.min).toBe(48000);

      // Historical trend & yield strictly unavailable (never fabricated!)
      expect(intel.historicalTrend.available).toBe(false);
      expect(intel.rentalYield).toBeNull();
    });

    it("computes defensible gross asking yield ONLY when >= 3 residential sale and >= 3 residential rent Carpet Area samples exist", () => {
      const sample: PropertySummary[] = [
        makeProp({ id: "s1", price: 10000000, carpetAreaSqft: 1000 }),
        makeProp({ id: "s2", price: 11000000, carpetAreaSqft: 1000 }),
        makeProp({ id: "s3", price: 12000000, carpetAreaSqft: 1000 }),
        makeProp({
          id: "r1",
          transactionType: "RENT",
          listingPurposeCode: "RENT",
          price: 30000,
          carpetAreaSqft: 1000,
        }),
        makeProp({
          id: "r2",
          transactionType: "RENT",
          listingPurposeCode: "RENT",
          price: 35000,
          carpetAreaSqft: 1000,
        }),
        makeProp({
          id: "r3",
          transactionType: "RENT",
          listingPurposeCode: "RENT",
          price: 40000,
          carpetAreaSqft: 1000,
        }),
      ];

      const intel = buildLocalityMarketIntelligence(sample, {
        cityName: "Bengaluru",
        localityName: "Whitefield",
      });

      expect(intel.rentalYield).not.toBeNull();
      expect(intel.rentalYield?.grossAnnualYieldPercent).toBeCloseTo(3.82, 1);
      expect(intel.rentalYield?.disclosure).toMatch(/not guaranteed return/i);
    });
  });

  describe("2. Inventory Snapshot, Price Insights & Historical Trend Chart", () => {
    it("shows truthful empty state when a locality has zero published properties", () => {
      const emptyIntel = buildLocalityMarketIntelligence([], {
        cityName: "Bengaluru",
        localityName: "Sarjapur Road",
      });

      render(
        <LocalityInventorySnapshot
          localityName="Sarjapur Road"
          cityName="Bengaluru"
          citySlug="bengaluru"
          inventory={emptyIntel.inventory}
        />
      );
      expect(
        screen.getByText("No published properties are currently available in this locality.")
      ).toBeTruthy();
    });

    it("renders asking price disclosures and honest empty trend state when no historical observations exist", () => {
      const intel = buildLocalityMarketIntelligence([makeProp({})], {
        cityName: "Bengaluru",
        localityName: "Whitefield",
      });

      render(
        <LocalityMarketInsightsSection
          localityName="Whitefield"
          market={intel}
        />
      );

      expect(screen.getByText("Advertised Asking Prices")).toBeTruthy();
      expect(screen.getAllByText("₹4.2 Cr").length).toBeGreaterThan(0);
      expect(screen.getAllByText(/Small Sample Size/i).length).toBeGreaterThan(0);
      expect(
        screen.getByText("Reliable historical price data is not available for this locality yet.")
      ).toBeTruthy();
    });

    it("renders accessible SVG chart ONLY when >= 2 verified historical monthly points exist", () => {
      const points: PriceTrendPointDto[] = [
        {
          periodLabel: "Aug 2026",
          periodIso: "2026-08",
          medianPricePerSqft: 11200,
          sampleCount: 8,
          areaBasisLabel: "Carpet Area",
        },
        {
          periodLabel: "Sep 2026",
          periodIso: "2026-09",
          medianPricePerSqft: 11500,
          sampleCount: 10,
          areaBasisLabel: "Carpet Area",
        },
      ];

      render(
        <LocalityPriceTrendChart
          localityName="Whitefield"
          points={points}
          unavailableReason="Unavailable"
        />
      );

      expect(screen.getByRole("img", { name: /Historical asking rate chart/i })).toBeTruthy();
      expect(screen.getAllByText(/Aug 2026/).length).toBeGreaterThan(0);
    });
  });

  describe("3. Interactive Map & Connectivity Transparency", () => {
    it("displays approximate centroid disclosure and blocks fake POI markers when provider is unconfigured", () => {
      render(
        <LocalityInteractiveMap
          localityName="Whitefield"
          cityName="Bengaluru"
          stateName="Karnataka"
          pincode="560066"
          latitude={12.9698}
          longitude={77.75}
          coordinateSource="ACTIVE_LISTINGS_CENTROID"
          properties={[makeProp({})]}
          projects={[]}
          pois={[]}
          poiProviderConfigured={false}
          searchHref="/search?city=Bengaluru&locality=Whitefield"
        />
      );

      expect(screen.getByText("Approximate Locality Precision")).toBeTruthy();
      expect(screen.getByText(/WGS84: 12.96980, 77.75000/)).toBeTruthy();

      fireEvent.click(screen.getByRole("button", { name: /Transit/i }));
      expect(
        screen.getByText(/require a licensed places\/transit provider and are not simulated/i)
      ).toBeTruthy();
    });

    it("renders honest connectivity unavailable state and supports real sourced POI items without fake travel times", () => {
      const { rerender } = render(
        <LocalityConnectivitySection
          localityName="Whitefield"
          cityName="Bengaluru"
          providerConfigured={false}
          items={[]}
        />
      );

      expect(screen.getByText("POI Feed Not Connected")).toBeTruthy();
      expect(
        screen.getByText(/Station names and commute times are never estimated/i)
      ).toBeTruthy();

      const sourcedPois: LocalityPoiItemDto[] = [
        {
          id: "poi-1",
          name: "Kadugodi Tree Park Metro",
          category: "TRANSIT",
          subCategory: "Metro Station",
          addressLabel: "Whitefield Main Rd",
          distanceKm: 1.8,
          distanceBasis: "STRAIGHT_LINE",
          travelMinutes: null,
          travelMode: null,
          operationalStatus: "OPERATIONAL",
          latitude: 12.985,
          longitude: 77.747,
          sourceAttribution: "Official Metro Dataset",
        },
      ];

      rerender(
        <LocalityConnectivitySection
          localityName="Whitefield"
          cityName="Bengaluru"
          providerConfigured={true}
          items={sourcedPois}
        />
      );

      expect(screen.getByText("Kadugodi Tree Park Metro")).toBeTruthy();
      expect(screen.getByText(/1.8 km \(Straight-line distance\)/i)).toBeTruthy();
    });
  });

  describe("4. Locality Comparison & City Locality Directory Filters", () => {
    it("compares two canonical localities transparently with 'Data unavailable' for missing segments", () => {
      const locA: LocalityComparisonTarget = {
        canonicalKey: "bengaluru/whitefield-bengaluru",
        citySlug: "bengaluru",
        cityName: "Bengaluru",
        stateName: "Karnataka",
        localitySlug: "whitefield-bengaluru",
        localityName: "Whitefield",
        district: "Bengaluru Urban",
        pincode: "560066",
        href: "/cities/bengaluru/whitefield-bengaluru",
        projectsCount: 1,
        market: buildLocalityMarketIntelligence([makeProp({})], {
          cityName: "Bengaluru",
          localityName: "Whitefield",
        }),
      };

      const locB: LocalityComparisonTarget = {
        canonicalKey: "bengaluru/indiranagar-bengaluru",
        citySlug: "bengaluru",
        cityName: "Bengaluru",
        stateName: "Karnataka",
        localitySlug: "indiranagar-bengaluru",
        localityName: "Indiranagar",
        district: "Bengaluru Urban",
        pincode: "560038",
        href: "/cities/bengaluru/indiranagar-bengaluru",
        projectsCount: 0,
        market: buildLocalityMarketIntelligence(
          [
            makeProp({
              id: "rent-1",
              transactionType: "RENT",
              listingPurposeCode: "RENT",
              propertyType: "APARTMENT",
              price: 68000,
              bedrooms: 2,
              carpetAreaSqft: 1120,
            }),
          ],
          {
            cityName: "Bengaluru",
            localityName: "Indiranagar",
          }
        ),
      };

      const rows = buildLocalityComparisonRows(locA, locB);
      const resSaleRow = rows.find((r) => r.id === "res-sale-asking")!;
      expect(resSaleRow.valueA).toBe("₹4.2 Cr");
      expect(resSaleRow.valueB).toBe("Data unavailable");

      render(
        <LocalityCompareWorkspace
          localityA={locA}
          localityB={locB}
          availableLocalities={[
            {
              canonicalKey: locA.canonicalKey,
              localityName: "Whitefield",
              localitySlug: "whitefield-bengaluru",
              cityName: "Bengaluru",
              citySlug: "bengaluru",
              stateName: "Karnataka",
              activePropertyCount: 1,
            },
            {
              canonicalKey: locB.canonicalKey,
              localityName: "Indiranagar",
              localitySlug: "indiranagar-bengaluru",
              cityName: "Bengaluru",
              citySlug: "bengaluru",
              stateName: "Karnataka",
              activePropertyCount: 1,
            },
          ]}
          duplicateSelection={false}
          missingRequestedKeys={[]}
        />
      );

      expect(screen.getByRole("table")).toBeTruthy();
      expect(screen.getAllByText("Data unavailable").length).toBeGreaterThan(0);
      expect(screen.getAllByText("₹68,000/month").length).toBeGreaterThan(0);
    });

    it("filters city localities by active published listings cleanly in LocalitySearch", () => {
      render(
        <LocalitySearch
          cityName="Bengaluru"
          localities={[
            {
              id: "1",
              name: "Whitefield",
              slug: "whitefield-bengaluru",
              cityName: "Bengaluru",
              citySlug: "bengaluru",
              stateName: "Karnataka",
              pincode: "560066",
              district: null,
              isPopular: true,
              activePropertyCount: 3,
              href: "/cities/bengaluru/whitefield-bengaluru",
            },
            {
              id: "2",
              name: "Sarjapur Road",
              slug: "sarjapur-road-bengaluru",
              cityName: "Bengaluru",
              citySlug: "bengaluru",
              stateName: "Karnataka",
              pincode: null,
              district: null,
              isPopular: true,
              activePropertyCount: 0,
              href: "/cities/bengaluru/sarjapur-road-bengaluru",
            },
          ]}
        />
      );

      expect(screen.getByText("Sarjapur Road")).toBeTruthy();
      fireEvent.click(screen.getByRole("tab", { name: /With Active Listings/i }));
      expect(screen.getByText("Whitefield")).toBeTruthy();
      expect(screen.queryByText("Sarjapur Road")).toBeNull();
    });
  });
});
