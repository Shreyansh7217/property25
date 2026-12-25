"use client";

import * as React from "react";
import { AgencyAssignmentsConsole } from "@/components/broker/agency-assignments-console";
import { AgencyProfileManager } from "@/components/broker/agency-profile-manager";
import { AgencyTeamConsole } from "@/components/broker/agency-team-console";
import {
  BrokerNotificationsConsole,
  type BrokerNotificationsData,
} from "@/components/broker/broker-notifications-console";
import { BrokerProfileEditor } from "@/components/broker/broker-profile-editor";
import { BrokerRouteSkeleton } from "@/components/broker/broker-route-skeleton";
import { BrokerSettingsConsole } from "@/components/broker/broker-settings-console";
import { BrokerDashboardShell } from "@/components/broker/broker-shell";

export type Phase35QaMode =
  | "settings"
  | "profile"
  | "notifications"
  | "notifications-empty"
  | "agency"
  | "team"
  | "assignments"
  | "skeleton";

const NOW = new Date("2026-12-16T11:30:00.000Z");

const SAMPLE_NOTIFICATIONS: BrokerNotificationsData = {
  items: [
    {
      id: "n-1",
      type: "ENQUIRY_RECEIVED",
      title: "New buyer enquiry on 4 BHK Golf-Facing Residence",
      body: "Ananya Deshmukh submitted an enquiry for P25-GGM-1042 (DLF Phase 5) requesting a Saturday site visit.",
      actionUrl: "/dashboard/broker/leads/lead-1",
      metadata: null,
      readAt: null,
      createdAt: new Date(NOW.getTime() - 25 * 60_000).toISOString(),
    },
    {
      id: "n-2",
      type: "SITE_VISIT_UPDATE",
      title: "Site visit confirmed for Worli Sky Residence",
      body: "Vikram Sethi confirmed tomorrow's 11:30 AM IST visit for P25-MUM-1189.",
      actionUrl: "/dashboard/broker/leads/lead-2",
      metadata: null,
      readAt: null,
      createdAt: new Date(NOW.getTime() - 3 * 3600_000).toISOString(),
    },
    {
      id: "n-3",
      type: "LISTING_MODERATION",
      title: "Listing approved and published live",
      body: "Grade-A Furnished Commercial Office Suite (P25-GGM-2091) passed moderation checks.",
      actionUrl: "/dashboard/broker/properties/prop-3",
      metadata: null,
      readAt: new Date(NOW.getTime() - 22 * 3600_000).toISOString(),
      createdAt: new Date(NOW.getTime() - 26 * 3600_000).toISOString(),
    },
    {
      id: "n-4",
      type: "SUBSCRIPTION_BILLING",
      title: "₹25 broker listing batch confirmed",
      body: "Razorpay verified your 5-listing publication pack (₹125.00).",
      actionUrl: "/dashboard/broker/payments/ord-1",
      metadata: null,
      readAt: new Date(NOW.getTime() - 4 * 86_400_000).toISOString(),
      createdAt: new Date(NOW.getTime() - 4 * 86_400_000).toISOString(),
    },
    {
      id: "n-5",
      type: "AGENCY_UPDATE",
      title: "Inventory assigned to Rohan Verma",
      body: "P25-GGM-2091 was assigned inside Apex Realty Partners.",
      actionUrl: "/dashboard/broker/agency/assignments",
      metadata: null,
      readAt: new Date(NOW.getTime() - 6 * 86_400_000).toISOString(),
      createdAt: new Date(NOW.getTime() - 6 * 86_400_000).toISOString(),
    },
  ],
  totalCount: 5,
  unreadCount: 2,
  page: 1,
  pageSize: 25,
  totalPages: 1,
};

const PATH_BY_MODE: Record<Phase35QaMode, string> = {
  settings: "/dashboard/broker/settings",
  profile: "/dashboard/broker/profile",
  notifications: "/dashboard/broker/notifications",
  "notifications-empty": "/dashboard/broker/notifications",
  agency: "/dashboard/broker/agency",
  team: "/dashboard/broker/agency/team",
  assignments: "/dashboard/broker/agency/assignments",
  skeleton: "/dashboard/broker/settings",
};

