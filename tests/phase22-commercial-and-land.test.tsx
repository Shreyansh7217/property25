import * as React from "react";
import { describe, expect, it, vi, beforeEach } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import {
  getContextualSearchQuickLinks,
  isRecurringLeaseOrRentListing,
  resolveAssetPresentationProfile,
  resolveCategoryLandingPresentation,
} from "@/lib/marketplace/category-capabilities";
import { resolveCardSpecifications } from "@/lib/property/card-specs";
import { PriceDisplay } from "@/components/property/price-display";
import { BrowseByBudget } from "@/components/discovery/category-and-browse-ui";
import { LandAreaQuickConverter } from "@/components/discovery/land-area-quick-converter";
import { PropertyPriceAreaBreakdown } from "@/components/property/detail/property-price-area-breakdown";
import { PropertySpecificationsSection } from "@/components/property/detail/property-specifications-section";
import {
  CommercialDetailsSkeleton,
  PlotDetailsSkeleton,
} from "@/components/loading/category-skeletons";
import CategoriesDirectoryLoading from "@/app/(public)/categories/loading";
import CategoryLandingLoading from "@/app/(public)/categories/[categorySlug]/loading";
import { DEFAULT_PROPERTY_DETAIL_CMS_CONFIG } from "@/validations/property-detail";
import type { PropertySummary } from "@/types";
import type { PropertyDetailDto } from "@/types/property-detail";

const startProgressMock = vi.fn();

vi.mock("@/components/loading/navigation-progress", () => ({
  startNavigationProgress: () => startProgressMock(),
}));

const BASE_LOCATION = {
  id: "loc-1",
  slug: "gurugram-cyber-city",
  city: "Gurugram",
  state: "Haryana",
  locality: "DLF Cyber City",
  pincode: "122002",
  latitude: 28.4946,
  longitude: 77.0887,
};

function makeDetailBase(overrides: Partial<PropertyDetailDto>): PropertyDetailDto {
  return {
    id: "prop-test-1",
    slug: "sample-commercial-asset",
    referenceCode: "P25-COM-101",
    title: "Fitted Grade-A Commercial Office Floor",
    description: "Column-free commercial floor plate with dedicated parking and power backup.",
    transactionType: "COMMERCIAL",
    listingPurposeCode: "LEASE",
    category: "COMMERCIAL",
    categorySlug: "commercial",
    propertyType: "COMMERCIAL_OFFICE",
    propertyTypeSlug: "office-space",
    propertyTypeName: "Office Space",
    status: "ACTIVE",
    price: 245000,
    pricePerSqft: 98,
    isPriceNegotiable: true,
    securityDeposit: 1470000,
    maintenanceMonthly: 18500,
    bedrooms: null,
    bathrooms: 4,
    balconies: null,
    carpetAreaSqft: 2500,
    builtUpAreaSqft: 3100,
    superBuiltUpAreaSqft: 3400,
    plotAreaSqft: null,
    floorNumber: 9,
    totalFloors: 18,
    coveredParkingCount: 6,
    openParkingCount: 2,
    furnishingStatus: "FULLY_FURNISHED",
    facing: "NORTH_EAST",
    possessionStatus: "READY_TO_MOVE",
    propertyAgeYears: 4,
    isVerified: true,
    isFeatured: false,
    isExclusive: false,
    listerName: "Aravalli Commercial Advisory",
    listerType: "BROKER",
    reraRegistrationNo: "RC/REP/HARERA/GGM/901/2024",
    publicSpecs: {
      workstations: 48,
      cabins: 4,
      roadWidthFt: 60,
      ownershipType: "FREEHOLD",
    },
    location: {
      city: "Gurugram",
      citySlug: "gurugram",
      state: "Haryana",
      locality: "DLF Cyber City",
      localitySlug: "dlf-cyber-city",
      pincode: "122002",
      latitude: 28.4946,
      longitude: 77.0887,
      hasCoordinates: true,
    },
    media: [],
    categorizedMedia: {
      photos: [],
      floorPlans: [],
      videos: [],
      virtualTours: [],
      brochures: [],
      photoCategories: [],
      totalCount: 0,
    },
    highlights: [],
    dynamicAttributeSections: [
      {
        sectionName: "Lease & Workplace",
        fields: [
          { key: "lock_in_period_months", label: "Lock-in Period", displayValue: "24 Months" },
          { key: "lease_terms", label: "Lease Terms", displayValue: "3+3 years, 5% annual escalation" },
          { key: "meeting_rooms", label: "Meeting Rooms", displayValue: "2 Rooms" },
        ],
      },
    ],
    amenities: [],
    advertiser: {
      roleType: "BROKER",
      roleLabel: "Commercial Channel Partner",
      displayName: "Aravalli Commercial Advisory",
      isBusinessVerified: true,
      isOrganizationVerified: true,
      activeListingsCount: 4,
    },
    breadcrumbs: [{ label: "Home", href: "/" }],
    updatedAt: "2026-12-01T00:00:00.000Z",
    isPreviewMode: false,
    isDemoPreview: false,
    initialIsSaved: false,
    ...overrides,
  };
}

