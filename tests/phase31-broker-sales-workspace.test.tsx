import * as React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import {
  CustomerActivityTimeline,
  CustomerNotesSection,
  ProposeSiteVisitForm,
  SiteVisitCard,
} from "@/components/broker/broker-activity-and-visits";
import {
  BrokerLeadsConsole,
  type BrokerCrmLeadsPayload,
  type BrokerFollowUpsPayload,
} from "@/components/broker/broker-leads-console";
import { BrokerSalesCalendar } from "@/components/broker/broker-sales-calendar";
import { SharedWhatsappInboxClient } from "@/components/whatsapp-ai/shared-inbox-client";
import {
  addDaysToDateKey,
  buildIstIsoTimestamp,
  buildIstMonthGrid,
  buildIstWeekDays,
  classifyFollowUpTemporalState,
  getIstDateKey,
  getIstQuickFollowUpPresets,
  parseIstDatetimeLocalToIso,
} from "@/lib/crm/ist-calendar";
import { DEFAULT_CRM_PORTALS_CMS_CONFIG } from "@/validations/crm";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
  usePathname: () => "/dashboard/broker/leads",
}));

function makeSalesPayload(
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
        contactName: "Raghav Malhotra",
        contactEmail: "raghav@example.com",
        contactPhone: "+919833445566",
        intent: "BUY_ENQUIRY",
        preferredContactMethod: "WHATSAPP",
        preferredCallbackTime: "Morning IST",
        messagePreview: "Ready to negotiate closing schedule for Sector 150 penthouse.",
        status: "NEGOTIATION",
        priority: "WARM",
        source: "PROJECT_DETAIL",
        version: 3,
        nextFollowUpAt: "2026-12-15T05:00:00.000Z",
        lastActivityAt: "2026-12-16T04:00:00.000Z",
        createdAt: "2026-12-10T06:00:00.000Z",
        assignedAgent: { id: "ag_2", fullName: "Vikram Sethi" },
        property: {
          id: "prop_2",
          slug: "sector-150-penthouse",
          referenceCode: "P25-NOI-2088",
          title: "4 BHK Sky Penthouse, Sector 150",
          price: 38500000,
          priceFrequency: "TOTAL",
          city: "Noida",
          locality: "Sector 150",
        },
        nextVisit: null,
        counts: { notes: 3, followUps: 2, siteVisits: 1 },
      },
    ],
    totalCount: 2,
    page: 1,
    pageSize: 20,
    totalPages: 1,
    statusCounts: { NEW: 1, NEGOTIATION: 1, CLOSED_LOST: 2 },
    dueSummary: { overdue: 1, dueToday: 1, unassigned: 0 },
    canManageAgency: true,
    isViewerStaff: false,
    agencyName: "Apex Realty Partners",
    ...overrides,
  };
}

function makeFollowUpsPayload(): BrokerFollowUpsPayload {
  return {
    overdue: [
      {
        id: "fu_overdue_1",
        leadId: "lead_2",
        contactName: "Raghav Malhotra",
        propertyTitle: "4 BHK Sky Penthouse, Sector 150",
        propertyRef: "P25-NOI-2088",
        assignedToName: "Vikram Sethi",
        dueAt: "2026-12-15T05:00:00.000Z",
        timezone: "Asia/Kolkata",
        status: "PENDING",
        note: "Share revised payment milestone chart",
        outcome: null,
        completedAt: null,
      },
    ],
    today: [
      {
        id: "fu_today_1",
        leadId: "lead_1",
        contactName: "Ananya Deshmukh",
        propertyTitle: "4 BHK Golf-Facing Residence, DLF Phase 5",
        propertyRef: "P25-GGM-1042",
        assignedToName: "Meera Kapoor",
        dueAt: "2026-12-16T15:30:00.000Z",
        timezone: "Asia/Kolkata",
        status: "PENDING",
        note: "Confirm Saturday site visit chauffeur gate pass",
        outcome: null,
        completedAt: null,
      },
    ],
    upcoming: [
      {
        id: "fu_up_1",
        leadId: "lead_1",
        contactName: "Ananya Deshmukh",
        propertyTitle: "4 BHK Golf-Facing Residence, DLF Phase 5",
        propertyRef: "P25-GGM-1042",
        assignedToName: "Meera Kapoor",
        dueAt: "2026-12-20T05:30:00.000Z",
        timezone: "Asia/Kolkata",
        status: "PENDING",
        note: "Post-visit commercial feedback review",
        outcome: null,
        completedAt: null,
      },
    ],
    completed: [
      {
        id: "fu_done_1",
        leadId: "lead_2",
        contactName: "Raghav Malhotra",
        propertyTitle: "4 BHK Sky Penthouse, Sector 150",
        propertyRef: "P25-NOI-2088",
        assignedToName: "Vikram Sethi",
        dueAt: "2026-12-14T06:30:00.000Z",
        timezone: "Asia/Kolkata",
        status: "COMPLETED",
        note: "Introductory budget verification call",
        outcome: "Budget confirmed at ₹3.8 Cr",
        completedAt: "2026-12-14T06:45:00.000Z",
      },
    ],
  };
}

