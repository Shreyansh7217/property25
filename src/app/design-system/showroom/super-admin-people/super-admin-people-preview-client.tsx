"use client";

import * as React from "react";
import { useSearchParams } from "next/navigation";
import { AdminBrokersConsole, type AdminBrokerRowDto } from "@/components/admin/admin-brokers-console";
import { AdminDevelopersConsole } from "@/components/admin/admin-developers-console";
import { AdminFeatureProvider } from "@/components/admin/admin-feature-context";
import { AdminOwnersConsole } from "@/components/admin/admin-owners-console";
import { AdminShell } from "@/components/admin/admin-shell";
import { AdminUserDetail, type AdminUserDetailPayload } from "@/components/admin/admin-user-detail";
import { AdminUsersConsole, type AdminUserListRow } from "@/components/admin/admin-users-console";
import {
  BusinessVerificationConsole,
  type AdminVerificationItemDto,
} from "@/components/admin/business-verification-console";
import type { QuickDrawerUserPayload } from "@/components/admin/people-management-primitives";
import type { AdminOwnerRowDto } from "@/modules/owner/admin-service";
import type { AdminDeveloperDto } from "@/modules/projects/admin-service";

const SYNTHETIC_USERS: AdminUserListRow[] = [
  {
    id: "usr-p25-101",
    fullName: "Aarav Mehta",
    email: "aarav.mehta@property25.test",
    phone: "+919845012345",
    status: "ACTIVE",
    emailVerifiedAt: "2026-10-12T08:00:00.000Z",
    phoneVerifiedAt: "2026-10-12T08:15:00.000Z",
    createdAt: "2026-10-12T08:00:00.000Z",
    lastLoginAt: "2026-12-17T04:10:00.000Z",
    profile: { preferredCity: "Bengaluru", accountType: "OWNER" },
    roleAssignments: [
      { role: "OWNER", status: "ACTIVE" },
      { role: "BUYER", status: "ACTIVE" },
    ],
    businessVerification: [],
  },
  {
    id: "usr-p25-102",
    fullName: "Vikramaditya Rao",
    email: "vikram@raoprestige.test",
    phone: "+919811145678",
    status: "ACTIVE",
    emailVerifiedAt: "2026-11-04T09:20:00.000Z",
    phoneVerifiedAt: "2026-11-04T09:25:00.000Z",
    createdAt: "2026-11-04T09:20:00.000Z",
    lastLoginAt: "2026-12-16T18:45:00.000Z",
    profile: { preferredCity: "Gurugram", accountType: "BROKER" },
    roleAssignments: [{ role: "BROKER", status: "ACTIVE" }],
    businessVerification: [
      {
        type: "BROKER",
        status: "VERIFIED",
        submittedAt: "2026-11-04T10:00:00.000Z",
        reviewedAt: "2026-11-05T11:30:00.000Z",
      },
    ],
  },
  {
    id: "usr-p25-103",
    fullName: "Karanveer Singh",
    email: "karanveer@singhestates.test",
    phone: "+919900223344",
    status: "ACTIVE",
    emailVerifiedAt: "2026-12-14T11:00:00.000Z",
    phoneVerifiedAt: null,
    createdAt: "2026-12-14T11:00:00.000Z",
    lastLoginAt: "2026-12-16T15:10:00.000Z",
    profile: { preferredCity: "Bengaluru", accountType: "BROKER" },
    roleAssignments: [{ role: "BUYER", status: "ACTIVE" }],
    businessVerification: [
      {
        type: "BROKER",
        status: "PENDING_REVIEW",
        submittedAt: "2026-12-16T15:10:00.000Z",
        reviewedAt: null,
      },
    ],
  },
  {
    id: "usr-p25-104",
    fullName: "Rohan Deshmukh",
    email: "rohan.deshmukh@property25.test",
    phone: "+919820198201",
    status: "ACTIVE",
    emailVerifiedAt: "2026-12-01T14:00:00.000Z",
    phoneVerifiedAt: "2026-12-01T14:05:00.000Z",
    createdAt: "2026-12-01T14:00:00.000Z",
    lastLoginAt: "2026-12-17T02:20:00.000Z",
    profile: { preferredCity: "Mumbai", accountType: "BUYER" },
    roleAssignments: [{ role: "BUYER", status: "ACTIVE" }],
    businessVerification: [],
  },
  {
    id: "usr-p25-105",
    fullName: "Sandeep Malhotra",
    email: "sandeep@malhotradev.test",
    phone: "+919810077665",
    status: "SUSPENDED",
    emailVerifiedAt: "2026-09-18T12:00:00.000Z",
    phoneVerifiedAt: null,
    createdAt: "2026-09-18T12:00:00.000Z",
    lastLoginAt: "2026-11-29T09:00:00.000Z",
    profile: { preferredCity: "Noida", accountType: "OWNER" },
    roleAssignments: [{ role: "OWNER", status: "ACTIVE" }],
    businessVerification: [],
  },
];

