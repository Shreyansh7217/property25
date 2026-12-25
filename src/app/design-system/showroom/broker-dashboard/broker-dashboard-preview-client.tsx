"use client";

import * as React from "react";
import {
  type BrokerAnalyticsSnapshot,
  type BrokerRecentPaymentSummary,
} from "@/components/broker/broker-dashboard-primitives";
import { BrokerOverviewView } from "@/components/broker/broker-overview-view";
import { BrokerDashboardShell } from "@/components/broker/broker-shell";
import type { ManagedPropertyRowDto } from "@/modules/properties/posting-service";
import { DEFAULT_BROKER_DASHBOARD_CMS_CONFIG } from "@/validations/broker-dashboard";
import type { BrokerDashboardOverview } from "@/types/broker-dashboard";

function buildDeterministicSeries(rangeDays: 7 | 30 | 90, empty = false) {
  const baseDate = Date.UTC(2026, 11, 16);
  const wave = [28, 36, 31, 45, 52, 48, 61, 55, 67, 59, 72, 64, 78, 84, 70];
  return Array.from({ length: rangeDays }, (_, idx) => {
    const d = new Date(baseDate - (rangeDays - 1 - idx) * 86400000);
    const iso = d.toISOString().slice(0, 10);
    if (empty) {
      return { date: iso, viewsCount: 0, uniqueViewsCount: 0 };
    }
    const base = wave[idx % wave.length] ?? 32;
    const viewsCount = base + Math.floor((idx * 7) % 15);
    const uniqueViewsCount = Math.max(8, Math.round(viewsCount * 0.68));
    return { date: iso, viewsCount, uniqueViewsCount };
  });
}

function makePreviewAnalytics(
  rangeDays: 7 | 30 | 90,
  empty = false
): BrokerAnalyticsSnapshot {
  const series = buildDeterministicSeries(rangeDays, empty);
  return {
    rangeDays,
    totals: {
      activeListings: empty ? 0 : 9,
      viewsTotal: empty ? 0 : 3842,
      uniqueViewsTotal: empty ? 0 : 2540,
      periodViews: series.reduce((sum, pt) => sum + pt.viewsCount, 0),
      periodUniqueViews: series.reduce((sum, pt) => sum + pt.uniqueViewsCount, 0),
      enquiryCount: empty ? 0 : 27,
      favoriteCount: empty ? 0 : 64,
    },
    series,
  };
}

