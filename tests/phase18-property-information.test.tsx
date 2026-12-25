import * as React from "react";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { PropertyDetailView } from "@/components/property/detail/property-detail-view";
import { PropertyEMICalculator } from "@/components/property/detail/property-emi-calculator";
import { NearbyFacilitiesSection } from "@/components/property/detail/property-nearby-facilities";
import {
  groupAmenitiesByCategory,
  resolveAmenityIcon,
} from "@/components/property/detail/property-amenity-icon";
import { buildAreaBreakdown } from "@/lib/property/detail-helpers";
import { DEFAULT_PROPERTY_DETAIL_CMS_CONFIG } from "@/validations/property-detail";
import type { LocalityPoiItemDto } from "@/lib/locality/intelligence-engine";
import type {
  PropertyAmenityItem,
  PropertyDetailDto,
  PropertyLocalityContextSummary,
} from "@/types/property-detail";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
  usePathname: () => "/property/sample-phase-18",
  useSearchParams: () => new URLSearchParams(),
}));

const MOCK_AMENITIES_12: PropertyAmenityItem[] = [
  { id: "a1", code: "SWIMMING_POOL", name: "Swimming Pool", category: "Lifestyle" },
  { id: "a2", code: "GYM", name: "Fitness Gymnasium", category: "Lifestyle" },
  { id: "a3", code: "CLUBHOUSE", name: "Residents Clubhouse", category: "Lifestyle" },
  { id: "a4", code: "SECURITY", name: "24x7 Gated Security", category: "Safety & Security" },
  { id: "a5", code: "CCTV", name: "CCTV Surveillance", category: "Safety & Security" },
  { id: "a6", code: "FIRE_SAFETY", name: "Fire Fighting System", category: "Safety & Security" },
  { id: "a7", code: "LIFT", name: "High-Speed Elevators", category: "Convenience" },
  { id: "a8", code: "POWER_BACKUP", name: "100% Power Backup", category: "Convenience" },
  { id: "a9", code: "EV_CHARGING", name: "EV Charging Bays", category: "Convenience" },
  { id: "a10", code: "GARDEN", name: "Landscaped Central Garden", category: "Outdoors" },
  { id: "a11", code: "JOGGING_TRACK", name: "Jogging & Cycling Track", category: "Outdoors" },
  { id: "a12", code: "PLAY_AREA", name: "Children's Play Area", category: "Outdoors" },
];

const MOCK_POIS: LocalityPoiItemDto[] = [
  {
    id: "poi-metro-1",
    name: "Sector 54 Chowk Rapid Metro",
    category: "TRANSIT",
    subCategory: "Metro Station",
    addressLabel: "Golf Course Road, Gurugram",
    distanceKm: 0.8,
    distanceBasis: "STRAIGHT_LINE",
    travelMinutes: null,
    travelMode: null,
    operationalStatus: "OPERATIONAL",
    latitude: 28.441,
    longitude: 77.105,
    sourceAttribution: "Verified Transit Dataset",
  },
  {
    id: "poi-school-1",
    name: "Lancers International School",
    category: "SCHOOL",
    subCategory: "Senior Secondary School",
    addressLabel: "DLF Phase 5, Gurugram",
    distanceKm: 1.4,
    distanceBasis: "STRAIGHT_LINE",
    travelMinutes: null,
    travelMode: null,
    operationalStatus: null,
    latitude: 28.445,
    longitude: 77.101,
    sourceAttribution: "Verified Places Dataset",
  },
  {
    id: "poi-hosp-1",
    name: "Paras Hospitals",
    category: "HOSPITAL",
    subCategory: "Multi-Speciality Hospital",
    addressLabel: "Sector 43, Gurugram",
    distanceKm: 2.3,
    distanceBasis: "STRAIGHT_LINE",
    travelMinutes: null,
    travelMode: null,
    operationalStatus: null,
    latitude: 28.45,
    longitude: 77.088,
    sourceAttribution: "Verified Places Dataset",
  },
];

