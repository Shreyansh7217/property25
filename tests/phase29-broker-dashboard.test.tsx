import * as React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import {
  BrokerDataTableShell,
  BrokerFilterBar,
  BrokerOfferSummaryCard,
  BrokerPortfolioChart,
  BrokerStatusBadge,
  BusinessMetricCard,
  PortfolioStatusDistribution,
  type BrokerAnalyticsSnapshot,
} from "@/components/broker/broker-dashboard-primitives";
import {
  buildBrokerNavigationSections,
  resolveActiveBrokerNavId,
  resolveBrokerBreadcrumbs,
} from "@/components/broker/broker-navigation-config";
import { BrokerOverviewView } from "@/components/broker/broker-overview-view";
import { BrokerDashboardShell } from "@/components/broker/broker-shell";
import type { ManagedPropertyRowDto } from "@/modules/properties/posting-service";
import { DEFAULT_BROKER_DASHBOARD_CMS_CONFIG } from "@/validations/broker-dashboard";
import type { BrokerDashboardOverview } from "@/types/broker-dashboard";

const mockPush = vi.fn();

vi.mock("next/navigation", () => ({
  usePathname: () => "/dashboard/broker",
  useRouter: () => ({
    push: mockPush,
    replace: vi.fn(),
    refresh: vi.fn(),
    prefetch: vi.fn(),
  }),
}));

function makeAnalytics(rangeDays: 7 | 30 | 90, baseViews = 24): BrokerAnalyticsSnapshot {
  const baseDate = Date.UTC(2026, 11, 16);
  const series = Array.from({ length: rangeDays }, (_, idx) => {
    const d = new Date(baseDate - (rangeDays - 1 - idx) * 86400000);
    return {
      date: d.toISOString().slice(0, 10),
      viewsCount: baseViews + idx,
      uniqueViewsCount: Math.max(1, Math.round((baseViews + idx) * 0.65)),
    };
  });
  return {
    rangeDays,
    totals: {
      activeListings: 8,
      viewsTotal: 1420,
      uniqueViewsTotal: 920,
      periodViews: series.reduce((acc, pt) => acc + pt.viewsCount, 0),
      periodUniqueViews: series.reduce((acc, pt) => acc + pt.uniqueViewsCount, 0),
      enquiryCount: 19,
      favoriteCount: 34,
    },
    series,
  };
}

function makeManagedProperty(
  overrides: Partial<ManagedPropertyRowDto> = {}
): ManagedPropertyRowDto {
  return {
    id: "prop-1",
    slug: "dlf-camellias-4bhk-golf-course-road",
    referenceCode: "P25-GGM-1042",
    title: "4 BHK Luxury Residence, Golf Course Road",
    status: "ACTIVE",
    version: 1,
    purposeCode: "BUY",
    categoryName: "Residential",
    propertyTypeName: "Apartment",
    city: "Gurugram",
    locality: "DLF Phase 5",
    price: 54000000,
    priceFrequency: null,
    coverImageUrl: null,
    mediaCount: 6,
    viewsTotal: 412,
    uniqueViewsTotal: 289,
    enquiryCount: 5,
    favoriteCount: 12,
    hasPendingRevision: false,
    moderationReason: null,
    isVerified: true,
    updatedAt: "2026-12-10T08:00:00.000Z",
    publishedAt: "2026-12-01T08:00:00.000Z",
    assignedToUserId: "brk-2",
    assignedToName: "Meera Kapoor",
    ...overrides,
  };
}

