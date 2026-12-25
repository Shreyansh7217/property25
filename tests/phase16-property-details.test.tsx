import * as React from "react";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { PropertyDetailView } from "@/components/property/detail/property-detail-view";
import { PropertyDetailsSkeleton } from "@/components/loading";
import PropertyNotFoundPage from "@/app/(public)/property/[slug]/not-found";
import { getDemoPropertyDetailBySlug } from "@/lib/property/demo-details";
import { DEFAULT_PROPERTY_DETAIL_CMS_CONFIG } from "@/validations/property-detail";
import type { PropertyDetailDto } from "@/types/property-detail";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
  usePathname: () => "/property/lodha-world-towers-worli-mumbai",
  useSearchParams: () => new URLSearchParams(),
}));

function buildBaseProperty(overrides?: Partial<PropertyDetailDto>): PropertyDetailDto {
  return {
    id: "p16-1",
    slug: "lodha-world-towers-worli-mumbai",
    referenceCode: "SP-REAL-004",
    title: "Lodha World Towers — 4 BHK Sea-View Sky Residence",
    description:
      "Expansive 4 BHK corner residence overlooking the Arabian Sea with private elevator lobby, Italian marble flooring, and three covered parking bays.",
    status: "ACTIVE",
    transactionType: "BUY",
    category: "RESIDENTIAL",
    categoryName: "Residential",
    propertyType: "APARTMENT",
    propertyTypeName: "Apartment",
    listingPurposeCode: "BUY",
    price: 148_500_000,
    pricePerSqft: 67_500,
    securityDeposit: null,
    maintenanceMonthly: 22_000,
    isPriceNegotiable: true,
    bedrooms: 4,
    bathrooms: 4,
    balconies: 2,
    carpetAreaSqft: 2200,
    builtUpAreaSqft: 2640,
    superBuiltUpAreaSqft: 2950,
    plotAreaSqft: null,
    floorNumber: 34,
    totalFloors: 76,
    coveredParkingCount: 3,
    openParkingCount: 0,
    furnishingStatus: "SEMI_FURNISHED",
    facing: "WEST",
    possessionStatus: "READY_TO_MOVE",
    availableFrom: null,
    propertyAgeYears: 3,
    reraRegistrationNo: "P51900008345",
    isVerified: true,
    isFeatured: true,
    isExclusive: false,
    publishedAt: "2026-12-03T10:00:00.000Z",
    expiresAt: null,
    updatedAt: "2026-12-03T10:00:00.000Z",
    isPreviewMode: false,
    isDemoPreview: false,
    requiresPhoneVerification: false,
    listerName: "Property25 Verified Desk",
    listerType: "OWNER",
    location: {
      city: "Mumbai",
      citySlug: "mumbai",
      state: "Maharashtra",
      locality: "Worli",
      localitySlug: "worli",
      subLocality: null,
      subLocalitySlug: null,
      pincode: "400018",
      latitude: null,
      longitude: null,
      hasCoordinates: false,
      exactAddress: null,
    },
    project: null,
    media: [
      {
        id: "img-1",
        url: "/images/hero/luxury-living-interior.jpg",
        altText: "Sea-view living room",
        caption: "Panoramic living space",
        isPrimary: true,
      },
    ],
    categorizedMedia: {
      photos: [
        {
          id: "img-1",
          url: "/images/hero/luxury-living-interior.jpg",
          altText: "Sea-view living room",
          caption: "Panoramic living space",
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
      { key: "configuration", label: "Configuration", value: "4 BHK · 4 Baths", iconKey: "bed" },
      { key: "area", label: "Carpet Area", value: "2,200 sq.ft.", iconKey: "area" },
      { key: "floor", label: "Floor Level", value: "34th Floor of 76 Floors", iconKey: "floor" },
      { key: "furnishing", label: "Furnishing", value: "Semi-Furnished", iconKey: "furnishing" },
    ],
    dynamicAttributeSections: [],
    amenities: [],
    advertiser: {
      roleType: "OWNER",
      roleLabel: "Property Owner",
      displayName: "Property25 Verified Desk",
      organizationName: null,
      isBusinessVerified: true,
      isOrganizationVerified: false,
      verificationBadgeText: "Identity Verified",
      reraRegistrationNo: null,
      headquartersCity: "Mumbai",
      establishedYear: null,
      activeListingsCount: 5,
      logoUrl: null,
    },
    breadcrumbs: [
      { label: "Home", href: "/" },
      { label: "Apartment For Sale", href: "/properties?intent=buy&type=APARTMENT" },
      { label: "Mumbai", href: "/properties?intent=buy&city=mumbai" },
      { label: "Worli", href: "/properties?intent=buy&city=mumbai&locality=worli" },
      { label: "Lodha World Towers — 4 BHK Sea-View Sky Residence" },
    ],
    initialIsSaved: false,
    ...overrides,
  };
}

describe("Phase 16 — Premium Property Details Page Architecture", () => {
  it("renders Signature Property25 layout with single-photo adaptive gallery (no duplicated photos), identity header, highlights, section nav, and sticky enquiry rail", () => {
    render(
      <PropertyDetailView
        property={buildBaseProperty()}
        relatedProperties={[]}
        cms={{ config: DEFAULT_PROPERTY_DETAIL_CMS_CONFIG, faqs: [] }}
      />
    );

    expect(screen.getByTestId("property-media-showcase")).toBeInTheDocument();
    expect(screen.getByTestId("property-identity-header")).toBeInTheDocument();
    expect(screen.getByTestId("property-highlights-overview")).toBeInTheDocument();
    expect(screen.getByTestId("property-section-nav")).toBeInTheDocument();
    expect(screen.getByTestId("property-enquiry-panel")).toBeInTheDocument();
    expect(screen.getByTestId("mobile-sticky-contact-bar")).toBeInTheDocument();

    // Single photo must NOT duplicate into side tiles
    const renderedImages = screen.getAllByAltText(/Sea-view living room/i);
    expect(renderedImages).toHaveLength(1);

    // Contextual financial tool links present
    expect(screen.getByRole("link", { name: /Estimate EMI/i })).toHaveAttribute(
      "href",
      expect.stringContaining("/resources/emi-calculator?")
    );
    expect(screen.getByRole("link", { name: /Stamp Duty & Buying Cost/i })).toHaveAttribute(
      "href",
      expect.stringContaining("/resources/buying-cost-calculator?")
    );

    // Empty amenities & floor plans are omitted from section navigation
    const sectionNav = screen.getByTestId("property-section-nav");
    expect(sectionNav).not.toHaveTextContent("Amenities");
    expect(sectionNav).not.toHaveTextContent("Floor Plans");
  });

  it("renders dignified Privacy-Protected Guest Media Gate when requiresPhoneVerification is true and honest empty state when authenticated with zero photos", () => {
    const emptyMedia = {
      photos: [],
      floorPlans: [],
      videos: [],
      virtualTours: [],
      brochures: [],
      photoCategories: [],
      totalCount: 0,
    };

    const { rerender } = render(
      <PropertyDetailView
        property={buildBaseProperty({
          requiresPhoneVerification: true,
          media: [],
          categorizedMedia: emptyMedia,
        })}
        relatedProperties={[]}
        viewerPrefill={{ isAuthenticated: false }}
        cms={{ config: DEFAULT_PROPERTY_DETAIL_CMS_CONFIG, faqs: [] }}
      />
    );

    expect(screen.getByTestId("property-media-privacy-gate")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Sign In to View Photos/i })).toHaveAttribute(
      "href",
      expect.stringContaining("/login?redirectTo=")
    );
    expect(screen.getByRole("link", { name: /Create Free Account/i })).toHaveAttribute(
      "href",
      expect.stringContaining("/register?redirectTo=")
    );
    // Must not show misleading "pending upload" fallback when photos are privacy-gated
    expect(
      screen.queryByText(/Architectural photos are pending upload/i)
    ).not.toBeInTheDocument();

    // Authenticated without mobile shows Complete Mobile Details
    rerender(
      <PropertyDetailView
        property={buildBaseProperty({
          requiresPhoneVerification: true,
          media: [],
          categorizedMedia: emptyMedia,
        })}
        relatedProperties={[]}
        viewerPrefill={{ isAuthenticated: true }}
        cms={{ config: DEFAULT_PROPERTY_DETAIL_CMS_CONFIG, faqs: [] }}
      />
    );
    expect(screen.getByRole("link", { name: /Complete Mobile Details/i })).toHaveAttribute(
      "href",
      expect.stringContaining("/complete-profile?next=")
    );

    // Authenticated with genuinely 0 uploaded photos shows honest empty state
    rerender(
      <PropertyDetailView
        property={buildBaseProperty({
          requiresPhoneVerification: false,
          media: [],
          categorizedMedia: emptyMedia,
        })}
        relatedProperties={[]}
        viewerPrefill={{ isAuthenticated: true }}
        cms={{ config: DEFAULT_PROPERTY_DETAIL_CMS_CONFIG, faqs: [] }}
      />
    );
    expect(screen.getByTestId("property-media-empty-state")).toBeInTheDocument();
    expect(
      screen.getByText(/Architectural photos are pending upload/i)
    ).toBeInTheDocument();
  });

  it("adapts specifications cleanly across Plot, Commercial Office, and Rental/PG categories without leaking residential BHK fields", () => {
    const plotDemo = getDemoPropertyDetailBySlug("sample-residential-plot-noida-preview");
    expect(plotDemo).not.toBeNull();
    const { rerender } = render(
      <PropertyDetailView
        property={plotDemo!}
        relatedProperties={[]}
        cms={{ config: DEFAULT_PROPERTY_DETAIL_CMS_CONFIG, faqs: [] }}
      />
    );
    expect(screen.getAllByText(/Plot Area/i).length).toBeGreaterThanOrEqual(1);
    expect(screen.queryByText(/Bathrooms/i)).not.toBeInTheDocument();

    const officeDemo = getDemoPropertyDetailBySlug(
      "sample-commercial-office-mumbai-design-preview"
    );
    expect(officeDemo).not.toBeNull();
    rerender(
      <PropertyDetailView
        property={officeDemo!}
        relatedProperties={[]}
        cms={{ config: DEFAULT_PROPERTY_DETAIL_CMS_CONFIG, faqs: [] }}
      />
    );
    expect(screen.getAllByText(/Workstations/i).length).toBeGreaterThanOrEqual(1);
    expect(screen.queryByText(/Bedrooms/i)).not.toBeInTheDocument();

    const pgDemo = getDemoPropertyDetailBySlug("sample-pg-coliving-bengaluru-preview");
    expect(pgDemo).not.toBeNull();
    rerender(
      <PropertyDetailView
        property={pgDemo!}
        relatedProperties={[]}
        cms={{ config: DEFAULT_PROPERTY_DETAIL_CMS_CONFIG, faqs: [] }}
      />
    );
    expect(screen.getAllByText(/\/ month/i).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByRole("link", { name: /Estimate Rental Yield/i })).toHaveAttribute(
      "href",
      expect.stringContaining("/resources/rental-yield-calculator?")
    );
  });

  it("handles long titles, incomplete specifications, aligned PropertyDetailsSkeleton, and PropertyNotFoundPage cleanly", () => {
    const longTitle =
      "Ultra-Spacious East-Facing Corner 4 BHK Luxury Penthouse Residence with Private Landscaped Terrace and Panoramic Golf Course Views in Sector 42 Gurugram";
    const { unmount } = render(
      <PropertyDetailView
        property={buildBaseProperty({
          title: longTitle,
          carpetAreaSqft: null,
          builtUpAreaSqft: null,
          superBuiltUpAreaSqft: null,
          floorNumber: null,
          furnishingStatus: null,
          facing: null,
          propertyAgeYears: null,
          coveredParkingCount: 0,
          openParkingCount: 0,
          reraRegistrationNo: null,
          highlights: [],
        })}
        relatedProperties={[]}
        cms={{ config: DEFAULT_PROPERTY_DETAIL_CMS_CONFIG, faqs: [] }}
      />
    );
    expect(screen.getByRole("heading", { level: 1, name: longTitle })).toBeInTheDocument();
    expect(screen.queryByTestId("property-highlights-overview")).not.toBeInTheDocument();
    unmount();

    const { unmount: unmountSkeleton } = render(<PropertyDetailsSkeleton />);
    expect(screen.getByTestId("property-details-skeleton")).toHaveAttribute(
      "aria-busy",
      "true"
    );
    unmountSkeleton();

    render(<PropertyNotFoundPage />);
    expect(
      screen.getByRole("heading", { level: 1, name: /Property not found/i })
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Back to Search/i })).toHaveAttribute(
      "href",
      "/properties"
    );
  });
});
