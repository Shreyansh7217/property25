"use client";

import * as React from "react";
import { useSearchParams } from "next/navigation";
import { AdminFeatureProvider } from "@/components/admin/admin-feature-context";
import { AdminPendingApprovalsConsole } from "@/components/admin/admin-pending-approvals-console";
import {
  AdminProjectsConsole,
  type AdminProjectsInitialData,
} from "@/components/admin/admin-projects-console";
import {
  AdminPropertiesConsole,
  type AdminPropertyQuickViewPayload,
} from "@/components/admin/admin-properties-console";
import { AdminPropertyDetailInspector } from "@/components/admin/admin-property-detail-inspector";
import { AdminShell } from "@/components/admin/admin-shell";
import {
  LocationsConsole,
  type AdminLocationsImportAuditDto,
  type AdminLocationsRowDto,
} from "@/components/admin/locations-console";
import type { AdminPropertyInspectorDto } from "@/modules/properties/admin-detail-service";
import type { AdminPropertyRowDto } from "@/modules/properties/admin-service";

const SYNTHETIC_PROPERTIES: AdminPropertyRowDto[] = [
  {
    id: "prop-43-1",
    slug: "4-bhk-camellias-penthouse-gurugram",
    referenceCode: "P25-GGN-901",
    title: "4 BHK Golf Course Road Sky Penthouse",
    status: "ACTIVE",
    transactionType: "BUY",
    category: "RESIDENTIAL",
    propertyType: "APARTMENT",
    price: 64000000,
    bedrooms: 4,
    carpetAreaSqft: 3000,
    city: "Gurugram",
    locality: "Golf Course Road",
    state: "Haryana",
    ownerName: "Vikramaditya Rao",
    ownerRoles: ["BROKER"],
    organizationName: "Rao Prestige Realty",
    projectName: "The Camellias",
    mediaCount: 6,
    primaryImageUrl: "/images/cities/gurugram.jpg",
    isVerified: true,
    isFeatured: true,
    publishedAt: "2026-12-10T09:00:00.000Z",
    createdAt: "2026-12-08T10:00:00.000Z",
    updatedAt: "2026-12-16T14:20:00.000Z",
  },
  {
    id: "prop-43-2",
    slug: "3-bhk-lakeside-whitefield-bengaluru",
    referenceCode: "P25-BLR-418",
    title: "3 BHK Corner Lakeside Residence, Whitefield",
    status: "PENDING_MODERATION",
    transactionType: "BUY",
    category: "RESIDENTIAL",
    propertyType: "APARTMENT",
    price: 19800000,
    bedrooms: 3,
    carpetAreaSqft: 1680,
    city: "Bengaluru",
    locality: "Whitefield",
    state: "Karnataka",
    ownerName: "Aarav Mehta",
    ownerRoles: ["OWNER"],
    organizationName: null,
    projectName: "Prestige Lakeside Habitat",
    mediaCount: 4,
    primaryImageUrl: "/images/cities/bengaluru.jpg",
    isVerified: false,
    isFeatured: false,
    publishedAt: null,
    createdAt: "2026-12-16T18:30:00.000Z",
    updatedAt: "2026-12-16T18:30:00.000Z",
  },
  {
    id: "prop-43-3",
    slug: "grade-a-office-floor-cyber-city",
    referenceCode: "P25-MUM-712",
    title: "Grade-A Furnished Office Floor, Lower Parel",
    status: "ACTIVE",
    transactionType: "LEASE",
    category: "COMMERCIAL",
    propertyType: "OFFICE",
    price: 420000,
    carpetAreaSqft: 4200,
    city: "Mumbai",
    locality: "Lower Parel",
    state: "Maharashtra",
    ownerName: "Priya Nair",
    ownerRoles: ["BROKER"],
    organizationName: "Nair Commercial Advisory",
    projectName: "Lodha World Towers",
    mediaCount: 5,
    primaryImageUrl: "/images/cities/mumbai.jpg",
    isVerified: true,
    isFeatured: true,
    publishedAt: "2026-12-05T08:00:00.000Z",
    createdAt: "2026-12-04T11:00:00.000Z",
    updatedAt: "2026-12-15T12:15:00.000Z",
  },
  {
    id: "prop-43-4",
    slug: "godrej-woods-3bhk-noida",
    referenceCode: "P25-NOI-309",
    title: "3 BHK Park-Facing Apartment, Sector 43",
    status: "CHANGES_REQUESTED",
    transactionType: "RENT",
    category: "RESIDENTIAL",
    propertyType: "APARTMENT",
    price: 68000,
    bedrooms: 3,
    carpetAreaSqft: 1490,
    city: "Noida",
    locality: "Sector 43",
    state: "Uttar Pradesh",
    ownerName: "Karanveer Singh",
    ownerRoles: ["BROKER"],
    organizationName: "Singh Estates",
    projectName: "Godrej Woods",
    mediaCount: 3,
    primaryImageUrl: "/images/cities/noida.jpg",
    isVerified: false,
    isFeatured: false,
    publishedAt: null,
    createdAt: "2026-12-14T11:20:00.000Z",
    updatedAt: "2026-12-16T09:10:00.000Z",
  },
  {
    id: "prop-43-5",
    slug: "draft-plot-sarjapur-road",
    referenceCode: "P25-BLR-522",
    title: "East-Facing Corner Residential Plot, Sarjapur",
    status: "DRAFT",
    transactionType: "BUY",
    category: "PLOT_LAND",
    propertyType: "PLOT",
    price: 0,
    plotAreaSqft: 2400,
    city: "Bengaluru",
    locality: "Sarjapur Road",
    state: "Karnataka",
    ownerName: "Sandeep Malhotra",
    ownerRoles: ["OWNER"],
    organizationName: null,
    projectName: null,
    mediaCount: 0,
    primaryImageUrl: null,
    isVerified: false,
    isFeatured: false,
    publishedAt: null,
    createdAt: "2026-12-16T07:00:00.000Z",
    updatedAt: "2026-12-16T07:00:00.000Z",
  },
];

