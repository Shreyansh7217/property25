"use client";

import * as React from "react";
import { BrokerListingsWorkspace, type Inventory } from "@/components/broker/broker-listings-workspace";
import { BrokerPropertyCockpit } from "@/components/broker/broker-property-cockpit";
import {
  PropertyCockpitSkeleton,
  PropertyInventorySkeleton,
  type BrokerInventoryProperty,
} from "@/components/broker/broker-property-primitives";
import { BrokerDashboardShell } from "@/components/broker/broker-shell";
import type { BrokerPropertyDetail } from "@/types/broker-dashboard";

export type PropertyManagementQaScenario =
  | "table"
  | "grid"
  | "cockpit"
  | "cockpit-media"
  | "cockpit-approval"
  | "rejected"
  | "empty"
  | "skeleton";

const PREVIEW_ELIGIBLE_AGENTS = [
  { userId: "ag_1", fullName: "Meera Kapoor", roleLabel: "Senior Agent" },
  { userId: "ag_2", fullName: "Vikram Sethi", roleLabel: "Agency Manager" },
  { userId: "ag_3", fullName: "Rohan Verma", roleLabel: "Commercial Specialist" },
];

const PREVIEW_PROPERTIES: BrokerInventoryProperty[] = [
  {
    id: "prop_1",
    slug: "dlf-camellias-4bhk-golf-residence",
    referenceCode: "P25-GGM-1042",
    title: "4 BHK Golf-Facing Residence, DLF Phase 5",
    status: "ACTIVE",
    version: 3,
    purposeCode: "SALE",
    categoryName: "Residential",
    propertyTypeName: "Apartment",
    city: "Gurugram",
    locality: "Golf Course Road",
    price: 54000000,
    priceFrequency: "TOTAL",
    coverImageUrl: "/images/hero/luxury-living-interior.jpg",
    mediaCount: 9,
    viewsTotal: 842,
    uniqueViewsTotal: 618,
    enquiryCount: 27,
    favoriteCount: 64,
    hasPendingRevision: false,
    moderationReason: null,
    isVerified: true,
    updatedAt: "2026-12-16T07:45:00.000Z",
    publishedAt: "2026-11-22T09:00:00.000Z",
    expiresAt: "2026-12-20T09:00:00.000Z",
    organizationId: "org_1",
    organizationName: "Apex Realty Partners",
    assignedToUserId: "ag_1",
    assignedToName: "Meera Kapoor",
    ownerName: "Rajeev Khanna",
    paymentStatus: "PAYMENT_COMPLETED",
    paymentOrderId: "ord_101",
    createdAt: "2026-11-20T11:30:00.000Z",
  },
  {
    id: "prop_2",
    slug: "lodha-world-towers-sea-view-3bhk",
    referenceCode: "P25-MUM-1189",
    title: "3 BHK Sea-Facing Sky Residence, Worli",
    status: "ACTIVE",
    version: 2,
    purposeCode: "SALE",
    categoryName: "Residential",
    propertyTypeName: "Apartment",
    city: "Mumbai",
    locality: "Lower Parel · Worli",
    price: 89500000,
    priceFrequency: "TOTAL",
    coverImageUrl: "/images/cities/mumbai.jpg",
    mediaCount: 12,
    viewsTotal: 1290,
    uniqueViewsTotal: 944,
    enquiryCount: 38,
    favoriteCount: 91,
    hasPendingRevision: false,
    moderationReason: null,
    isVerified: true,
    updatedAt: "2026-12-15T14:20:00.000Z",
    publishedAt: "2026-12-01T08:15:00.000Z",
    expiresAt: "2027-01-08T08:15:00.000Z",
    organizationId: "org_1",
    organizationName: "Apex Realty Partners",
    assignedToUserId: "ag_2",
    assignedToName: "Vikram Sethi",
    ownerName: "Siddharth Mehta",
    paymentStatus: "PAYMENT_COMPLETED",
    paymentOrderId: "ord_102",
    createdAt: "2026-11-29T09:00:00.000Z",
  },
  {
    id: "prop_3",
    slug: "cyber-city-grade-a-office-floor",
    referenceCode: "P25-GGM-2091",
    title: "Grade-A Furnished Commercial Office Suite, 4,800 sq.ft.",
    status: "PENDING_MODERATION",
    version: 1,
    purposeCode: "LEASE",
    categoryName: "Commercial",
    propertyTypeName: "Office Space",
    city: "Gurugram",
    locality: "DLF Cyber City",
    price: 460000,
    priceFrequency: "MONTHLY",
    coverImageUrl: "/images/categories/retail-showrooms.jpg",
    mediaCount: 6,
    viewsTotal: 54,
    uniqueViewsTotal: 42,
    enquiryCount: 5,
    favoriteCount: 9,
    hasPendingRevision: false,
    moderationReason: null,
    isVerified: false,
    updatedAt: "2026-12-16T05:15:00.000Z",
    publishedAt: null,
    expiresAt: null,
    organizationId: "org_1",
    organizationName: "Apex Realty Partners",
    assignedToUserId: "ag_3",
    assignedToName: "Rohan Verma",
    ownerName: "Crestline Holdings Pvt Ltd",
    paymentStatus: "PAYMENT_COMPLETED",
    paymentOrderId: "ord_103",
    createdAt: "2026-12-14T10:00:00.000Z",
  },
  {
    id: "prop_4",
    slug: "sector-65-corner-residential-plot",
    referenceCode: "P25-GGM-3044",
    title: "320 Sq.Yd. North-East Park-Facing Plot, Sector 65",
    status: "REJECTED",
    version: 2,
    purposeCode: "SALE",
    categoryName: "Land",
    propertyTypeName: "Residential Plot",
    city: "Gurugram",
    locality: "Golf Course Extension",
    price: 42500000,
    priceFrequency: "TOTAL",
    coverImageUrl: "/images/categories/land-plots.jpg",
    mediaCount: 3,
    viewsTotal: 19,
    uniqueViewsTotal: 15,
    enquiryCount: 1,
    favoriteCount: 2,
    hasPendingRevision: false,
    moderationReason:
      "Please upload clear approach-road photograph and verify plot dimensions against RERA layout.",
    isVerified: false,
    updatedAt: "2026-12-14T16:10:00.000Z",
    publishedAt: null,
    expiresAt: null,
    organizationId: "org_1",
    organizationName: "Apex Realty Partners",
    assignedToUserId: "ag_1",
    assignedToName: "Meera Kapoor",
    ownerName: "Harish Malhotra",
    paymentStatus: "PAYMENT_FAILED",
    paymentOrderId: "ord_104",
    createdAt: "2026-12-12T12:00:00.000Z",
  },
  {
    id: "prop_5",
    slug: "godrej-woods-sector-43-noida-rental",
    referenceCode: "P25-NOI-4102",
    title: "3 BHK Park-View Residence for Lease, Sector 43",
    status: "PAUSED",
    version: 4,
    purposeCode: "RENT",
    categoryName: "Residential",
    propertyTypeName: "Apartment",
    city: "Noida",
    locality: "Sector 43",
    price: 78000,
    priceFrequency: "MONTHLY",
    coverImageUrl: "/images/cities/noida.jpg",
    mediaCount: 7,
    viewsTotal: 312,
    uniqueViewsTotal: 224,
    enquiryCount: 14,
    favoriteCount: 22,
    hasPendingRevision: false,
    moderationReason: null,
    isVerified: true,
    updatedAt: "2026-12-13T11:30:00.000Z",
    publishedAt: "2026-11-25T10:00:00.000Z",
    expiresAt: "2026-12-25T10:00:00.000Z",
    organizationId: "org_1",
    organizationName: "Apex Realty Partners",
    assignedToUserId: "ag_2",
    assignedToName: "Vikram Sethi",
    ownerName: "Neha Bhatia",
    paymentStatus: "PAYMENT_COMPLETED",
    paymentOrderId: "ord_105",
    createdAt: "2026-11-24T09:00:00.000Z",
  },
  {
    id: "prop_6",
    slug: "prestige-lakeside-draft-villa",
    referenceCode: "P25-BLR-5018",
    title: "4 BHK Corner Villa with Private Terrace, Varthur",
    status: "DRAFT",
    version: 1,
    purposeCode: "SALE",
    categoryName: "Residential",
    propertyTypeName: "Villa",
    city: "Bengaluru",
    locality: "Whitefield · Varthur",
    price: 0,
    priceFrequency: "TOTAL",
    coverImageUrl: null,
    mediaCount: 0,
    viewsTotal: 0,
    uniqueViewsTotal: 0,
    enquiryCount: 0,
    favoriteCount: 0,
    hasPendingRevision: false,
    moderationReason: null,
    isVerified: false,
    updatedAt: "2026-12-16T06:00:00.000Z",
    publishedAt: null,
    expiresAt: null,
    organizationId: "org_1",
    organizationName: "Apex Realty Partners",
    assignedToUserId: null,
    assignedToName: null,
    ownerName: "Kiran Rao",
    paymentStatus: "PENDING_PAYMENT",
    paymentOrderId: null,
    createdAt: "2026-12-16T06:00:00.000Z",
  },
];