export function BrokerDashboardFinalPreviewClient({
  initialMode,
}: {
  initialMode: Phase35QaMode;
}) {
  return (
    <BrokerDashboardShell
      fullName="Meera Kapoor"
      email="meera@apexrealty.in"
      emailVerified={true}
      roles={["BROKER", "AGENCY_ADMIN"]}
      activeRole="AGENCY_ADMIN"
      canPost={true}
      brokerAgency={{
        id: "ag-1",
        name: "Apex Realty Partners",
        status: "VERIFIED",
        role: "OWNER",
      }}
      isAdmin={false}
      unreadNotifications={initialMode === "notifications-empty" ? 0 : 2}
      verificationStatus="VERIFIED"
      initialPathname={PATH_BY_MODE[initialMode]}
    >
      {initialMode === "settings" ? (
        <BrokerSettingsConsole
          initialSettings={{
            emailEnquiries: true,
            emailSavedSearches: true,
            productUpdates: false,
            securityAlerts: true,
            publicContactPreference: "ENQUIRY_AND_PHONE",
            showPublicProfile: true,
          }}
          settingsGuidance="Manage persisted email alerts, buyer contact preferences, and Property25 security links."
        />
      ) : initialMode === "profile" ? (
        <BrokerProfileEditor
          initialProfile={{
            fullName: "Meera Kapoor",
            email: "meera@apexrealty.in",
            displayName: "Meera Kapoor",
            agencyName: "Apex Realty Partners",
            businessEmail: "desk@apexrealty.in",
            businessPhone: "+919876543210",
            city: "Gurugram",
            reraRegistrationNo: "RC/REP/HARERA/GGM/2025/412",
            bio: "Luxury residential and Grade-A commercial advisory across Golf Course Road, DLF Phase 5, and Cyber City.",
            operatingAreas: ["DLF Phase 5", "Golf Course Road", "Cyber City"],
            publicIdentifier: "meera-kapoor",
            publicContactPreference: "ENQUIRY_AND_PHONE",
            showPublicProfile: true,
            verification: { status: "VERIFIED", decisionReason: null },
          }}
          profileGuidance="Keep your brokerage identity, RERA credentials, and public handle accurate for marketplace buyers."
        />
      ) : initialMode === "notifications" ? (
        <BrokerNotificationsConsole initialData={SAMPLE_NOTIFICATIONS} />
      ) : initialMode === "notifications-empty" ? (
        <BrokerNotificationsConsole
          initialData={{
            items: [],
            totalCount: 0,
            unreadCount: 0,
            page: 1,
            pageSize: 25,
            totalPages: 1,
          }}
        />
      ) : initialMode === "agency" ? (
        <AgencyProfileManager
          canCreateAgency={true}
          initialAgency={{
            id: "ag-1",
            name: "Apex Realty Partners",
            slug: "apex-realty-partners",
            publicIdentifier: "apex-realty-partners",
            legalName: "Apex Realty Partners LLP",
            description:
              "Multi-agent brokerage serving NCR luxury residential and commercial corridors.",
            logoUrl: null,
            websiteUrl: "https://apexrealty.example.in",
            contactEmail: "desk@apexrealty.in",
            contactPhone: "+919876543210",
            reraRegistrationNo: "RC/REP/HARERA/GGM/2025/412",
            gstin: "06AAAAA0000A1Z5",
            headquartersCity: "Gurugram",
            address: "Two Horizon Center, DLF Phase 5, Gurugram",
            establishedYear: 2018,
            status: "VERIFIED",
            verificationReason: null,
            verifiedAt: "2025-05-10T09:00:00.000Z",
            version: 3,
            memberCount: 3,
            propertyCount: 18,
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
          }}
        />
      ) : initialMode === "team" ? (
        <AgencyTeamConsole
          initialTeam={{
            agencyId: "ag-1",
            agencyName: "Apex Realty Partners",
            agencyStatus: "VERIFIED",
            callerRole: "OWNER",
            members: [
              {
                id: "m-1",
                userId: "u-1",
                fullName: "Meera Kapoor",
                email: "meera@apexrealty.in",
                accountStatus: "ACTIVE",
                role: "OWNER",
                roleLabel: "Agency Owner",
                status: "ACTIVE",
                title: "Principal Partner",
                reraAgentNo: "HARERA/2025/412",
                joinedAt: "2025-05-10T09:00:00.000Z",
                assignedPropertyCount: 9,
              },
              {
                id: "m-2",
                userId: "u-2",
                fullName: "Vikram Sethi",
                email: "vikram@apexrealty.in",
                accountStatus: "ACTIVE",
                role: "AGENT",
                roleLabel: "Licensed Agent",
                status: "ACTIVE",
                title: "Senior Advisor",
                reraAgentNo: "HARERA/2025/719",
                joinedAt: "2025-07-12T09:00:00.000Z",
                assignedPropertyCount: 6,
              },
              {
                id: "m-3",
                userId: "u-3",
                fullName: "Rohan Verma",
                email: "rohan@apexrealty.in",
                accountStatus: "ACTIVE",
                role: "MANAGER",
                roleLabel: "Team Manager",
                status: "ACTIVE",
                title: "Commercial Desk Lead",
                reraAgentNo: null,
                joinedAt: "2025-09-01T09:00:00.000Z",
                assignedPropertyCount: 3,
              },
            ],
            invitations: [],
          }}
        />
      ) : initialMode === "assignments" ? (
        <AgencyAssignmentsConsole
          initialData={{
            agencyId: "ag-1",
            agencyName: "Apex Realty Partners",
            canAssign: true,
            properties: [
              {
                id: "prop-1",
                slug: "dlf-camellias-4bhk",
                referenceCode: "P25-GGM-1042",
                title: "4 BHK Golf-Facing Residence, DLF Phase 5",
                status: "ACTIVE",
                price: 54000000,
                city: "Gurugram",
                locality: "DLF Phase 5",
                coverImageUrl: null,
                activeAssignment: {
                  id: "asg-1",
                  assignedToUserId: "u-1",
                  assignedToName: "Meera Kapoor",
                  assignedToEmail: "meera@apexrealty.in",
                  note: "Primary mandate owner",
                  assignedAt: "2026-12-01T10:00:00.000Z",
                },
              },
            ],
            eligibleAgents: [
              {
                userId: "u-1",
                fullName: "Meera Kapoor",
                email: "meera@apexrealty.in",
                role: "OWNER",
                roleLabel: "Agency Owner",
              },
              {
                userId: "u-2",
                fullName: "Vikram Sethi",
                email: "vikram@apexrealty.in",
                role: "AGENT",
                roleLabel: "Licensed Agent",
              },
            ],
            history: [],
          }}
        />
      ) : (
        <BrokerRouteSkeleton variant="settings" label="Loading broker settings" />
      )}
    </BrokerDashboardShell>
  );
}
