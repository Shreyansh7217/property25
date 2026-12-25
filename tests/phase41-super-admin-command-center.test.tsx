import * as React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { AdminExecutiveDashboard } from "@/components/admin/admin-executive-dashboard";
import {
  AdminDataTable,
  AdminFamilyStatusBadge,
  AdminFilterToolbar,
  AdminPageHeader,
} from "@/components/admin/admin-enterprise-primitives";
import { AdminFeatureProvider } from "@/components/admin/admin-feature-context";
import { AdminShell } from "@/components/admin/admin-shell";
import {
  buildGrowthSeriesBuckets,
  parseAdminReportingPeriod,
  type AdminExecutiveOverviewDto,
} from "@/modules/admin/executive-overview-service";

const mockPush = vi.fn();
const mockReplace = vi.fn();
const mockRefresh = vi.fn();

vi.mock("next/navigation", () => ({
  usePathname: () => "/admin",
  useRouter: () => ({
    push: mockPush,
    replace: mockReplace,
    refresh: mockRefresh,
  }),
}));

vi.mock("@/components/notifications/global-notification-bell", () => ({
  GlobalNotificationBell: () => <div data-testid="mock-notification-bell" />,
}));

function createSampleOverview(
  overrides: Partial<AdminExecutiveOverviewDto> = {}
): AdminExecutiveOverviewDto {
  return {
    period: "30d",
    periodLabel: "Last 30 days",
    fetchedAtIso: "2026-12-17T05:10:00.000Z",
    databaseAvailable: true,
    permissions: {
      canModerateProperties: true,
      canViewUsers: true,
      canReviewVerifications: true,
      canViewFinancials: true,
      canViewAuditLogs: true,
      canAccessSupport: true,
      canManageCms: true,
    },
    attentionItems: [
      {
        id: "attn-properties-moderation",
        category: "Moderation",
        title: "5 properties awaiting moderation review",
        count: 5,
        urgency: "high",
        href: "/admin/properties/pending",
        ctaLabel: "Review Queue",
      },
    ],
    users: {
      available: true,
      totalRegistered: 1200,
      activeUsers: 1150,
      emailVerifiedUsers: 1100,
      newInPeriod: 84,
      roleDistribution: [
        { id: "buyers", label: "Buyers & Tenants", count: 700, href: "/admin/users?role=BUYER" },
        { id: "owners", label: "Property Owners", count: 310, href: "/admin/users/owners" },
        { id: "brokers", label: "Brokers & Agencies", count: 220, href: "/admin/users/brokers" },
      ],
      multiRoleNote:
        "Accounts on Property25 can hold multiple active roles (for example Buyer + Property Owner).",
    },
    properties: {
      available: true,
      total: 320,
      active: 250,
      pendingModeration: 4,
      changesRequested: 1,
      drafts: 40,
      rejected: 10,
      pausedOrExpired: 15,
      newInPeriod: 42,
      totalProjects: 16,
      pendingProjects: 1,
      categoryBreakdown: [
        { id: "res-sale", label: "Residential Sale", count: 160, href: "/admin/properties?category=RESIDENTIAL" },
        { id: "commercial", label: "Commercial", count: 60, href: "/admin/properties?category=COMMERCIAL" },
      ],
      moderationQueue: [
        {
          id: "prop-1",
          title: "3 BHK Indiranagar Residence",
          referenceCode: "P25-BLR-1001",
          category: "RESIDENTIAL",
          transactionType: "BUY",
          status: "PENDING_MODERATION",
          price: 18500000,
          city: "Bengaluru",
          locality: "Indiranagar",
          submitterName: "Aarav Mehta",
          thumbnailUrl: null,
          updatedAt: "2026-12-16T10:00:00.000Z",
        },
      ],
    },
    verifications: {
      available: true,
      pendingCount: 2,
      queue: [
        {
          id: "ver-1",
          userId: "u-1",
          fullName: "Skyline Realty Group",
          verificationType: "BROKER",
          status: "PENDING_REVIEW",
          submittedAt: "2026-12-16T08:00:00.000Z",
        },
      ],
    },
    leadsAndEnquiries: {
      available: true,
      totalEnquiries: 410,
      newEnquiries: 12,
      enquiriesInPeriod: 88,
      listingRequests: 15,
      callbackRequests: 24,
      totalLeads: 125,
      assignedLeads: 98,
      unassignedLeads: 27,
      convertedLeads: 19,
      recentEnquiries: [
        {
          id: "enq-1",
          propertyTitle: "3 BHK Indiranagar Residence",
          propertyReferenceCode: "P25-BLR-1001",
          senderLabel: "Rohan Deshmukh",
          enquiryTypeLabel: "Site Visit",
          status: "NEW",
          createdAt: "2026-12-16T11:00:00.000Z",
        },
      ],
    },
    commercial: {
      available: true,
      currency: "INR",
      capturedCount: 40,
      pendingCount: 1,
      failedCount: 1,
      refundedCount: 1,
      grossCapturedPaise: 450000,
      refundedPaise: 9900,
      netCapturedPaise: 440100,
      brokerRevenuePaise: 250000,
      ownerRevenuePaise: 200000,
      recentTransactions: [
        {
          id: "ord-1",
          reference: "order_P25Test001",
          accountType: "BROKER",
          purchaseKind: "INITIAL",
          propertyCount: 4,
          totalPaise: 10000,
          currency: "INR",
          status: "CAPTURED",
          createdAt: "2026-12-16T09:00:00.000Z",
        },
      ],
    },
    earlyAccessOffer: {
      available: true,
      campaignEnabled: true,
      offerPriceInr: 25,
      totalRegistrations: 154,
      periodRegistrations: 42,
      consentedCount: 154,
      newCount: 18,
      contactedCount: 136,
    },
    supportAndContent: {
      available: true,
      openSupportTickets: 3,
      publishedCmsPages: 10,
      draftCmsPages: 1,
      totalCmsPages: 11,
      publishedArticles: 12,
      totalMediaAssets: 190,
    },
    growthSeries: {
      available: true,
      hasObservedActivity: true,
      buckets: [
        { bucketKey: "b0", label: "01 Dec", properties: 5, enquiries: 11, users: 14 },
        { bucketKey: "b1", label: "10 Dec", properties: 9, enquiries: 18, users: 22 },
      ],
    },
    locations: {
      available: true,
      activeCitiesCount: 36,
      topCities: [
        { city: "Bengaluru", totalProperties: 90, activeProperties: 74 },
        { city: "Mumbai", totalProperties: 62, activeProperties: 49 },
      ],
    },
    recentActivity: {
      available: true,
      items: [
        {
          id: "act-1",
          action: "property.publish",
          entityType: "Property",
          actorName: "Aarav Mehta",
          createdAt: "2026-12-16T12:00:00.000Z",
        },
      ],
    },
    ...overrides,
  };
}

