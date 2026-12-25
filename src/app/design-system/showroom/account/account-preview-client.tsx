"use client";

import * as React from "react";
import type { AccountSettingsSectionKey } from "@/components/account/account-settings-primitives";
import { AccountSettings } from "@/components/dashboard/account-settings";
import { DashboardFrame } from "@/components/dashboard/dashboard-frame";
import {
  ProfileEditor,
  type AccountProfileData,
} from "@/components/dashboard/profile-editor";
import {
  SessionManager,
  type ActiveSessionRecord,
} from "@/components/dashboard/session-manager";
import { NotificationPreferencesConsole } from "@/components/notifications/notification-preferences-console";
import { DEFAULT_NOTIFICATIONS_CMS_CONFIG } from "@/validations/notifications";

const SAMPLE_SESSIONS: ActiveSessionRecord[] = [
  {
    id: "preview-session-1",
    activeRole: "BUYER",
    persistent: true,
    createdAt: "2026-12-10T09:15:00.000Z",
    lastSeenAt: "2026-12-15T14:40:00.000Z",
    expiresAt: "2027-01-09T09:15:00.000Z",
    userAgent:
      "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
    current: true,
  },
  {
    id: "preview-session-2",
    activeRole: "BUYER",
    persistent: true,
    createdAt: "2026-12-12T17:20:00.000Z",
    lastSeenAt: "2026-12-14T21:10:00.000Z",
    expiresAt: "2027-01-11T17:20:00.000Z",
    userAgent:
      "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1",
    current: false,
  },
  {
    id: "preview-session-3",
    activeRole: "OWNER",
    persistent: false,
    createdAt: "2026-12-13T11:05:00.000Z",
    lastSeenAt: "2026-12-13T12:45:00.000Z",
    expiresAt: "2026-12-16T11:05:00.000Z",
    userAgent:
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:133.0) Gecko/20100101 Firefox/133.0",
    current: false,
  },
];

function buildSampleAccount(
  roleVariant: "buyer" | "broker" | "builder"
): AccountProfileData {
  if (roleVariant === "broker") {
    return {
      fullName: "Vikramaditya Nair",
      email: "vikram.nair@property25.demo",
      phone: "+919820411220",
      status: "ACTIVE",
      emailVerifiedAt: "2026-08-12T09:00:00.000Z",
      phoneVerifiedAt: "2026-08-12T09:10:00.000Z",
      createdAt: "2026-08-12T08:50:00.000Z",
      lastLoginAt: "2026-12-15T14:30:00.000Z",
      roleAssignments: [
        { role: "BROKER", status: "ACTIVE" },
        { role: "BUYER", status: "ACTIVE" },
      ],
      profile: { accountType: "BROKER", preferredCity: "Mumbai" },
      ownerProfile: null,
      brokerProfile: {
        agencyName: "Harbourline Property Advisors",
        businessEmail: "desk@harbourline.demo",
        businessPhone: "+919820411220",
        city: "Mumbai",
        reraRegistrationNo: "A51900041822",
      },
      builderProfile: null,
      businessVerification: [
        {
          type: "BROKER",
          status: "VERIFIED",
          submittedAt: "2026-08-12T09:15:00.000Z",
          reviewedAt: "2026-08-12T09:16:00.000Z",
        },
      ],
    };
  }

  if (roleVariant === "builder") {
    return {
      fullName: "Ananya Deshmukh",
      email: "ananya@crestline.demo",
      phone: "+919845122334",
      status: "ACTIVE",
      emailVerifiedAt: "2026-07-04T10:00:00.000Z",
      phoneVerifiedAt: null,
      createdAt: "2026-07-04T09:50:00.000Z",
      lastLoginAt: "2026-12-15T11:00:00.000Z",
      roleAssignments: [{ role: "BUILDER", status: "ACTIVE" }],
      profile: { accountType: "BUILDER", preferredCity: "Pune" },
      ownerProfile: null,
      brokerProfile: null,
      builderProfile: {
        companyName: "Crestline Urban Developers",
        authorizedRepresentative: "Ananya Deshmukh",
        companyEmail: "projects@crestline.demo",
        contactPhone: "+919845122334",
        registeredBusinessName: "Crestline Urban Developers Pvt. Ltd.",
        operatingCities: ["Pune", "Bengaluru"],
        reraRegistrationNo: "P52100051908",
      },
      businessVerification: [
        {
          type: "BUILDER",
          status: "PENDING_REVIEW",
          submittedAt: "2026-12-12T10:00:00.000Z",
        },
      ],
    };
  }

  return {
    fullName: "Meera Subramanian",
    email: "meera.s@property25.demo",
    phone: "+919876543210",
    status: "ACTIVE",
    emailVerifiedAt: "2026-09-18T10:00:00.000Z",
    phoneVerifiedAt: "2026-09-18T10:15:00.000Z",
    createdAt: "2026-09-18T09:45:00.000Z",
    lastLoginAt: "2026-12-15T14:35:00.000Z",
    roleAssignments: [{ role: "BUYER", status: "ACTIVE" }],
    profile: { accountType: "BUYER", preferredCity: "Bengaluru" },
    ownerProfile: null,
    brokerProfile: null,
    builderProfile: null,
    businessVerification: [],
  };
}

