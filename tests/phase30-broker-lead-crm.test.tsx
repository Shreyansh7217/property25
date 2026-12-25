import * as React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import {
  AuthorizedContactActions,
  BrokerLeadDetailDrawer,
  LockedContactState,
  type BrokerLeadDetailDto,
} from "@/components/broker/broker-crm-primitives";
import {
  BrokerLeadsConsole,
  type BrokerCrmLeadsPayload,
} from "@/components/broker/broker-leads-console";
import { BrokerLeadDetailWorkspace } from "@/components/broker/broker-lead-detail-workspace";
import { DEFAULT_CRM_PORTALS_CMS_CONFIG } from "@/validations/crm";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
  usePathname: () => "/dashboard/broker/leads",
}));

function makeCrmPayload(
  overrides: Partial<BrokerCrmLeadsPayload> = {}
): BrokerCrmLeadsPayload {
  return {
    items: [
      {
        id: "lead_1",
        enquiryId: "enq_1",
        contactName: "Ananya Deshmukh",
        contactEmail: "ananya@example.com",
        contactPhone: "+919811223344",
        intent: "SITE_VISIT_REQUEST",
        preferredContactMethod: "PHONE",
        preferredCallbackTime: "Evening IST",
        messagePreview: "Interested in 4 BHK golf-facing residence with private viewing.",
        status: "NEW",
        priority: "HOT",
        source: "PROPERTY_DETAIL",
        version: 1,
        nextFollowUpAt: "2026-12-17T06:00:00.000Z",
        lastActivityAt: "2026-12-16T08:10:00.000Z",
        createdAt: "2026-12-16T08:10:00.000Z",
        assignedAgent: { id: "ag_1", fullName: "Meera Kapoor" },
        property: {
          id: "prop_1",
          slug: "dlf-camellias-4bhk",
          referenceCode: "P25-GGM-1042",
          title: "4 BHK Golf-Facing Residence, DLF Phase 5",
          price: 54000000,
          priceFrequency: "TOTAL",
          city: "Gurugram",
          locality: "Golf Course Road",
        },
        nextVisit: {
          id: "visit_1",
          status: "CONFIRMED",
          scheduledAt: "2026-12-19T05:30:00.000Z",
        },
        counts: { notes: 2, followUps: 1, siteVisits: 1 },
      },
      {
        id: "lead_2",
        enquiryId: "enq_2",
        contactName: "Karanveer Singh",
        contactEmail: "karan@example.com",
        contactPhone: "+919822334455",
        intent: "RENT_ENQUIRY",
        preferredContactMethod: "WHATSAPP",
        preferredCallbackTime: "Afternoon IST",
        messagePreview: "Looking for corporate lease starting January.",
        status: "CONTACTED",
        priority: "WARM",
        source: "SEARCH_LISTING",
        version: 2,
        nextFollowUpAt: null,
        lastActivityAt: "2026-12-15T12:00:00.000Z",
        createdAt: "2026-12-15T11:30:00.000Z",
        assignedAgent: null,
        property: {
          id: "prop_2",
          slug: "lower-parel-lease-suite",
          referenceCode: "P25-MUM-3119",
          title: "3 BHK High-Floor Lease Suite, Lower Parel",
          price: 260000,
          priceFrequency: "MONTHLY",
          city: "Mumbai",
          locality: "Lower Parel",
        },
        nextVisit: null,
        counts: { notes: 0, followUps: 0, siteVisits: 0 },
      },
    ],
    totalCount: 2,
    page: 1,
    pageSize: 20,
    totalPages: 1,
    statusCounts: { NEW: 1, CONTACTED: 1 },
    dueSummary: { overdue: 1, dueToday: 1, unassigned: 1 },
    canManageAgency: true,
    isViewerStaff: false,
    agencyName: "Apex Realty Partners",
    ...overrides,
  };
}