const PREVIEW_INVENTORY: Inventory = {
  items: PREVIEW_PROPERTIES,
  totalCount: PREVIEW_PROPERTIES.length,
  statusCounts: {
    ACTIVE: 2,
    PENDING_MODERATION: 1,
    DRAFT: 1,
    REJECTED: 1,
    PAUSED: 1,
    EXPIRED: 0,
  },
  page: 1,
  pageSize: 20,
  totalPages: 2,
};

const PREVIEW_COCKPIT_DETAIL: BrokerPropertyDetail = {
  id: "prop_1",
  slug: "dlf-camellias-4bhk-golf-residence",
  referenceCode: "P25-GGM-1042",
  title: "4 BHK Golf-Facing Residence, DLF Phase 5",
  description:
    "Expansive 4 BHK golf-facing residence on a high floor in DLF Phase 5, Gurugram. Features a private elevator foyer, double-glazed floor-to-ceiling facade, modular Bulthaup kitchen, VRV air conditioning, utility quarters, and 3 covered basement parking slots. Ready for immediate possession with clear title documentation.",
  status: "ACTIVE",
  version: 3,
  purposeCode: "SALE",
  categoryName: "Residential",
  propertyTypeName: "Apartment",
  city: "Gurugram",
  locality: "Golf Course Road",
  state: "Haryana",
  price: 54000000,
  priceFrequency: "TOTAL",
  bedrooms: 4,
  carpetAreaSqft: 3420,
  isVerified: true,
  moderationReason: null,
  legalOwnerName: "Rajeev Khanna",
  listedByName: "Meera Kapoor",
  organization: {
    id: "org_1",
    name: "Apex Realty Partners",
    status: "VERIFIED",
  },
  canEdit: true,
  canReassign: true,
  activeAssignment: {
    id: "asn_1",
    assignedToUserId: "ag_1",
    assignedToName: "Meera Kapoor",
    assignedToEmail: "meera@apexrealty.in",
    note: "Lead broker for high-value Golf Course Road inventory and weekend buyer viewings.",
    assignedAt: "2026-12-01T10:00:00.000Z",
  },
  assignmentHistory: [
    {
      id: "asn_1",
      assignedToName: "Meera Kapoor",
      assignedByName: "Vikram Sethi",
      isActive: true,
      note: "Lead broker for high-value Golf Course Road inventory and weekend buyer viewings.",
      createdAt: "2026-12-01T10:00:00.000Z",
      unassignedAt: null,
    },
    {
      id: "asn_0",
      assignedToName: "Rohan Verma",
      assignedByName: "Vikram Sethi",
      isActive: false,
      note: "Initial onboarding photography and site measurement.",
      createdAt: "2026-11-20T12:00:00.000Z",
      unassignedAt: "2026-12-01T09:55:00.000Z",
    },
  ],
  analytics: {
    viewsTotal: 842,
    uniqueViewsTotal: 618,
    enquiryCount: 27,
    favoriteCount: 64,
  },
  media: [
    {
      id: "med_1",
      url: "/images/hero/luxury-living-interior.jpg",
      altText: "Tower exterior overlooking golf greens",
      mediaType: "IMAGE",
      isPrimary: true,
      moderationStatus: "APPROVED",
    },
    {
      id: "med_2",
      url: "/images/marketplace-hero.jpg",
      altText: "Living room with full-height balcony glazing",
      mediaType: "IMAGE",
      isPrimary: false,
      moderationStatus: "APPROVED",
    },
    {
      id: "med_3",
      url: "/images/cities/gurugram.jpg",
      altText: "Evening elevation and clubhouse terrace",
      mediaType: "IMAGE",
      isPrimary: false,
      moderationStatus: "APPROVED",
    },
    {
      id: "med_4",
      url: "/images/auth/auth-architecture.jpg",
      altText: "Landscaped central courtyard and walk",
      mediaType: "FLOOR_PLAN",
      isPrimary: false,
      moderationStatus: "PENDING",
    },
  ],
  moderationHistory: [
    {
      id: "mod_3",
      action: "APPROVE_LISTING",
      fromStatus: "PENDING_MODERATION",
      toStatus: "ACTIVE",
      reason: "Listing photography, floor plan measurements, and pricing verified.",
      createdAt: "2026-11-22T09:00:00.000Z",
    },
    {
      id: "mod_2",
      action: "RESUBMIT_AFTER_CHANGES",
      fromStatus: "CHANGES_REQUESTED",
      toStatus: "PENDING_MODERATION",
      reason: "Updated carpet area to 3,420 sq.ft. and added exterior facade photo.",
      createdAt: "2026-11-21T16:40:00.000Z",
    },
    {
      id: "mod_1",
      action: "REQUEST_CHANGES",
      fromStatus: "PENDING_MODERATION",
      toStatus: "CHANGES_REQUESTED",
      reason: "Please specify carpet area separately from super built-up area.",
      createdAt: "2026-11-21T11:10:00.000Z",
    },
  ],
};