const MOCK_LOCALITY_CONTEXT: PropertyLocalityContextSummary = {
  localityName: "Golf Course Road",
  cityName: "Gurugram",
  citySlug: "gurugram",
  localitySlug: "golf-course-road",
  stateName: "Haryana",
  district: "Gurugram",
  pincode: "122002",
  editorialIntro:
    "Established residential and commercial corridor along Golf Course Road with direct Rapid Metro access.",
  activePropertyCount: 14,
  forSaleCount: 10,
  forRentCount: 4,
  projectsCount: 3,
  saleMedianPricePerSqft: 16500,
  saleMinPricePerSqft: 13800,
  saleMaxPricePerSqft: 21500,
  saleAreaBasisLabel: "Carpet Area",
  saleSampleCount: 10,
  saleConfidenceStatus: "SUFFICIENT_SAMPLE",
  rentMedianMonthly: 72000,
  rentMinMonthly: 55000,
  rentMaxMonthly: 95000,
  rentSampleCount: 4,
  lastUpdatedAt: "2026-12-10T10:00:00.000Z",
  dataSourceLabel: "property25 Active Published Listings",
};

function buildProperty(overrides?: Partial<PropertyDetailDto>): PropertyDetailDto {
  const longDesc =
    "Corner sunlit 3 BHK residence overlooking landscaped central greens on Golf Course Road. Designed with cross-ventilation, Italian marble flooring in the living room, modular kitchen with utility balcony, and two covered basement car parking bays.\n\n".repeat(
      3
    );

  return {
    id: "p18-1",
    slug: "3-bhk-aravalli-crest-golf-course-road-gurugram",
    referenceCode: "P25-1801",
    title: "3 BHK Corner Residence in Aravalli Crest",
    description: longDesc,
    status: "ACTIVE",
    transactionType: "BUY",
    category: "RESIDENTIAL",
    categoryName: "Residential",
    propertyType: "APARTMENT",
    propertyTypeName: "Apartment",
    listingPurposeCode: "BUY",
    price: 25_000_000,
    pricePerSqft: 15_625,
    securityDeposit: null,
    maintenanceMonthly: 7500,
    isPriceNegotiable: true,
    bedrooms: 3,
    bathrooms: 3,
    balconies: 2,
    carpetAreaSqft: 1600,
    builtUpAreaSqft: 1920,
    superBuiltUpAreaSqft: 2180,
    plotAreaSqft: null,
    floorNumber: 12,
    totalFloors: 24,
    coveredParkingCount: 2,
    openParkingCount: 0,
    furnishingStatus: "SEMI_FURNISHED",
    facing: "EAST",
    possessionStatus: "READY_TO_MOVE",
    availableFrom: "2026-12-20",
    propertyAgeYears: 2,
    reraRegistrationNo: "RC/REP/HARERA/GGM/712/444/2024/11",
    isVerified: true,
    isFeatured: true,
    isExclusive: false,
    publishedAt: "2026-12-01T10:00:00.000Z",
    expiresAt: null,
    updatedAt: "2026-12-12T10:00:00.000Z",
    isPreviewMode: false,
    isDemoPreview: false,
    requiresPhoneVerification: false,
    listerName: "Aravalli Urban Realty",
    listerType: "BUILDER",
    location: {
      city: "Gurugram",
      citySlug: "gurugram",
      state: "Haryana",
      locality: "Golf Course Road",
      localitySlug: "golf-course-road",
      subLocality: "Sector 54",
      subLocalitySlug: "sector-54",
      pincode: "122002",
      latitude: 28.436,
      longitude: 77.104,
      hasCoordinates: true,
      exactAddress: null,
    },
    project: {
      id: "proj-18",
      slug: "aravalli-crest-sector-54",
      name: "Aravalli Crest Residences",
      description: "Low-density residential community with 4 towers and central park.",
      coverImageUrl: "/images/categories/residential-apartments.jpg",
      reraRegistrationNo: "RC/REP/HARERA/GGM/712/2023",
      possessionStatus: "READY_TO_MOVE",
      totalAreaAcres: 6.5,
      totalTowers: 4,
      totalUnits: 280,
      priceRangeMin: 22_000_000,
      priceRangeMax: 38_000_000,
      launchDate: "2022-03-01T00:00:00.000Z",
      possessionDate: "2025-11-01T00:00:00.000Z",
      bhkConfigs: [3, 4],
      developerName: "Aravalli Urban Realty",
      developerSlug: "aravalli-urban-realty",
      developerLogoUrl: null,
      developerEstablishedYear: 2004,
      developerHeadquartersCity: "Gurugram",
      developerDescription: "NCR residential developer delivering RERA-compliant communities.",
      developerIsVerified: true,
      isVerified: true,
    },
    media: [
      {
        id: "m1",
        url: "/images/hero/luxury-living-interior.jpg",
        altText: "Living Room",
        caption: "Main living area",
        isPrimary: true,
      },
    ],
    categorizedMedia: {
      photos: [
        {
          id: "m1",
          url: "/images/hero/luxury-living-interior.jpg",
          altText: "Living Room",
          caption: "Main living area",
          mediaType: "IMAGE",
          mediaCategory: "Living Room",
          isPrimary: true,
          sortOrder: 0,
        },
      ],
      floorPlans: [],
      videos: [],
      virtualTours: [],
      brochures: [],
      photoCategories: ["Living Room"],
      totalCount: 1,
    },
    highlights: [
      { key: "configuration", label: "Configuration", value: "3 BHK · 3 Baths", iconKey: "bed" },
      { key: "area", label: "Carpet Area", value: "1,600 sq.ft.", iconKey: "area" },
      { key: "floor", label: "Floor Level", value: "12th Floor of 24 Floors", iconKey: "floor" },
      { key: "possession", label: "Possession", value: "Ready to Move", iconKey: "possession" },
    ],
    dynamicAttributeSections: [
      {
        sectionName: "Utilities & Backup",
        fields: [{ key: "lifts", label: "High-Speed Lifts", displayValue: "3 Passenger + 1 Service" }],
      },
    ],
    amenities: MOCK_AMENITIES_12,
    advertiser: {
      roleType: "BUILDER",
      roleLabel: "Builder / Developer",
      displayName: "Aravalli Urban Realty",
      organizationName: "Aravalli Urban Realty",
      organizationSlug: "aravalli-urban-realty",
      isBusinessVerified: true,
      isOrganizationVerified: true,
      verificationBadgeText: "Verified Developer",
      reraRegistrationNo: "RC/REP/HARERA/GGM/712/2023",
      headquartersCity: "Gurugram",
      establishedYear: 2004,
      activeListingsCount: 8,
      logoUrl: null,
    },
    breadcrumbs: [
      { label: "Home", href: "/" },
      { label: "Gurugram", href: "/properties?city=gurugram" },
      { label: "3 BHK Corner Residence in Aravalli Crest" },
    ],
    initialIsSaved: false,
    ...overrides,
  };
}