function makeLeadDetail(
  overrides: Partial<BrokerLeadDetailDto> = {}
): BrokerLeadDetailDto {
  return {
    id: "lead_1",
    enquiryId: "enq_1",
    status: "NEW",
    allowedTransitions: ["CONTACTED", "QUALIFIED", "CLOSED_LOST", "SPAM"],
    priority: "HOT",
    source: "PROPERTY_DETAIL",
    version: 1,
    qualificationNote: "Prefers high floor away from main highway.",
    budgetNote: "₹5.0 Cr – ₹5.8 Cr",
    preferredLocality: "DLF Phase 5, Golf Course Road",
    timelineNote: "Within 60 days",
    financingStatus: "Self-funded",
    nextFollowUpAt: "2026-12-17T06:00:00.000Z",
    lastActivityAt: "2026-12-16T08:10:00.000Z",
    closedAt: null,
    closeReason: null,
    createdAt: "2026-12-16T08:10:00.000Z",
    canEdit: true,
    canAssign: true,
    contact: {
      fullName: "Ananya Deshmukh",
      email: "ananya@example.com",
      phone: "+919811223344",
      preferredContactMethod: "PHONE",
      preferredCallbackTime: "Evening IST",
      message: "Interested in scheduling a weekend site visit.",
      intent: "SITE_VISIT_REQUEST",
      whatsappOptIn: true,
      consentAccepted: true,
      consentVersion: "v1.0",
    },
    property: {
      id: "prop_1",
      slug: "dlf-camellias-4bhk",
      referenceCode: "P25-GGM-1042",
      title: "4 BHK Golf-Facing Residence, DLF Phase 5",
      price: 54000000,
      priceFrequency: "TOTAL",
      status: "ACTIVE",
      city: "Gurugram",
      locality: "Golf Course Road",
      coverImageUrl: null,
    },
    organization: { id: "org_1", name: "Apex Realty Partners", status: "VERIFIED" },
    assignedAgent: { id: "ag_1", fullName: "Meera Kapoor", email: "meera@apexrealty.in" },
    eligibleAgents: [
      { userId: "ag_1", fullName: "Meera Kapoor", role: "AGENT" },
      { userId: "ag_2", fullName: "Vikram Sethi", role: "MANAGER" },
    ],
    activities: [
      {
        id: "act_1",
        activityType: "ENQUIRY_CREATED",
        summary: "Buyer enquiry captured from Property Page.",
        actorName: "System",
        createdAt: "2026-12-16T08:10:00.000Z",
      },
    ],
    notes: [
      {
        id: "note_1",
        content: "Family confirmed Saturday 4 PM viewing preference.",
        authorId: "ag_1",
        authorName: "Meera Kapoor",
        canEdit: true,
        editedAt: null,
        createdAt: "2026-12-16T09:00:00.000Z",
      },
    ],
    followUps: [],
    siteVisits: [],
    assignmentHistory: [],
    ...overrides,
  };
}

describe("Phase 30 — Protected vs Authorized Contact Primitives", () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("renders LockedContactState when phone and email are redacted for staff roles", () => {
    render(
      <AuthorizedContactActions
        phone={null}
        email={null}
        preferredContactMethod="PHONE"
        whatsappOptIn={false}
        consentAccepted={true}
        consentVersion="v1.0"
      />
    );

    expect(screen.getByText("Contact details are protected")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Copy phone/i })).not.toBeInTheDocument();
  });

  it("renders authorized contact actions with copy feedback and respects WhatsApp opt-in consent", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText },
      configurable: true,
    });

    const { rerender } = render(
      <AuthorizedContactActions
        phone="+919811223344"
        email="ananya@example.com"
        preferredContactMethod="PHONE"
        preferredCallbackTime="Evening IST"
        whatsappOptIn={false}
        consentAccepted={true}
        consentVersion="v1.0"
      />
    );

    expect(screen.getByText("+919811223344")).toBeInTheDocument();
    expect(screen.queryByText("Open WhatsApp")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Copy phone number/i }));
    await waitFor(() => {
      expect(writeText).toHaveBeenCalledWith("+919811223344");
      expect(screen.getByText(/Phone number copied to clipboard/i)).toBeInTheDocument();
    });

    rerender(
      <AuthorizedContactActions
        phone="+919811223344"
        email="ananya@example.com"
        preferredContactMethod="PHONE"
        whatsappOptIn={true}
        consentAccepted={true}
        consentVersion="v1.0"
      />
    );
    expect(screen.getByText("Open WhatsApp")).toBeInTheDocument();
  });

  it("renders standalone LockedContactState copy clearly", () => {
    render(<LockedContactState />);
    expect(screen.getByText(/Contact details are protected/i)).toBeInTheDocument();
  });
});