const SYNTHETIC_QUICK_VIEW: Record<string, AdminPropertyQuickViewPayload> = {
  "prop-43-1": {
    property: {
      id: "prop-43-1",
      slug: "4-bhk-camellias-penthouse-gurugram",
      referenceCode: "P25-GGN-901",
      title: "4 BHK Golf Course Road Sky Penthouse",
      description:
        "Corner east-facing sky penthouse with wrap-around terrace, private lift lobby, double-height living room, and golf course views.",
      status: "ACTIVE",
      transactionType: "BUY",
      category: "RESIDENTIAL",
      propertyType: "APARTMENT",
      price: 64000000,
      carpetAreaSqft: 3000,
      plotAreaSqft: null,
      reraRegistrationNo: "RC/REP/HARERA/GGM/2025/041",
      isVerified: true,
      isFeatured: true,
      location: {
        city: "Gurugram",
        locality: "Golf Course Road",
        subLocality: "Sector 42",
        state: "Haryana",
        pincode: "122009",
      },
      owner: { id: "u-brk-1", fullName: "Vikramaditya Rao", roles: ["BROKER"], status: "ACTIVE" },
      organization: {
        id: "org-1",
        name: "Rao Prestige Realty",
        type: "BROKERAGE",
        status: "VERIFIED",
      },
      media: [
        {
          id: "m-1",
          url: "/images/cities/gurugram.jpg",
          altText: "Tower exterior view",
          isPrimary: true,
        },
        {
          id: "m-2",
          url: "/images/cities/bengaluru.jpg",
          altText: "Clubhouse landscaped deck",
          isPrimary: false,
        },
      ],
    },
    allowedTransitions: ["PAUSED", "UNDER_OFFER", "SOLD", "ARCHIVED"],
    auditLogs: [
      {
        id: "aud-1",
        action: "admin.property.publish",
        actorName: "Aarav Mehta",
        previousState: { status: "PENDING_MODERATION" },
        nextState: { status: "ACTIVE" },
        createdAt: "2026-12-10T09:00:00.000Z",
      },
    ],
  },
};