function makeOverview(
  overrides: Partial<BrokerDashboardOverview> = {}
): BrokerDashboardOverview {
  const analytics = makeAnalytics(30, 18);
  return {
    mode: "AGENCY",
    summary: {
      totalListings: 12,
      publishedListings: 8,
      pendingApprovalListings: 2,
      draftListings: 1,
      rejectedListings: 0,
      changesRequestedListings: 1,
      assignedListings: 3,
      totalViews: 1420,
      totalEnquiries: 19,
      totalFavorites: 34,
      unreadNotifications: 3,
      openFollowUps: 5,
      scheduledSiteVisits: 2,
      activePipelineLeads: 9,
    },
    broker: {
      id: "brk-1",
      fullName: "Rohan Malhotra",
      displayName: "Rohan Malhotra",
      email: "rohan@apexrealty.in",
      city: "Gurugram",
      reraRegistrationNo: "RC/REP/HARERA/GGM/2025/412",
      verificationStatus: "VERIFIED",
      verificationReason: null,
      hasVerifiedBrokerRole: true,
    },
    agency: {
      id: "ag-1",
      name: "Apex Realty Partners",
      slug: "apex-realty-partners",
      publicIdentifier: "apex-realty-partners",
      legalName: "Apex Realty Partners LLP",
      description: null,
      logoUrl: null,
      websiteUrl: null,
      contactEmail: "desk@apexrealty.in",
      contactPhone: null,
      reraRegistrationNo: "RC/REP/HARERA/GGM/2025/412",
      gstin: null,
      headquartersCity: "Gurugram",
      address: null,
      establishedYear: 2018,
      status: "VERIFIED",
      verificationReason: null,
      verifiedAt: "2025-05-10T09:00:00.000Z",
      version: 1,
      memberCount: 6,
      propertyCount: 12,
      callerMembership: {
        id: "mem-1",
        role: "OWNER",
        roleLabel: "Agency Owner",
        canManageAgencyProfile: true,
        canManageTeam: true,
        canAssignProperties: true,
        canEditAssignedProperties: true,
        isReadOnlyViewer: false,
      },
    },
    recentProperties: [makeManagedProperty()],
    assignedProperties: [],
    pendingTasks: [
      makeManagedProperty({
        id: "prop-2",
        referenceCode: "P25-GGM-1088",
        title: "3 BHK Corner Apartment, Sector 65",
        status: "CHANGES_REQUESTED",
        moderationReason: "Upload clear balcony photograph and RERA registration proof.",
        updatedAt: "2026-12-11T08:00:00.000Z",
      }),
    ],
    recentLeads: [
      {
        id: "lead-1",
        propertyId: "prop-1",
        propertyTitle: "4 BHK Luxury Residence, Golf Course Road",
        propertySlug: "dlf-camellias-4bhk-golf-course-road",
        propertyReferenceCode: "P25-GGM-1042",
        organizationId: "ag-1",
        senderDisplayName: "Ananya Deshmukh",
        senderContactSummary: "Verified buyer · Protected contact",
        message: "Interested in scheduling a weekend site visit with family.",
        intent: "SITE_VISIT",
        status: "NEW",
        source: "PROPERTY_DETAIL",
        assignedToUserId: "brk-1",
        assignedToName: "Rohan Malhotra",
        createdAt: "2026-12-15T10:30:00.000Z",
      },
    ],
    recentNotifications: [
      {
        id: "notif-1",
        type: "ENQUIRY_RECEIVED",
        title: "New buyer enquiry received",
        body: "Ananya Deshmukh enquired about 4 BHK Luxury Residence.",
        actionUrl: "/dashboard/broker/leads/lead-1",
        metadata: null,
        readAt: null,
        createdAt: "2026-12-15T10:31:00.000Z",
      },
    ],
    analytics: {
      ...analytics,
      topProperties: [],
      byAgentSummary: [],
    },
    agencyActivity: [
      {
        id: "act-1",
        action: "Assigned P25-GGM-1042 to Meera Kapoor",
        entityType: "PropertyAssignment",
        actorName: "Rohan Malhotra",
        createdAt: "2026-12-14T11:20:00.000Z",
      },
    ],
    showBrokerAnalytics: true,
    cmsConfig: DEFAULT_BROKER_DASHBOARD_CMS_CONFIG,
    cmsFaqs: [
      {
        question: "How does the ₹25 broker listing pack work?",
        answer:
          "Brokers can bundle 5 or more new property drafts at ₹25 per listing for a 30-day live period.",
      },
    ],
    ...overrides,
  };
}

