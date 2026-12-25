"use client";

import * as React from "react";
import {
  LeadTableSkeleton,
  type BrokerLeadDetailDto,
} from "@/components/broker/broker-crm-primitives";
import { BrokerLeadDetailWorkspace } from "@/components/broker/broker-lead-detail-workspace";
import {
  BrokerLeadsConsole,
  type BrokerCrmLeadsPayload,
  type BrokerFollowUpsPayload,
} from "@/components/broker/broker-leads-console";
import { BrokerDashboardShell } from "@/components/broker/broker-shell";
import { DEFAULT_CRM_PORTALS_CMS_CONFIG } from "@/validations/crm";

const PREVIEW_AGENTS = [
  { userId: "ag_1", fullName: "Meera Kapoor", roleLabel: "Agent", orgRole: "AGENT" as const },
  { userId: "ag_2", fullName: "Vikram Sethi", roleLabel: "Manager", orgRole: "MANAGER" as const },
  { userId: "ag_3", fullName: "Rohan Malhotra", roleLabel: "Agency Owner", orgRole: "OWNER" as const },
];

const ALL_PREVIEW_LEADS: BrokerCrmLeadsPayload["items"] = [
  {
    id: "lead_camellias",
    enquiryId: "enq_101",
    contactName: "Ananya Deshmukh",
    contactEmail: "ananya.deshmukh@example.in",
    contactPhone: "+919811223344",
    intent: "SITE_VISIT_REQUEST",
    preferredContactMethod: "PHONE",
    preferredCallbackTime: "Evening (5:00 PM – 7:00 PM IST)",
    messagePreview:
      "Looking to schedule a weekend private viewing for the 4 BHK golf-facing residence with family.",
    status: "NEW",
    priority: "HOT",
    source: "PROPERTY_DETAIL",
    version: 1,
    nextFollowUpAt: "2026-12-16T11:30:00.000Z",
    lastActivityAt: "2026-12-16T08:15:00.000Z",
    createdAt: "2026-12-16T08:15:00.000Z",
    assignedAgent: { id: "ag_1", fullName: "Meera Kapoor" },
    property: {
      id: "prop-camellias",
      slug: "dlf-the-camellias-4bhk-golf-course-road",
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
    counts: { notes: 3, followUps: 2, siteVisits: 1 },
  },
  {
    id: "lead_godrej",
    enquiryId: "enq_102",
    contactName: "Karanveer Singh",
    contactEmail: "karanveer.s@example.in",
    contactPhone: "+919822334455",
    intent: "BUY_ENQUIRY",
    preferredContactMethod: "WHATSAPP",
    preferredCallbackTime: "Afternoon IST",
    messagePreview:
      "Please share carpet area breakdown, club membership charges, and possession handover timeline.",
    status: "SITE_VISIT_SCHEDULED",
    priority: "HOT",
    source: "PROPERTY_DETAIL",
    version: 3,
    nextFollowUpAt: "2026-12-16T09:00:00.000Z",
    lastActivityAt: "2026-12-15T16:40:00.000Z",
    createdAt: "2026-12-14T10:15:00.000Z",
    assignedAgent: { id: "ag_2", fullName: "Vikram Sethi" },
    property: {
      id: "prop-godrej",
      slug: "godrej-woods-3bhk-sector-43-noida",
      referenceCode: "P25-NOI-2084",
      title: "3 BHK Park-View Apartment, Sector 43",
      price: 23500000,
      priceFrequency: "TOTAL",
      city: "Noida",
      locality: "Sector 43",
    },
    nextVisit: {
      id: "visit_2",
      status: "PENDING_CONFIRMATION",
      scheduledAt: "2026-12-18T10:00:00.000Z",
    },
    counts: { notes: 2, followUps: 1, siteVisits: 1 },
  },
  {
    id: "lead_lodha",
    enquiryId: "enq_103",
    contactName: "Priya Narayanan",
    contactEmail: "priya.narayanan@example.in",
    contactPhone: "+919833445566",
    intent: "RENT_ENQUIRY",
    preferredContactMethod: "EMAIL",
    preferredCallbackTime: "Morning IST",
    messagePreview:
      "Corporate relocation lease required for 24 months with two covered car parks.",
    status: "QUALIFIED",
    priority: "WARM",
    source: "SEARCH_LISTING",
    version: 2,
    nextFollowUpAt: "2026-12-18T06:00:00.000Z",
    lastActivityAt: "2026-12-15T12:20:00.000Z",
    createdAt: "2026-12-13T14:00:00.000Z",
    assignedAgent: null,
    property: {
      id: "prop-lodha",
      slug: "lodha-world-towers-3bhk-worli",
      referenceCode: "P25-MUM-3119",
      title: "3 BHK High-Floor Lease Suite, Lower Parel",
      price: 260000,
      priceFrequency: "MONTHLY",
      city: "Mumbai",
      locality: "Lower Parel",
    },
    nextVisit: null,
    counts: { notes: 1, followUps: 1, siteVisits: 0 },
  },
  {
    id: "lead_prestige",
    enquiryId: "enq_104",
    contactName: "Siddharth Kulkarni",
    contactEmail: "siddharth.k@example.in",
    contactPhone: "+919844556677",
    intent: "CALLBACK_REQUEST",
    preferredContactMethod: "PHONE",
    preferredCallbackTime: "Weekdays after 6 PM",
    messagePreview:
      "Comparing 3 BHK corner units in Whitefield with immediate registration readiness.",
    status: "NEGOTIATION",
    priority: "HOT",
    source: "PROJECT_DETAIL",
    version: 4,
    nextFollowUpAt: "2026-12-15T08:00:00.000Z",
    lastActivityAt: "2026-12-14T18:30:00.000Z",
    createdAt: "2026-12-10T09:45:00.000Z",
    assignedAgent: { id: "ag_1", fullName: "Meera Kapoor" },
    property: {
      id: "prop-prestige",
      slug: "prestige-lakeside-habitat-whitefield",
      referenceCode: "P25-BLR-4410",
      title: "3 BHK Corner Villa Flat, Whitefield",
      price: 18500000,
      priceFrequency: "TOTAL",
      city: "Bengaluru",
      locality: "Whitefield",
    },
    nextVisit: null,
    counts: { notes: 4, followUps: 2, siteVisits: 1 },
  },
  {
    id: "lead_dlf_won",
    enquiryId: "enq_105",
    contactName: "Devika Bhatia",
    contactEmail: "devika.b@example.in",
    contactPhone: "+919855667788",
    intent: "BUY_ENQUIRY",
    preferredContactMethod: "PHONE",
    preferredCallbackTime: null,
    messagePreview: "Token amount transferred and allotment agreement signed.",
    status: "CLOSED_WON",
    priority: "COLD",
    source: "PROPERTY_DETAIL",
    version: 5,
    nextFollowUpAt: null,
    lastActivityAt: "2026-12-12T15:00:00.000Z",
    createdAt: "2026-12-02T11:00:00.000Z",
    assignedAgent: { id: "ag_3", fullName: "Rohan Malhotra" },
    property: {
      id: "prop-camellias",
      slug: "dlf-the-camellias-4bhk-golf-course-road",
      referenceCode: "P25-GGM-1042",
      title: "4 BHK Golf-Facing Residence, DLF Phase 5",
      price: 54000000,
      priceFrequency: "TOTAL",
      city: "Gurugram",
      locality: "Golf Course Road",
    },
    nextVisit: null,
    counts: { notes: 5, followUps: 3, siteVisits: 2 },
  },
];

const PREVIEW_FOLLOW_UPS: BrokerFollowUpsPayload = {
  overdue: [
    {
      id: "fu_1",
      leadId: "lead_prestige",
      contactName: "Siddharth Kulkarni",
      propertyTitle: "3 BHK Corner Villa Flat, Whitefield",
      propertyRef: "P25-BLR-4410",
      dueAt: "2026-12-15T08:00:00.000Z",
      timezone: "Asia/Kolkata",
      status: "PENDING",
      note: "Share revised all-inclusive cost sheet with stamp duty breakdown.",
      outcome: null,
      assignedToName: "Meera Kapoor",
      completedAt: null,
    },
  ],
  today: [
    {
      id: "fu_2",
      leadId: "lead_camellias",
      contactName: "Ananya Deshmukh",
      propertyTitle: "4 BHK Golf-Facing Residence, DLF Phase 5",
      propertyRef: "P25-GGM-1042",
      dueAt: "2026-12-16T11:30:00.000Z",
      timezone: "Asia/Kolkata",
      status: "PENDING",
      note: "Confirm gate pass and valet details for Saturday family viewing.",
      outcome: null,
      assignedToName: "Meera Kapoor",
      completedAt: null,
    },
  ],
  upcoming: [
    {
      id: "fu_3",
      leadId: "lead_lodha",
      contactName: "Priya Narayanan",
      propertyTitle: "3 BHK High-Floor Lease Suite, Lower Parel",
      propertyRef: "P25-MUM-3119",
      dueAt: "2026-12-18T06:00:00.000Z",
      timezone: "Asia/Kolkata",
      status: "PENDING",
      note: "Send corporate lease draft terms to HR relocation desk.",
      outcome: null,
      assignedToName: "Rohan Malhotra",
      completedAt: null,
    },
  ],
  completed: [],
};

function buildPreviewDetail(leadId: string, staffRedacted: boolean): BrokerLeadDetailDto {
  const row = ALL_PREVIEW_LEADS.find((l) => l.id === leadId) ?? ALL_PREVIEW_LEADS[0]!;
  return {
    id: row.id,
    enquiryId: row.enquiryId,
    status: row.status,
    allowedTransitions: ["CONTACTED", "QUALIFIED", "SITE_VISIT_SCHEDULED", "NEGOTIATION", "CLOSED_WON", "CLOSED_LOST"],
    priority: row.priority,
    source: row.source,
    version: row.version,
    qualificationNote: "Serious end-user family seeking ready-to-move high-floor unit with east-facing balcony.",
    budgetNote: row.property?.priceFrequency === "MONTHLY" ? "₹2.4L – ₹2.8L / month" : "₹5.0 Cr – ₹5.8 Cr",
    preferredLocality: row.property ? `${row.property.locality}, ${row.property.city}` : "Golf Course Road",
    timelineNote: "Within 45–60 days",
    financingStatus: "Self-funded + HDFC pre-approval",
    nextFollowUpAt: row.nextFollowUpAt,
    lastActivityAt: row.lastActivityAt,
    closedAt: null,
    closeReason: null,
    createdAt: row.createdAt,
    canEdit: !staffRedacted,
    canAssign: !staffRedacted,
    contact: {
      fullName: row.contactName,
      email: staffRedacted ? null : row.contactEmail,
      phone: staffRedacted ? null : row.contactPhone,
      preferredContactMethod: row.preferredContactMethod,
      preferredCallbackTime: row.preferredCallbackTime,
      message: row.messagePreview,
      intent: row.intent,
      whatsappOptIn: true,
      consentAccepted: true,
      consentVersion: "v1.0",
    },
    property: row.property
      ? {
          ...row.property,
          status: "ACTIVE",
          coverImageUrl: "/images/categories/residential-apartments.jpg",
        }
      : null,
    organization: { id: "org_1", name: "Apex Realty Partners", status: "VERIFIED" },
    assignedAgent: row.assignedAgent
      ? { ...row.assignedAgent, email: "agent@apexrealty.in" }
      : null,
    eligibleAgents: PREVIEW_AGENTS.map((a) => ({
      userId: a.userId,
      fullName: a.fullName,
      role: a.orgRole,
    })),
    activities: [
      {
        id: "act_2",
        activityType: "NOTE_ADDED",
        summary: "Added internal note confirming Saturday afternoon viewing preference.",
        actorName: "Meera Kapoor",
        createdAt: "2026-12-16T08:45:00.000Z",
      },
      {
        id: "act_1",
        activityType: "ENQUIRY_CREATED",
        summary: "Buyer enquiry captured with privacy consent v1.0.",
        actorName: "System",
        createdAt: row.createdAt,
      },
    ],
    notes: [
      {
        id: "note_1",
        content: "Spoke with buyer; interested in 4 BHK units above 18th floor facing the golf course.",
        authorId: "ag_1",
        authorName: "Meera Kapoor",
        canEdit: !staffRedacted,
        editedAt: null,
        createdAt: "2026-12-16T08:45:00.000Z",
      },
    ],
    followUps: [
      {
        id: "fu_1",
        dueAt: "2026-12-16T11:30:00.000Z",
        timezone: "Asia/Kolkata",
        status: "PENDING",
        note: "Confirm weekend viewing gate pass and parking instructions.",
        outcome: null,
        assignedToName: "Meera Kapoor",
        completedAt: null,
      },
    ],
    siteVisits: row.nextVisit
      ? [
          {
            id: row.nextVisit.id,
            scheduledAt: row.nextVisit.scheduledAt,
            scheduledEndAt: null,
            requestedWindow: "Afternoon (12:30 PM – 4:00 PM IST)",
            timezone: "Asia/Kolkata",
            status: row.nextVisit.status as "CONFIRMED" | "PENDING_CONFIRMATION",
            visitorNotes: "Arriving with parents; would like to see club house too.",
            agentNotes: "Confirmed with society security desk.",
            outcomeNote: null,
            cancellationReason: null,
            assignedAgentId: "ag_1",
            assignedAgentName: "Meera Kapoor",
            respondedByName: "Meera Kapoor",
            respondedAt: "2026-12-16T09:00:00.000Z",
          },
        ]
      : [],
    assignmentHistory: [],
  };
}

export function BrokerLeadCrmPreviewClient({
  mode,
  initialCollapsed,
}: {
  mode: "populated" | "staff" | "empty" | "detail" | "loading";
  initialCollapsed: boolean;
}) {
  const isStaff = mode === "staff";
  const baseItems =
    mode === "empty"
      ? []
      : ALL_PREVIEW_LEADS.map((lead) =>
          isStaff ? { ...lead, contactEmail: null, contactPhone: null } : lead
        );

  const initialPayload: BrokerCrmLeadsPayload = {
    items: baseItems,
    totalCount: baseItems.length,
    page: 1,
    pageSize: 20,
    totalPages: baseItems.length > 0 ? 1 : 0,
    statusCounts:
      mode === "empty"
        ? {}
        : {
            NEW: 1,
            QUALIFIED: 1,
            SITE_VISIT_SCHEDULED: 1,
            NEGOTIATION: 1,
            CLOSED_WON: 1,
          },
    dueSummary:
      mode === "empty"
        ? { overdue: 0, dueToday: 0, unassigned: 0 }
        : { overdue: 1, dueToday: 1, unassigned: 1 },
    canManageAgency: !isStaff,
    isViewerStaff: isStaff,
    agencyName: "Apex Realty Partners",
  };

  const handlePreviewList = React.useCallback(
    async (params: URLSearchParams): Promise<BrokerCrmLeadsPayload> => {
      const q = (params.get("q") ?? "").trim().toLowerCase();
      const status = params.get("status") ?? "ALL";
      const priority = params.get("priority") ?? "ALL";
      const assigned = params.get("assignedToUserId") ?? "ALL";
      const source = params.get("source") ?? "ALL";
      const city = (params.get("city") ?? "").trim().toLowerCase();
      const pageSize = Number(params.get("pageSize") ?? "20") || 20;

      const filtered = baseItems.filter((item) => {
        if (status !== "ALL" && item.status !== status) return false;
        if (priority !== "ALL" && item.priority !== priority) return false;
        if (source !== "ALL" && item.source !== source) return false;
        if (assigned === "__UNASSIGNED__" && item.assignedAgent !== null) return false;
        if (assigned !== "ALL" && assigned !== "__UNASSIGNED__" && item.assignedAgent?.id !== assigned)
          return false;
        if (city && !item.property?.city.toLowerCase().includes(city)) return false;
        if (q) {
          const hay = [
            item.contactName,
            item.property?.title ?? "",
            item.property?.referenceCode ?? "",
            item.property?.city ?? "",
            ...(isStaff ? [] : [item.contactPhone ?? "", item.contactEmail ?? ""]),
          ]
            .join(" ")
            .toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });

      return {
        ...initialPayload,
        items: filtered.slice(0, pageSize),
        totalCount: filtered.length,
        page: 1,
        pageSize,
        totalPages: filtered.length > 0 ? Math.ceil(filtered.length / pageSize) : 0,
      };
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [isStaff, mode]
  );

  const handlePreviewDetail = React.useCallback(
    async (leadId: string): Promise<BrokerLeadDetailDto> => {
      return buildPreviewDetail(leadId, isStaff);
    },
    [isStaff]
  );

  return (
    <BrokerDashboardShell
      fullName={isStaff ? "Aarav Nair" : "Rohan Malhotra"}
      email={isStaff ? "aarav.staff@apexrealty.in" : "rohan@apexrealty.in"}
      emailVerified={true}
      roles={["BROKER", "AGENCY_ADMIN"]}
      activeRole="AGENCY_ADMIN"
      canPost={!isStaff}
      brokerAgency={{
        id: "org_1",
        name: "Apex Realty Partners",
        status: "VERIFIED",
        role: isStaff ? "STAFF" : "OWNER",
      }}
      isAdmin={false}
      unreadNotifications={4}
      initialPathname={
        mode === "detail"
          ? "/dashboard/broker/leads/lead_camellias"
          : "/dashboard/broker/leads"
      }
      initialCollapsed={initialCollapsed}
      verificationStatus="VERIFIED"
    >
      {mode === "loading" ? (
        <LeadTableSkeleton rows={7} />
      ) : mode === "detail" ? (
        <BrokerLeadDetailWorkspace
          initialDetail={buildPreviewDetail("lead_camellias", false)}
          cms={DEFAULT_CRM_PORTALS_CMS_CONFIG}
        />
      ) : (
        <BrokerLeadsConsole
          crmInitialData={initialPayload}
          initialFollowUps={mode === "empty" ? { overdue: [], today: [], upcoming: [], completed: [] } : PREVIEW_FOLLOW_UPS}
          eligibleAgents={PREVIEW_AGENTS}
          crmHeading="Lead Management"
          crmIntro="Manage customer property requirements, track verified enquiries, and coordinate team follow-ups."
          crmEmptyTitle="No CRM Leads Recorded Yet"
          crmEmptyDescription="Verified buyer and tenant enquiries from your published Property25 listings appear automatically here."
          crmPortalsCms={DEFAULT_CRM_PORTALS_CMS_CONFIG}
          onFetchLeadDetail={handlePreviewDetail}
          onFetchLeadList={handlePreviewList}
        />
      )}
    </BrokerDashboardShell>
  );
}