const SYNTHETIC_DRAWER_USERS: Record<string, QuickDrawerUserPayload> = {
  "usr-p25-101": {
    id: "usr-p25-101",
    fullName: "Aarav Mehta",
    email: "aarav.mehta@property25.test",
    phone: "+919845012345",
    status: "ACTIVE",
    emailVerifiedAt: "2026-10-12T08:00:00.000Z",
    phoneVerifiedAt: "2026-10-12T08:15:00.000Z",
    createdAt: "2026-10-12T08:00:00.000Z",
    lastLoginAt: "2026-12-17T04:10:00.000Z",
    profile: { preferredCity: "Bengaluru", accountType: "OWNER" },
    roleAssignments: [
      { role: "OWNER", status: "ACTIVE" },
      { role: "BUYER", status: "ACTIVE" },
    ],
    businessVerification: [],
    activitySummary: {
      propertyTotal: 3,
      activeListings: 2,
      pendingListings: 1,
      enquiryCount: 4,
      savedPropertyCount: 7,
    },
    recentProperties: [
      {
        id: "prop-owner-1",
        title: "Sunlit 3 BHK Sky Residence near Metro, Indiranagar",
        referenceCode: "P25-OWN-101",
        status: "ACTIVE",
        category: "RESIDENTIAL",
        price: 24500000,
        city: "Bengaluru",
        locality: "Indiranagar",
        updatedAt: "2026-12-16T08:00:00.000Z",
      },
    ],
    auditLogs: [
      {
        id: "aud-syn-1",
        action: "admin.user.role.assign",
        entityType: "User",
        actorName: "Super Admin",
        previousState: { status: "BUYER" },
        nextState: { status: "OWNER" },
        createdAt: "2026-10-14T10:15:00.000Z",
      },
    ],
  },
};