describe("Phase 31 — IST Date, Timezone & Calendar Accuracy Engine", () => {
  it("handles UTC-to-IST midnight rollovers, year boundaries, and leap-year validation accurately", () => {
    // 2026-12-31T19:00:00.000Z is 2027-01-01 00:30 IST
    expect(getIstDateKey("2026-12-31T19:00:00.000Z")).toBe("2027-01-01");

    // Explicit IST input converts back to exact UTC ISO (-05:30)
    expect(buildIstIsoTimestamp("2026-12-17", "10:00")).toBe("2026-12-17T04:30:00.000Z");
    expect(parseIstDatetimeLocalToIso("2026-12-17T10:00")).toBe("2026-12-17T04:30:00.000Z");

    // Leap year validation: 2028-02-29 valid, 2026-02-29 rejected
    expect(buildIstIsoTimestamp("2028-02-29", "11:00")).toBe("2028-02-29T05:30:00.000Z");
    expect(buildIstIsoTimestamp("2026-02-29", "11:00")).toBeNull();
    expect(addDaysToDateKey("2028-02-28", 1)).toBe("2028-02-29");
    expect(addDaysToDateKey("2026-12-31", 1)).toBe("2027-01-01");
  });

  it("never classifies COMPLETED or CANCELLED follow-ups as OVERDUE and builds 42-cell month & 7-day week grids", () => {
    const ref = new Date("2026-12-16T06:00:00.000Z"); // 11:30 AM IST
    expect(classifyFollowUpTemporalState("2026-12-15T05:00:00.000Z", "COMPLETED", ref)).toBe(
      "COMPLETED"
    );
    expect(classifyFollowUpTemporalState("2026-12-15T05:00:00.000Z", "CANCELLED", ref)).toBe(
      "CANCELLED"
    );
    expect(classifyFollowUpTemporalState("2026-12-15T05:00:00.000Z", "PENDING", ref)).toBe(
      "OVERDUE"
    );
    expect(classifyFollowUpTemporalState("2026-12-16T12:00:00.000Z", "PENDING", ref)).toBe("TODAY");
    expect(classifyFollowUpTemporalState("2026-12-17T04:30:00.000Z", "PENDING", ref)).toBe(
      "UPCOMING"
    );

    const grid = buildIstMonthGrid(2026, 12, ref);
    expect(grid).toHaveLength(42);
    expect(grid.some((c) => c.dateKey === "2026-12-16" && c.isToday)).toBe(true);

    const week = buildIstWeekDays("2026-12-16", ref);
    expect(week).toHaveLength(7);
    expect(week[0]?.dateKey).toBe("2026-12-14"); // Monday
    expect(week[6]?.dateKey).toBe("2026-12-20"); // Sunday

    const presets = getIstQuickFollowUpPresets(ref);
    expect(presets.length).toBeGreaterThanOrEqual(3);
  });
});