describe("Phase 18 — Property Information Architecture, Specs, Amenities, Project, Locality & EMI", () => {
  it("renders grouped specifications, area-basis clarity, Read more/Show less, distinct amenity icons + AllAmenitiesDialog, project & developer links, regulatory disclosure, and metadata", () => {
    render(
      <PropertyDetailView
        property={buildProperty()}
        relatedProperties={[]}
        localityContext={MOCK_LOCALITY_CONTEXT}
        initialNearbyPois={MOCK_POIS}
        initialNearbyProviderStatus="CONFIGURED"
        cms={{ config: DEFAULT_PROPERTY_DETAIL_CMS_CONFIG, faqs: [] }}
      />
    );

    // 1. Expandable description without truncation loss
    const readMoreBtn = screen.getByRole("button", { name: /Read more/i });
    fireEvent.click(readMoreBtn);
    expect(screen.getByRole("button", { name: /Show less/i })).toBeInTheDocument();

    // 2. Grouped Specifications + RERA disclosure
    const specSection = screen.getByTestId("property-specifications-section");
    expect(within(specSection).getByText("Property Details")).toBeInTheDocument();
    expect(within(specSection).getByText("Interior & Building Details")).toBeInTheDocument();
    expect(within(specSection).getByText("Construction & Ownership")).toBeInTheDocument();
    expect(within(specSection).getByText("Utilities & Backup")).toBeInTheDocument();

    const regulatory = screen.getByTestId("property-regulatory-info");
    expect(within(regulatory).getByText("RC/REP/HARERA/GGM/712/444/2024/11")).toBeInTheDocument();
    expect(within(regulatory).getByText(/Identifier Reviewed on Platform/i)).toBeInTheDocument();

    // 3. Area basis explicitly labeled on derived price-per-sqft
    const areaDisplay = screen.getByTestId("property-area-display");
    expect(within(areaDisplay).getByText(/Carpet basis/i)).toBeInTheDocument();
    expect(within(areaDisplay).getByText(/· Built-up basis/i)).toBeInTheDocument();
    expect(within(areaDisplay).getByText(/Super Built-up basis/i)).toBeInTheDocument();

    // 4. AllAmenitiesDialog progressive disclosure for > 9 amenities
    const viewAllBtn = screen.getByTestId("view-all-amenities-button");
    expect(viewAllBtn).toHaveTextContent("View all 12 amenities");
    fireEvent.click(viewAllBtn);
    const amenitiesDialog = screen.getByTestId("all-amenities-dialog");
    expect(within(amenitiesDialog).getByText(/All Amenities & Facilities \(12\)/i)).toBeInTheDocument();
    expect(within(amenitiesDialog).getByText("Lifestyle")).toBeInTheDocument();
    expect(within(amenitiesDialog).getByText("Safety & Security")).toBeInTheDocument();
    expect(within(amenitiesDialog).getByText("Children's Play Area")).toBeInTheDocument();
    fireEvent.click(within(amenitiesDialog).getByRole("button", { name: /Close amenities dialog/i }));
    expect(screen.queryByTestId("all-amenities-dialog")).not.toBeInTheDocument();

    // 5. Project overview & Developer identity with real profile links
    const projectSection = screen.getByTestId("property-project-overview");
    expect(within(projectSection).getByText("Aravalli Crest Residences")).toBeInTheDocument();
    expect(within(projectSection).getByText("6.5 Acres")).toBeInTheDocument();
    expect(within(projectSection).getByRole("link", { name: /View Project Details/i })).toHaveAttribute(
      "href",
      "/projects/aravalli-crest-sector-54"
    );
    const devSection = screen.getByTestId("property-developer-info");
    expect(within(devSection).getByText("Established 2004")).toBeInTheDocument();
    expect(within(devSection).getByRole("link", { name: /Developer Profile/i })).toHaveAttribute(
      "href",
      "/developers/aravalli-urban-realty"
    );

    // 6. Nearby Facilities category filter + honest Straight-line distance basis
    const nearby = screen.getByTestId("nearby-facilities-section");
    expect(within(nearby).getByText("Sector 54 Chowk Rapid Metro")).toBeInTheDocument();
    expect(within(nearby).getAllByText(/Straight-line/i).length).toBeGreaterThan(0);
    fireEvent.click(within(nearby).getByRole("tab", { name: /Schools/i }));
    expect(within(nearby).getByText("Lancers International School")).toBeInTheDocument();
    expect(within(nearby).queryByText("Sector 54 Chowk Rapid Metro")).not.toBeInTheDocument();

    // 7. Truthful Locality Insights clearly stating active asking listings (not transaction prices)
    const localityInsights = screen.getByTestId("property-locality-insights");
    expect(within(localityInsights).getByText(/14 Properties/i)).toBeInTheDocument();
    expect(within(localityInsights).getByText(/Median Asking Rate/i)).toBeInTheDocument();
    expect(
      within(localityInsights).getByText(/not government registration or closed transaction prices/i)
    ).toBeInTheDocument();

    // 8. Additional Listing Metadata & Section Nav
    const metadata = screen.getByTestId("property-listing-metadata");
    expect(within(metadata).getByText("P25-1801")).toBeInTheDocument();
    const sectionNav = screen.getByTestId("property-section-nav");
    expect(sectionNav).toHaveTextContent("Project");
    expect(sectionNav).toHaveTextContent("Amenities");
  });

  it("validates inline PropertyEMICalculator accuracy (standard amortizing, exact 0% interest, and boundary validation)", () => {
    render(
      <PropertyEMICalculator
        propertyPrice={10_000_000}
        fullCalculatorHref="/resources/emi-calculator?price=10000000"
      />
    );

    // Default: 20% down payment => Principal = ₹80,00,000, Rate = 8.5%, Tenure = 20 yrs
    // Exact EMI = 8000000 * (0.085/12) / (1 - (1+0.085/12)^-240) = ₹69,426 / mo
    const emiDisplay = screen.getByTestId("pdp-emi-monthly-value");
    expect(emiDisplay).toHaveTextContent("₹69,426");

    // 0% Interest edge case: ₹80,00,000 / (10 * 12 = 120 months) = ₹66,667 / mo
    fireEvent.change(screen.getByLabelText(/Assumed Interest Rate \(% p\.a\.\)/i), {
      target: { value: "0" },
    });
    fireEvent.change(screen.getByLabelText(/Loan Tenure \(Years\)/i), {
      target: { value: "10" },
    });
    expect(screen.getByTestId("pdp-emi-monthly-value")).toHaveTextContent("₹66,667");

    // Invalid out-of-range interest rate shows alert & never renders NaN
    fireEvent.change(screen.getByLabelText(/Assumed Interest Rate \(% p\.a\.\)/i), {
      target: { value: "55" },
    });
    expect(screen.getByRole("alert")).toHaveTextContent(/between 0% and 30%/i);
    expect(screen.queryByText(/NaN/i)).not.toBeInTheDocument();
  });

  it("adapts cleanly for Plot and Rental properties (omits apartment fields & inline EMI on rentals, adds acre conversion on large plots)", () => {
    // 1. Plot area breakdown includes exact acre conversion for >= 4,356 sq.ft.
    const plotBreakdown = buildAreaBreakdown({
      price: 40_000_000,
      transactionType: "PLOT",
      plotAreaSqft: 43_560,
    });
    expect(plotBreakdown).toHaveLength(1);
    expect(plotBreakdown[0]?.acres).toBe("1.00");
    expect(plotBreakdown[0]?.basisLabel).toBe("Plot basis");

    // 2. Rental property hides inline EMI calculator & renders Security Deposit + Rental Yield Calculator
    const rental = buildProperty({
      transactionType: "RENT",
      listingPurposeCode: "RENT",
      price: 65_000,
      pricePerSqft: null,
      securityDeposit: 130_000,
      maintenanceMonthly: 4500,
      project: null,
      amenities: [],
    });

    render(
      <PropertyDetailView
        property={rental}
        relatedProperties={[]}
        cms={{ config: DEFAULT_PROPERTY_DETAIL_CMS_CONFIG, faqs: [] }}
      />
    );

    expect(screen.queryByTestId("property-emi-calculator")).not.toBeInTheDocument();
    expect(screen.queryByTestId("property-project-overview")).not.toBeInTheDocument();
    expect(screen.getByText(/Security Deposit \(Refundable\)/i)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Rental Yield Calculator/i })).toBeInTheDocument();
  });

  it("maps distinct icons to real amenity codes and handles nearby provider failure with Retry recovery", async () => {
    const poolIcon = resolveAmenityIcon({ code: "SWIMMING_POOL", name: "Pool" });
    const gymIcon = resolveAmenityIcon({ code: "GYM", name: "Gymnasium" });
    const parkIcon = resolveAmenityIcon({ code: "PARK", name: "Landscaped Central Green" });
    const evIcon = resolveAmenityIcon({ code: "EV_CHARGING", name: "EV Charging Bays" });
    const unknownIcon = resolveAmenityIcon({ code: "CUSTOM_FEATURE", name: "Helipad" });
    expect(poolIcon).not.toBe(gymIcon);
    expect(poolIcon).not.toBe(unknownIcon);
    expect(parkIcon).not.toBe(evIcon);

    const groups = groupAmenitiesByCategory(MOCK_AMENITIES_12);
    expect(groups.map((g) => g.category)).toEqual([
      "Lifestyle",
      "Safety & Security",
      "Convenience",
      "Outdoors",
    ]);

    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(new Response("error", { status: 503 }))
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            providerStatus: "CONFIGURED",
            items: MOCK_POIS,
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        )
      );

    render(
      <NearbyFacilitiesSection
        latitude={28.436}
        longitude={77.104}
        hasCoordinates={true}
        autoFetch={true}
        localityName="Golf Course Road"
        cityName="Gurugram"
      />
    );

    // Wait for initial provider error & click Retry
    const retryBtn = await screen.findByRole("button", { name: /Retry/i });
    fireEvent.click(retryBtn);

    await waitFor(() => {
      expect(screen.getByText("Sector 54 Chowk Rapid Metro")).toBeInTheDocument();
    });

    fetchSpy.mockRestore();
  });
});
