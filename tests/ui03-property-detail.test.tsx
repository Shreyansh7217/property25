import * as React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import PropertyDetailLoading from "@/app/(public)/property/[slug]/loading";
import PropertyNotFoundPage from "@/app/(public)/property/[slug]/not-found";
import { PropertyDetailView } from "@/components/property/detail/property-detail-view";
import type { PropertyDetailDto } from "@/types/property-detail";
import { DEFAULT_PROPERTY_DETAIL_CMS_CONFIG } from "@/validations/property-detail";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
  usePathname: () => "/property/3-bhk-corner-sky-apartment-gurugram",
  useSearchParams: () => new URLSearchParams(),
}));

const baseProperty: PropertyDetailDto = {
  id: "prop-ui03-1",
  slug: "3-bhk-corner-sky-apartment-gurugram",
  referenceCode: "LSF-9901",
  title: "3 BHK Corner Sky Apartment overlooking Greens",
  description:
    "Sunlit corner residence with modular kitchen, wide wrap-around balconies, two covered car parks, and uninterrupted Aravalli views across Sector 54.",
  status: "ACTIVE",
  transactionType: "BUY",
  category: "RESIDENTIAL",
  categoryName: "Residential",
  propertyType: "APARTMENT",
  propertyTypeName: "Apartment",
  listingPurposeCode: "BUY",
  fieldSchemaVersion: 2,
  price: 26_500_000,
  pricePerSqft: 14_250,
  securityDeposit: null,
  maintenanceMonthly: 6500,
  isPriceNegotiable: true,
  bedrooms: 3,
  bathrooms: 3,
  balconies: 2,
  carpetAreaSqft: 1580,
  builtUpAreaSqft: 1860,
  superBuiltUpAreaSqft: 2100,
  plotAreaSqft: null,
  floorNumber: 12,
  totalFloors: 24,
  coveredParkingCount: 2,
  openParkingCount: 0,
  furnishingStatus: "SEMI_FURNISHED",
  facing: "EAST",
  possessionStatus: "READY_TO_MOVE",
  availableFrom: null,
  propertyAgeYears: 2,
  reraRegistrationNo: "GGM/712/444/2024/11",
  isVerified: true,
  isFeatured: true,
  isExclusive: false,
  publishedAt: "2026-10-12T10:00:00.000Z",
  expiresAt: null,
  updatedAt: "2026-10-12T10:00:00.000Z",
  isPreviewMode: false,
  isDemoPreview: false,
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
  },
  project: {
    id: "proj-1",
    slug: "aravalli-greens",
    name: "Aravalli Crest",
    reraRegistrationNo: "GGM/PROJ/2023/12",
    possessionStatus: "READY_TO_MOVE",
    totalTowers: 4,
    totalUnits: 280,
    isVerified: true,
  },
  media: [
    {
      id: "m1",
      url: "/images/hero/luxury-living-interior.jpg",
      altText: "Living room",
      caption: "Main living area",
      isPrimary: true,
    },
  ],
  categorizedMedia: {
    photos: [
      {
        id: "m1",
        url: "/images/hero/luxury-living-interior.jpg",
        altText: "Living room",
        caption: "Main living area",
        mediaType: "IMAGE",
        mediaCategory: "Living Room",
        isPrimary: true,
        sortOrder: 0,
        width: 1200,
        height: 800,
      },
      {
        id: "m2",
        url: "/images/categories/residential-apartments.jpg",
        altText: "Tower exterior",
        caption: "Building view",
        mediaType: "IMAGE",
        mediaCategory: "Exterior",
        isPrimary: false,
        sortOrder: 1,
        width: 1200,
        height: 800,
      },
    ],
    floorPlans: [
      {
        id: "fp1",
        url: "/images/categories/residential-apartments.jpg",
        altText: "3 BHK Type A Layout",
        caption: "Tower A Corner Unit",
        mediaType: "FLOOR_PLAN",
        mediaCategory: "Floor Plan",
        floorPlanTitle: "3 BHK Type A",
        floorPlanAreaSqft: 1580,
        isPrimary: false,
        sortOrder: 0,
        width: 1200,
        height: 800,
      },
      {
        id: "fp2",
        url: "/images/hero/luxury-living-interior.jpg",
        altText: "3 BHK Type B Layout",
        caption: "Tower B Park Facing",
        mediaType: "FLOOR_PLAN",
        mediaCategory: "Floor Plan",
        floorPlanTitle: "3 BHK Type B",
        floorPlanAreaSqft: 1860,
        isPrimary: false,
        sortOrder: 1,
        width: 1200,
        height: 800,
      },
    ],
    videos: [],
    virtualTours: [],
    brochures: [],
    photoCategories: ["Living Room", "Exterior"],
    totalCount: 4,
  },
  highlights: [
    { key: "configuration", label: "Configuration", value: "3 BHK · 3 Baths", iconKey: "bed" },
    { key: "area", label: "Carpet Area", value: "1,580 sq.ft.", iconKey: "area" },
  ],
  dynamicAttributeSections: [
    {
      sectionName: "Floor & Structure",
      fields: [{ key: "lifts", label: "High-Speed Lifts", displayValue: "3 Lifts" }],
    },
  ],
  amenities: [
    { id: "am1", code: "POWER_BACKUP", name: "Power Backup", category: "Utilities" },
  ],
  advertiser: {
    roleType: "BUILDER",
    roleLabel: "Builder / Developer",
    displayName: "Aravalli Urban Realty",
    organizationName: "Aravalli Urban Realty Pvt Ltd",
    isBusinessVerified: true,
    isOrganizationVerified: true,
    verificationBadgeText: "Verified Developer",
    reraRegistrationNo: "HRERA-GGM-0192",
    headquartersCity: "Gurugram",
    establishedYear: 2012,
    activeListingsCount: 6,
    logoUrl: null,
  },
  breadcrumbs: [
    { label: "Home", href: "/" },
    { label: "Gurugram", href: "/properties?city=gurugram" },
    { label: "3 BHK Corner Sky Apartment overlooking Greens" },
  ],
  initialIsSaved: false,
};