describe("Phase 31 — Interactive Kanban Board, Drag-and-Drop, Rollback & Close Reason", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("supports drag-and-drop stage move with persistence, blocks invalid transitions, and rolls back on failure", async () => {
    const moveMock = vi
      .fn()
      .mockResolvedValueOnce({ status: "CONTACTED", version: 2 })
      .mockRejectedValueOnce(new Error("Lead was modified in another session."));

    render(
      <BrokerLeadsConsole
        crmInitialData={makeSalesPayload()}
        initialFollowUps={makeFollowUpsPayload()}
        eligibleAgents={[{ userId: "ag_1", fullName: "Meera Kapoor", roleLabel: "Agent" }]}
        crmHeading="Sales Pipeline"
        crmIntro="Track leads."
        crmEmptyTitle="No Leads"
        crmEmptyDescription="Empty."
        crmPortalsCms={DEFAULT_CRM_PORTALS_CMS_CONFIG}
        initialViewMode="kanban"
        onMoveLeadStage={moveMock}
      />
    );

    expect(screen.getByTestId("broker-kanban-board")).toBeInTheDocument();
    expect(screen.getByText("SITE VISIT SCHEDULED")).toBeInTheDocument();

    // 1. Invalid drag-and-drop: NEW -> CLOSED_WON must be rejected without API call
    const card = document.querySelector('[data-lead-card-id="lead_1"]')!;
    const wonCol = document.querySelector('[data-kanban-column="CLOSED_WON"]')!;
    const dataTransfer = {
      data: {} as Record<string, string>,
      effectAllowed: "move",
      dropEffect: "move",
      setData(k: string, v: string) {
        this.data[k] = v;
      },
      getData(k: string) {
        return this.data[k] ?? "";
      },
    };

    fireEvent.dragStart(card, { dataTransfer });
    fireEvent.dragOver(wonCol, { dataTransfer });
    fireEvent.drop(wonCol, { dataTransfer });

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent(/Cannot move "Ananya Deshmukh" directly/i);
    });
    expect(moveMock).not.toHaveBeenCalled();

    // 2. Valid drag-and-drop: NEW -> CONTACTED persists
    const contactedCol = document.querySelector('[data-kanban-column="CONTACTED"]')!;
    fireEvent.dragStart(card, { dataTransfer });
    fireEvent.dragOver(contactedCol, { dataTransfer });
    fireEvent.drop(contactedCol, { dataTransfer });

    await waitFor(() => {
      expect(moveMock).toHaveBeenCalledWith(
        expect.objectContaining({ id: "lead_1" }),
        "CONTACTED",
        null
      );
      expect(screen.getByText(/Moved Ananya Deshmukh to Contacted/i)).toBeInTheDocument();
    });

    // 3. Failed stage move (409 conflict) rolls back cleanly to last confirmed stage
    const updatedCard = document.querySelector('[data-lead-card-id="lead_1"]')!;
    expect(updatedCard.getAttribute("data-lead-stage")).toBe("CONTACTED");
    const qualifiedCol = document.querySelector('[data-kanban-column="QUALIFIED"]')!;
    fireEvent.dragStart(updatedCard, { dataTransfer });
    fireEvent.dragOver(qualifiedCol, { dataTransfer });
    fireEvent.drop(qualifiedCol, { dataTransfer });

    await waitFor(() => {
      expect(screen.getByText(/Lead was modified in another session/i)).toBeInTheDocument();
      const restoredCard = document.querySelector('[data-lead-card-id="lead_1"]')!;
      expect(restoredCard.getAttribute("data-lead-stage")).toBe("CONTACTED");
    });
  });

  it("enforces mandatory close reason modal when dropping a lead onto CLOSED_LOST", async () => {
    const moveMock = vi.fn().mockResolvedValue({ status: "CLOSED_LOST", version: 2 });

    render(
      <BrokerLeadsConsole
        crmInitialData={makeSalesPayload()}
        initialFollowUps={makeFollowUpsPayload()}
        eligibleAgents={[]}
        crmHeading="Sales Pipeline"
        crmIntro="Track leads."
        crmEmptyTitle="No Leads"
        crmEmptyDescription="Empty."
        initialViewMode="kanban"
        onMoveLeadStage={moveMock}
      />
    );

    // Reveal Closed / Lost columns
    fireEvent.click(screen.getByRole("button", { name: /Show Closed \/ Lost/i }));
    const closedLostCol = document.querySelector('[data-kanban-column="CLOSED_LOST"]')!;
    const card = document.querySelector('[data-lead-card-id="lead_1"]')!;
    const dataTransfer = {
      setData: vi.fn(),
      getData: () => "lead_1",
      effectAllowed: "move",
      dropEffect: "move",
    };

    fireEvent.dragStart(card, { dataTransfer });
    fireEvent.drop(closedLostCol, { dataTransfer });

    // Reason modal appears with confirm disabled until >= 3 chars
    expect(await screen.findByText(/Confirm Stage Change: Closed Lost/i)).toBeInTheDocument();
    const confirmBtn = screen.getByRole("button", { name: /Confirm Move/i });
    expect(confirmBtn).toBeDisabled();

    fireEvent.change(screen.getByLabelText(/Reason \(minimum 3 characters\)/i), {
      target: { value: "Client bought in Sector 54" },
    });
    expect(confirmBtn).not.toBeDisabled();
    fireEvent.click(confirmBtn);

    await waitFor(() => {
      expect(moveMock).toHaveBeenCalledWith(
        expect.objectContaining({ id: "lead_1" }),
        "CLOSED_LOST",
        "Client bought in Sector 54"
      );
    });
  });
});