describe("Phase 29 — Broker Navigation Config & Breadcrumbs", () => {
  it("resolves nested active routes accurately without highlighting unrelated items", () => {
    const sections = buildBrokerNavigationSections({
      unreadNotifications: 4,
      brokerAgency: {
        id: "ag-1",
        name: "Apex Realty",
        status: "VERIFIED",
        role: "OWNER",
      },
      canPost: true,
    });

    expect(resolveActiveBrokerNavId("/dashboard/broker", sections)).toBe("overview");
    expect(resolveActiveBrokerNavId("/dashboard/broker/properties/new", sections)).toBe(
      "add-property"
    );
    expect(resolveActiveBrokerNavId("/dashboard/broker/properties/prop-999/edit", sections)).toBe(
      "properties"
    );
    expect(resolveActiveBrokerNavId("/dashboard/broker/leads/lead-77", sections)).toBe("leads");
    expect(resolveActiveBrokerNavId("/dashboard/broker/payments/ord-55", sections)).toBe(
      "payments"
    );
    expect(resolveActiveBrokerNavId("/dashboard/broker/agency/team", sections)).toBe("agency");
  });

  it("produces human-readable breadcrumbs and never exposes raw database IDs", () => {
    const propertyCrumbs = resolveBrokerBreadcrumbs("/dashboard/broker/properties/cm8x912345abc");
    expect(propertyCrumbs.map((c) => c.label)).toEqual([
      "Broker Workspace",
      "My Properties",
      "Property Details",
    ]);

    const leadCrumbs = resolveBrokerBreadcrumbs("/dashboard/broker/leads/6745abc999111");
    expect(leadCrumbs.map((c) => c.label)).toEqual([
      "Broker Workspace",
      "Enquiries & Leads",
      "Lead Details",
    ]);

    const paymentCrumbs = resolveBrokerBreadcrumbs("/dashboard/broker/payments/ord_12345");
    expect(paymentCrumbs.map((c) => c.label)).toEqual([
      "Broker Workspace",
      "Payment History",
      "Payment Receipt",
    ]);
  });
});