const PREVIEW_REJECTED_DETAIL: BrokerPropertyDetail = {
  ...PREVIEW_COCKPIT_DETAIL,
  id: "prop_4",
  slug: "sector-65-corner-residential-plot",
  referenceCode: "P25-GGM-3044",
  title: "320 Sq.Yd. North-East Park-Facing Plot, Sector 65",
  description: "Freehold residential corner plot near Golf Course Extension Road.",
  status: "REJECTED",
  version: 2,
  categoryName: "Land",
  propertyTypeName: "Residential Plot",
  locality: "Golf Course Extension",
  price: 42500000,
  bedrooms: null,
  carpetAreaSqft: 2880,
  isVerified: false,
  analytics: {
    viewsTotal: 19,
    uniqueViewsTotal: 15,
    enquiryCount: 1,
    favoriteCount: 2,
  },
  moderationReason:
    "Please upload clear approach-road photograph and verify plot dimensions against RERA layout before resubmitting.",
  media: [
    {
      id: "med_r1",
      url: "/images/categories/land-plots.jpg",
      altText: "Plot boundary overview",
      mediaType: "IMAGE",
      isPrimary: true,
      moderationStatus: "REJECTED",
    },
  ],
  moderationHistory: [
    {
      id: "mod_r2",
      action: "REJECT_LISTING",
      fromStatus: "PENDING_MODERATION",
      toStatus: "REJECTED",
      reason:
        "Please upload clear approach-road photograph and verify plot dimensions against RERA layout before resubmitting.",
      createdAt: "2026-12-14T16:10:00.000Z",
    },
    {
      id: "mod_r1",
      action: "SUBMIT_FOR_MODERATION",
      fromStatus: "DRAFT",
      toStatus: "PENDING_MODERATION",
      reason: null,
      createdAt: "2026-12-13T10:15:00.000Z",
    },
  ],
};