describe("UI-03 Property Detail Experience Regressions", () => {
  const originalLaunchEnv = process.env.TEST_PUBLIC_LAUNCH_MODE;

  beforeEach(() => {
    vi.resetAllMocks();
    vi.stubGlobal("fetch", vi.fn());
  });

  afterEach(() => {
    if (originalLaunchEnv === undefined) {
      delete process.env.TEST_PUBLIC_LAUNCH_MODE;
    } else {
      process.env.TEST_PUBLIC_LAUNCH_MODE = originalLaunchEnv;
    }
  });

  it("removes internal developer copy and wires Report Listing to /api/support/tickets", async () => {
    vi.mocked(fetch).mockResolvedValueOnce(
      new Response(JSON.stringify({ data: { reference: "SUP-2026-4412" } }), { status: 201 })
    );

    render(
      <PropertyDetailView
        property={baseProperty}
        relatedProperties={[]}
        cms={{
          config: DEFAULT_PROPERTY_DETAIL_CMS_CONFIG,
          faqs: [
            {
              question: "Is Carpet Area RERA compliant?",
              answer: "Yes, carpet area aligns with RERA norms.",
            },
          ],
        }}
      />
    );

    // Zero internal developer labels leak onto public UI
    expect(screen.queryByText(/Taxonomy Schema v/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/PostgreSQL/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Prompt 13/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Prompt 14/i)).not.toBeInTheDocument();

    // Helpful calculator entry points render cleanly with verified listing prefill parameters
    const emiHref = screen
      .getByRole("link", { name: /EMI Calculator/i })
      .getAttribute("href");
    expect(emiHref).toContain("/resources/emi-calculator?");
    expect(emiHref).toContain("price=26500000");

    const areaHref = screen
      .getByRole("link", { name: /Area Converter/i })
      .getAttribute("href");
    expect(areaHref).toContain("/resources/area-converter?");
    expect(areaHref).toContain("area=1580");
    expect(areaHref).toContain("areaType=CARPET");

    // Accessible FAQAccordion renders with aria-expanded
    const faqTrigger = screen.getByRole("button", {
      name: /Is Carpet Area RERA compliant/i,
    });
    expect(faqTrigger).toHaveAttribute("aria-expanded", "true");

    // Report Listing modal submits a real ticket
    fireEvent.click(screen.getByRole("button", { name: /Report/i }));
    expect(screen.queryByText(/Prompt 13/i)).not.toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/Your Name/i), {
      target: { value: "Rohan Verma" },
    });
    fireEvent.change(screen.getByLabelText(/Email Address/i), {
      target: { value: "rohan@example.com" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Submit Report/i }));

    await waitFor(() => {
      expect(fetch).toHaveBeenCalledWith(
        "/api/support/tickets",
        expect.objectContaining({ method: "POST" })
      );
    });
    expect(await screen.findByText(/SUP-2026-4412/i)).toBeInTheDocument();
  });

  it("shares the canonical public listing URL without preview query parameters", async () => {
    const writeTextMock = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText: writeTextMock },
      configurable: true,
    });
    Object.defineProperty(navigator, "share", {
      value: undefined,
      configurable: true,
    });

    window.history.replaceState(
      {},
      "",
      "/property/3-bhk-corner-sky-apartment-gurugram?preview=true"
    );

    render(
      <PropertyDetailView
        property={{ ...baseProperty, isPreviewMode: true }}
        relatedProperties={[]}
        cms={{ config: DEFAULT_PROPERTY_DETAIL_CMS_CONFIG, faqs: [] }}
      />
    );

    fireEvent.click(screen.getByRole("button", { name: /Share/i }));

    await waitFor(() => {
      expect(writeTextMock).toHaveBeenCalledWith(
        `${window.location.origin}/property/3-bhk-corner-sky-apartment-gurugram`
      );
    });
    expect(await screen.findByRole("button", { name: /Link Copied/i })).toBeInTheDocument();
  });

  it("supports interactive floor plan switching, hides empty amenities, and hides mobile bar when contact modal opens", () => {
    const { rerender } = render(
      <PropertyDetailView
        property={{ ...baseProperty, amenities: [] }}
        relatedProperties={[]}
        cms={{ config: DEFAULT_PROPERTY_DETAIL_CMS_CONFIG, faqs: [] }}
      />
    );

    // Empty amenities section is omitted cleanly
    expect(screen.queryByText(/Amenities & Facilities/i)).not.toBeInTheDocument();

    // Floor plan selector tabs switch active plan cleanly
    const planBTab = screen.getByRole("tab", { name: /3 BHK Type B/i });
    fireEvent.click(planBTab);
    expect(planBTab).toHaveAttribute("aria-selected", "true");
    expect(screen.getByText(/Measured Area: 1,860 sq\.ft\./i)).toBeInTheDocument();

    // Mobile sticky bar is visible initially and hides when contact modal opens
    expect(screen.getByTestId("mobile-sticky-contact-bar")).toBeInTheDocument();
    fireEvent.click(screen.getAllByRole("button", { name: /Contact Advertiser/i })[0]!);
    expect(screen.queryByTestId("mobile-sticky-contact-bar")).not.toBeInTheDocument();
    expect(screen.getByRole("dialog")).toBeInTheDocument();

    // Sold listing disables enquiry CTA cleanly and shows Sold banner
    rerender(
      <PropertyDetailView
        property={{ ...baseProperty, status: "SOLD" }}
        relatedProperties={[]}
        cms={{ config: DEFAULT_PROPERTY_DETAIL_CMS_CONFIG, faqs: [] }}
      />
    );
    expect(screen.getByText(/This property has been marked as Sold/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Enquiries Closed/i })).toBeDisabled();
  });

  it("replaces /register card with /post-property in public launch mode", () => {
    process.env.TEST_PUBLIC_LAUNCH_MODE = "true";

    render(
      <PropertyDetailView
        property={baseProperty}
        relatedProperties={[]}
        cms={{ config: DEFAULT_PROPERTY_DETAIL_CMS_CONFIG, faqs: [] }}
      />
    );

    expect(screen.queryByRole("link", { name: /Create Partner Account/i })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Submit Property Details/i })).toHaveAttribute(
      "href",
      "/post-property"
    );
  });

  it("renders dedicated PropertyDetailLoading skeleton and PropertyNotFoundPage cleanly", () => {
    const { unmount } = render(<PropertyDetailLoading />);
    expect(screen.getByRole("status", { name: /Loading property details/i })).toBeInTheDocument();
    unmount();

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