const SYNTHETIC_INSPECTOR: AdminPropertyInspectorDto = {
  id: "prop-43-2",
  slug: "3-bhk-lakeside-whitefield-bengaluru",
  referenceCode: "P25-BLR-418",
  title: "3 BHK Corner Lakeside Residence, Whitefield",
  description:
    "Spacious 3 BHK east-facing residence overlooking Varthur Lake with modular kitchen, 2 covered parking slots, power backup, and direct clubhouse access.",
  status: "PENDING_MODERATION",
  transactionType: "BUY",
  category: "RESIDENTIAL",
  propertyType: "APARTMENT",
  categoryName: "Residential",
  propertyTypeName: "Apartment",
  listingPurposeCode: "BUY",
  fieldSchemaVersion: 3,
  price: 19800000,
  pricePerSqft: 11785,
  securityDeposit: null,
  maintenanceMonthly: 6500,
  isPriceNegotiable: true,
  bedrooms: 3,
  bathrooms: 3,
  balconies: 2,
  carpetAreaSqft: 1680,
  builtUpAreaSqft: 1920,
  superBuiltUpAreaSqft: 2150,
  plotAreaSqft: null,
  floorNumber: 14,
  totalFloors: 22,
  coveredParkingCount: 2,
  openParkingCount: 0,
  furnishingStatus: "SEMI_FURNISHED",
  facing: "EAST",
  possessionStatus: "READY_TO_MOVE",
  propertyAgeYears: 3,
  reraRegistrationNo: "PRM/KA/RERA/1251/446/PR/171015/000394",
  isVerified: false,
  isFeatured: false,
  isExclusive: false,
  publishedAt: null,
  expiresAt: null,
  createdAt: "2026-12-16T12:30:00.000Z",
  updatedAt: "2026-12-16T15:10:00.000Z",
  moderationReason: null,
  moderatedAt: null,
  pendingRevision: null,
  analytics: { viewsTotal: 0, uniqueViewsTotal: 0 },
  societyName: "Prestige Lakeside Habitat",
  privateAddress: "Tower 9, Apt 1403, Varthur Main Road (Admin Only)",
  moderationHistory: [
    {
      id: "mh-1",
      action: "SUBMITTED",
      fromStatus: "DRAFT",
      toStatus: "PENDING_MODERATION",
      reason: "Submitted by property owner after media upload.",
      actorEmail: "aarav.mehta@property25.test",
      createdAt: "2026-12-16T12:30:00.000Z",
    },
  ],
  location: {
    city: "Bengaluru",
    state: "Karnataka",
    locality: "Whitefield",
    subLocality: "Varthur",
    pincode: "560087",
    latitude: 12.9592,
    longitude: 77.7499,
  },
  owner: {
    id: "usr-p25-101",
    fullName: "Aarav Mehta",
    email: "aarav.mehta@property25.test",
    roles: ["OWNER"],
  },
  listedBy: null,
  organization: null,
  project: {
    id: "proj-43-1",
    name: "Prestige Lakeside Habitat",
    slug: "prestige-lakeside-habitat",
    reraRegistrationNo: "PRM/KA/RERA/1251/446/PR/171015/000394",
  },
  categorizedMedia: {
    photos: [
      {
        id: "med-43-1",
        url: "/images/cities/bengaluru.jpg",
        altText: "Lakeside elevation",
        caption: "Main elevation overlooking lake",
        mediaType: "IMAGE",
        mediaCategory: "EXTERIOR",
        isPrimary: true,
        sortOrder: 0,
        width: 1200,
        height: 800,
        floorPlanTitle: null,
        floorPlanAreaSqft: null,
      },
      {
        id: "med-43-2",
        url: "/images/marketplace-hero.jpg",
        altText: "Landscaped courtyard",
        caption: "Central landscaped podium & walking track",
        mediaType: "IMAGE",
        mediaCategory: "AMENITIES",
        isPrimary: false,
        sortOrder: 1,
        width: 1200,
        height: 800,
        floorPlanTitle: null,
        floorPlanAreaSqft: null,
      },
    ],
    floorPlans: [],
    videos: [],
    virtualTours: [],
    brochures: [],
    photoCategories: ["EXTERIOR", "AMENITIES"],
    totalCount: 2,
  },
  mediaModerationItems: [
    {
      id: "med-43-1",
      url: "/images/cities/bengaluru.jpg",
      mediaType: "IMAGE",
      mediaCategory: "EXTERIOR",
      caption: "Main elevation overlooking lake",
      altText: "Lakeside elevation",
      isPrimary: true,
      moderationStatus: "PENDING",
      moderationNote: null,
      floorPlanTitle: null,
      floorPlanAreaSqft: null,
    },
    {
      id: "med-43-2",
      url: "/images/marketplace-hero.jpg",
      mediaType: "IMAGE",
      mediaCategory: "AMENITIES",
      caption: "Central landscaped podium & walking track",
      altText: "Landscaped courtyard",
      isPrimary: false,
      moderationStatus: "APPROVED",
      moderationNote: null,
      floorPlanTitle: null,
      floorPlanAreaSqft: null,
    },
  ],
  highlights: [
    { key: "config", label: "Configuration", value: "3 BHK", iconKey: "bed" },
    { key: "carpet", label: "Carpet Area", value: "1,680 sq.ft.", iconKey: "area" },
    { key: "floor", label: "Floor", value: "14 of 22", iconKey: "floor" },
    { key: "facing", label: "Facing", value: "East", iconKey: "facing" },
  ],
  areaBreakdown: [
    { key: "carpet", label: "Carpet Area", basisLabel: "RERA Carpet", sqft: 1680, sqYd: 187, sqMeter: "156.1" },
    { key: "builtup", label: "Built-up Area", basisLabel: "Built-up", sqft: 1920, sqYd: 213, sqMeter: "178.4" },
  ],
  dynamicAttributeSections: [],
  rawDynamicAttributes: {},
  amenities: [
    { id: "a1", code: "CLUBHOUSE", name: "Clubhouse", category: "RECREATION" },
    { id: "a2", code: "POWER_BACKUP", name: "24x7 Power Backup", category: "UTILITIES" },
    { id: "a3", code: "SECURITY", name: "Gated Security", category: "SECURITY" },
  ],
  allowedNextStatuses: ["ACTIVE", "CHANGES_REQUESTED", "REJECTED", "DRAFT", "ARCHIVED"],
  auditLogs: [
    {
      id: "aud-43-1",
      action: "property.submit_for_moderation",
      actorId: "usr-p25-101",
      actorEmail: "aarav.mehta@property25.test",
      createdAt: "2026-12-16T12:30:00.000Z",
      metadata: { status: "PENDING_MODERATION" },
    },
  ],
};