const SYNTHETIC_FULL_DETAIL: AdminUserDetailPayload = {
  id: "usr-p25-102",
  fullName: "Vikramaditya Rao",
  email: "vikram@raoprestige.test",
  phone: "+919811145678",
  status: "ACTIVE",
  emailVerifiedAt: "2026-11-04T09:20:00.000Z",
  phoneVerifiedAt: "2026-11-04T09:25:00.000Z",
  createdAt: "2026-11-04T09:20:00.000Z",
  lastLoginAt: "2026-12-16T18:45:00.000Z",
  profile: { accountType: "BROKER", preferredCity: "Gurugram" },
  ownerProfile: null,
  brokerProfile: { agencyName: "Rao Prestige Realty", reraRegistrationNo: "RC/REP/HARERA/GGM/2025/041" },
  builderProfile: null,
  roleAssignments: [
    {
      id: "ra-1",
      role: "BROKER",
      status: "ACTIVE",
      assignedAt: "2026-11-05T11:30:00.000Z",
      revokedAt: null,
    },
    {
      id: "ra-2",
      role: "AGENCY_ADMIN",
      status: "ACTIVE",
      assignedAt: "2026-11-05T11:30:00.000Z",
      revokedAt: null,
    },
  ],
  businessVerification: [
    {
      id: "ver-brk-102",
      type: "BROKER",
      status: "VERIFIED",
      submittedAt: "2026-11-04T10:00:00.000Z",
      reviewedAt: "2026-11-05T11:30:00.000Z",
      decisionReason: "HARERA registration verified against official portal record.",
      reviewedBy: { id: "sa-1", fullName: "Aarav Mehta", email: "superadmin@property25.test" },
      details: {
        agencyName: "Rao Prestige Realty Pvt. Ltd.",
        reraRegistrationNo: "RC/REP/HARERA/GGM/2025/041",
        operatingCities: ["Gurugram", "South Delhi", "Noida"],
        officeAddress: "Tower B, DLF Cyber City Phase II, Gurugram",
        yearsInOperation: 11,
      },
    },
  ],
  authSessions: [
    {
      id: "sess-1",
      activeRole: "BROKER",
      createdAt: "2026-12-16T08:00:00.000Z",
      lastSeenAt: "2026-12-16T18:45:00.000Z",
      expiresAt: "2026-12-23T08:00:00.000Z",
      userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X) Chrome/131.0",
    },
  ],
  activitySummary: {
    propertyTotal: 14,
    activeListings: 11,
    pendingListings: 2,
    enquiryCount: 6,
    savedPropertyCount: 2,
  },
  recentProperties: [
    {
      id: "prop-brk-1",
      title: "Grade-A Managed Office Floor, Cyber City Tower B",
      referenceCode: "P25-GGN-8398",
      status: "ACTIVE",
      category: "COMMERCIAL",
      price: 285000,
      city: "Gurugram",
      locality: "DLF Cyber City",
      updatedAt: "2026-12-16T14:20:00.000Z",
    },
    {
      id: "prop-brk-2",
      title: "4 BHK Golf Course Road Penthouse",
      referenceCode: "P25-GGN-8410",
      status: "PENDING_MODERATION",
      category: "RESIDENTIAL",
      price: 64000000,
      city: "Gurugram",
      locality: "Golf Course Road",
      updatedAt: "2026-12-15T11:10:00.000Z",
    },
  ],
  auditLogs: [
    {
      id: "aud-1",
      action: "admin.business_verification.verified",
      entityType: "BusinessVerification",
      actorName: "Aarav Mehta",
      previousState: { status: "PENDING_REVIEW" },
      nextState: { status: "VERIFIED" },
      createdAt: "2026-11-05T11:30:00.000Z",
    },
    {
      id: "aud-2",
      action: "admin.user.role.assign",
      entityType: "User",
      actorName: "Aarav Mehta",
      previousState: { status: "BUYER" },
      nextState: { status: "BROKER" },
      createdAt: "2026-11-05T11:30:00.000Z",
    },
  ],
};