describe("Phase 22 — Commercial Real Estate & Land / Plots Marketplace Experience", () => {
  beforeEach(() => {
    startProgressMock.mockReset();
  });

  describe("1. Category Capability Matrix & Contextual Quick Search Links", () => {
    it("resolves distinct profiles for Office, Retail, Warehouse, Plot/Land, and Agricultural Land", () => {
      const office = resolveAssetPresentationProfile({
        transactionType: "COMMERCIAL",
        category: "COMMERCIAL",
        propertyType: "COMMERCIAL_OFFICE",
        propertyTypeSlug: "office-space",
      });
      expect(office.profile).toBe("OFFICE_COWORKING");
      expect(office.supportsBhk).toBe(false);
      expect(office.primaryGroupTitle).toBe("Space & Area Information");

      const retail = resolveAssetPresentationProfile({
        transactionType: "COMMERCIAL",
        category: "COMMERCIAL",
        propertyType: "RETAIL_SHOP",
        propertyTypeSlug: "showroom",
      });
      expect(retail.profile).toBe("RETAIL_SHOWROOM");
      expect(retail.primaryGroupTitle).toBe("Retail Space & Visibility");

      const warehouse = resolveAssetPresentationProfile({
        transactionType: "COMMERCIAL",
        category: "INDUSTRIAL",
        propertyType: "WAREHOUSE",
        propertyTypeSlug: "warehouse",
      });
      expect(warehouse.profile).toBe("WAREHOUSE_INDUSTRIAL");
      expect(warehouse.primaryGroupTitle).toBe("Facility Scale & Dimensions");

      const agriPlot = resolveAssetPresentationProfile({
        transactionType: "PLOT",
        category: "PLOT_LAND",
        propertyType: "RESIDENTIAL_PLOT",
        propertyTypeSlug: "agricultural-land",
      });
      expect(agriPlot.profile).toBe("PLOT_LAND");
      expect(agriPlot.isAgriculturalLand).toBe(true);
      expect(agriPlot.regulatoryNotice).toMatch(/CLU \/ NA conversion/i);
    });

    it("correctly identifies recurring monthly rent/lease pricing for Commercial LEASE listings", () => {
      expect(
        isRecurringLeaseOrRentListing({
          transactionType: "COMMERCIAL",
          listingPurposeCode: "LEASE",
        })
      ).toBe(true);
      expect(
        isRecurringLeaseOrRentListing({
          transactionType: "COMMERCIAL",
          listingPurposeCode: "BUY",
        })
      ).toBe(false);
    });

    it("returns commercial/land-specific quick links and NEVER returns BHK links on commercial or plots", () => {
      const commLinks = getContextualSearchQuickLinks("commercial", "gurugram");
      expect(commLinks.some((l) => l.label === "Office Spaces")).toBe(true);
      expect(commLinks.some((l) => /BHK/i.test(l.label))).toBe(false);

      const landLinks = getContextualSearchQuickLinks("land-plots", "noida");
      expect(landLinks.some((l) => l.label === "Residential Plots")).toBe(true);
      expect(landLinks.some((l) => /BHK/i.test(l.label))).toBe(false);

      const indLinks = getContextualSearchQuickLinks("industrial");
      expect(indLinks.some((l) => l.label === "Warehouses")).toBe(true);
      expect(indLinks.some((l) => /BHK/i.test(l.label))).toBe(false);
    });

    it("resolves commercial and land hero presentations cleanly", () => {
      const comm = resolveCategoryLandingPresentation("COMMERCIAL", "Commercial", "");
      expect(comm.heroTitle).toBe("Find the right space for your business");
      expect(comm.supportsBhk).toBe(false);

      const land = resolveCategoryLandingPresentation("LAND_PLOTS", "Land / Plots", "");
      expect(land.heroTitle).toBe("Find the right land for your plans");
      expect(land.supportsLandAreaConverter).toBe(true);
    });
  });

  describe("2. Asset-Specific Property Card Specs & Commercial Lease Pricing", () => {
    it("resolves Office, Retail, Warehouse, and Plot card specs without residential BHK or bathrooms", () => {
      const baseSummary: PropertySummary = {
        id: "p1",
        slug: "asset-1",
        referenceCode: "REF-1",
        title: "Sample Asset",
        transactionType: "COMMERCIAL",
        category: "COMMERCIAL",
        propertyType: "RETAIL_SHOP",
        status: "ACTIVE",
        price: 150000,
        isPriceNegotiable: false,
        bedrooms: 2, // Must be ignored for non-residential!
        bathrooms: 2,
        carpetAreaSqft: 1200,
        floorNumber: 0,
        totalFloors: 4,
        furnishingStatus: "SEMI_FURNISHED",
        facing: "EAST",
        possessionStatus: "READY_TO_MOVE",
        isVerified: true,
        isFeatured: false,
        isExclusive: false,
        listerName: "Test",
        listerType: "OWNER",
        location: BASE_LOCATION,
        media: [],
        publicSpecs: { roadWidthFt: 80 },
      };

      const retailSpecs = resolveCardSpecifications(baseSummary);
      expect(retailSpecs.some((s) => s.key === "bhk")).toBe(false);
      expect(retailSpecs.some((s) => s.value === "Ground Floor")).toBe(true);
      expect(retailSpecs.some((s) => s.value === "80 ft Road")).toBe(true);
      expect(retailSpecs.some((s) => s.value === "Warm Shell / Semi-Fitted")).toBe(true);

      const warehouseSpecs = resolveCardSpecifications({
        ...baseSummary,
        propertyType: "WAREHOUSE",
        builtUpAreaSqft: 22000,
        plotAreaSqft: 43560,
        carpetAreaSqft: null,
      });
      expect(warehouseSpecs.some((s) => s.key === "bhk")).toBe(false);
      expect(warehouseSpecs.some((s) => s.value.includes("Built-up"))).toBe(true);
      expect(warehouseSpecs.some((s) => s.value.includes("1 Acres"))).toBe(true);

      const plotSpecs = resolveCardSpecifications({
        ...baseSummary,
        transactionType: "PLOT",
        category: "PLOT_LAND",
        propertyType: "RESIDENTIAL_PLOT",
        plotAreaSqft: 2400,
        publicSpecs: { roadWidthFt: 40, ownershipType: "FREEHOLD" },
      });
      expect(plotSpecs.some((s) => s.key === "bhk")).toBe(false);
      expect(plotSpecs.some((s) => s.key === "furnishing")).toBe(false);
      expect(plotSpecs.some((s) => s.value === "40 ft Road")).toBe(true);
    });

    it("renders /month on Commercial LEASE listings and Price on Request when price is 0", () => {
      const { rerender } = render(
        <PriceDisplay
          amountInr={245000}
          transactionType="COMMERCIAL"
          listingPurposeCode="LEASE"
          pricePerSqft={98}
        />
      );
      expect(screen.getByText("/ month")).toBeTruthy();
      expect(screen.getByText(/₹98 \/ sq\.ft\. \/ mo/i)).toBeTruthy();

      rerender(<PriceDisplay amountInr={0} transactionType="PLOT" />);
      expect(screen.getByText("Price on Request")).toBeTruthy();
    });
  });

  describe("3. Category-Aware BrowseByBudget & Verified Land Area Quick Converter", () => {
    it("renders commercial buy/lease budgets without residential homes copy and preserves category slug", () => {
      render(
        <BrowseByBudget
          categoryCode="COMMERCIAL"
          categorySlug="commercial"
          defaultIntent="buy"
        />
      );

      expect(screen.getByText("Under ₹1 Cr")).toBeTruthy();
      expect(screen.queryByText(/Entry & value homes/i)).toBeNull();
      expect(screen.getByRole("link", { name: /Under ₹1 Cr/i })).toHaveAttribute(
        "href",
        expect.stringContaining("category=commercial")
      );

      fireEvent.click(screen.getByRole("button", { name: "Lease / Rent" }));
      expect(screen.getByText("Under ₹50,000 / mo")).toBeTruthy();
      expect(
        screen.getByRole("link", { name: /Under ₹50,000 \/ mo/i })
      ).toHaveAttribute("href", expect.stringContaining("purpose=lease"));
    });

    it("converts plot areas accurately with exact constants and state-explicit regional unit notes", () => {
      render(<LandAreaQuickConverter initialValue={1800} />);

      // 1,800 sq.ft. / 9 = 200 sq.yd. exact
      expect(screen.getByTestId("quick-area-result").textContent).toContain("200");
      expect(screen.getByTestId("quick-area-result").textContent).toContain("sq.yd.");

      // Change to 43,560 sq.ft. -> Acre = 1 exact
      fireEvent.change(screen.getByLabelText("Plot Area"), {
        target: { value: "43560" },
      });
      fireEvent.change(screen.getByLabelText("Convert To"), {
        target: { value: "ACRE" },
      });
      expect(screen.getByTestId("quick-area-result").textContent).toContain("1");
      expect(screen.getByTestId("quick-area-result").textContent).toContain("Acre");

      // Regional unit triggers explicit regional disclosure
      fireEvent.change(screen.getByLabelText("Convert To"), {
        target: { value: "BIGHA_UP_NCR_PUCCA" },
      });
      expect(screen.getByText(/Regional convention note:/i)).toBeTruthy();
    });
  });

  describe("4. Category-Specific PDP Breakdown, Specifications, Plot Dimensions & Regulatory Disclosures", () => {
    it("renders Commercial Lease Terms, Lock-in Period, Workplace Specs, and omits EMI calculator on leased office", () => {
      const officeDetail = makeDetailBase({});

      render(
        <>
          <PropertyPriceAreaBreakdown
            property={officeDetail}
            config={DEFAULT_PROPERTY_DETAIL_CMS_CONFIG}
          />
          <PropertySpecificationsSection
            property={officeDetail}
            config={DEFAULT_PROPERTY_DETAIL_CMS_CONFIG}
          />
        </>
      );

      expect(screen.getByText("Disclosed Commercial Lease Terms")).toBeTruthy();
      expect(screen.getByText("Monthly Lease Tariff (Recurring)")).toBeTruthy();
      expect(screen.getAllByText("24 Months").length).toBeGreaterThan(0);
      expect(screen.getByText("Workplace & Fit-Out Specifications")).toBeTruthy();
      expect(screen.getByText("48 Seats")).toBeTruthy();
      expect(screen.getByText("Washrooms")).toBeTruthy();
      expect(screen.queryByText(/Estimated Monthly EMI/i)).toBeNull();
      expect(screen.queryByText("Bedrooms")).toBeNull();
    });

    it("renders Plot Dimensions summary, Land Use disclosure, and Agricultural CLU/NA advisory without residential fields", () => {
      const plotDetail = makeDetailBase({
        title: "2 Acre Highway-Facing Agricultural Land Parcel",
        transactionType: "PLOT",
        listingPurposeCode: "BUY",
        category: "PLOT_LAND",
        categorySlug: "land-plots",
        propertyType: "RESIDENTIAL_PLOT",
        propertyTypeSlug: "agricultural-land",
        propertyTypeName: "Agricultural Land",
        price: 32000000,
        pricePerSqft: 367,
        carpetAreaSqft: null,
        builtUpAreaSqft: null,
        superBuiltUpAreaSqft: null,
        plotAreaSqft: 87120,
        floorNumber: null,
        totalFloors: null,
        bathrooms: null,
        furnishingStatus: null,
        publicSpecs: { roadWidthFt: 50, ownershipType: "FREEHOLD" },
        dynamicAttributeSections: [
          {
            sectionName: "Land Details",
            fields: [
              { key: "plot_dimensions", label: "Plot Dimensions (L × B)", displayValue: "220 ft × 396 ft" },
              { key: "land_use", label: "Land Use", displayValue: "Agricultural" },
              { key: "boundary_status", label: "Boundary Status", displayValue: "Fenced" },
            ],
          },
        ],
      });

      render(
        <PropertySpecificationsSection
          property={plotDetail}
          config={DEFAULT_PROPERTY_DETAIL_CMS_CONFIG}
        />
      );

      expect(screen.getByTestId("plot-dimensions-summary")).toBeTruthy();
      expect(screen.getAllByText("220 ft × 396 ft").length).toBeGreaterThan(0);
      expect(screen.getByText("Plot Area, Dimensions & Road Access")).toBeTruthy();
      expect(screen.getByTestId("category-regulatory-disclosure").textContent).toMatch(
        /CLU \/ NA conversion/i
      );
      expect(screen.queryByText("Bedrooms")).toBeNull();
      expect(screen.queryByText("Furnishing")).toBeNull();
    });
  });

  describe("5. Category-Specific Loading Skeletons", () => {
    it("renders CommercialDetailsSkeleton, PlotDetailsSkeleton, and category route skeletons with aria-busy", () => {
      const { unmount: u1 } = render(<CommercialDetailsSkeleton />);
      expect(screen.getByTestId("commercial-details-skeleton")).toHaveAttribute(
        "aria-busy",
        "true"
      );
      u1();

      const { unmount: u2 } = render(<PlotDetailsSkeleton />);
      expect(screen.getByTestId("plot-details-skeleton")).toHaveAttribute(
        "aria-busy",
        "true"
      );
      u2();

      const { unmount: u3 } = render(<CategoriesDirectoryLoading />);
      expect(
        screen.getByLabelText(/Loading property categories/i)
      ).toHaveAttribute("aria-busy", "true");
      u3();

      render(<CategoryLandingLoading />);
      expect(screen.getByLabelText(/Loading property category/i)).toHaveAttribute(
        "aria-busy",
        "true"
      );
    });
  });
});