const SYNTHETIC_PROJECTS: AdminProjectsInitialData = {
  items: [
    {
      id: "proj-43-1",
      slug: "prestige-lakeside-habitat",
      name: "Prestige Lakeside Habitat",
      status: "ACTIVE",
      projectType: "RESIDENTIAL_APARTMENT",
      possessionStatus: "READY_TO_MOVE",
      developerId: "dev-1",
      developerName: "Prestige Estates Projects",
      developerStatus: "VERIFIED",
      city: "Bengaluru",
      locality: "Whitefield",
      state: "Karnataka",
      reraRegistrationNo: "PRM/KA/RERA/1251/446/PR/171015/000394",
      priceRangeMin: 14500000,
      priceRangeMax: 34000000,
      towersCount: 14,
      configurationsCount: 6,
      phasesCount: 3,
      version: 5,
      updatedAt: "2026-12-15T10:00:00.000Z",
    },
    {
      id: "proj-43-2",
      slug: "narmada-skyline-baner",
      name: "Narmada Skyline Towers",
      status: "UPCOMING",
      projectType: "MIXED_USE",
      possessionStatus: "NEW_LAUNCH",
      developerId: "dev-2",
      developerName: "Narmada Skyline Developers",
      developerStatus: "VERIFIED",
      city: "Pune",
      locality: "Baner",
      state: "Maharashtra",
      reraRegistrationNo: "P52100049812",
      priceRangeMin: 12500000,
      priceRangeMax: 29500000,
      towersCount: 4,
      configurationsCount: 5,
      phasesCount: 2,
      version: 2,
      updatedAt: "2026-12-14T16:00:00.000Z",
    },
    {
      id: "proj-43-3",
      slug: "deccan-crest-plotted-enclave",
      name: "Deccan Crest Plotted Enclave",
      status: "DRAFT",
      projectType: "PLOTTED_DEVELOPMENT",
      possessionStatus: "UNDER_CONSTRUCTION",
      developerId: "dev-3",
      developerName: "Deccan Crest Homes",
      developerStatus: "PENDING_VERIFICATION",
      city: "Hyderabad",
      locality: "Tellapur",
      state: "Telangana",
      reraRegistrationNo: null,
      priceRangeMin: 8500000,
      priceRangeMax: 16000000,
      towersCount: 0,
      configurationsCount: 4,
      phasesCount: 1,
      version: 1,
      updatedAt: "2026-12-16T08:00:00.000Z",
    },
  ],
  totalCount: 3,
  statusCounts: { ACTIVE: 14, UPCOMING: 6, DRAFT: 4 },
};

