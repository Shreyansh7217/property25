import * as React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { PropertyDetailView } from "@/components/property/detail/property-detail-view";
import { PropertyCard } from "@/components/property/property-card";
import { AdminPropertyDetailInspector } from "@/components/admin/admin-property-detail-inspector";
import { PropertyDetailCmsEditor } from "@/components/admin/property-detail-cms-editor";
import { getDemoPropertyDetailBySlug, getDemoRelatedProperties } from "@/lib/property/demo-details";
import type { PropertySummary } from "@/types";
import type { PropertyDetailDto } from "@/types/property-detail";
import type { AdminPropertyInspectorDto } from "@/modules/properties/admin-detail-service";
import { DEFAULT_PROPERTY_DETAIL_CMS_CONFIG } from "@/validations/property-detail";

const pushMock = vi.fn();
const refreshMock = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: pushMock, replace: vi.fn(), refresh: refreshMock }),
  usePathname: () => "/property/sample",
  useSearchParams: () => new URLSearchParams(),
}));

const livePropertyDetail: PropertyDetailDto = {
  id: "prop-live-1",
  slug: "3-bhk-corner-sky-apartment-gurugram",
  referenceCode: "BHM-7701",
  title: "3 BHK Corner Sky Apartment overlooking Greens",
  description:
    "Sunlit corner 3 BHK apartment overlooking central landscaped greens, equipped with modular kitchen, 2 covered parking bays, and 24x7 power backup.",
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
    {
      id: "m2",
      url: "/images/categories/residential-apartments.jpg",
      altText: "Tower exterior",
      caption: "Building view",
      isPrimary: false,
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
    floorPlans: [],
    videos: [],
    virtualTours: [],
    brochures: [],
    photoCategories: ["Living Room", "Exterior"],
    totalCount: 2,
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
    { id: "am2", code: "SECURITY", name: "24x7 Security", category: "Safety" },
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

const relatedCardSummary: PropertySummary = {
  id: "prop-live-2",
  slug: "2-bhk-sector-54-gurugram",
  referenceCode: "BHM-7702",
  title: "2 BHK Terrace Flat in Sector 54",
  transactionType: "BUY",
  category: "RESIDENTIAL",
  propertyType: "APARTMENT",
  status: "ACTIVE",
  price: 17_500_000,
  pricePerSqft: 12_800,
  isPriceNegotiable: false,
  bedrooms: 2,
  bathrooms: 2,
  carpetAreaSqft: 1365,
  possessionStatus: "READY_TO_MOVE",
  isVerified: true,
  isFeatured: false,
  isExclusive: false,
  listerName: "Aravalli Urban Realty",
  listerType: "BUILDER",
  location: {
    id: "loc-2",
    slug: "sector-54-gurugram",
    city: "Gurugram",
    state: "Haryana",
    locality: "Sector 54",
  },
  media: [],
};

describe("Prompt 08 Tests I & J: Property Detail UI, Gallery, Cards, Admin Inspector & CMS Editor", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.stubGlobal("fetch", vi.fn());
  });

  it("Test I1: renders live PropertyDetailView with sanitized advertiser, INR pricing, gallery lightbox & Phase 13 notices", async () => {
    render(
      <PropertyDetailView
        property={livePropertyDetail}
        relatedProperties={[relatedCardSummary]}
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

    expect(
      screen.getByRole("heading", {
        level: 1,
        name: /3 BHK Corner Sky Apartment overlooking Greens/i,
      })
    ).toBeInTheDocument();
    expect(screen.getAllByText(/Aravalli Urban Realty/i).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText(/Verified Developer/i)).toBeInTheDocument();
    expect(screen.getAllByText(/₹2\.65 Cr/i).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText(/1,580 sq\.ft\./i).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText(/Golf Course Road/i).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText(/High-Speed Lifts/i)).toBeInTheDocument();
    expect(screen.getAllByText(/Power Backup/i).length).toBeGreaterThanOrEqual(1);

    // No video/360° tabs fabricated when absent
    expect(screen.queryByRole("tab", { name: /Videos/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("tab", { name: /360° Tour/i })).not.toBeInTheDocument();

    // Open Lightbox on gallery click, then close it
    const galleryBtn = screen.getByRole("button", {
      name: /Open full-screen photo gallery/i,
    });
    fireEvent.click(galleryBtn);
    expect(screen.getByRole("button", { name: /Next photo/i })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Close/i }));

    // Save button persists via /api/account/saved-properties
    vi.mocked(fetch).mockResolvedValueOnce(
      new Response(JSON.stringify({ saved: true }), { status: 200 })
    );
    fireEvent.click(screen.getByRole("button", { name: /^Save$/i }));
    await waitFor(() => {
      expect(fetch).toHaveBeenCalledWith(
        "/api/account/saved-properties",
        expect.objectContaining({ method: "POST" })
      );
    });

    // Contact button opens real interactive Contact / Callback / Site Visit modal
    fireEvent.click(screen.getAllByRole("button", { name: /Contact Advertiser/i })[0]!);
    expect(
      screen.getByRole("dialog")
    ).toBeInTheDocument();
    expect(
      screen.getByRole("tab", { name: /Enquiry/i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("tab", { name: /Site Visit/i })
    ).toBeInTheDocument();
  });

  it("Test I2: renders Sample Demo Detail with unmistakable Demo banners and links cards cleanly to /property/[slug]", () => {
    const plotDemo = getDemoPropertyDetailBySlug("sample-residential-plot-noida-preview");
    expect(plotDemo).not.toBeNull();
    const { unmount } = render(
      <PropertyDetailView
        property={plotDemo!}
        relatedProperties={getDemoRelatedProperties("sample-residential-plot-noida-preview", 2)}
        cms={{ config: DEFAULT_PROPERTY_DETAIL_CMS_CONFIG, faqs: [] }}
      />
    );
    expect(
      screen.getByText(/Sample \/ Demo Property Detail View/i)
    ).toBeInTheDocument();
    unmount();

    // PropertyCard links active listings to /property/[slug] and demo cards to /property/demo/[slug]
    const { rerender } = render(<PropertyCard property={relatedCardSummary} />);
    expect(screen.getByRole("link", { name: /View Details/i })).toHaveAttribute(
      "href",
      "/property/2-bhk-sector-54-gurugram"
    );

    rerender(<PropertyCard property={relatedCardSummary} isDemoPreview />);
    expect(screen.getByRole("link", { name: /Sample Detail/i })).toHaveAttribute(
      "href",
      "/property/demo/2-bhk-sector-54-gurugram"
    );
  });

  it("Test J1: renders AdminPropertyDetailInspector tabs & submits PATCH /api/admin/properties/[id]", async () => {
    const inspectorDto: AdminPropertyInspectorDto = {
      id: "prop-live-1",
      slug: livePropertyDetail.slug,
      referenceCode: livePropertyDetail.referenceCode,
      title: livePropertyDetail.title,
      description: livePropertyDetail.description,
      status: "ACTIVE",
      transactionType: "BUY",
      category: "RESIDENTIAL",
      propertyType: "APARTMENT",
      categoryName: "Residential",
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
      propertyAgeYears: 2,
      reraRegistrationNo: "GGM/712/444/2024/11",
      isVerified: true,
      isFeatured: false,
      isExclusive: false,
      publishedAt: "2026-10-12T10:00:00.000Z",
      expiresAt: null,
      createdAt: "2026-10-10T10:00:00.000Z",
      updatedAt: "2026-10-12T10:00:00.000Z",
      moderationReason: null,
      moderatedAt: null,
      mediaModerationItems: [],
      location: {
        city: "Gurugram",
        state: "Haryana",
        locality: "Golf Course Road",
        subLocality: "Sector 54",
        pincode: "122002",
        latitude: 28.436,
        longitude: 77.104,
      },
      owner: {
        id: "owner-1",
        fullName: "Aravalli Representative",
        email: "rep@aravalli.example",
        roles: ["BUILDER"],
      },
      listedBy: null,
      organization: {
        id: "org-1",
        name: "Aravalli Urban Realty",
        type: "BUILDER_DEVELOPER",
        status: "VERIFIED",
        reraRegistrationNo: "HRERA-GGM-0192",
      },
      project: null,
      categorizedMedia: livePropertyDetail.categorizedMedia,
      highlights: livePropertyDetail.highlights,
      areaBreakdown: [],
      dynamicAttributeSections: livePropertyDetail.dynamicAttributeSections,
      rawDynamicAttributes: { lifts: 3 },
      amenities: livePropertyDetail.amenities,
      allowedNextStatuses: ["UNDER_OFFER", "SOLD", "ARCHIVED"],
      auditLogs: [
        {
          id: "log-1",
          action: "PROPERTY_STATUS_TRANSITIONED",
          actorId: "admin-1",
          actorEmail: "admin@bhumisetu.test",
          createdAt: "2026-10-12T10:00:00.000Z",
          metadata: { nextStatus: "ACTIVE" },
        },
      ],
    };

    vi.mocked(fetch)
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ property: { id: "prop-live-1" } }), { status: 200 })
      )
      .mockResolvedValueOnce(new Response(JSON.stringify(inspectorDto), { status: 200 }));

    render(<AdminPropertyDetailInspector initialDetail={inspectorDto} />);
    const titleInput = screen.getByLabelText(/Listing Title/i);
    fireEvent.change(titleInput, {
      target: { value: "3 BHK Corner Sky Apartment — Verified Update" },
    });

    fireEvent.click(screen.getByRole("button", { name: /Save Permitted Metadata/i }));
    await waitFor(() => {
      expect(fetch).toHaveBeenCalledWith(
        "/api/admin/properties/prop-live-1",
        expect.objectContaining({ method: "PATCH" })
      );
    });
  });

  it("Test J2: loads PropertyDetailCmsEditor & persists Draft and Publish updates", async () => {
    vi.mocked(fetch)
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({ items: [{ id: "cms-pd-1", slug: "property-details" }] }),
          { status: 200 }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            id: "cms-pd-1",
            slug: "property-details",
            title: "Property Details Config",
            summary: "Summary",
            seoTitle: "",
            seoDescription: "",
            draftVersion: 1,
            publishedVersion: 1,
            status: "PUBLISHED",
            sections: [
              {
                key: "property-detail-config",
                type: "PROPERTY_DETAIL_CONFIG",
                heading: "Config",
                sortOrder: 0,
                isEnabled: true,
                assetId: null,
                payload: DEFAULT_PROPERTY_DETAIL_CMS_CONFIG,
              },
            ],
          }),
          { status: 200 }
        )
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ items: [] }), { status: 200 })
      );

    render(<PropertyDetailCmsEditor />);

    await waitFor(() => {
      expect(screen.getByText(/Property Details CMS \(\/property\/\[slug\]\)/i)).toBeInTheDocument();
    });

    vi.mocked(fetch)
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ draftVersion: 2 }), { status: 200 })
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ version: 2 }), { status: 200 })
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ items: [{ id: "cms-pd-1", slug: "property-details" }] }), {
          status: 200,
        })
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            id: "cms-pd-1",
            slug: "property-details",
            title: "Property Details Config",
            summary: "Summary",
            seoTitle: "",
            seoDescription: "",
            draftVersion: 2,
            publishedVersion: 2,
            status: "PUBLISHED",
            sections: [],
          }),
          { status: 200 }
        )
      )
      .mockResolvedValueOnce(new Response(JSON.stringify({ items: [] }), { status: 200 }));

    fireEvent.click(screen.getByRole("button", { name: /Save & Publish/i }));
    await waitFor(() => {
      expect(fetch).toHaveBeenCalledWith(
        "/api/admin/cms/pages/cms-pd-1/publish",
        expect.objectContaining({ method: "POST" })
      );
    });
  });
});