export function AccountSettingsPreviewClient({
  initialTab,
  roleVariant,
}: {
  initialTab: AccountSettingsSectionKey;
  roleVariant: "buyer" | "broker" | "builder";
}) {
  const [tab, setTab] = React.useState<AccountSettingsSectionKey>(initialTab);
  const sampleAccount = React.useMemo(
    () => buildSampleAccount(roleVariant),
    [roleVariant]
  );

  return (
    <DashboardFrame
      fullName={sampleAccount.fullName}
      email={sampleAccount.email}
      emailVerified={Boolean(sampleAccount.emailVerifiedAt)}
      roles={
        roleVariant === "broker"
          ? ["BROKER", "BUYER"]
          : roleVariant === "builder"
            ? ["BUILDER"]
            : ["BUYER"]
      }
      activeRole={
        roleVariant === "broker"
          ? "BROKER"
          : roleVariant === "builder"
            ? "BUILDER"
            : "BUYER"
      }
      canPost={roleVariant !== "buyer"}
      isOwnerEligible={false}
      isBrokerEligible={roleVariant === "broker"}
      isBuilderEligible={roleVariant === "builder"}
      isAdmin={false}
      unreadNotifications={3}
      propertiesHref="/dashboard/properties"
    >
      {tab === "profile" ? (
        <ProfileEditor account={sampleAccount} onSelectSection={setTab} />
      ) : tab === "security" ? (
        <AccountSettings
          email={sampleAccount.email}
          preferences={{
            emailEnquiries: true,
            emailSavedSearches: true,
            productUpdates: false,
            securityAlerts: true,
          }}
          accountMeta={{
            accountType: sampleAccount.profile?.accountType ?? "BUYER",
            emailVerified: Boolean(sampleAccount.emailVerifiedAt),
            phone: sampleAccount.phone,
            phoneVerified: Boolean(sampleAccount.phoneVerifiedAt),
            isAdmin: false,
            createdAt: sampleAccount.createdAt,
            lastLoginAt: sampleAccount.lastLoginAt,
          }}
          onSelectSection={setTab}
        />
      ) : tab === "sessions" ? (
        <SessionManager
          initialSessions={SAMPLE_SESSIONS}
          onSelectSection={setTab}
        />
      ) : (
        <NotificationPreferencesConsole
          initialPreferences={{
            emailEnquiries: true,
            emailSavedSearches: true,
            productUpdates: false,
            securityAlerts: true,
            inAppProperties: true,
            emailProperties: true,
            smsProperties: false,
            whatsappProperties: false,
            inAppEnquiriesLeads: true,
            smsEnquiriesLeads: false,
            whatsappEnquiriesLeads: true,
            inAppSiteVisits: true,
            emailSiteVisits: true,
            smsSiteVisits: false,
            whatsappSiteVisits: true,
            inAppFollowUps: true,
            emailFollowUps: true,
            smsFollowUps: false,
            whatsappFollowUps: false,
            inAppSavedSearches: true,
            smsSavedSearches: false,
            whatsappSavedSearches: false,
            inAppSupport: true,
            emailSupport: true,
            inAppAgency: true,
            emailAgency: true,
            digestFrequency: "DAILY",
            quietHoursEnabled: true,
            quietHoursStart: "22:00",
            quietHoursEnd: "08:00",
            timezone: "Asia/Kolkata",
            preferredLocale: "en-IN",
            marketingOptIn: false,
          }}
          cmsConfig={DEFAULT_NOTIFICATIONS_CMS_CONFIG}
          onSelectSection={setTab}
        />
      )}
    </DashboardFrame>
  );
}