const PREVIEW_PROPERTIES: ManagedPropertyRowDto[] = [
  {
    id: "prop-camellias",
    slug: "dlf-the-camellias-4bhk-golf-course-road",
    referenceCode: "P25-GGM-1042",
    title: "4 BHK Golf-Facing Residence, DLF Phase 5",
    status: "ACTIVE",
    version: 2,
    purposeCode: "BUY",
    categoryName: "Residential",
    propertyTypeName: "Apartment",
    city: "Gurugram",
    locality: "Golf Course Road",
    price: 54000000,
    priceFrequency: null,
    coverImageUrl: "/images/categories/residential-apartments.jpg",
    mediaCount: 9,
    viewsTotal: 1120,
    uniqueViewsTotal: 780,
    enquiryCount: 11,
    favoriteCount: 28,
    hasPendingRevision: false,
    moderationReason: null,
    isVerified: true,
    updatedAt: "2026-12-15T09:15:00.000Z",
    publishedAt: "2026-12-01T09:15:00.000Z",
    assignedToUserId: "agent-1",
    assignedToName: "Meera Kapoor",
    ownerName: "Rajeshwar Singhania",
  },
  {
    id: "prop-godrej",
    slug: "godrej-woods-3bhk-sector-43-noida",
    referenceCode: "P25-NOI-2084",
    title: "3 BHK Park-View Apartment, Sector 43",
    status: "ACTIVE",
    version: 1,
    purposeCode: "BUY",
    categoryName: "Residential",
    propertyTypeName: "Apartment",
    city: "Noida",
    locality: "Sector 43",
    price: 23500000,
    priceFrequency: null,
    coverImageUrl: "/images/categories/independent-villas.jpg",
    mediaCount: 7,
    viewsTotal: 845,
    uniqueViewsTotal: 590,
    enquiryCount: 8,
    favoriteCount: 19,
    hasPendingRevision: false,
    moderationReason: null,
    isVerified: true,
    updatedAt: "2026-12-14T16:40:00.000Z",
    publishedAt: "2026-11-28T10:00:00.000Z",
    assignedToUserId: "agent-2",
    assignedToName: "Vikram Sethi",
    ownerName: "Kavita Bansal",
  },
  {
    id: "prop-lodha",
    slug: "lodha-world-towers-3bhk-worli",
    referenceCode: "P25-MUM-3119",
    title: "3 BHK High-Floor Lease Suite, Lower Parel",
    status: "PENDING_MODERATION",
    version: 1,
    purposeCode: "RENT",
    categoryName: "Residential",
    propertyTypeName: "Apartment",
    city: "Mumbai",
    locality: "Lower Parel",
    price: 260000,
    priceFrequency: "MONTHLY",
    coverImageUrl: "/images/hero/luxury-living-interior.jpg",
    mediaCount: 6,
    viewsTotal: 0,
    uniqueViewsTotal: 0,
    enquiryCount: 0,
    favoriteCount: 0,
    hasPendingRevision: false,
    moderationReason: null,
    isVerified: false,
    updatedAt: "2026-12-15T14:00:00.000Z",
    publishedAt: null,
    assignedToUserId: null,
    assignedToName: null,
    ownerName: "Aarav Mehta",
  },
  {
    id: "prop-prestige",
    slug: "prestige-lakeside-habitat-whitefield",
    referenceCode: "P25-BLR-4410",
    title: "3 BHK Corner Villa Flat, Whitefield",
    status: "CHANGES_REQUESTED",
    version: 1,
    purposeCode: "BUY",
    categoryName: "Residential",
    propertyTypeName: "Apartment",
    city: "Bengaluru",
    locality: "Whitefield",
    price: 18500000,
    priceFrequency: null,
    coverImageUrl: "/images/categories/builder-floors.jpg",
    mediaCount: 4,
    viewsTotal: 214,
    uniqueViewsTotal: 151,
    enquiryCount: 3,
    favoriteCount: 7,
    hasPendingRevision: true,
    moderationReason:
      "Add interior living room photograph and confirm RERA certificate number.",
    isVerified: false,
    updatedAt: "2026-12-13T11:20:00.000Z",
    publishedAt: null,
    assignedToUserId: "agent-1",
    assignedToName: "Meera Kapoor",
    ownerName: "Siddharth Rao",
  },
];