const SYNTHETIC_LOCATION_AUDIT: AdminLocationsImportAuditDto = {
  coverage: {
    states: 28,
    unionTerritories: 8,
    districts: 785,
    citiesAndTowns: 4210,
    localities: 18420,
    aliases: 6150,
    sourceName: "Local Government Directory (LGD)",
    sourceVersion: "LGD-2026.2",
    sourceUrl: "https://lgdirectory.gov.in",
  },
  runs: [
    {
      id: "run-1",
      datasetName: "Pan-India LGD Sync",
      sourceVersion: "LGD-2026.2",
      mode: "UPSERT_SAFE",
      status: "COMPLETED",
      statesCount: 28,
      unionTerritoriesCount: 8,
      districtsCount: 785,
      citiesCount: 4210,
      insertedCount: 112,
      updatedCount: 34,
      preservedCount: 4064,
      mergedDuplicatesCount: 9,
      startedAt: "2026-12-01T06:00:00.000Z",
      completedAt: "2026-12-01T06:02:14.000Z",
    },
  ],
};

const SYNTHETIC_LOCATION_ROWS: AdminLocationsRowDto[] = [
  {
    id: "city-blr",
    name: "Bengaluru",
    slug: "bengaluru",
    isActive: true,
    isPopular: true,
    lgdCode: "29572",
    settlementTypeLabel: "Metro Corporation",
    state: { id: "st-ka", name: "Karnataka", code: "KA" },
    latitude: 12.9716,
    longitude: 77.5946,
    _count: { localities: 412, properties: 1280 },
  },
  {
    id: "city-ggn",
    name: "Gurugram",
    slug: "gurugram",
    isActive: true,
    isPopular: true,
    lgdCode: "06086",
    settlementTypeLabel: "Municipal Corporation",
    state: { id: "st-hr", name: "Haryana", code: "HR" },
    latitude: 28.4595,
    longitude: 77.0266,
    _count: { localities: 268, properties: 940 },
  },
  {
    id: "city-pune",
    name: "Pune",
    slug: "pune",
    isActive: true,
    isPopular: true,
    lgdCode: "27521",
    settlementTypeLabel: "Metro Corporation",
    state: { id: "st-mh", name: "Maharashtra", code: "MH" },
    latitude: 18.5204,
    longitude: 73.8567,
    _count: { localities: 315, properties: 875 },
  },
];