describe("Phase 29 — BrokerDashboardShell", () => {
  beforeEach(() => {
    mockPush.mockReset();
    window.localStorage.clear();
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("renders expanded sidebar, collapses with persistence, and supports Cmd/Ctrl+K command palette", async () => {
    render(
      <BrokerDashboardShell
        fullName="Rohan Malhotra"
        email="rohan@apexrealty.in"
        emailVerified={true}
        roles={["BROKER", "AGENCY_ADMIN"]}
        activeRole="AGENCY_ADMIN"
        canPost={true}
        brokerAgency={{
          id: "ag-1",
          name: "Apex Realty Partners",
          status: "VERIFIED",
          role: "OWNER",
        }}
        isAdmin={false}
        unreadNotifications={3}
        initialPathname="/dashboard/broker/properties/prop-101"
      >
        <div>Workspace Content</div>
      </BrokerDashboardShell>
    );

    const shell = document.querySelector("[data-broker-shell='true']");
    expect(shell).toHaveAttribute("data-sidebar-collapsed", "false");
    expect(screen.getAllByText("Property Details").length).toBeGreaterThan(0);
    expect(screen.getByText("Workspace Content")).toBeInTheDocument();

    // Toggle collapse and verify localStorage persistence
    const collapseButtons = screen.getAllByRole("button", { name: /Collapse sidebar/i });
    const firstCollapseBtn = collapseButtons[0];
    expect(firstCollapseBtn).toBeDefined();
    fireEvent.click(firstCollapseBtn!);
    expect(shell).toHaveAttribute("data-sidebar-collapsed", "true");
    expect(window.localStorage.getItem("p25.broker.sidebarCollapsed")).toBe("1");

    // Open Command Palette via Cmd+K shortcut, filter, and navigate
    fireEvent.keyDown(window, { key: "k", metaKey: true });
    const searchInput = await screen.findByPlaceholderText(
      /Jump to broker pages or quick actions/i
    );
    fireEvent.change(searchInput, { target: { value: "checkout" } });
    expect(screen.getByText("Open ₹25 Listing Checkout")).toBeInTheDocument();

    fireEvent.keyDown(searchInput, { key: "Enter" });
    expect(mockPush).toHaveBeenCalledWith("/dashboard/broker/listing-checkout");
  });

  it("opens mobile navigation drawer and closes cleanly", async () => {
    render(
      <BrokerDashboardShell
        fullName="Rohan Malhotra"
        email="rohan@apexrealty.in"
        emailVerified={true}
        roles={["BROKER"]}
        activeRole="BROKER"
        canPost={true}
        brokerAgency={null}
        isAdmin={false}
        unreadNotifications={2}
      >
        <div>Overview Body</div>
      </BrokerDashboardShell>
    );

    const openMenuBtn = screen.getByRole("button", { name: /Open broker navigation menu/i });
    fireEvent.click(openMenuBtn);

    await waitFor(() => {
      expect(screen.getByText("Broker navigation menu")).toBeInTheDocument();
    });

    const closeBtn = screen.getByRole("button", { name: /Close navigation menu/i });
    fireEvent.click(closeBtn);
    await waitFor(() => {
      expect(screen.queryByText("Broker navigation menu")).not.toBeInTheDocument();
    });
  });
});

describe("Phase 29 — Broker Dashboard Primitives & Portfolio Chart", () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("switches 7D / 30D / 90D analytics ranges via real fetcher and recovers on error retry", async () => {
    const fetcher = vi
      .fn<(rangeDays: 7 | 30 | 90) => Promise<BrokerAnalyticsSnapshot>>()
      .mockRejectedValueOnce(new Error("Temporary analytics timeout"))
      .mockResolvedValueOnce(makeAnalytics(7, 40));

    render(
      <BrokerPortfolioChart
        initialAnalytics={makeAnalytics(30, 12)}
        onRangeFetch={fetcher}
      />
    );

    expect(screen.getByText("30d Views")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "7D" }));
    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent("Temporary analytics timeout");
    });

    fireEvent.click(screen.getByRole("button", { name: /Retry/i }));
    await waitFor(() => {
      expect(screen.queryByRole("alert")).not.toBeInTheDocument();
      expect(screen.getByText("7d Views")).toBeInTheDocument();
    });
    expect(fetcher).toHaveBeenCalledTimes(2);
    expect(fetcher).toHaveBeenLastCalledWith(7);
  });

  it("renders honest empty chart state when daily series has zero traffic", () => {
    const emptyAnalytics: BrokerAnalyticsSnapshot = {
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
      series: [
        { date: "2026-12-14", viewsCount: 0, uniqueViewsCount: 0 },
        { date: "2026-12-15", viewsCount: 0, uniqueViewsCount: 0 },
      ],
    };

    render(<BrokerPortfolioChart initialAnalytics={emptyAnalytics} />);
    expect(
      screen.getByText(/No daily listing views recorded in the last 30 days/i)
    ).toBeInTheDocument();
  });

  it("renders reusable KPI, StatusBadge, Distribution, FilterBar, DataTableShell, and ₹25 Offer Summary", () => {
    const onSearch = vi.fn();
    const onFilter = vi.fn();
    const onReset = vi.fn();

    render(
      <div>
        <BusinessMetricCard
          label="Published Live"
          value={8}
          supportingText="12 total · 1 draft"
          icon={<span>I</span>}
          href="/dashboard/broker/properties"
        />
        <BrokerStatusBadge status="CHANGES_REQUESTED" />
        <PortfolioStatusDistribution
          totalListings={10}
          publishedListings={6}
          pendingApprovalListings={2}
          changesRequestedListings={1}
          draftListings={1}
          rejectedListings={0}
        />
        <BrokerOfferSummaryCard
          draftCount={5}
          recentPayments={[
            {
              id: "ord-1",
              propertyCount: 5,
              status: "CAPTURED",
              totalPaise: 12500,
              createdAt: "2026-12-10T10:00:00.000Z",
            },
          ]}
        />
        <BrokerFilterBar
          searchValue="dlf"
          onSearchChange={onSearch}
          filters={[
            { value: "ALL", label: "All", count: 10 },
            { value: "NEW", label: "New", count: 4 },
          ]}
          activeFilter="NEW"
          onFilterChange={onFilter}
          hasActiveFilters={true}
          onReset={onReset}
        />
        <BrokerDataTableShell
          title="CRM Preview"
          isEmpty={true}
          emptyTitle="No matching leads"
          emptyDescription="Adjust filters to view more leads."
        >
          <div />
        </BrokerDataTableShell>
      </div>
    );

    expect(screen.getAllByText("Published Live").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Revision Needed").length).toBeGreaterThan(0);
    expect(screen.getByText("₹25 per New Listing")).toBeInTheDocument();
    expect(screen.getByText("₹125")).toBeInTheDocument();
    expect(screen.getByText("No matching leads")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Reset/i }));
    expect(onReset).toHaveBeenCalledTimes(1);
  });
});