const POPULATED_OVERVIEW: BrokerDashboardOverview = {
  mode: "AGENCY",
  summary: {
    totalListings: 14,
    publishedListings: 9,
    pendingApprovalListings: 2,
    draftListings: 2,
    rejectedListings: 0,
    changesRequestedListings: 1,
    assignedListings: 3,
    totalViews: 3842,
    totalEnquiries: 27,
    totalFavorites: 64,
    unreadNotifications: 4,
    openFollowUps: 7,
    scheduledSiteVisits: 3,
    activePipelineLeads: 14,
  },
  broker: {
    id: "preview-broker-1",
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
    id: "preview-agency-1",
    name: "Apex Realty Partners",
    slug: "apex-realty-partners",
    publicIdentifier: "apex-realty-partners",
    legalName: "Apex Realty Partners LLP",
    description: "Residential & luxury channel partner across NCR and Bengaluru.",
    logoUrl: null,
    websiteUrl: null,
    contactEmail: "desk@apexrealty.in",
    contactPhone: "+919811001100",
    reraRegistrationNo: "RC/REP/HARERA/GGM/2025/412",
    gstin: null,
    headquartersCity: "Gurugram",
    address: "Two Horizon Center, Golf Course Road, Gurugram",
    establishedYear: 2018,
    status: "VERIFIED",
    verificationReason: null,
    verifiedAt: "2025-05-10T09:00:00.000Z",
    version: 1,
    memberCount: 6,
    propertyCount: 14,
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
  recentProperties: PREVIEW_PROPERTIES,
  assignedProperties: [PREVIEW_PROPERTIES[3]!],
  pendingTasks: [PREVIEW_PROPERTIES[3]!, PREVIEW_PROPERTIES[2]!],
  recentLeads: [
    {
      id: "lead-1",
      propertyId: "prop-camellias",
      propertyTitle: "4 BHK Golf-Facing Residence, DLF Phase 5",
      propertySlug: "dlf-the-camellias-4bhk-golf-course-road",
      propertyReferenceCode: "P25-GGM-1042",
      organizationId: "preview-agency-1",
      senderDisplayName: "Ananya Deshmukh",
      senderContactSummary: "Verified buyer · Protected contact",
      message:
        "Looking to schedule a private viewing this Saturday afternoon with family.",
      intent: "SITE_VISIT",
      status: "NEW",
      source: "PROPERTY_DETAIL",
      assignedToUserId: "preview-broker-1",
      assignedToName: "Rohan Malhotra",
      createdAt: "2026-12-16T08:10:00.000Z",
    },
    {
      id: "lead-2",
      propertyId: "prop-godrej",
      propertyTitle: "3 BHK Park-View Apartment, Sector 43",
      propertySlug: "godrej-woods-3bhk-sector-43-noida",
      propertyReferenceCode: "P25-NOI-2084",
      organizationId: "preview-agency-1",
      senderDisplayName: "Karanveer Singh",
      senderContactSummary: "Verified buyer · Protected contact",
      message:
        "Please share carpet area breakdown, maintenance fee, and possession timeline.",
      intent: "CALLBACK",
      status: "SITE_VISIT_SCHEDULED",
      source: "PROPERTY_DETAIL",
      assignedToUserId: "agent-2",
      assignedToName: "Vikram Sethi",
      createdAt: "2026-12-15T16:45:00.000Z",
    },
    {
      id: "lead-3",
      propertyId: "prop-camellias",
      propertyTitle: "4 BHK Golf-Facing Residence, DLF Phase 5",
      propertySlug: "dlf-the-camellias-4bhk-golf-course-road",
      propertyReferenceCode: "P25-GGM-1042",
      organizationId: "preview-agency-1",
      senderDisplayName: "Priya Narayanan",
      senderContactSummary: "Verified buyer · Protected contact",
      message:
        "Interested in 4 BHK inventory with dual parking bays on higher floors.",
      intent: "INFO",
      status: "CONTACTED",
      source: "SEARCH_LISTING",
      assignedToUserId: "agent-1",
      assignedToName: "Meera Kapoor",
      createdAt: "2026-12-14T12:20:00.000Z",
    },
  ],
  recentNotifications: [
    {
      id: "notif-1",
      type: "ENQUIRY_RECEIVED",
      title: "New site visit enquiry received",
      body: "Ananya Deshmukh requested a viewing for 4 BHK Golf-Facing Residence.",
      actionUrl: "/dashboard/broker/leads/lead-1",
      metadata: null,
      readAt: null,
      createdAt: "2026-12-16T08:11:00.000Z",
    },
    {
      id: "notif-2",
      type: "LISTING_MODERATION",
      title: "Revision requested on P25-BLR-4410",
      body: "Moderation team requested an interior living room photo before publishing.",
      actionUrl: "/dashboard/broker/properties/prop-prestige",
      metadata: null,
      readAt: null,
      createdAt: "2026-12-15T15:30:00.000Z",
    },
  ],
  analytics: {
    ...makePreviewAnalytics(30, false),
    topProperties: [],
    byAgentSummary: [],
  },
  agencyActivity: [
    {
      id: "act-1",
      action: "Assigned P25-GGM-1042 to Meera Kapoor",
      entityType: "PropertyAssignment",
      actorName: "Rohan Malhotra",
      createdAt: "2026-12-15T11:20:00.000Z",
    },
    {
      id: "act-2",
      action: "Submitted 5-listing checkout batch (₹125)",
      entityType: "ListingPaymentOrder",
      actorName: "Rohan Malhotra",
      createdAt: "2026-12-12T09:40:00.000Z",
    },
  ],
  showBrokerAnalytics: true,
  cmsConfig: DEFAULT_BROKER_DASHBOARD_CMS_CONFIG,
  cmsFaqs: [
    {
      question: "How does the ₹25 broker listing pack work?",
      answer:
        "Brokers select a minimum of 5 new property drafts at ₹25 per listing (₹125 minimum pack) for 30 days of live marketplace visibility after admin approval.",
    },
    {
      question: "Does payment automatically publish my property?",
      answer:
        "No. Listing payment unlocks batch submission into the Property25 moderation queue so every published listing meets marketplace verification standards.",
    },
  ],
};

const EMPTY_OVERVIEW: BrokerDashboardOverview = {
  ...POPULATED_OVERVIEW,
  mode: "INDEPENDENT",
  agency: null,
  broker: {
    ...POPULATED_OVERVIEW.broker,
    fullName: "Neha Verma",
    displayName: "Neha Verma",
    email: "neha@vermaproperties.in",
    city: "Noida",
    verificationStatus: "VERIFIED",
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
  assignedProperties: [],
  pendingTasks: [],
  recentLeads: [],
  recentNotifications: [],
  agencyActivity: [],
  analytics: {
    ...makePreviewAnalytics(30, true),
    topProperties: [],
    byAgentSummary: [],
  },
};

const PENDING_OVERVIEW: BrokerDashboardOverview = {
  ...POPULATED_OVERVIEW,
  mode: "INDEPENDENT",
  agency: null,
  broker: {
    ...POPULATED_OVERVIEW.broker,
    fullName: "Arjun Khanna",
    displayName: "Arjun Khanna",
    email: "arjun@khannaestates.in",
    verificationStatus: "PENDING_REVIEW",
    verificationReason:
      "Your broker credentials and RERA registration are under compliance review. Draft listings can be prepared now.",
  },
  summary: {
    totalListings: 3,
    publishedListings: 0,
    pendingApprovalListings: 2,
    draftListings: 1,
    rejectedListings: 0,
    changesRequestedListings: 0,
    assignedListings: 0,
    totalViews: 0,
    totalEnquiries: 0,
    totalFavorites: 0,
    unreadNotifications: 1,
    openFollowUps: 0,
    scheduledSiteVisits: 0,
    activePipelineLeads: 0,
  },
  recentProperties: PREVIEW_PROPERTIES.slice(2, 4),
  assignedProperties: [],
  recentLeads: [],
  agencyActivity: [],
  analytics: {
    ...makePreviewAnalytics(30, true),
    topProperties: [],
    byAgentSummary: [],
  },
};

const POPULATED_PAYMENTS: BrokerRecentPaymentSummary[] = [
  {
    id: "ord-p25-8821",
    propertyCount: 5,
    status: "CAPTURED",
    totalPaise: 12500,
    createdAt: "2026-12-12T09:40:00.000Z",
  },
  {
    id: "ord-p25-8410",
    propertyCount: 10,
    status: "CAPTURED",
    totalPaise: 25000,
    createdAt: "2026-11-24T14:15:00.000Z",
  },
  {
    id: "ord-p25-8390",
    propertyCount: 5,
    status: "PENDING",
    totalPaise: 12500,
    createdAt: "2026-11-18T11:05:00.000Z",
  },
];

export function BrokerDashboardPreviewClient({
  mode,
  initialCollapsed,
  initialPathname,
}: {
  mode: "populated" | "empty" | "pending";
  initialCollapsed: boolean;
  initialPathname: string;
}) {
  const overview =
    mode === "empty"
      ? EMPTY_OVERVIEW
      : mode === "pending"
        ? PENDING_OVERVIEW
        : POPULATED_OVERVIEW;

  const payments = mode === "populated" ? POPULATED_PAYMENTS : [];

  const handlePreviewRangeFetch = React.useCallback(
    async (rangeDays: 7 | 30 | 90): Promise<BrokerAnalyticsSnapshot> => {
      return makePreviewAnalytics(rangeDays, mode !== "populated");
    },
    [mode]
  );

  return (
    <BrokerDashboardShell
      fullName={overview.broker.fullName}
      email={overview.broker.email}
      emailVerified={mode !== "pending"}
      roles={overview.agency ? ["BROKER", "AGENCY_ADMIN"] : ["BROKER"]}
      activeRole={overview.agency ? "AGENCY_ADMIN" : "BROKER"}
      canPost={true}
      brokerAgency={
        overview.agency
          ? {
              id: overview.agency.id,
              name: overview.agency.name,
              status: overview.agency.status,
              role: overview.agency.callerMembership.role,
            }
          : null
      }
      isAdmin={false}
      unreadNotifications={overview.summary.unreadNotifications}
      initialPathname={initialPathname}
      initialCollapsed={initialCollapsed}
      verificationStatus={overview.broker.verificationStatus}
    >
      <BrokerOverviewView
        initialOverview={overview}
        recentPayments={payments}
        onAnalyticsRangeFetch={handlePreviewRangeFetch}
      />
    </BrokerDashboardShell>
  );
}
