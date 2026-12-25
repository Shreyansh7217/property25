"use client";

import * as React from "react";
import { BrokerLeadDetailWorkspace, type BrokerLeadDetailData } from "@/components/broker/broker-lead-detail-workspace";
import {
  BrokerLeadsConsole,
  type BrokerCrmLeadsPayload,
  type BrokerFollowUpsPayload,
} from "@/components/broker/broker-leads-console";
import { PipelineSkeleton } from "@/components/broker/broker-kanban-board";
import { BrokerDashboardShell } from "@/components/broker/broker-shell";
import { SharedWhatsappInboxClient } from "@/components/whatsapp-ai/shared-inbox-client";
import { DEFAULT_CRM_PORTALS_CMS_CONFIG } from "@/validations/crm";

const PREVIEW_ELIGIBLE_AGENTS = [
  { userId: "ag_1", fullName: "Meera Kapoor", roleLabel: "Senior Agent" },
  { userId: "ag_2", fullName: "Vikram Sethi", roleLabel: "Agency Manager" },
  { userId: "ag_3", fullName: "Rohan Verma", roleLabel: "Leasing Specialist" },
];

const PREVIEW_LEADS: BrokerCrmLeadsPayload = {
  items: [
    {
      id: "lead_1",
      enquiryId: "enq_1",
      contactName: "Ananya Deshmukh",
      contactEmail: "ananya.deshmukh@example.in",
      contactPhone: "+919811223344",
      intent: "SITE_VISIT_REQUEST",
      preferredContactMethod: "PHONE",
      preferredCallbackTime: "Evening 6–8 PM IST",
      messagePreview: "Interested in 4 BHK golf-facing residence with private viewing this Saturday.",
      status: "NEW",
      priority: "HOT",
      source: "PROPERTY_DETAIL",
      version: 1,
      nextFollowUpAt: "2026-12-16T15:30:00.000Z",
      lastActivityAt: "2026-12-16T09:10:00.000Z",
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
      counts: { notes: 2, followUps: 2, siteVisits: 1 },
    },
    {
      id: "lead_2",
      enquiryId: "enq_2",
      contactName: "Karanveer Singh",
      contactEmail: "karanveer@example.in",
      contactPhone: "+919822334455",
      intent: "RENT_ENQUIRY",
      preferredContactMethod: "WHATSAPP",
      preferredCallbackTime: "Afternoon IST",
      messagePreview: "Looking for corporate lease starting January with 2 covered parking slots.",
      status: "CONTACTED",
      priority: "WARM",
      source: "SEARCH_LISTING",
      version: 2,
      nextFollowUpAt: "2026-12-17T06:00:00.000Z",
      lastActivityAt: "2026-12-16T06:20:00.000Z",
      createdAt: "2026-12-15T11:30:00.000Z",
      assignedAgent: { id: "ag_3", fullName: "Rohan Verma" },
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
      counts: { notes: 1, followUps: 1, siteVisits: 0 },
    },
    {
      id: "lead_3",
      enquiryId: "enq_3",
      contactName: "Siddharth Kulkarni",
      contactEmail: "siddharth.k@example.in",
      contactPhone: "+919844556677",
      intent: "BUY_ENQUIRY",
      preferredContactMethod: "PHONE",
      preferredCallbackTime: "Morning 10–12 IST",
      messagePreview: "Home loan pre-approved for ₹2.8 Cr; evaluating ready-to-move options in Baner.",
      status: "QUALIFIED",
      priority: "HOT",
      source: "PROJECT_DETAIL",
      version: 4,
      nextFollowUpAt: "2026-12-18T05:00:00.000Z",
      lastActivityAt: "2026-12-15T16:40:00.000Z",
      createdAt: "2026-12-13T10:15:00.000Z",
      assignedAgent: { id: "ag_2", fullName: "Vikram Sethi" },
      property: {
        id: "prop_3",
        slug: "baner-corner-duplex",
        referenceCode: "P25-PUN-4410",
        title: "4 BHK Corner Duplex, Baner High Street",
        price: 27500000,
        priceFrequency: "TOTAL",
        city: "Pune",
        locality: "Baner",
      },
      nextVisit: {
        id: "visit_2",
        status: "PENDING_CONFIRMATION",
        scheduledAt: "2026-12-20T06:30:00.000Z",
      },
      counts: { notes: 3, followUps: 1, siteVisits: 1 },
    },
    {
      id: "lead_4",
      enquiryId: "enq_4",
      contactName: "Priya Narayanan",
      contactEmail: "priya.n@example.in",
      contactPhone: "+919855667788",
      intent: "SITE_VISIT_REQUEST",
      preferredContactMethod: "EMAIL",
      preferredCallbackTime: "Weekend IST",
      messagePreview: "Visited specimen flat last week; comparing clubhouse amenities and corpus fee.",
      status: "SITE_VISIT_SCHEDULED",
      priority: "HOT",
      source: "PROPERTY_DETAIL",
      version: 5,
      nextFollowUpAt: "2026-12-16T11:00:00.000Z",
      lastActivityAt: "2026-12-16T05:15:00.000Z",
      createdAt: "2026-12-11T09:00:00.000Z",
      assignedAgent: { id: "ag_1", fullName: "Meera Kapoor" },
      property: {
        id: "prop_4",
        slug: "indiranagar-boutique-villa",
        referenceCode: "P25-BLR-5512",
        title: "4 BHK Boutique Villa, Indiranagar 100ft Rd",
        price: 49000000,
        priceFrequency: "TOTAL",
        city: "Bengaluru",
        locality: "Indiranagar",
      },
      nextVisit: {
        id: "visit_3",
        status: "CONFIRMED",
        scheduledAt: "2026-12-17T06:00:00.000Z",
      },
      counts: { notes: 4, followUps: 2, siteVisits: 1 },
    },
    {
      id: "lead_5",
      enquiryId: "enq_5",
      contactName: "Raghav Malhotra",
      contactEmail: "raghav.m@example.in",
      contactPhone: "+919833445566",
      intent: "BUY_ENQUIRY",
      preferredContactMethod: "PHONE",
      preferredCallbackTime: "Morning IST",
      messagePreview: "Reviewing final token payment schedule and society NOC checklist.",
      status: "NEGOTIATION",
      priority: "HOT",
      source: "CALLBACK_FORM",
      version: 6,
      nextFollowUpAt: "2026-12-15T05:00:00.000Z",
      lastActivityAt: "2026-12-15T14:30:00.000Z",
      createdAt: "2026-12-08T07:45:00.000Z",
      assignedAgent: { id: "ag_2", fullName: "Vikram Sethi" },
      property: {
        id: "prop_5",
        slug: "sector-150-penthouse",
        referenceCode: "P25-NOI-2088",
        title: "4 BHK Sky Penthouse, Sector 150",
        price: 38500000,
        priceFrequency: "TOTAL",
        city: "Noida",
        locality: "Sector 150",
      },
      nextVisit: null,
      counts: { notes: 5, followUps: 2, siteVisits: 2 },
    },
    {
      id: "lead_6",
      enquiryId: "enq_6",
      contactName: "Nikhil & Shreya Bansal",
      contactEmail: "nikhil.bansal@example.in",
      contactPhone: "+919866778899",
      intent: "BUY_ENQUIRY",
      preferredContactMethod: "ANY",
      preferredCallbackTime: null,
      messagePreview: "Booking amount settled; closing registration paperwork.",
      status: "CLOSED_WON",
      priority: "WARM",
      source: "PROPERTY_DETAIL",
      version: 9,
      nextFollowUpAt: null,
      lastActivityAt: "2026-12-14T11:00:00.000Z",
      createdAt: "2026-12-02T09:30:00.000Z",
      assignedAgent: { id: "ag_1", fullName: "Meera Kapoor" },
      property: {
        id: "prop_6",
        slug: "vasant-vihar-builder-floor",
        referenceCode: "P25-DEL-7821",
        title: "4 BHK Luxury Builder Floor, Vasant Vihar",
        price: 72000000,
        priceFrequency: "TOTAL",
        city: "New Delhi",
        locality: "Vasant Vihar",
      },
      nextVisit: null,
      counts: { notes: 6, followUps: 3, siteVisits: 2 },
    },
  ],
  totalCount: 6,
  page: 1,
  pageSize: 20,
  totalPages: 1,
  statusCounts: {
    NEW: 1,
    CONTACTED: 1,
    QUALIFIED: 1,
    INTERESTED: 0,
    SITE_VISIT_SCHEDULED: 1,
    SITE_VISIT_COMPLETED: 0,
    NEGOTIATION: 1,
    CLOSED_WON: 1,
    CLOSED_LOST: 2,
  },
  dueSummary: { overdue: 1, dueToday: 2, unassigned: 0 },
  canManageAgency: true,
  isViewerStaff: false,
  agencyName: "Apex Realty Partners",
};