export function SuperAdminPropertiesPreviewClient() {
  const searchParams = useSearchParams();
  const view = searchParams.get("view") ?? "all";

  const titles: Record<string, { title: string; eyebrow: string; description: string }> = {
    all: {
      title: "Property Management",
      eyebrow: "Property Operations",
      description:
        "Manage live, pending, draft, and moderated property listings, inspect disclosures, and apply audited transitions across Property25.",
    },
    pending: {
      title: "Property Approval & Moderation Queue",
      eyebrow: "Moderation Operations",
      description:
        "Inspect submitted residential, commercial, plot, and PG listings, review completeness and media compliance, and record audited moderation decisions.",
    },
    detail: {
      title: "Property Detail Inspector",
      eyebrow: "Property Operations",
      description:
        "Inspect listing specifications, completeness audit, categorized media moderation, location & owner attribution, and audit history.",
    },
    projects: {
      title: "Real Estate Projects",
      eyebrow: "Project Management",
      description:
        "Create and govern real estate projects, developers, phases, towers, unit configurations, RERA disclosures, floor plans, and brochures.",
    },
    locations: {
      title: "Location Control Center",
      eyebrow: "Hierarchical Geography & Aliases",
      description:
        "Maintain canonical Country → State/UT → District → City → Locality → Sub-locality hierarchy, Search Regions, and normalized search aliases.",
    },
  };

  const meta = titles[view] ?? titles.all!;

  return (
    <AdminFeatureProvider
      initialActiveFeatureKeys={[
        "admin_dashboard_auth",
        "admin_feature_management",
        "admin_property_management",
        "admin_enquiries_and_listing_requests",
        "admin_contact_and_essential_settings",
      ]}
      adminProfile={{
        fullName: "Aarav Mehta",
        email: "superadmin@property25.test",
        roleLabel: "SUPER ADMIN",
        roles: ["SUPER_ADMIN"],
      }}
    >
      <AdminShell title={meta.title} eyebrow={meta.eyebrow} description={meta.description}>
        {view === "all" ? (
          <AdminPropertiesConsole
            skipShell
            initialData={{
              items: SYNTHETIC_PROPERTIES,
              totalCount: SYNTHETIC_PROPERTIES.length,
              page: 1,
              pageSize: 15,
              totalPages: 1,
              statusCounts: {
                ACTIVE: 1248,
                PENDING_MODERATION: 18,
                CHANGES_REQUESTED: 7,
                DRAFT: 42,
                REJECTED: 11,
              },
              featuredCount: 24,
              dbStatus: "connected",
            }}
            preloadedQuickView={SYNTHETIC_QUICK_VIEW}
          />
        ) : view === "pending" ? (
          <AdminPendingApprovalsConsole
            initialList={{
              items: [SYNTHETIC_PROPERTIES[1]!, SYNTHETIC_PROPERTIES[3]!],
              totalCount: 2,
              page: 1,
              pageSize: 25,
              totalPages: 1,
              statusCounts: {
                PENDING_MODERATION: 18,
                CHANGES_REQUESTED: 7,
                ACTIVE: 1248,
                REJECTED: 11,
              },
              dbStatus: "connected",
            }}
            preloadedInspectorDetails={{
              "prop-43-2": SYNTHETIC_INSPECTOR,
              "prop-43-4": {
                ...SYNTHETIC_INSPECTOR,
                id: "prop-43-4",
                referenceCode: "P25-NOI-309",
                title: "3 BHK Park-Facing Apartment, Sector 43",
                status: "CHANGES_REQUESTED",
              },
            }}
          />
        ) : view === "detail" ? (
          <AdminPropertyDetailInspector initialDetail={SYNTHETIC_INSPECTOR} />
        ) : view === "projects" ? (
          <AdminProjectsConsole skipShell initialData={SYNTHETIC_PROJECTS} />
        ) : (
          <LocationsConsole
            skipShell
            initialLevel="CITY"
            initialTotal={SYNTHETIC_LOCATION_ROWS.length}
            initialImportAudit={SYNTHETIC_LOCATION_AUDIT}
            initialRows={SYNTHETIC_LOCATION_ROWS}
          />
        )}
      </AdminShell>
    </AdminFeatureProvider>
  );
}