describe("Phase 30 — BrokerLeadsConsole Data Table, Filters, Columns, Bulk Assign & Drawer", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("renders Attio-grade CRM table with Indian prices, stage tabs, active filter chips, and column customization", async () => {
    const fetchList = vi.fn().mockResolvedValue(
      makeCrmPayload({
        items: [makeCrmPayload().items[0]!],
        totalCount: 1,
      })
    );

    render(
      <BrokerLeadsConsole
        crmInitialData={makeCrmPayload()}
        eligibleAgents={[
          { userId: "ag_1", fullName: "Meera Kapoor", roleLabel: "Agent" },
          { userId: "ag_2", fullName: "Vikram Sethi", roleLabel: "Manager" },
        ]}
        crmHeading="Lead Management"
        crmIntro="Manage property enquiries."
        crmEmptyTitle="No CRM Leads"
        crmEmptyDescription="Enquiries appear here."
        crmPortalsCms={DEFAULT_CRM_PORTALS_CMS_CONFIG}
        onFetchLeadList={fetchList}
      />
    );

    expect(screen.getAllByText("Ananya Deshmukh").length).toBeGreaterThan(0);
    expect(screen.getAllByText("₹5.4 Cr").length).toBeGreaterThan(0);
    expect(screen.getAllByText("₹2.6 Lakh / mo").length).toBeGreaterThan(0);
    expect(screen.getByText("Sorted by Latest Activity")).toBeInTheDocument();

    // Filter by HOT priority and verify active chip + server call
    fireEvent.change(screen.getByLabelText("Filter by priority"), {
      target: { value: "HOT" },
    });
    await waitFor(() => {
      expect(fetchList).toHaveBeenCalled();
      expect(screen.getByText("Priority: HOT")).toBeInTheDocument();
    });

    // Clear active chip
    fireEvent.click(screen.getByRole("button", { name: /Remove filter Priority: HOT/i }));
    await waitFor(() => {
      expect(screen.queryByText("Priority: HOT")).not.toBeInTheDocument();
    });

    // Column visibility toggle persists to localStorage
    fireEvent.click(screen.getByRole("button", { name: /Columns/i }));
    const sourceToggle = await screen.findByLabelText("Lead Source");
    fireEvent.click(sourceToggle);
    expect(window.localStorage.getItem("p25.broker.crmColumns")).toContain('"source":false');
  });

  it("supports current-page bulk selection and submits POST /api/broker/leads/bulk-assign", async () => {
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ updatedCount: 2 }), { status: 200 })
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify(makeCrmPayload()), { status: 200 })
      );

    render(
      <BrokerLeadsConsole
        crmInitialData={makeCrmPayload()}
        eligibleAgents={[{ userId: "ag_2", fullName: "Vikram Sethi", roleLabel: "Manager" }]}
        crmHeading="Lead Management"
        crmIntro="Manage enquiries."
        crmEmptyTitle="No Leads"
        crmEmptyDescription="Empty."
      />
    );

    fireEvent.click(screen.getByLabelText("Select all leads on this page"));
    expect(screen.getByText("2 leads selected on this page")).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Bulk assign target agent"), {
      target: { value: "ag_2" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Apply Bulk Assign/i }));

    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledWith(
        "/api/broker/leads/bulk-assign",
        expect.objectContaining({ method: "POST" })
      );
      expect(screen.getByText(/Assigned 2 leads to Vikram Sethi/i)).toBeInTheDocument();
    });
  });

  it("opens Lead Detail Drawer on inspect, displays requirements & notes, and enforces close reason", async () => {
    const detailLoader = vi.fn().mockResolvedValue(makeLeadDetail());

    render(
      <BrokerLeadsConsole
        crmInitialData={makeCrmPayload()}
        eligibleAgents={[]}
        crmHeading="Lead Management"
        crmIntro="Manage enquiries."
        crmEmptyTitle="No Leads"
        crmEmptyDescription="Empty."
        onFetchLeadDetail={detailLoader}
      />
    );

    fireEvent.click(screen.getByRole("button", { name: /Quick view Ananya Deshmukh/i }));

    await waitFor(() => {
      expect(detailLoader).toHaveBeenCalledWith("lead_1", expect.any(AbortSignal));
      expect(screen.getByText("₹5.0 Cr – ₹5.8 Cr")).toBeInTheDocument();
      expect(screen.getByText("Self-funded")).toBeInTheDocument();
    });

    // Enforce close reason when selecting CLOSED_LOST
    fireEvent.change(screen.getByLabelText("Move Pipeline Stage"), {
      target: { value: "CLOSED_LOST" },
    });
    const updateBtn = screen.getByRole("button", { name: /Update Stage/i });
    expect(updateBtn).toBeDisabled();
    fireEvent.change(screen.getByPlaceholderText(/Reason required to close/i), {
      target: { value: "Client selected another project" },
    });
    expect(updateBtn).not.toBeDisabled();

    // Switch drawer to Notes tab
    fireEvent.click(screen.getByRole("tab", { name: /Notes \(1\)/i }));
    expect(
      screen.getByText(/Family confirmed Saturday 4 PM viewing preference/i)
    ).toBeInTheDocument();
  });

  it("shows honest ₹25 listing pack entry in zero-leads empty state and recovers from API error", async () => {
    const failingList = vi
      .fn()
      .mockRejectedValueOnce(new Error("CRM endpoint temporarily unreachable"))
      .mockResolvedValueOnce(makeCrmPayload({ items: [], totalCount: 0, statusCounts: {} }));

    render(
      <BrokerLeadsConsole
        crmInitialData={makeCrmPayload({ items: [], totalCount: 0, statusCounts: {} })}
        eligibleAgents={[]}
        crmHeading="Lead Management"
        crmIntro="Manage enquiries."
        crmEmptyTitle="No CRM Leads Yet"
        crmEmptyDescription="Buyer enquiries appear automatically."
        onFetchLeadList={failingList}
      />
    );

    expect(screen.getByText("₹25 Listing Pack Checkout")).toBeInTheDocument();

    // Trigger filter error -> error banner with Retry
    fireEvent.change(screen.getByLabelText("Filter by priority"), {
      target: { value: "HOT" },
    });
    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent("CRM endpoint temporarily unreachable");
    });

    fireEvent.click(screen.getByRole("button", { name: /Retry/i }));
    await waitFor(() => {
      expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    });
  });

  it("renders upgraded BrokerLeadDetailWorkspace with protected staff state safely", () => {
    render(
      <BrokerLeadDetailWorkspace
        initialDetail={makeLeadDetail({
          canEdit: false,
          canAssign: false,
          contact: {
            ...makeLeadDetail().contact,
            phone: null,
            email: null,
          },
        })}
      />
    );

    expect(screen.getByText("Contact details are protected")).toBeInTheDocument();
    expect(screen.getByText("Customer Requirement Profile")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Apply Stage Transition/i })).not.toBeInTheDocument();
  });

  it("handles standalone BrokerLeadDetailDrawer error retry cleanly", async () => {
    const failingLoader = vi
      .fn()
      .mockRejectedValueOnce(new Error("Forbidden lead record"))
      .mockResolvedValueOnce(makeLeadDetail());

    render(
      <BrokerLeadDetailDrawer
        leadId="lead_1"
        open={true}
        onOpenChange={() => {}}
        onLoadDetail={failingLoader}
      />
    );

    await waitFor(() => {
      expect(screen.getByText("Forbidden lead record")).toBeInTheDocument();
    });
    fireEvent.click(screen.getByRole("button", { name: /Retry/i }));
    await waitFor(() => {
      expect(screen.getByText("Ananya Deshmukh")).toBeInTheDocument();
    });
  });
});