const PREVIEW_FOLLOW_UPS: BrokerFollowUpsPayload = {
  overdue: [
    {
      id: "fu_1",
      leadId: "lead_5",
      contactName: "Raghav Malhotra",
      propertyTitle: "4 BHK Sky Penthouse, Sector 150",
      propertyRef: "P25-NOI-2088",
      assignedToName: "Vikram Sethi",
      dueAt: "2026-12-15T05:00:00.000Z",
      timezone: "Asia/Kolkata",
      status: "PENDING",
      note: "Share revised token payment schedule & society NOC draft",
      outcome: null,
      completedAt: null,
    },
  ],
  today: [
    {
      id: "fu_2",
      leadId: "lead_1",
      contactName: "Ananya Deshmukh",
      propertyTitle: "4 BHK Golf-Facing Residence, DLF Phase 5",
      propertyRef: "P25-GGM-1042",
      assignedToName: "Meera Kapoor",
      dueAt: "2026-12-16T15:30:00.000Z",
      timezone: "Asia/Kolkata",
      status: "PENDING",
      note: "Confirm Saturday 11:00 AM private viewing & tower gate pass",
      outcome: null,
      completedAt: null,
    },
    {
      id: "fu_3",
      leadId: "lead_4",
      contactName: "Priya Narayanan",
      propertyTitle: "4 BHK Boutique Villa, Indiranagar 100ft Rd",
      propertyRef: "P25-BLR-5512",
      assignedToName: "Meera Kapoor",
      dueAt: "2026-12-16T11:30:00.000Z",
      timezone: "Asia/Kolkata",
      status: "PENDING",
      note: "Send maintenance breakdown & parking allocation sheet",
      outcome: null,
      completedAt: null,
    },
  ],
  upcoming: [
    {
      id: "fu_4",
      leadId: "lead_2",
      contactName: "Karanveer Singh",
      propertyTitle: "3 BHK High-Floor Lease Suite, Lower Parel",
      propertyRef: "P25-MUM-3119",
      assignedToName: "Rohan Verma",
      dueAt: "2026-12-17T06:00:00.000Z",
      timezone: "Asia/Kolkata",
      status: "PENDING",
      note: "Confirm corporate lease clauses with HR legal team",
      outcome: null,
      completedAt: null,
    },
    {
      id: "fu_5",
      leadId: "lead_3",
      contactName: "Siddharth Kulkarni",
      propertyTitle: "4 BHK Corner Duplex, Baner High Street",
      propertyRef: "P25-PUN-4410",
      assignedToName: "Vikram Sethi",
      dueAt: "2026-12-18T05:00:00.000Z",
      timezone: "Asia/Kolkata",
      status: "PENDING",
      note: "Confirm Sunday visit window with builder site office",
      outcome: null,
      completedAt: null,
    },
  ],
  completed: [
    {
      id: "fu_6",
      leadId: "lead_6",
      contactName: "Nikhil & Shreya Bansal",
      propertyTitle: "4 BHK Luxury Builder Floor, Vasant Vihar",
      propertyRef: "P25-DEL-7821",
      assignedToName: "Meera Kapoor",
      dueAt: "2026-12-14T06:30:00.000Z",
      timezone: "Asia/Kolkata",
      status: "COMPLETED",
      note: "Closing token & stamp duty confirmation call",
      outcome: "Token settled; registration booked for Friday",
      completedAt: "2026-12-14T07:05:00.000Z",
    },
  ],
};

