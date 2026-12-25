import * as React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { AdminPendingApprovalsConsole } from "@/components/admin/admin-pending-approvals-console";
import { AdminProjectsConsole } from "@/components/admin/admin-projects-console";
import { AdminPropertiesConsole } from "@/components/admin/admin-properties-console";
import { AdminPropertyDetailInspector } from "@/components/admin/admin-property-detail-inspector";
import { LocationsConsole } from "@/components/admin/locations-console";
import {
  computePropertyCompleteness,
  formatSafeIndianPrice,
} from "@/components/admin/property-management-primitives";
import type { AdminPropertyInspectorDto } from "@/modules/properties/admin-detail-service";

const mockPush = vi.fn();
const mockRefresh = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: mockPush, replace: vi.fn(), refresh: mockRefresh }),
  usePathname: () => "/admin/properties",
}));

vi.mock("@/components/admin/admin-shell", () => ({
  AdminShell: ({
    title,
    children,
  }: {
    title: string;
    children: React.ReactNode;
  }) => (
    <div data-testid="mock-admin-shell">
      <h1>{title}</h1>
      {children}
    </div>
  ),
}));

const MOCK_INSPECTOR_DETAIL: AdminPropertyInspectorDto = {
  id: "prop-mod-1",
  slug: "4-bhk-golf-course-penthouse",
  referenceCode: "P25-GGN-901",
  title: "4 BHK Golf Course Road Sky Penthouse",
  description:
    "Expansive east-facing sky penthouse with wrap-around terrace, private lift lobby, and panoramic Aravalli views.",
  status: "PENDING_MODERATION",
  transactionType: "BUY",
  category: "RESIDENTIAL",
  propertyType: "APARTMENT",
  categoryName: "Residential",
  propertyTypeName: "Apartment",
  listingPurposeCode: "BUY",
  fieldSchemaVersion: 2,
  price: 64000000,
  pricePerSqft: 21333,
  securityDeposit: null,
  maintenanceMonthly: 18500,
  isPriceNegotiable: true,
  bedrooms: 4,
  bathrooms: 4,
  balconies: 3,
  carpetAreaSqft: 3000,
  builtUpAreaSqft: 3450,
  superBuiltUpAreaSqft: 3900,
  plotAreaSqft: null,
  floorNumber: 24,
  totalFloors: 28,
  coveredParkingCount: 3,
  openParkingCount: 0,
  furnishingStatus: "SEMI_FURNISHED",
  facing: "EAST",
  possessionStatus: "READY_TO_MOVE",
  propertyAgeYears: 2,
  reraRegistrationNo: "RC/REP/HARERA/GGM/2025/041",
  isVerified: false,
  isFeatured: false,
  isExclusive: false,
  publishedAt: null,
  expiresAt: null,
  createdAt: "2026-12-16T09:00:00.000Z",
  updatedAt: "2026-12-16T10:30:00.000Z",
  moderationReason: null,
  moderatedAt: null,
  pendingRevision: null,
  analytics: { viewsTotal: 0, uniqueViewsTotal: 0 },
  societyName: "DLF Camellias Enclave",
  privateAddress: "Tower B, Flat 2402 (Internal Only)",
  moderationHistory: [],
  location: {
    city: "Gurugram",
    state: "Haryana",
    locality: "Golf Course Road",
    subLocality: "Sector 42",
    pincode: "122009",
    latitude: 28.4595,
    longitude: 77.0926,
  },
  owner: {
    id: "usr-broker-1",
    fullName: "Vikramaditya Rao",
    email: "vikram@raoprestige.test",
    roles: ["BROKER"],
  },
  listedBy: null,
  organization: {
    id: "org-1",
    name: "Rao Prestige Realty",
    type: "BROKERAGE",
    status: "VERIFIED",
    reraRegistrationNo: "RC/REP/HARERA/GGM/2025/041",
  },
  project: {
    id: "proj-1",
    name: "The Camellias Residences",
    slug: "the-camellias-residences",
    reraRegistrationNo: "RC/REP/HARERA/GGM/2025/041",
  },
  categorizedMedia: {
    photos: [
      {
        id: "med-1",
        url: "/images/properties/dlf-the-camellias.jpg",
        altText: "Living room view",
        caption: "Double-height living room",
        mediaType: "IMAGE",
        mediaCategory: "INTERIOR",
        isPrimary: true,
        sortOrder: 0,
        width: 1200,
        height: 800,
        floorPlanTitle: null,
        floorPlanAreaSqft: null,
      },
    ],
    floorPlans: [],
    videos: [],
    virtualTours: [],
    brochures: [],
    photoCategories: ["INTERIOR"],
    totalCount: 1,
  },
  mediaModerationItems: [
    {
      id: "med-1",
      url: "/images/properties/dlf-the-camellias.jpg",
      mediaType: "IMAGE",
      mediaCategory: "INTERIOR",
      caption: "Double-height living room",
      altText: "Living room view",
      isPrimary: true,
      moderationStatus: "PENDING",
      moderationNote: null,
      floorPlanTitle: null,
      floorPlanAreaSqft: null,
    },
  ],
  highlights: [
    { key: "config", label: "Configuration", value: "4 BHK", iconKey: "bed" },
    { key: "area", label: "Carpet Area", value: "3,000 sq.ft.", iconKey: "area" },
  ],
  areaBreakdown: [
    { key: "carpet", label: "Carpet Area", basisLabel: "RERA Carpet", sqft: 3000, sqYd: 333, sqMeter: "278.7" },
  ],
  dynamicAttributeSections: [],
  rawDynamicAttributes: {},
  amenities: [{ id: "am-1", code: "POWER_BACKUP", name: "Power Backup", category: "UTILITIES" }],
  allowedNextStatuses: ["ACTIVE", "CHANGES_REQUESTED", "REJECTED", "DRAFT", "ARCHIVED"],
  auditLogs: [
    {
      id: "aud-1",
      action: "property.submit_for_moderation",
      actorId: "usr-broker-1",
      actorEmail: "vikram@raoprestige.test",
      createdAt: "2026-12-16T09:00:00.000Z",
      metadata: { status: "PENDING_MODERATION" },
    },
  ],
};

