import * as React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AdminAgenciesConsole } from "@/components/admin/admin-agencies-console";
import { BrokerDashboardCmsEditor } from "@/components/admin/broker-dashboard-cms-editor";
import { AgencyAssignmentsConsole } from "@/components/broker/agency-assignments-console";
import { AgencyProfileManager } from "@/components/broker/agency-profile-manager";
import { AgencyTeamConsole } from "@/components/broker/agency-team-console";
import { BrokerLeadsConsole } from "@/components/broker/broker-leads-console";
import { BrokerOverviewView } from "@/components/broker/broker-overview-view";
import { SellerPropertiesManager } from "@/components/dashboard/seller-properties-manager";
import type { BrokerDashboardOverview } from "@/types/broker-dashboard";
import { DEFAULT_BROKER_DASHBOARD_CMS_CONFIG } from "@/validations/broker-dashboard";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
  usePathname: () => "/dashboard/broker",
  useSearchParams: () => new URLSearchParams(),
}));

beforeEach(() => {
  vi.restoreAllMocks();
});

const emptyAnalytics: BrokerDashboardOverview["analytics"] = {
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
  series: [],
  topProperties: [],
  byAgentSummary: [],
};

describe("Prompt 12 Broker & Agency UI Tests", () => {
  it("renders BrokerOverviewView in Independent Broker vs Agency Owner mode", () => {
    const indepOverview: BrokerDashboardOverview = {
      mode: "INDEPENDENT",
      broker: {
        id: "user_1",
        fullName: "Vikram Malhotra",
        displayName: "Vikram Malhotra",
        email: "vikram@example.com",
        city: "Mumbai",
        reraRegistrationNo: "MHA-RERA-2026",
        verificationStatus: "VERIFIED",
        verificationReason: null,
        hasVerifiedBrokerRole: true,
      },
      agency: null,
      summary: {
        totalListings: 0,
        publishedListings: 0,
        pendingApprovalListings: 0,
        draftListings: 0,
        changesRequestedListings: 0,
        assignedListings: 0,
        totalViews: 0,
        totalEnquiries: 0,
        totalFavorites: 0,
        unreadNotifications: 0,
      },
      recentProperties: [],
      assignedProperties: [],
      pendingTasks: [],
      recentLeads: [],
      recentNotifications: [],
      analytics: emptyAnalytics,
      agencyActivity: [],
      showBrokerAnalytics: true,
      cmsConfig: DEFAULT_BROKER_DASHBOARD_CMS_CONFIG,
      cmsFaqs: [],
    };

    const { rerender } = render(<BrokerOverviewView initialOverview={indepOverview} />);

    expect(screen.getByText(/Independent Broker/i)).toBeInTheDocument();
    expect(
      screen.getByText(DEFAULT_BROKER_DASHBOARD_CMS_CONFIG.onboardingTitle)
    ).toBeInTheDocument();

    const agencyOverview: BrokerDashboardOverview = {
      ...indepOverview,
      mode: "AGENCY",
      agency: {
        id: "org_a",
        name: "Apex Realty",
        slug: "apex-realty",
        publicIdentifier: "apex-realty",
        legalName: null,
        description: null,
        logoUrl: null,
        websiteUrl: null,
        contactEmail: "desk@apexrealty.in",
        contactPhone: "+919876543210",
        reraRegistrationNo: "RERA-GRG-1",
        gstin: null,
        headquartersCity: "Gurugram",
        address: null,
        establishedYear: 2020,
        status: "VERIFIED",
        verificationReason: null,
        verifiedAt: null,
        version: 1,
        memberCount: 4,
        propertyCount: 6,
        callerMembership: {
          id: "mem_1",
          role: "OWNER",
          roleLabel: "Agency Owner",
          canManageAgencyProfile: true,
          canManageTeam: true,
          canAssignProperties: true,
          canEditAssignedProperties: true,
          isReadOnlyViewer: false,
        },
      },
      summary: {
        totalListings: 6,
        publishedListings: 4,
        pendingApprovalListings: 1,
        draftListings: 1,
        changesRequestedListings: 0,
        assignedListings: 2,
        totalViews: 240,
        totalEnquiries: 3,
        totalFavorites: 8,
        unreadNotifications: 1,
      },
      analytics: {
        ...emptyAnalytics,
        totals: {
          activeListings: 4,
          viewsTotal: 240,
          uniqueViewsTotal: 190,
          periodViews: 20,
          periodUniqueViews: 14,
          enquiryCount: 3,
          favoriteCount: 8,
        },
        series: [
          {
            date: "2026-11-15",
            viewsCount: 20,
            uniqueViewsCount: 14,
          },
        ],
      },
    };

    rerender(<BrokerOverviewView initialOverview={agencyOverview} />);

    expect(screen.getAllByText(/Apex Realty/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Agency Owner/i).length).toBeGreaterThan(0);
  });

  it("renders SellerPropertiesManager with Brokerage scope tabs and assigned agent badges", () => {
    render(
      <SellerPropertiesManager
        role="BROKER"
        hasAgency
        agencyAgents={[{ userId: "u_agent_1", fullName: "Riya Sharma" }]}
        initialData={{
          items: [
            {
              id: "prop_1",
              slug: "dlf-phase-4-apartment",
              referenceCode: "BHM-8899",
              title: "DLF Phase 4 Residence",
              status: "ACTIVE",
              version: 1,
              purposeCode: "BUY",
              categoryName: "Residential",
              propertyTypeName: "Apartment",
              city: "Gurugram",
              locality: "DLF Phase 4",
              price: 35000000,
              priceFrequency: "ONE_TIME",
              coverImageUrl: null,
              mediaCount: 4,
              viewsTotal: 45,
              uniqueViewsTotal: 32,
              enquiryCount: 2,
              favoriteCount: 5,
              hasPendingRevision: false,
              moderationReason: null,
              isVerified: true,
              updatedAt: "2026-11-15T10:00:00Z",
              publishedAt: "2026-11-10T10:00:00Z",
              organizationId: "org_a",
              organizationName: "Apex Realty",
              assignedToUserId: "u_agent_1",
              assignedToName: "Riya Sharma",
              ownerName: "Vikram Malhotra",
            },
          ],
          totalCount: 1,
          statusCounts: { ALL: 1, ACTIVE: 1 },
          page: 1,
          pageSize: 12,
          totalPages: 1,
        }}
      />
    );

    expect(screen.getByText(/All Scope/i)).toBeInTheDocument();
    expect(screen.getByText(/Assigned to Me/i)).toBeInTheDocument();
    expect(screen.getByText(/Agency Inventory/i)).toBeInTheDocument();
    expect(screen.getByText(/Agent: Riya Sharma/i)).toBeInTheDocument();
    expect(screen.getByText(/Agency: Apex Realty/i)).toBeInTheDocument();
  });

  it("renders AgencyProfileManager, AgencyTeamConsole & AgencyAssignmentsConsole", () => {
    render(<AgencyProfileManager initialAgency={null} canCreateAgency />);
    expect(screen.getByText(/Create Your Real Estate Agency/i)).toBeInTheDocument();

    render(
      <AgencyTeamConsole
        initialTeam={{
          agencyId: "org_a",
          agencyName: "Apex Realty",
          agencyStatus: "VERIFIED",
          callerRole: "OWNER",
          members: [
            {
              id: "mem_1",
              userId: "u_1",
              fullName: "Vikram Malhotra",
              email: "vikram@apexrealty.in",
              accountStatus: "ACTIVE",
              role: "OWNER",
              roleLabel: "Agency Owner",
              status: "ACTIVE",
              title: "Principal Owner",
              reraAgentNo: null,
              joinedAt: "2026-11-01T10:00:00Z",
              assignedPropertyCount: 3,
            },
          ],
          invitations: [],
        }}
      />
    );
    expect(screen.getByText(/Invite Agent or Staff Member/i)).toBeInTheDocument();
    expect(screen.getByText("Vikram Malhotra")).toBeInTheDocument();

    render(
      <AgencyAssignmentsConsole
        initialData={{
          agencyId: "org_a",
          agencyName: "Apex Realty",
          canAssign: true,
          properties: [
            {
              id: "prop_1",
              slug: "dlf-flat",
              referenceCode: "BHM-8899",
              title: "DLF Phase 4 Residence",
              status: "ACTIVE",
              price: 35000000,
              city: "Gurugram",
              locality: "DLF Phase 4",
              coverImageUrl: null,
              activeAssignment: null,
            },
          ],
          eligibleAgents: [
            {
              userId: "u_2",
              fullName: "Riya Sharma",
              email: "riya@apexrealty.in",
              role: "AGENT",
              roleLabel: "Agent",
            },
          ],
          history: [],
        }}
      />
    );
    expect(screen.getByText(/Unassigned Only/i)).toBeInTheDocument();
    expect(screen.getByText(/DLF Phase 4 Residence/i)).toBeInTheDocument();
  });

  it("renders BrokerLeadsConsole honest empty state & AdminAgenciesConsole filters", () => {
    render(
      <BrokerLeadsConsole
        initialData={{
          items: [],
          totalCount: 0,
          page: 1,
          pageSize: 20,
          totalPages: 0,
          canAssignLeads: true,
        }}
        eligibleAgents={[]}
        crmHeading={DEFAULT_BROKER_DASHBOARD_CMS_CONFIG.crmHeading}
        crmIntro={DEFAULT_BROKER_DASHBOARD_CMS_CONFIG.crmIntro}
        crmEmptyTitle={DEFAULT_BROKER_DASHBOARD_CMS_CONFIG.crmEmptyTitle}
        crmEmptyDescription={DEFAULT_BROKER_DASHBOARD_CMS_CONFIG.crmEmptyDescription}
      />
    );

    expect(
      screen.getByText(DEFAULT_BROKER_DASHBOARD_CMS_CONFIG.crmEmptyTitle)
    ).toBeInTheDocument();

    render(
      <AdminAgenciesConsole
        initialData={{
          items: [
            {
              id: "org_a",
              name: "Apex Realty Consultants",
              slug: "apex-realty",
              status: "PENDING_VERIFICATION",
              headquartersCity: "Gurugram",
              reraRegistrationNo: "RERA-GRG-1",
              contactEmail: "desk@apexrealty.in",
              contactPhone: "+919876543210",
              memberCount: 2,
              propertyCount: 3,
              enquiryCount: 1,
              ownerName: "Vikram Malhotra",
              verifiedAt: null,
              createdAt: "2026-11-10T10:00:00Z",
            },
          ],
          totalCount: 1,
          page: 1,
          pageSize: 25,
          totalPages: 1,
        }}
      />
    );

    expect(screen.getByText("Apex Realty Consultants")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Inspect & Moderate/i })).toHaveAttribute(
      "href",
      "/admin/agencies/org_a"
    );
  });

  it("renders BrokerDashboardCmsEditor and loads existing draft", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockImplementation(async (url: string) => {
        if (String(url).includes("/api/admin/cms/pages?page=1")) {
          return {
            ok: true,
            json: async () => ({ items: [{ id: "cms_broker_1", slug: "broker-dashboard" }] }),
          };
        }
        if (String(url).includes("/revisions")) {
          return { ok: true, json: async () => ({ items: [] }) };
        }
        return {
          ok: true,
          json: async () => ({
            id: "cms_broker_1",
            slug: "broker-dashboard",
            title: "Broker & Agency Dashboard Configuration",
            summary: "Editorial config",
            status: "PUBLISHED",
            draftVersion: 2,
            publishedVersion: 2,
            sections: [
              {
                key: "broker-dashboard-config",
                type: "BROKER_DASHBOARD_CONFIG",
                heading: "Broker Dashboard Configuration",
                sortOrder: 0,
                isEnabled: true,
                assetId: null,
                payload: DEFAULT_BROKER_DASHBOARD_CMS_CONFIG,
              },
            ],
          }),
        };
      })
    );

    render(<BrokerDashboardCmsEditor />);
    expect(
      await screen.findByDisplayValue(DEFAULT_BROKER_DASHBOARD_CMS_CONFIG.welcomeHeading)
    ).toBeInTheDocument();
    const saveDraftBtn = screen.getByRole("button", { name: /Save Draft/i });
    expect(saveDraftBtn).toBeInTheDocument();
    fireEvent.click(saveDraftBtn);
    await screen.findByRole("status");
  });
});