const PREVIEW_DETAIL: BrokerLeadDetailData = {
  id: "lead_1",
  enquiryId: "enq_1",
  status: "SITE_VISIT_SCHEDULED",
  allowedTransitions: ["CONTACTED", "SITE_VISIT_COMPLETED", "NEGOTIATION", "CLOSED_WON", "CLOSED_LOST", "NOT_INTERESTED"],
  priority: "HOT",
  source: "PROPERTY_DETAIL",
  version: 3,
  qualificationNote: "Prefers south-east golf course view above 16th floor; requires 3 car bays.",
  budgetNote: "₹5.2 Cr – ₹5.8 Cr",
  preferredLocality: "DLF Phase 5, Golf Course Road",
  timelineNote: "Within 60 days",
  financingStatus: "Self-funded + Pre-approved top-up",
  nextFollowUpAt: "2026-12-16T15:30:00.000Z",
  lastActivityAt: "2026-12-16T09:10:00.000Z",
  closedAt: null,
  closeReason: null,
  createdAt: "2026-12-15T08:10:00.000Z",
  canEdit: true,
  canAssign: true,
  contact: {
    fullName: "Ananya Deshmukh",
    email: "ananya.deshmukh@example.in",
    phone: "+919811223344",
    preferredContactMethod: "PHONE",
    preferredCallbackTime: "Evening 6–8 PM IST",
    message: "Interested in scheduling a private weekend viewing for the 4 BHK golf-facing residence.",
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
      id: "act_4",
      activityType: "SITE_VISIT_CONFIRMED",
      summary: "Site visit marked CONFIRMED (2026-12-19 11:00 AM IST). Note: Chauffeur gate pass confirmed.",
      actorName: "Meera Kapoor",
      createdAt: "2026-12-16T09:10:00.000Z",
    },
    {
      id: "act_3",
      activityType: "FOLLOW_UP_SCHEDULED",
      summary: "Scheduled follow-up for 16 Dec, 9:00 PM IST: Confirm Saturday viewing gate pass.",
      actorName: "Meera Kapoor",
      createdAt: "2026-12-16T08:40:00.000Z",
    },
    {
      id: "act_2",
      activityType: "NOTE_ADDED",
      summary: "Added internal note: Family prefers high floor above 16th with morning sunlight.",
      actorName: "Meera Kapoor",
      createdAt: "2026-12-15T11:20:00.000Z",
    },
    {
      id: "act_1",
      activityType: "STATUS_CHANGED",
      summary: "Lead status moved from NEW to SITE VISIT SCHEDULED.",
      actorName: "Vikram Sethi",
      createdAt: "2026-12-15T09:00:00.000Z",
    },
  ],
  notes: [
    {
      id: "note_1",
      content: "Family confirmed Saturday 11:00 AM viewing preference; spouse joining via Gurgaon office.",
      authorId: "ag_1",
      authorName: "Meera Kapoor",
      canEdit: true,
      editedAt: null,
      createdAt: "2026-12-15T11:20:00.000Z",
    },
  ],
  followUps: [
    {
      id: "fu_2",
      dueAt: "2026-12-16T15:30:00.000Z",
      timezone: "Asia/Kolkata",
      status: "PENDING",
      note: "Confirm Saturday 11:00 AM private viewing & tower gate pass",
      outcome: null,
      assignedToName: "Meera Kapoor",
      completedAt: null,
    },
  ],
  siteVisits: [
    {
      id: "visit_1",
      scheduledAt: "2026-12-19T05:30:00.000Z",
      scheduledEndAt: null,
      requestedWindow: "Morning (10:00 AM – 12:30 PM IST)",
      timezone: "Asia/Kolkata",
      status: "CONFIRMED",
      visitorNotes: "Arriving with spouse from Cyberhub.",
      agentNotes: "Tower B lobby concierge informed; keys collected.",
      outcomeNote: null,
      cancellationReason: null,
      assignedAgentId: "ag_1",
      assignedAgentName: "Meera Kapoor",
      respondedByName: "Meera Kapoor",
      respondedAt: "2026-12-16T09:10:00.000Z",
    },
  ],
  assignmentHistory: [],
};