beforeEach(() => {
  mockPush.mockReset();
  mockReplace.mockReset();
  mockRefresh.mockReset();
  window.localStorage.clear();
});

afterEach(() => {
  cleanup();
});

describe("Phase 41 — Super Admin Central Command Center", () => {
  it("calculates observed historical growth buckets accurately and avoids fabricated series when empty", () => {
    expect(parseAdminReportingPeriod("7d")).toBe("7d");
    expect(parseAdminReportingPeriod("invalid")).toBe("30d");

    const now = new Date("2026-12-17T06:00:00.000Z");
    const empty = buildGrowthSeriesBuckets("7d", [], [], [], now);
    expect(empty.hasObservedActivity).toBe(false);
    expect(empty.buckets).toHaveLength(7);

    const populated = buildGrowthSeriesBuckets(
      "7d",
      [new Date("2026-12-16T10:00:00.000Z")],
      [new Date("2026-12-15T10:00:00.000Z"), new Date("2026-12-16T12:00:00.000Z")],
      [new Date("2026-12-17T01:00:00.000Z")],
      now
    );
    expect(populated.hasObservedActivity).toBe(true);
    const propSum = populated.buckets.reduce((s, b) => s + b.properties, 0);
    const enqSum = populated.buckets.reduce((s, b) => s + b.enquiries, 0);
    const usrSum = populated.buckets.reduce((s, b) => s + b.users, 0);
    expect(propSum).toBe(1);
    expect(enqSum).toBe(2);
    expect(usrSum).toBe(1);
  });

  it("renders reusable enterprise primitives (AdminPageHeader, AdminDataTable, AdminFilterToolbar, AdminFamilyStatusBadge)", () => {
    const onSort = vi.fn();
    const onClear = vi.fn();
    render(
      <div>
        <AdminPageHeader eyebrow="Command Center" title="Users Directory" description="Manage accounts" />
        <AdminFilterToolbar
          searchValue="blr"
          onSearchChange={vi.fn()}
          activeChips={[{ id: "c1", label: "Role: Broker", onRemove: vi.fn() }]}
          onClearAll={onClear}
          resultCountLabel="2 records"
        />
        <AdminDataTable
          columns={[
            { id: "name", header: "Name", sortable: true, render: (r: { id: string; name: string; status: string }) => r.name },
            {
              id: "status",
              header: "Status",
              render: (r: { id: string; name: string; status: string }) => (
                <AdminFamilyStatusBadge status={r.status} family="user" />
              ),
            },
          ]}
          rows={[
            { id: "1", name: "Aarav Mehta", status: "ACTIVE" },
            { id: "2", name: "Unknown State", status: "CUSTOM_UNKNOWN" },
          ]}
          getRowKey={(r) => r.id}
          sortKey="name"
          sortDirection="asc"
          onSortChange={onSort}
        />
      </div>
    );

    expect(screen.getByRole("heading", { name: "Users Directory" })).toBeInTheDocument();
    expect(screen.getByText("Role: Broker")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Clear all" }));
    expect(onClear).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole("button", { name: /Name/i }));
    expect(onSort).toHaveBeenCalledWith("name");
    expect(screen.getByText("Custom Unknown")).toBeInTheDocument();
  });

  it("renders AdminShell single-row header with RBAC-filtered Quick Actions and upgraded Admin Account Menu", () => {
    render(
      <AdminFeatureProvider
        initialActiveFeatureKeys={["admin_dashboard_auth", "admin_enquiries_and_listing_requests"]}
        adminProfile={{
          fullName: "Aarav Mehta",
          email: "superadmin@property25.test",
          roleLabel: "SUPER ADMIN",
          roles: ["SUPER_ADMIN"],
        }}
      >
        <AdminShell title="Executive Dashboard" eyebrow="Platform Overview">
          <div>Command Body</div>
        </AdminShell>
      </AdminFeatureProvider>
    );

    expect(screen.getByTestId("admin-global-header")).toBeInTheDocument();
    expect(screen.getByText("Marketplace")).toBeInTheDocument();
    expect(screen.getByText("Business Management")).toBeInTheDocument();

    // Quick Actions dropdown lists authorized non-destructive workflows
    fireEvent.click(screen.getByTestId("admin-quick-actions-trigger"));
    const qaMenu = screen.getByTestId("admin-quick-actions-menu");
    expect(qaMenu).toHaveTextContent("Review Pending Properties");
    expect(qaMenu).toHaveTextContent("Open Payment Ledger");

    // Admin Profile Menu includes Profile, Account Settings, Security & Sessions, Sign Out
    fireEvent.click(screen.getByTestId("admin-profile-menu-trigger"));
    const profileMenu = screen.getByTestId("admin-profile-menu");
    expect(profileMenu).toHaveTextContent("My Profile");
    expect(profileMenu).toHaveTextContent("Account Settings");
    expect(profileMenu).toHaveTextContent("Security & Sessions");
    expect(profileMenu).toHaveTextContent("Sign Out");
  });

  it("hides financial and verification Quick Actions from MODERATOR role", () => {
    render(
      <AdminFeatureProvider
        initialActiveFeatureKeys={["admin_dashboard_auth"]}
        adminProfile={{
          fullName: "Meera Nair",
          email: "mod@property25.test",
          roleLabel: "MODERATOR",
          roles: ["MODERATOR"],
        }}
      >
        <AdminShell title="Moderation" eyebrow="Properties">
          <div>Body</div>
        </AdminShell>
      </AdminFeatureProvider>
    );

    fireEvent.click(screen.getByTestId("admin-quick-actions-trigger"));
    const qaMenu = screen.getByTestId("admin-quick-actions-menu");
    expect(qaMenu).toHaveTextContent("Review Pending Properties");
    expect(qaMenu).not.toHaveTextContent("Open Payment Ledger");
    expect(qaMenu).not.toHaveTextContent("Feature Governance");
  });

  it("renders Executive Dashboard with KPIs, chart-to-table toggle, multi-role distribution, queues, commercial ₹25 offer, and degraded-DB safety", () => {
    const overview = createSampleOverview();
    render(<AdminExecutiveDashboard overview={overview} />);

    expect(screen.getByTestId("admin-attention-center")).toHaveTextContent(
      "5 properties awaiting moderation review"
    );
    expect(screen.getByTestId("kpi-registered-users")).toHaveTextContent("1,200");
    expect(screen.getByTestId("kpi-active-listings")).toHaveTextContent("250");
    expect(screen.getByTestId("kpi-verified-revenue")).toHaveTextContent("₹4,401");
    expect(screen.getByTestId("admin-25-offer-panel")).toHaveTextContent("₹25 Early Access Offer");
    expect(screen.getByTestId("admin-recent-transactions-panel")).toHaveTextContent("order_P25Test001");
    expect(screen.getByTestId("admin-moderation-queue-panel")).toHaveTextContent("3 BHK Indiranagar Residence");

    // Toggle Chart <-> WCAG Data Table
    fireEvent.click(screen.getByRole("button", { name: /Data Table/i }));
    expect(screen.getByText("Interval (IST)")).toBeInTheDocument();

    // Toggle Users <-> Inventory distribution tabs
    fireEvent.click(screen.getByRole("tab", { name: "Inventory" }));
    const distPanel = screen.getByTestId("admin-distribution-panel");
    expect(within(distPanel).getByText("Residential Sale")).toBeInTheDocument();
    expect(within(distPanel).getByText("Publication")).toBeInTheDocument();
    expect(within(distPanel).getByText("Moderation")).toBeInTheDocument();

    // Switch Reporting Period -> triggers router.push with clean query
    fireEvent.click(screen.getByTestId("admin-period-7d"));
    expect(mockPush).toHaveBeenCalledWith("/admin?range=7d");

    // Degraded DB state displays dashes instead of fake zeroes
    cleanup();
    const degraded = createSampleOverview({
      databaseAvailable: false,
      users: { ...overview.users, available: false },
      properties: { ...overview.properties, available: false },
      commercial: { ...overview.commercial, available: false },
    });
    render(<AdminExecutiveDashboard overview={degraded} />);
    expect(screen.getByRole("alert")).toHaveTextContent("Database connection unavailable");
    expect(screen.getByTestId("kpi-registered-users")).toHaveTextContent("—");
    expect(screen.getByTestId("kpi-verified-revenue")).toHaveTextContent("—");
  });
});