export function BrokerPropertyManagementPreviewClient({
  initialScenario,
}: {
  initialScenario: PropertyManagementQaScenario;
}) {
  const [scenario, setScenario] = React.useState<PropertyManagementQaScenario>(initialScenario);
  const [items, setItems] = React.useState<BrokerInventoryProperty[]>(PREVIEW_PROPERTIES);

  const simulateFetch = React.useCallback(
    async (query: URLSearchParams): Promise<Inventory> => {
      const status = query.get("status") ?? "ALL";
      const q = (query.get("q") ?? "").trim().toLowerCase();
      const sort = query.get("sort") ?? "updated_desc";

      let filtered = [...items];
      if (status === "PUBLISHED") {
        filtered = filtered.filter((p) => p.status === "ACTIVE");
      } else if (status === "PENDING_APPROVAL") {
        filtered = filtered.filter((p) => p.status === "PENDING_MODERATION");
      } else if (status === "PENDING_PAYMENT" || status === "PAYMENT_FAILED" || status === "PAYMENT_COMPLETED") {
        filtered = filtered.filter((p) => p.paymentStatus === status);
      } else if (status !== "ALL") {
        filtered = filtered.filter((p) => p.status === status);
      }

      if (q) {
        filtered = filtered.filter(
          (p) =>
            p.title.toLowerCase().includes(q) || p.referenceCode.toLowerCase().includes(q)
        );
      }

      if (sort === "price_asc") filtered.sort((a, b) => a.price - b.price);
      if (sort === "price_desc") filtered.sort((a, b) => b.price - a.price);
      if (sort === "views_desc") filtered.sort((a, b) => b.viewsTotal - a.viewsTotal);

      return {
        ...PREVIEW_INVENTORY,
        items: filtered,
        totalCount: filtered.length,
        totalPages: 1,
      };
    },
    [items]
  );

  const simulateStatusCommand = React.useCallback(
    async (property: BrokerInventoryProperty, command: string) => {
      const nextStatusMap: Record<string, BrokerInventoryProperty["status"]> = {
        PAUSE: "PAUSED",
        RESUME: "ACTIVE",
        RESUBMIT: "PENDING_MODERATION",
        SUBMIT: "PENDING_MODERATION",
        MARK_SOLD: "SOLD",
        MARK_RENTED: "RENTED",
        ARCHIVE: "ARCHIVED",
        REOPEN_DRAFT: "DRAFT",
      };
      const nextStatus = nextStatusMap[command] ?? property.status;
      setItems((prev) =>
        prev.map((item) =>
          item.id === property.id ? { ...item, status: nextStatus, version: item.version + 1 } : item
        )
      );
    },
    []
  );

  return (
    <BrokerDashboardShell
      fullName="Meera Kapoor"
      email="meera@apexrealty.in"
      emailVerified={true}
      roles={["BROKER", "AGENCY_ADMIN"]}
      activeRole="AGENCY_ADMIN"
      canPost={true}
      brokerAgency={{
        id: "org_1",
        name: "Apex Realty Partners",
        status: "VERIFIED",
        role: "OWNER",
      }}
      isAdmin={false}
      unreadNotifications={4}
      initialPathname={
        scenario === "cockpit" ||
        scenario === "cockpit-media" ||
        scenario === "cockpit-approval" ||
        scenario === "rejected"
          ? "/dashboard/broker/properties/prop_1"
          : "/dashboard/broker/properties"
      }
    >
      <div className="mb-4 flex flex-wrap items-center gap-1.5 rounded-xl border border-border bg-surface p-2 text-xs">
        <span className="px-2 font-bold uppercase tracking-wider text-muted-foreground">
          QA Scenario:
        </span>
        {(
          [
            { id: "table", label: "Inventory Table" },
            { id: "grid", label: "Inventory Grid" },
            { id: "cockpit", label: "Property Cockpit" },
            { id: "cockpit-media", label: "Cockpit Media" },
            { id: "cockpit-approval", label: "Approval Timeline" },
            { id: "rejected", label: "Rejected Feedback" },
            { id: "empty", label: "Empty State" },
            { id: "skeleton", label: "Loading Skeletons" },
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

      {scenario === "table" ? (
        <BrokerListingsWorkspace
          key="table"
          initial={{ ...PREVIEW_INVENTORY, items }}
          initialViewMode="table"
          onFetchInventory={simulateFetch}
          onExecuteStatusCommand={simulateStatusCommand}
        />
      ) : scenario === "grid" ? (
        <BrokerListingsWorkspace
          key="grid"
          initial={{ ...PREVIEW_INVENTORY, items }}
          initialViewMode="grid"
          onFetchInventory={simulateFetch}
          onExecuteStatusCommand={simulateStatusCommand}
        />
      ) : scenario === "cockpit" ? (
        <BrokerPropertyCockpit
          key="cockpit"
          initialDetail={PREVIEW_COCKPIT_DETAIL}
          eligibleAgents={PREVIEW_ELIGIBLE_AGENTS}
          initialTab="overview"
          disableDocumentationFetch={true}
        />
      ) : scenario === "cockpit-media" ? (
        <BrokerPropertyCockpit
          key="cockpit-media"
          initialDetail={PREVIEW_COCKPIT_DETAIL}
          eligibleAgents={PREVIEW_ELIGIBLE_AGENTS}
          initialTab="media"
          disableDocumentationFetch={true}
        />
      ) : scenario === "cockpit-approval" ? (
        <BrokerPropertyCockpit
          key="cockpit-approval"
          initialDetail={PREVIEW_COCKPIT_DETAIL}
          eligibleAgents={PREVIEW_ELIGIBLE_AGENTS}
          initialTab="approval"
          disableDocumentationFetch={true}
        />
      ) : scenario === "rejected" ? (
        <BrokerPropertyCockpit
          key="rejected"
          initialDetail={PREVIEW_REJECTED_DETAIL}
          eligibleAgents={PREVIEW_ELIGIBLE_AGENTS}
          initialTab="overview"
          disableDocumentationFetch={true}
        />
      ) : scenario === "empty" ? (
        <BrokerListingsWorkspace
          key="empty"
          initial={{
            items: [],
            totalCount: 0,
            statusCounts: { ACTIVE: 0, PENDING_MODERATION: 0, DRAFT: 0, REJECTED: 0 },
            page: 1,
            pageSize: 20,
            totalPages: 1,
          }}
          initialViewMode="table"
        />
      ) : (
        <div className="space-y-6">
          <PropertyInventorySkeleton rows={5} />
          <PropertyCockpitSkeleton />
        </div>
      )}
    </BrokerDashboardShell>
  );
}