describe("Phase 29 — Rebuilt BrokerOverviewView", () => {
  afterEach(() => {
    cleanup();
  });

  it("renders populated agency overview with verified KPIs, masked lead preview, and recent payments", () => {
    const overview = makeOverview();
    render(
      <BrokerOverviewView
        initialOverview={overview}
        recentPayments={[
          {
            id: "pay-1",
            propertyCount: 5,
            status: "CAPTURED",
            totalPaise: 12500,
            createdAt: "2026-12-12T10:00:00.000Z",
          },
        ]}
      />
    );

    expect(screen.getByText("Apex Realty Partners · Agency Owner")).toBeInTheDocument();
    expect(
      screen.getAllByText("4 BHK Luxury Residence, Golf Course Road").length
    ).toBeGreaterThanOrEqual(2);
    expect(screen.getByText("Ananya Deshmukh")).toBeInTheDocument();
    expect(screen.getByText("Verified buyer · Protected contact")).toBeInTheDocument();
    expect(screen.getByText("₹25 per New Listing")).toBeInTheDocument();
    expect(screen.getByText("₹125")).toBeInTheDocument();
  });

  it("renders independent onboarding state and verification alert when pending review", () => {
    const overview = makeOverview({
      mode: "INDEPENDENT",
      agency: null,
      broker: {
        id: "brk-new",
        fullName: "Neha Verma",
        displayName: "Neha Verma",
        email: "neha@vermaproperties.in",
        city: "Noida",
        reraRegistrationNo: null,
        verificationStatus: "PENDING_REVIEW",
        verificationReason: "Broker license document under admin verification.",
        hasVerifiedBrokerRole: false,
      },
      summary: {
        totalListings: 0,
        publishedListings: 0,
        pendingApprovalListings: 0,
        draftListings: 0,
        rejectedListings: 0,
        changesRequestedListings: 0,
        assignedListings: 0,
        totalViews: 0,
        totalEnquiries: 0,
        totalFavorites: 0,
        unreadNotifications: 0,
        openFollowUps: 0,
        scheduledSiteVisits: 0,
        activePipelineLeads: 0,
      },
      recentProperties: [],
      pendingTasks: [],
      recentLeads: [],
      recentNotifications: [],
      agencyActivity: [],
    });

    render(<BrokerOverviewView initialOverview={overview} />);

    expect(screen.getByText("Independent Broker")).toBeInTheDocument();
    expect(
      screen.getByText(DEFAULT_BROKER_DASHBOARD_CMS_CONFIG.onboardingTitle)
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Broker license document under admin verification/i)
    ).toBeInTheDocument();
    expect(screen.queryByText(/Prompt 13/i)).not.toBeInTheDocument();
  });
});