describe("Phase 31 — Follow-Ups Workspace, Calendar Views, Timeline, Notes & Site Visits", () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("renders upgraded Follow-Ups workspace with Grouped/Table switch and Schedule Follow-Up dialog", async () => {
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(new Response(JSON.stringify({ id: "fu_new" }), { status: 201 }))
      .mockResolvedValueOnce(new Response(JSON.stringify(makeFollowUpsPayload()), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify(makeSalesPayload()), { status: 200 }));

    render(
      <BrokerLeadsConsole
        crmInitialData={makeSalesPayload()}
        initialFollowUps={makeFollowUpsPayload()}
        eligibleAgents={[{ userId: "ag_1", fullName: "Meera Kapoor", roleLabel: "Agent" }]}
        crmHeading="Sales Pipeline"
        crmIntro="Track leads."
        crmEmptyTitle="No Leads"
        crmEmptyDescription="Empty."
        initialWorkspaceTab="followups"
      />
    );

    expect(screen.getByTestId("broker-follow-ups-workspace")).toBeInTheDocument();
    expect(screen.getAllByText(/Raghav Malhotra/i).length).toBeGreaterThan(0);

    // Switch to Table view
    fireEvent.click(screen.getByRole("button", { name: /^Table$/i }));
    expect(screen.getByText("Scheduled (IST)")).toBeInTheDocument();

    // Open Schedule Follow-Up Dialog and submit
    fireEvent.click(screen.getByRole("button", { name: /Schedule Follow-Up/i }));
    expect(await screen.findByLabelText("Associated Lead")).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Date (IST)"), { target: { value: "2026-12-22" } });
    fireEvent.change(screen.getByLabelText("Time (IST)"), { target: { value: "11:30" } });
    fireEvent.change(screen.getByLabelText("Agenda / Call Note"), {
      target: { value: "Confirm booking cheque timeline" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Save Follow-Up/i }));

    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledWith(
        "/api/broker/leads/lead_1/follow-ups",
        expect.objectContaining({ method: "POST" })
      );
    });
  });

  it("renders IST Sales Calendar in Month, Week, and Agenda views and opens safe Event Details without exposing phones", async () => {
    render(
      <BrokerSalesCalendar
        followUps={makeFollowUpsPayload()}
        leadsWithVisits={makeSalesPayload().items}
        leadsForSelection={[
          {
            id: "lead_1",
            contactName: "Ananya Deshmukh",
            propertyTitle: "4 BHK Golf-Facing Residence, DLF Phase 5",
          },
        ]}
        eligibleAgents={[]}
        isViewerStaff={false}
        isMobileViewport={false}
        onOpenLead={vi.fn()}
        onCreateFollowUp={vi.fn()}
        onCompleteFollowUp={vi.fn()}
        onRescheduleFollowUp={vi.fn()}
        onCancelFollowUp={vi.fn()}
      />
    );

    expect(screen.getByTestId("broker-sales-calendar")).toBeInTheDocument();
    expect(screen.getByText("Asia/Kolkata (IST)")).toBeInTheDocument();
    // Never leaks raw phone number onto calendar
    expect(screen.queryByText("+919811223344")).not.toBeInTheDocument();

    // Switch to Week view and Agenda view
    fireEvent.click(screen.getByRole("button", { name: /^Week$/i }));
    fireEvent.click(screen.getByRole("button", { name: /^Agenda$/i }));
    expect(screen.getByTestId("calendar-agenda-view")).toBeInTheDocument();

    // Open an event detail dialog
    const ananyaBtns = screen.getAllByText("Ananya Deshmukh");
    fireEvent.click(ananyaBtns[0]!);
    expect(await screen.findByText(/Follow-Up Details|Site Visit Details/i)).toBeInTheDocument();
  });

  it("filters CustomerActivityTimeline by category, preserves draft on failed note save, and enforces SiteVisit confirmation note guard", async () => {
    render(
      <>
        <CustomerActivityTimeline
          activities={[
            {
              id: "a1",
              activityType: "STATUS_CHANGED",
              summary: "Moved lead from NEW to CONTACTED.",
              actorName: "Meera Kapoor",
              createdAt: "2026-12-16T08:00:00.000Z",
            },
            {
              id: "a2",
              activityType: "NOTE_ADDED",
              summary: "Buyer requested east-facing tower brochure.",
              actorName: "Meera Kapoor",
              createdAt: "2026-12-16T09:00:00.000Z",
            },
          ]}
        />
        <CustomerNotesSection
          notes={[]}
          canEdit={true}
          onCreateNote={async () => false}
        />
        <ProposeSiteVisitForm onPropose={async () => true} />
        <SiteVisitCard
          visit={{
            id: "v1",
            scheduledAt: "2026-12-19T05:30:00.000Z",
            scheduledEndAt: null,
            requestedWindow: "Morning (10:00 AM – 12:30 PM IST)",
            timezone: "Asia/Kolkata",
            status: "CONFIRMED",
            visitorNotes: "Arriving with spouse",
            agentNotes: "Gate pass arranged",
            outcomeNote: null,
            cancellationReason: null,
            assignedAgentId: "ag_1",
            assignedAgentName: "Meera Kapoor",
            respondedByName: "Meera Kapoor",
            respondedAt: "2026-12-16T08:30:00.000Z",
          }}
          customerName="Ananya Deshmukh"
          property={{ title: "4 BHK Golf-Facing Residence, DLF Phase 5", coverImageUrl: null }}
          canEdit={true}
          onRespond={vi.fn()}
        />
      </>
    );

    // Filter activity timeline to Notes only
    fireEvent.click(screen.getByRole("tab", { name: /Notes/i }));
    expect(screen.getByText(/Buyer requested east-facing tower brochure/i)).toBeInTheDocument();
    expect(screen.queryByText(/Moved lead from NEW to CONTACTED/i)).not.toBeInTheDocument();

    // Failed note save preserves draft text
    const composer = screen.getByLabelText("Add internal brokerage note");
    fireEvent.change(composer, { target: { value: "Important negotiation floor price" } });
    fireEvent.click(screen.getByRole("button", { name: /Save Internal Note/i }));
    await waitFor(() => {
      expect((composer as HTMLTextAreaElement).value).toBe("Important negotiation floor price");
    });

    // Site visit confirmation checkbox requires >= 5 char confirmation note
    fireEvent.change(screen.getByLabelText("New site visit date (IST)"), {
      target: { value: "2026-12-20" },
    });
    fireEvent.click(screen.getByLabelText(/Buyer has already explicitly confirmed this slot/i));
    const submitVisitBtn = screen.getByRole("button", { name: /Record Confirmed Visit/i });
    expect(submitVisitBtn).toBeDisabled();
    fireEvent.change(screen.getByPlaceholderText(/Buyer confirmation reference/i), {
      target: { value: "Confirmed via phone call at 11 AM" },
    });
    expect(submitVisitBtn).not.toBeDisabled();

    // SiteVisitCard renders honest reminder transparency
    expect(screen.getByText(/24h & 2h IST reminders scheduled automatically/i)).toBeInTheDocument();
  });

  it("renders upgraded Property25-branded SharedWhatsappInboxClient preserving simulation honesty", () => {
    render(<SharedWhatsappInboxClient initialConversations={[]} />);
    expect(screen.getByTestId("shared-whatsapp-inbox")).toBeInTheDocument();
    expect(screen.getByText(/LIVE DISPATCH LOCKED · SIMULATION MODE/i)).toBeInTheDocument();
  });
});