const SYNTHETIC_BROKERS: AdminBrokerRowDto[] = [
  {
    id: "usr-p25-102",
    fullName: "Vikramaditya Rao",
    email: "vikram@raoprestige.test",
    phone: "+919811145678",
    status: "ACTIVE",
    roles: ["BROKER", "AGENCY_ADMIN"],
    city: "Gurugram",
    reraRegistrationNo: "RC/REP/HARERA/GGM/2025/041",
    agencyName: "Rao Prestige Realty",
    agencyId: "ag-1",
    agencyRole: "OWNER",
    verificationId: "ver-brk-102",
    verificationStatus: "VERIFIED",
    submittedAt: "2026-11-04T10:00:00.000Z",
    createdAt: "2026-11-04T09:20:00.000Z",
    listingCounts: { total: 14, published: 11, pending: 2, drafts: 1 },
  },
  {
    id: "usr-p25-103",
    fullName: "Karanveer Singh",
    email: "karanveer@singhestates.test",
    phone: "+919900223344",
    status: "ACTIVE",
    roles: ["BUYER"],
    city: "Bengaluru",
    reraRegistrationNo: "PRM/KA/RERA/1251/446/AG/2025",
    agencyName: "Karanveer Singh Estates",
    agencyId: null,
    agencyRole: null,
    verificationId: "ver-brk-103",
    verificationStatus: "PENDING_REVIEW",
    submittedAt: "2026-12-16T15:10:00.000Z",
    createdAt: "2026-12-14T11:00:00.000Z",
    listingCounts: { total: 3, published: 0, pending: 3, drafts: 0 },
  },
  {
    id: "usr-p25-106",
    fullName: "Priya Nair",
    email: "priya@nairadvisory.test",
    phone: "+919845778899",
    status: "ACTIVE",
    roles: ["BROKER"],
    city: "Mumbai",
    reraRegistrationNo: "A51800041920",
    agencyName: "Priya Nair Realty Advisory",
    agencyId: "ag-2",
    agencyRole: "ADMIN",
    verificationId: "ver-brk-106",
    verificationStatus: "VERIFIED",
    submittedAt: "2026-10-20T09:00:00.000Z",
    createdAt: "2026-10-18T12:00:00.000Z",
    listingCounts: { total: 9, published: 8, pending: 0, drafts: 1 },
  },
];

const SYNTHETIC_OWNERS: AdminOwnerRowDto[] = [
  {
    id: "usr-p25-101",
    fullName: "Aarav Mehta",
    displayName: "Aarav Mehta",
    email: "aarav.mehta@property25.test",
    phone: "+919845012345",
    status: "ACTIVE",
    emailVerifiedAt: "2026-10-12T08:00:00.000Z",
    preferredCity: "Bengaluru",
    ownershipType: "Individual Owner",
    publicIdentifier: "aarav-mehta-blr",
    showPublicProfile: true,
    createdAt: "2026-10-12T08:00:00.000Z",
    lastLoginAt: "2026-12-17T04:10:00.000Z",
    listingCounts: { total: 3, published: 2, pending: 1, drafts: 0, paused: 0 },
  },
  {
    id: "usr-p25-105",
    fullName: "Sandeep Malhotra",
    displayName: "Sandeep Malhotra",
    email: "sandeep@malhotradev.test",
    phone: "+919810077665",
    status: "SUSPENDED",
    emailVerifiedAt: "2026-09-18T12:00:00.000Z",
    preferredCity: "Noida",
    ownershipType: "Joint Owner",
    publicIdentifier: "sandeep-noida",
    showPublicProfile: false,
    createdAt: "2026-09-18T12:00:00.000Z",
    lastLoginAt: "2026-11-29T09:00:00.000Z",
    listingCounts: { total: 2, published: 0, pending: 0, drafts: 2, paused: 0 },
  },
];