export function BrokerSalesWorkspacePreviewClient({
  initialScenario = "kanban",
}: {
  initialScenario?: "kanban" | "followups" | "calendar" | "detail" | "inbox" | "skeleton" | "staff";
}) {
  const [scenario, setScenario] = React.useState<
    "kanban" | "followups" | "calendar" | "detail" | "inbox" | "skeleton" | "staff"
  >(initialScenario);

  const staffPayload: BrokerCrmLeadsPayload = React.useMemo(
    () => ({
      ...PREVIEW_LEADS,
      isViewerStaff: true,
      items: PREVIEW_LEADS.items.map((item) => ({
        ...item,
        contactEmail: null,
        contactPhone: null,
      })),
    }),
    []
  );

  return (
    <BrokerDashboardShell
      fullName={scenario === "staff" ? "Aarav Nair" : "Meera Kapoor"}
      email={scenario === "staff" ? "aarav.staff@apexrealty.in" : "meera@apexrealty.in"}
      emailVerified={true}
      roles={["BROKER", "AGENCY_ADMIN"]}
      activeRole="AGENCY_ADMIN"
      canPost={scenario !== "staff"}
      brokerAgency={{
        id: "org_1",
        name: "Apex Realty Partners",
        status: "VERIFIED",
        role: scenario === "staff" ? "STAFF" : "OWNER",
      }}
      isAdmin={false}
      unreadNotifications={3}
      initialPathname={
        scenario === "inbox"
          ? "/dashboard/broker/inbox"
          : scenario === "detail"
            ? "/dashboard/broker/leads/lead_1"
            : "/dashboard/broker/leads"
      }
    >
      <div className="mb-4 flex flex-wrap items-center gap-1.5 rounded-xl border border-border bg-surface p-2 text-xs">
        <span className="px-2 font-bold uppercase tracking-wider text-muted-foreground">
          QA Scenario:
        </span>
        {(
          [
            { id: "kanban", label: "Kanban Pipeline" },
            { id: "followups", label: "Follow-Ups" },
            { id: "calendar", label: "Sales Calendar" },
            { id: "detail", label: "Lead Detail + Visits + Timeline" },
            { id: "inbox", label: "WhatsApp Shared Inbox" },
            { id: "staff", label: "Staff Protected Kanban" },
            { id: "skeleton", label: "Pipeline Skeleton" },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setScenario(item.id)}
            className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${
              scenario === item.id
                ? "bg-primary text-primary-foreground"
                : "bg-warm text-foreground hover:bg-primary-subtle"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {scenario === "kanban" ? (
        <BrokerLeadsConsole
          key="kanban"
          crmInitialData={PREVIEW_LEADS}
          initialFollowUps={PREVIEW_FOLLOW_UPS}
          eligibleAgents={PREVIEW_ELIGIBLE_AGENTS}
          crmHeading="Sales Pipeline & Lead CRM"
          crmIntro="Track buyer progression across stages, schedule IST follow-ups, and coordinate site visits."
          crmEmptyTitle="No CRM Leads Yet"
          crmEmptyDescription={DEFAULT_CRM_PORTALS_CMS_CONFIG.brokerEmptyDescription}
          crmPortalsCms={DEFAULT_CRM_PORTALS_CMS_CONFIG}
          initialWorkspaceTab="pipeline"
          initialViewMode="kanban"
          onFetchLeadDetail={async () => PREVIEW_DETAIL}
          onMoveLeadStage={async (_lead, targetStage) => ({
            status: targetStage,
            version: 99,
          })}
        />
      ) : scenario === "followups" ? (
        <BrokerLeadsConsole
          key="followups"
          crmInitialData={PREVIEW_LEADS}
          initialFollowUps={PREVIEW_FOLLOW_UPS}
          eligibleAgents={PREVIEW_ELIGIBLE_AGENTS}
          crmHeading="Sales Pipeline & Lead CRM"
          crmIntro="Manage overdue, today, and upcoming IST follow-ups."
          crmEmptyTitle="No CRM Leads Yet"
          crmEmptyDescription={DEFAULT_CRM_PORTALS_CMS_CONFIG.brokerEmptyDescription}
          crmPortalsCms={DEFAULT_CRM_PORTALS_CMS_CONFIG}
          initialWorkspaceTab="followups"
          initialViewMode="kanban"
          onFetchLeadDetail={async () => PREVIEW_DETAIL}
        />
      ) : scenario === "calendar" ? (
        <BrokerLeadsConsole
          key="calendar"
          crmInitialData={PREVIEW_LEADS}
          initialFollowUps={PREVIEW_FOLLOW_UPS}
          eligibleAgents={PREVIEW_ELIGIBLE_AGENTS}
          crmHeading="Sales Pipeline & Lead CRM"
          crmIntro="Inspect real follow-ups and site visits on your IST sales calendar."
          crmEmptyTitle="No CRM Leads Yet"
          crmEmptyDescription={DEFAULT_CRM_PORTALS_CMS_CONFIG.brokerEmptyDescription}
          crmPortalsCms={DEFAULT_CRM_PORTALS_CMS_CONFIG}
          initialWorkspaceTab="calendar"
          initialViewMode="kanban"
          onFetchLeadDetail={async () => PREVIEW_DETAIL}
        />
      ) : scenario === "staff" ? (
        <BrokerLeadsConsole
          key="staff"
          crmInitialData={staffPayload}
          initialFollowUps={PREVIEW_FOLLOW_UPS}
          eligibleAgents={PREVIEW_ELIGIBLE_AGENTS}
          crmHeading="Sales Pipeline & Lead CRM"
          crmIntro="Agency Staff read-only pipeline visibility."
          crmEmptyTitle="No CRM Leads Yet"
          crmEmptyDescription={DEFAULT_CRM_PORTALS_CMS_CONFIG.brokerEmptyDescription}
          crmPortalsCms={DEFAULT_CRM_PORTALS_CMS_CONFIG}
          initialWorkspaceTab="pipeline"
          initialViewMode="kanban"
          onFetchLeadDetail={async () => ({
            ...PREVIEW_DETAIL,
            canEdit: false,
            canAssign: false,
            contact: { ...PREVIEW_DETAIL.contact, phone: null, email: null },
          })}
        />
      ) : scenario === "detail" ? (
        <BrokerLeadDetailWorkspace initialDetail={PREVIEW_DETAIL} />
      ) : scenario === "inbox" ? (
        <SharedWhatsappInboxClient
          initialConversations={[
            {
              conversationId: "conv_1",
              organizationId: "org_1",
              status: "OPEN",
              automationMode: "HUMAN_HANDOFF",
              assignedAgentUserId: "Meera Kapoor",
              lastMessagePreview: "Hi, is Saturday 11 AM still open for Tower B?",
              unreadCount: 1,
              version: 2,
              contact: {
                contactId: "ct_1",
                displayName: "Ananya Deshmukh",
                e164Phone: "+919811223344",
                isOptedOut: false,
                preferredLanguage: "en",
              },
              windowStatus: { isOpen: true, state: "OPEN_24H", remainingMinutes: 840 },
            },
          ]}
        />
      ) : (
        <PipelineSkeleton columns={5} />
      )}
    </BrokerDashboardShell>
  );
}