beforeEach(() => {
  vi.restoreAllMocks();
  mockPush.mockReset();
  mockRefresh.mockReset();
});

afterEach(() => {
  cleanup();
});

describe("Phase 43 — Super Admin Property, Moderation, Project & Location Control Center", () => {
  it("formats missing/zero prices honestly and calculates transparent completeness without implying legal verification", () => {
    expect(formatSafeIndianPrice(0)).toBe("Price not set");
    expect(formatSafeIndianPrice(null)).toBe("Price not set");
    expect(formatSafeIndianPrice(24500000)).toContain("2.45");

    const audit = computePropertyCompleteness({
      title: "3 BHK Indiranagar Residence",
      description: "Well-ventilated 3 BHK flat near Indiranagar metro station with covered car parking.",
      price: 24500000,
      city: "Bengaluru",
      locality: "Indiranagar",
      carpetAreaSqft: 1580,
      mediaCount: 4,
      reraRegistrationNo: null,
    });
    expect(audit.score).toBe(100);
    expect(audit.requiredPassed).toBe(6);
    expect(audit.requiredTotal).toBe(6);
  });

  it("renders AdminPropertiesConsole with 6 separate KPIs, zero ₹0 price display, and tabbed Quick-View Drawer", async () => {
    render(
      <AdminPropertiesConsole
        skipShell
        initialData={{
          items: [
            {
              id: "prop-1",
              slug: "indiranagar-3bhk",
              referenceCode: "P25-BLR-101",
              title: "3 BHK Sky Residence Indiranagar",
              status: "ACTIVE",
              transactionType: "BUY",
              category: "RESIDENTIAL",
              propertyType: "APARTMENT",
              price: 24500000,
              city: "Bengaluru",
              locality: "Indiranagar",
              state: "Karnataka",
              ownerName: "Aarav Mehta",
              organizationName: null,
              mediaCount: 5,
              primaryImageUrl: "/images/properties/prestige-lakeside-habitat.jpg",
              isVerified: true,
              isFeatured: true,
              publishedAt: "2026-12-10T10:00:00.000Z",
              createdAt: "2026-12-09T10:00:00.000Z",
              updatedAt: "2026-12-15T10:00:00.000Z",
            },
            {
              id: "prop-2",
              slug: "draft-plot-noida",
              referenceCode: "P25-NOI-102",
              title: "Sector 150 Corner Residential Plot",
              status: "DRAFT",
              transactionType: "BUY",
              category: "PLOT_LAND",
              propertyType: "PLOT",
              price: 0,
              city: "Noida",
              locality: "Sector 150",
              state: "Uttar Pradesh",
              ownerName: "Sandeep Malhotra",
              organizationName: null,
              mediaCount: 0,
              primaryImageUrl: null,
              isVerified: false,
              isFeatured: false,
              publishedAt: null,
              createdAt: "2026-12-15T10:00:00.000Z",
              updatedAt: "2026-12-16T10:00:00.000Z",
            },
          ],
          totalCount: 2,
          page: 1,
          pageSize: 15,
          totalPages: 1,
          statusCounts: {
            ACTIVE: 12,
            PENDING_MODERATION: 4,
            CHANGES_REQUESTED: 2,
            DRAFT: 5,
            REJECTED: 1,
          },
          featuredCount: 3,
          dbStatus: "connected",
        }}
        preloadedQuickView={{
          "prop-1": {
            property: {
              id: "prop-1",
              slug: "indiranagar-3bhk",
              referenceCode: "P25-BLR-101",
              title: "3 BHK Sky Residence Indiranagar",
              description: "East facing corner 3 BHK apartment near Indiranagar metro with terrace.",
              status: "ACTIVE",
              transactionType: "BUY",
              category: "RESIDENTIAL",
              propertyType: "APARTMENT",
              price: 24500000,
              carpetAreaSqft: 1620,
              plotAreaSqft: null,
              reraRegistrationNo: "PRM/KA/RERA/1251/446",
              isVerified: true,
              isFeatured: true,
              location: {
                city: "Bengaluru",
                locality: "Indiranagar",
                subLocality: "100 Feet Road",
                state: "Karnataka",
                pincode: "560038",
              },
              owner: { id: "u1", fullName: "Aarav Mehta", roles: ["OWNER"], status: "ACTIVE" },
              organization: null,
              media: [
                {
                  id: "m1",
                  url: "/images/properties/prestige-lakeside-habitat.jpg",
                  altText: "Elevation",
                  isPrimary: true,
                },
              ],
            },
            allowedTransitions: ["PAUSED", "ARCHIVED"],
            auditLogs: [
              {
                id: "aud-1",
                action: "admin.property.publish",
                actorName: "Super Admin",
                previousState: null,
                nextState: { status: "ACTIVE" },
                createdAt: "2026-12-10T10:00:00.000Z",
              },
            ],
          },
        }}
      />
    );

    // Zero ₹0 price for missing draft price
    expect(screen.getByText("Price not set")).toBeInTheDocument();
    expect(screen.getByText("Featured (3)")).toBeInTheDocument();

    // Open Quick View Drawer and switch tabs
    const quickViewBtns = screen.getAllByRole("button", { name: /^Quick View$/i });
    fireEvent.click(quickViewBtns[0]!);

    expect(await screen.findByTestId("property-quick-view-drawer")).toBeInTheDocument();
    expect(await screen.findByText(/PRM\/KA\/RERA\/1251\/446/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("tab", { name: /Quality & Media/i }));
    expect(await screen.findByTestId("property-completeness-panel")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("tab", { name: /Activity \(1\)/i }));
    expect(await screen.findByText("admin.property.publish")).toBeInTheDocument();
  });

  it("renders AdminPendingApprovalsConsole 3-zone moderation workspace and submits structured rejection reason", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ id: "prop-mod-1", status: "REJECTED" }), {
        status: 200,
        headers: { "content-type": "application/json" },
      })
    );

    render(
      <AdminPendingApprovalsConsole
        initialList={{
          items: [
            {
              id: "prop-mod-1",
              slug: "4-bhk-golf-course-penthouse",
              referenceCode: "P25-GGN-901",
              title: "4 BHK Golf Course Road Sky Penthouse",
              status: "PENDING_MODERATION",
              transactionType: "BUY",
              category: "RESIDENTIAL",
              propertyType: "APARTMENT",
              price: 64000000,
              city: "Gurugram",
              locality: "Golf Course Road",
              state: "Haryana",
              ownerName: "Vikramaditya Rao",
              organizationName: "Rao Prestige Realty",
              mediaCount: 1,
              primaryImageUrl: "/images/properties/dlf-the-camellias.jpg",
              isVerified: false,
              isFeatured: false,
              publishedAt: null,
              createdAt: "2026-12-16T09:00:00.000Z",
              updatedAt: "2026-12-16T10:30:00.000Z",
            },
          ],
          totalCount: 1,
          page: 1,
          pageSize: 25,
          totalPages: 1,
          statusCounts: { PENDING_MODERATION: 1, CHANGES_REQUESTED: 0, ACTIVE: 12, REJECTED: 0 },
          dbStatus: "connected",
        }}
        preloadedInspectorDetails={{ "prop-mod-1": MOCK_INSPECTOR_DETAIL }}
      />
    );

    expect(screen.getByTestId("moderation-review-inspector")).toBeInTheDocument();
    expect(screen.getByTestId("property-moderation-checklist")).toBeInTheDocument();
    expect(screen.getByText(/Checklist ticks never auto-approve listings/i)).toBeInTheDocument();

    // Open Structured Rejection Dialog
    fireEvent.click(screen.getByRole("button", { name: "Reject Listing" }));
    const dialog = await screen.findByTestId("structured-moderation-dialog");
    expect(dialog).toBeInTheDocument();

    const confirmBtn = screen.getByRole("button", { name: "Confirm Rejection" });
    expect(confirmBtn).toBeDisabled();

    fireEvent.click(screen.getByRole("button", { name: "Inappropriate media" }));
    fireEvent.change(screen.getByPlaceholderText(/Explain specifically why/i), {
      target: { value: "Uploaded photos include broker phone watermark on cover image." },
    });
    expect(confirmBtn).not.toBeDisabled();
    fireEvent.click(confirmBtn);

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/admin/properties/prop-mod-1/status",
        expect.objectContaining({
          method: "PATCH",
          body: expect.stringContaining("[Inappropriate media] Uploaded photos include broker phone watermark"),
        })
      );
    });
  });

  it("renders AdminPropertyDetailInspector with media gallery moderation and completeness transparency", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ id: "med-1", moderationStatus: "APPROVED" }), {
        status: 200,
        headers: { "content-type": "application/json" },
      })
    );

    render(<AdminPropertyDetailInspector initialDetail={MOCK_INSPECTOR_DETAIL} />);

    expect(screen.getByTestId("admin-property-detail-inspector")).toBeInTheDocument();
    expect(screen.getByTestId("property-completeness-panel")).toBeInTheDocument();
    expect(screen.getByText(/never implies legal title or ownership verification/i)).toBeInTheDocument();

    // Switch to Media tab (Radix Tabs responds to pointer/mouseDown + focus/click in jsdom)
    const mediaTab = screen.getByRole("tab", { name: /Media \(1\)/i });
    fireEvent.mouseDown(mediaTab, { button: 0 });
    fireEvent.click(mediaTab);
    expect(await screen.findByTestId("property-media-gallery")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Approve Photo" }));
    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/admin/properties/prop-mod-1/media/med-1",
        expect.objectContaining({ method: "PATCH" })
      );
    });
  });

  it("renders AdminProjectsConsole with Quick-View Drawer and LocationsConsole with LGD coverage KPIs", async () => {
    render(
      <AdminProjectsConsole
        skipShell
        initialData={{
          items: [
            {
              id: "proj-1",
              slug: "narmada-skyline-pune",
              name: "Narmada Skyline Towers",
              status: "ACTIVE",
              projectType: "RESIDENTIAL_APARTMENT",
              possessionStatus: "UNDER_CONSTRUCTION",
              developerId: "dev-1",
              developerName: "Narmada Skyline Developers",
              developerStatus: "VERIFIED",
              city: "Pune",
              locality: "Baner",
              state: "Maharashtra",
              reraRegistrationNo: "P52100049812",
              priceRangeMin: 12500000,
              priceRangeMax: 29500000,
              towersCount: 4,
              configurationsCount: 6,
              phasesCount: 2,
              version: 3,
              updatedAt: "2026-12-15T10:00:00.000Z",
            },
          ],
          totalCount: 1,
          statusCounts: { ACTIVE: 1, UPCOMING: 0, DRAFT: 0 },
        }}
      />
    );

    expect(screen.getByText("Narmada Skyline Towers")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Inspect" }));
    expect(await screen.findByTestId("project-quick-view-drawer")).toBeInTheDocument();
    expect(screen.getByText(/independently checked on the respective state RERA portal/i)).toBeInTheDocument();

    cleanup();

    render(
      <LocationsConsole
        skipShell
        initialLevel="CITY"
        initialTotal={1}
        initialImportAudit={{
          coverage: {
            states: 28,
            unionTerritories: 8,
            districts: 785,
            citiesAndTowns: 4210,
            localities: 18420,
            aliases: 6150,
            sourceName: "India LGD Directory",
            sourceVersion: "LGD-2026.2",
            sourceUrl: "https://lgdirectory.gov.in",
          },
          runs: [],
        }}
        initialRows={[
          {
            id: "city-blr",
            name: "Bengaluru",
            slug: "bengaluru",
            isActive: true,
            isPopular: true,
            state: { id: "st-ka", name: "Karnataka", code: "KA" },
            _count: { localities: 412 },
          },
        ]}
      />
    );

    expect(screen.getByTestId("admin-locations-console")).toBeInTheDocument();
    expect(screen.getByText("28 + 8")).toBeInTheDocument();
    expect(screen.getByText("Bengaluru")).toBeInTheDocument();
  });
});