const SYNTHETIC_DEVELOPERS: AdminDeveloperDto[] = [
  {
    id: "dev-1",
    version: 2,
    name: "Narmada Skyline Developers",
    legalName: "Narmada Skyline Infra Pvt. Ltd.",
    slug: "narmada-skyline-developers",
    description: "Residential luxury and mixed-use urban townships across Pune and Bengaluru.",
    logoUrl: null,
    logoAssetId: null,
    coverImageUrl: null,
    websiteUrl: "https://narmadaskyline.example.com",
    contactEmail: "projects@narmada.test",
    contactPhone: "+912044556677",
    reraRegistrationNo: "P52100049812",
    headquartersCity: "Pune",
    address: "Baner High Street, Pune",
    establishedYear: 2011,
    operatingCities: ["Pune", "Bengaluru", "Mumbai"],
    aliases: ["Narmada Infra"],
    status: "VERIFIED",
    totalProjectsCount: 6,
    publishedProjectsCount: 5,
    createdAt: "2026-06-15T10:00:00.000Z",
    updatedAt: "2026-12-10T10:00:00.000Z",
  },
  {
    id: "dev-2",
    version: 1,
    name: "Deccan Crest Homes",
    legalName: "Deccan Crest Realtech LLP",
    slug: "deccan-crest-homes",
    description: "Plotted developments and mid-segment apartments in Hyderabad.",
    logoUrl: null,
    logoAssetId: null,
    coverImageUrl: null,
    websiteUrl: null,
    contactEmail: "desk@deccancrest.test",
    contactPhone: null,
    reraRegistrationNo: null,
    headquartersCity: "Hyderabad",
    address: "Gachibowli, Hyderabad",
    establishedYear: 2019,
    operatingCities: ["Hyderabad"],
    aliases: [],
    status: "PENDING_VERIFICATION",
    totalProjectsCount: 2,
    publishedProjectsCount: 0,
    createdAt: "2026-12-01T10:00:00.000Z",
    updatedAt: "2026-12-14T10:00:00.000Z",
  },
];

const SYNTHETIC_VERIFICATIONS: AdminVerificationItemDto[] = [
  {
    id: "ver-brk-103",
    type: "BROKER",
    status: "PENDING_REVIEW",
    submittedAt: "2026-12-16T15:10:00.000Z",
    details: {
      agencyName: "Karanveer Singh Estates",
      reraRegistrationNo: "PRM/KA/RERA/1251/446/AG/2025",
      operatingCities: ["Bengaluru", "Mysuru"],
      officeAddress: "100 Feet Road, Indiranagar, Bengaluru",
      teamSize: "6 Advisors",
    },
    user: {
      id: "usr-p25-103",
      fullName: "Karanveer Singh",
      email: "karanveer@singhestates.test",
      phone: "+919900223344",
      status: "ACTIVE",
    },
  },
  {
    id: "ver-bld-104",
    type: "BUILDER",
    status: "PENDING_REVIEW",
    submittedAt: "2026-12-16T09:45:00.000Z",
    details: {
      companyName: "Deccan Crest Realtech LLP",
      headquartersCity: "Hyderabad",
      operatingCities: ["Hyderabad"],
      cinNumber: "AAL-4982",
      representativeName: "Srinivas Reddy",
    },
    user: {
      id: "usr-p25-107",
      fullName: "Srinivas Reddy",
      email: "srinivas@deccancrest.test",
      phone: "+919849011223",
      status: "ACTIVE",
    },
  },
  {
    id: "ver-brk-102",
    type: "BROKER",
    status: "VERIFIED",
    submittedAt: "2026-11-04T10:00:00.000Z",
    reviewedAt: "2026-11-05T11:30:00.000Z",
    decisionReason: "HARERA registration verified against official state directory.",
    reviewedBy: { id: "sa-1", fullName: "Aarav Mehta" },
    details: {
      agencyName: "Rao Prestige Realty Pvt. Ltd.",
      reraRegistrationNo: "RC/REP/HARERA/GGM/2025/041",
      operatingCities: ["Gurugram", "South Delhi"],
    },
    user: {
      id: "usr-p25-102",
      fullName: "Vikramaditya Rao",
      email: "vikram@raoprestige.test",
      phone: "+919811145678",
      status: "ACTIVE",
    },
  },
  {
    id: "ver-brk-108",
    type: "BROKER",
    status: "REJECTED",
    submittedAt: "2026-12-08T10:00:00.000Z",
    reviewedAt: "2026-12-09T14:20:00.000Z",
    decisionReason: "Submitted registration number could not be matched with MahaRERA records.",
    reviewedBy: { id: "sa-1", fullName: "Aarav Mehta" },
    details: { agencyName: "Metro Quick Deals", reraRegistrationNo: "UNVERIFIED-001", city: "Mumbai" },
    user: {
      id: "usr-p25-108",
      fullName: "Deepak Joshi",
      email: "deepak@metroquick.test",
      phone: "+919820990011",
      status: "ACTIVE",
    },
  },
];

