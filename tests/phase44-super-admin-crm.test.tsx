import * as React from "react";
import { describe, expect, it, vi, afterEach } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import {
  AdminCrmWorkspace,
  type AdminCrmOverviewPayload,
} from "@/components/admin/admin-crm-workspace";
import {
  EarlyAccessLeadsWorkspace,
  type EarlyAccessDashboardData,
} from "@/components/admin/early-access-leads-workspace";
import { ProspectWorkspace } from "@/components/admin/prospect-workspace";

vi.mock("next/navigation", () => ({
  usePathname: () => "/admin/leads",
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

function buildSampleCrmPayload(overrides?: Partial<AdminCrmOverviewPayload>): AdminCrmOverviewPayload {
  return {
    canRevealSensitiveContacts: true,
    counts: {
      totalEnquiries: 14,
      newEnquiries: 4,
      callbackRequests: 3,
      listingRequests: 2,
    },
    analytics: {
      totalLeads: 14,
      assignedCount: 10,
      unassignedCount: 4,
      contactedCount: 9,
      qualifiedCount: 6,
      closedWonCount: 2,
      closedLostCount: 1,
      eligibleDenominator: 13,
      conversionRatePct: 15.4,
      avgResponseMinutes: 28,
      statusDistribution: {
        NEW: 4,
        CONTACTED: 3,
        QUALIFIED: 3,
        SITE_VISIT_SCHEDULED: 2,
        CLOSED_WON: 2,
      },
      sourceBreakdown: [
        { source: "PROPERTY_DETAIL", total: 9, assigned: 7, qualified: 4, converted: 2 },
        { source: "LISTING_REQUEST", total: 3, assigned: 2, qualified: 1, converted: 0 },
        { source: "CALLBACK_WIDGET", total: 2, assigned: 1, qualified: 1, converted: 0 },
      ],
      followUpCounts: {
        overdue: 1,
        dueToday: 2,
        upcoming: 3,
        completed: 5,
      },
      followUps: [
        {
          id: "fu-1",
          leadId: "lead-1",
          enquiryId: "enq-1",
          buyerName: "Siddharth Malhotra",
          propertyTitle: "4 BHK Sky Residence, Golf Course Road",
          type: "CALL",
          status: "PENDING",
          dueAt: "2026-12-17T10:30:00.000Z",
          note: "Confirm weekend site visit slot",
          assignedToName: "Vikramaditya Rao",
        },
      ],
      brokerDistribution: [
        {
          agentId: "agent-1",
          agentName: "Vikramaditya Rao",
          agencyName: "Rao Prestige Realty",
          assignedCount: 6,
          contactedCount: 5,
          convertedCount: 2,
        },
        {
          agentId: "agent-2",
          agentName: "Priya Nair",
          agencyName: "Nair Commercial Advisory",
          assignedCount: 4,
          contactedCount: 4,
          convertedCount: 0,
        },
      ],
      eligibleAgents: [
        { id: "agent-1", fullName: "Vikramaditya Rao", role: "BROKER", assignedCount: 6 },
        { id: "agent-2", fullName: "Priya Nair", role: "BROKER", assignedCount: 4 },
      ],
      assignmentHistory: [
        {
          id: "asgn-1",
          enquiryId: "enq-1",
          assignedToName: "Vikramaditya Rao",
          assignedByName: "Super Admin",
          note: "Golf Course Road luxury specialist",
          isActive: true,
          createdAt: "2026-12-16T09:15:00.000Z",
        },
      ],
    },
    enquiries: {
      totalCount: 2,
      page: 1,
      pageSize: 25,
      items: [
        {
          id: "enq-1",
          leadId: "lead-1",
          propertyId: "prop-1",
          propertyTitle: "4 BHK Sky Residence, Golf Course Road",
          propertyRef: "P25-GGN-901",
          propertyPrice: 64000000,
          propertyCity: "Gurugram",
          propertyLocality: "Golf Course Road",
          buyerName: "Siddharth Malhotra",
          maskedEmail: "si***@example.com",
          maskedPhone: "+9198****21",
          intent: "BUY_ENQUIRY",
          status: "QUALIFIED",
          leadPriority: "HOT",
          recipientName: "Vikramaditya Rao",
          organizationName: "Rao Prestige Realty",
          assignedAgentId: "agent-1",
          assignedAgentName: "Vikramaditya Rao",
          source: "PROPERTY_DETAIL",
          message: "Interested in 4 BHK tower A floor plan and parking allocation.",
          preferredLocality: "Golf Course Road",
          budgetNote: "₹6 Cr - ₹7 Cr",
          preferredCallbackTime: "5 PM - 7 PM IST",
          preferredContactMethod: "PHONE",
          adminNote: "Pre-approved loan confirmed.",
          nextFollowUpAt: "2026-12-18T11:00:00.000Z",
          respondedAt: "2026-12-16T09:30:00.000Z",
          leadNotes: [
            {
              id: "note-1",
              content: "Buyer requested RERA registration certificate.",
              authorName: "Super Admin",
              createdAt: "2026-12-16T10:00:00.000Z",
            },
          ],
          createdAt: "2026-12-16T09:00:00.000Z",
        },
        {
          id: "enq-2",
          leadId: "lead-2",
          propertyId: "prop-2",
          propertyTitle: "Grade-A Office Floor, Lower Parel",
          propertyRef: "P25-MUM-712",
          propertyPrice: 420000,
          propertyCity: "Mumbai",
          propertyLocality: "Lower Parel",
          buyerName: "Meera Deshmukh",
          maskedEmail: "me***@corp.in",
          maskedPhone: "+9199****88",
          intent: "CALLBACK_REQUEST",
          status: "NEW",
          leadPriority: "WARM",
          recipientName: null,
          organizationName: null,
          assignedAgentId: null,
          assignedAgentName: null,
          source: "CALLBACK_WIDGET",
          message: "Looking for 4,000 sq ft commercial lease.",
          preferredLocality: "Lower Parel",
          budgetNote: "₹4L / month",
          preferredCallbackTime: "11 AM - 1 PM IST",
          preferredContactMethod: "PHONE",
          adminNote: null,
          nextFollowUpAt: null,
          respondedAt: null,
          leadNotes: [],
          createdAt: "2026-12-17T06:30:00.000Z",
        },
      ],
    },
    visits: [
      {
        id: "vis-1",
        propertyTitle: "4 BHK Sky Residence, Golf Course Road",
        propertyRef: "P25-GGN-901",
        scheduledAt: "2026-12-19T11:30:00.000Z",
        requestedWindow: "11:00 AM - 12:30 PM",
        status: "CONFIRMED",
        assignedAgentName: "Vikramaditya Rao",
        createdAt: "2026-12-16T11:00:00.000Z",
      },
    ],
    outbox: [
      {
        id: "ob-1",
        channel: "EMAIL",
        eventType: "ENQUIRY_CREATED",
        entityType: "Enquiry",
        entityId: "enq-1",
        status: "SENT",
        attemptCount: 1,
        providerName: "resend",
        lastError: null,
        createdAt: "2026-12-16T09:01:00.000Z",
        processedAt: "2026-12-16T09:01:02.000Z",
      },
    ],
    ...overrides,
  };
}

describe("Phase 44 — Enterprise Super Admin Central CRM & Lead Operations", () => {
  it("renders 6 honest CRM KPIs, CRM sub-navigation, masked contacts, and zero-denominator safe messaging", () => {
    const payload = buildSampleCrmPayload();
    render(
      <AdminCrmWorkspace
        initialData={payload}
        activeSubnav="leads"
        title="Central CRM & Lead Management"
        description="Centralized lead governance."
      />
    );

    expect(screen.getByRole("navigation", { name: /Central CRM operations navigation/i })).toBeInTheDocument();
    expect(screen.getByTestId("crm-kpi-total")).toHaveTextContent("14");
    expect(screen.getByTestId("crm-kpi-unassigned")).toHaveTextContent("4");
    expect(screen.getByTestId("crm-kpi-followups")).toHaveTextContent("3");
    expect(screen.getByTestId("crm-kpi-converted")).toHaveTextContent("15.4% of 13 eligible");
    expect(screen.getByTestId("crm-kpi-response")).toHaveTextContent("28m");

    // Masked contacts preserved by default
    expect(screen.getByText("+9198****21")).toBeInTheDocument();
    expect(screen.getByText("+9199****88")).toBeInTheDocument();
  });

  it("handles zero-denominator analytics honestly without NaN or Infinity", () => {
    const emptyAnalyticsPayload = buildSampleCrmPayload({
      analytics: {
        totalLeads: 0,
        assignedCount: 0,
        unassignedCount: 0,
        contactedCount: 0,
        qualifiedCount: 0,
        closedWonCount: 0,
        closedLostCount: 0,
        eligibleDenominator: 0,
        conversionRatePct: null,
        avgResponseMinutes: null,
        statusDistribution: {},
        sourceBreakdown: [],
        followUpCounts: { overdue: 0, dueToday: 0, upcoming: 0, completed: 0 },
        followUps: [],
        brokerDistribution: [],
        eligibleAgents: [],
        assignmentHistory: [],
      },
    });

    render(
      <AdminCrmWorkspace
        initialData={emptyAnalyticsPayload}
        title="Central CRM"
        description="Zero denominator test"
      />
    );

    expect(screen.getByTestId("crm-kpi-converted")).toHaveTextContent("No eligible leads yet");
    expect(screen.getByTestId("crm-kpi-response")).toHaveTextContent("No data");
    expect(screen.queryByText(/NaN|Infinity/)).toBeNull();
  });

  it("enforces reassignment reason validation in LeadAssignmentDialog and dispatches POST ASSIGN_LEAD", async () => {
    const payload = buildSampleCrmPayload();
    const fetchMock = vi.fn().mockImplementation((_url: string, init?: RequestInit) => {
      if (init?.method === "POST") {
        return Promise.resolve({
          ok: true,
          json: async () => ({
            enquiryId: "enq-1",
            assignedAgentId: "agent-2",
            assignedAgentName: "Priya Nair",
          }),
        });
      }
      return Promise.resolve({ ok: true, json: async () => payload });
    });
    vi.stubGlobal("fetch", fetchMock);

    render(
      <AdminCrmWorkspace
        initialData={payload}
        title="Central CRM"
        description="Lead reassignment audit"
      />
    );

    // Click Reassign on Siddharth Malhotra (currently assigned to Vikramaditya Rao)
    fireEvent.click(screen.getByRole("button", { name: /^Reassign$/i }));
    expect(await screen.findByTestId("lead-assignment-dialog")).toBeInTheDocument();

    const select = screen.getByLabelText(/Select eligible broker or staff representative/i);
    fireEvent.change(select, { target: { value: "agent-2" } });

    const confirmBtn = screen.getByRole("button", { name: /Confirm Reassignment/i });
    // Must remain disabled until at least 5 characters reason is entered
    expect(confirmBtn).toBeDisabled();

    const textarea = screen.getByPlaceholderText(/Document locality match/i);
    fireEvent.change(textarea, {
      target: { value: "Rebalancing commercial portfolio coverage" },
    });
    expect(confirmBtn).not.toBeDisabled();

    fireEvent.click(confirmBtn);

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/admin/crm",
        expect.objectContaining({
          method: "POST",
          body: JSON.stringify({
            action: "ASSIGN_LEAD",
            enquiryId: "enq-1",
            assignedAgentId: "agent-2",
            note: "Rebalancing commercial portfolio coverage",
          }),
        })
      );
    });
  });

  it("renders Pipeline Board, Follow-ups, and Distribution & Analytics tabs with locked future CRM modules", async () => {
    const payload = buildSampleCrmPayload();
    const fetchMock = vi.fn().mockImplementation((_url: string, init?: RequestInit) => {
      if (init?.method === "POST") {
        return Promise.resolve({
          ok: true,
          json: async () => ({ id: "enq-2", status: "CONTACTED" }),
        });
      }
      return Promise.resolve({ ok: true, json: async () => payload });
    });
    vi.stubGlobal("fetch", fetchMock);

    render(
      <AdminCrmWorkspace
        initialData={payload}
        title="Central CRM"
        description="Multi-tab CRM operations"
      />
    );

    // Switch to Pipeline Board tab and transition stage
    fireEvent.click(screen.getByRole("tab", { name: /Pipeline Board/i }));
    expect(screen.getByTestId("admin-lead-pipeline-board")).toBeInTheDocument();
    const stageSelect = screen.getByLabelText(/Move Meera Deshmukh to pipeline stage/i);
    fireEvent.change(stageSelect, { target: { value: "CONTACTED" } });

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/admin/crm",
        expect.objectContaining({
          method: "POST",
          body: expect.stringContaining('"status":"CONTACTED"'),
        })
      );
    });

    // Switch to Follow-ups tab
    fireEvent.click(screen.getByRole("tab", { name: /Follow-ups/i }));
    expect(screen.getByText(/Confirm weekend site visit slot/i)).toBeInTheDocument();

    // Switch to Distribution & Analytics tab
    fireEvent.click(screen.getByRole("tab", { name: /Distribution & Analytics/i }));
    expect(screen.getByTestId("lead-status-distribution-chart")).toBeInTheDocument();
    expect(screen.getByText(/Broker Lead Distribution Workload/i)).toBeInTheDocument();
    expect(screen.getByText(/Rao Prestige Realty/i)).toBeInTheDocument();
    expect(screen.getByText(/Golf Course Road luxury specialist/i)).toBeInTheDocument();
    expect(screen.getByText(/AI Lead Scoring & Intent Prediction/i)).toBeInTheDocument();
    expect(screen.getByText(/Automated Round-Robin Broker Distribution/i)).toBeInTheDocument();
  });

  it("renders harmonized ₹25 Campaign Registration Leads and preserves consent & status audit", () => {
    const earlyData: EarlyAccessDashboardData = {
      items: [
        {
          _id: "ea-1",
          name: "Rajesh Khanna",
          phone: "+919811223344",
          countryCode: "+91",
          propertiesCount: "10-25",
          profession: "Broker",
          city: "Noida",
          offerPrice: 25,
          consentStatus: true,
          consentAt: "2026-12-16T08:00:00.000Z",
          consentTextVersion: "v1",
          campaignId: "p25-launch-25",
          landingPage: "/early-access",
          utmSource: "meta",
          utmMedium: "cpc",
          utmCampaign: "launch25",
          registeredAt: "2026-12-16T08:00:00.000Z",
          leadStatus: "NEW",
          followUpStatus: "NOT_SCHEDULED",
          followUpAt: null,
          internalNotes: [],
        },
      ],
      total: 1,
      page: 1,
      pageSize: 25,
      campaigns: ["p25-launch-25"],
      leadStatuses: ["NEW", "CONTACTED", "INTERESTED", "CONVERTED"],
      summary: {
        total: 120,
        new: 42,
        contacted: 38,
        interested: 25,
        converted: 15,
        consentReceived: 120,
        impressions: 4500,
        offerClicks: 360,
        formStarts: 180,
        successfulRegistrations: 120,
        clickThroughRate: 8,
        conversionRate: 33.3,
      },
    };

    render(<EarlyAccessLeadsWorkspace initialData={earlyData} canManage={true} />);
    expect(screen.getByRole("navigation", { name: /Central CRM operations navigation/i })).toBeInTheDocument();
    expect(screen.getByText(/₹25 Campaign Funnel Performance/i)).toBeInTheDocument();
    expect(screen.getByText("Rajesh Khanna")).toBeInTheDocument();
    expect(screen.getByText("Received")).toBeInTheDocument();
    expect(screen.getByText("10-25")).toBeInTheDocument();
  });

  it("renders harmonized Potential User Leads directory with CRM sub-navigation", () => {
    render(
      <ProspectWorkspace
        canManage={true}
        initial={{
          items: [
            {
              _id: "pros-1",
              name: "Kavita Sharma",
              email: "kavita@example.com",
              phone: "+919820001122",
              status: "QUALIFIED",
              accountType: "WAITLIST",
              preferredCity: "Pune",
              launchWaitlistConsent: true,
              viewedPropertyIds: ["prop-1", "prop-2"],
              notes: ["Interested in Baner 3 BHK"],
            },
          ],
          total: 1,
          page: 1,
        }}
      />
    );

    expect(screen.getByRole("navigation", { name: /Central CRM operations navigation/i })).toBeInTheDocument();
    expect(screen.getByText("Kavita Sharma")).toBeInTheDocument();
    expect(screen.getByText("Launch waitlist")).toBeInTheDocument();
    expect(screen.getByText("2 properties")).toBeInTheDocument();
  });
});