export function SuperAdminPeoplePreviewClient() {
  const searchParams = useSearchParams();
  const view = searchParams.get("view") ?? "users";

  const titles: Record<string, { title: string; eyebrow: string; description: string }> = {
    users: {
      title: "People & User Management",
      eyebrow: "People Management",
      description:
        "Inspect registered buyers, tenants, owners, brokers, builders, and staff accounts with server-enforced RBAC.",
    },
    buyers: {
      title: "Buyers & Tenants Directory",
      eyebrow: "People Management",
      description:
        "Inspect property seekers, saved shortlists, enquiry engagement, and account status controls.",
    },
    "user-detail": {
      title: SYNTHETIC_FULL_DETAIL.fullName,
      eyebrow: "User Account Record",
      description:
        "Inspect identity verification status, business review history, active sessions, and RBAC assignments.",
    },
    brokers: {
      title: "Brokers & Channel Partners",
      eyebrow: "People Management",
      description:
        "Review broker agency affiliations, RERA details, active listing inventory, and verification compliance.",
    },
    owners: {
      title: "Property Owners & Landlords",
      eyebrow: "People Management",
      description:
        "Inspect individual property owners, public handles, live vs pending property counts, and account controls.",
    },
    builders: {
      title: "Builders & Developers",
      eyebrow: "People Management",
      description:
        "Manage verified real estate developer organizations, RERA identifiers where supplied, and live project associations.",
    },
    verifications: {
      title: "Centralized Verification Center",
      eyebrow: "Verification Operations",
      description:
        "Review submitted broker and builder registration applications, inspect structured business details, and record auditable compliance decisions.",
    },
  };

  const meta = titles[view] ?? titles.users!;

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
        {view === "users" || view === "buyers" ? (
          <AdminUsersConsole
            disableUrlSync
            initialRole={view === "buyers" ? "BUYER" : ""}
            initialData={{
              users:
                view === "buyers"
                  ? SYNTHETIC_USERS.filter((u) =>
                      u.roleAssignments.some((r) => r.role === "BUYER" || r.role === "TENANT")
                    )
                  : SYNTHETIC_USERS,
              total: view === "buyers" ? 3 : 5,
              page: 1,
              pageSize: 25,
              totalPages: 1,
              summary: {
                totalAccounts: 1842,
                activeAccounts: 1796,
                pendingVerificationAccounts: 19,
                suspendedAccounts: 27,
                newlyRegistered30d: 186,
              },
            }}
            preloadedDrawerUsers={SYNTHETIC_DRAWER_USERS}
          />
        ) : view === "user-detail" ? (
          <AdminUserDetail
            user={SYNTHETIC_FULL_DETAIL}
            canManageRoles
            canManageStatus
            isSelf={false}
          />
        ) : view === "brokers" ? (
          <AdminBrokersConsole
            initialData={{
              items: SYNTHETIC_BROKERS,
              totalCount: 3,
              page: 1,
              pageSize: 25,
              totalPages: 1,
            }}
            preloadedDrawerUsers={SYNTHETIC_DRAWER_USERS}
          />
        ) : view === "owners" ? (
          <AdminOwnersConsole
            initialData={{
              items: SYNTHETIC_OWNERS,
              totalCount: 2,
              page: 1,
              pageSize: 25,
              totalPages: 1,
            }}
            preloadedDrawerUsers={SYNTHETIC_DRAWER_USERS}
          />
        ) : view === "builders" ? (
          <AdminDevelopersConsole initialItems={SYNTHETIC_DEVELOPERS} skipShell />
        ) : (
          <BusinessVerificationConsole initialItems={SYNTHETIC_VERIFICATIONS} />
        )}
      </AdminShell>
    </AdminFeatureProvider>
  );
}
