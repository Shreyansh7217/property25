"use client";

import * as React from "react";
import { useSearchParams } from "next/navigation";
import { AdminAccessNotice } from "@/components/admin/admin-access-notice";
import {
  AdminGlobalSettingsConsole,
  type AdminGlobalSettingsData,
} from "@/components/admin/admin-global-settings-console";
import {
  AdminSecurityCenterConsole,
  type AdminSecurityCenterData,
} from "@/components/admin/admin-security-center-console";
import { AdminShell } from "@/components/admin/admin-shell";
import {
  AdminGovernanceSubnav,
  GovernanceStatusBadge,
  LockedSecurityGovernanceCard,
} from "@/components/admin/security-governance-primitives";

type PreviewView =
  | "security-overview"
  | "staff"
  | "roles-matrix"
  | "sessions"
  | "global-settings"
  | "integrations"
  | "audit-logs"
  | "access-denied";

const PREVIEW_SECURITY_DATA: AdminSecurityCenterData = {
  actorRoles: ["SUPER_ADMIN"],
  canManageRoles: true,
  canViewAuditLogs: true,
  canManageSystemSettings: true,
  mfaOptInEnabled: false,
  databaseConnected: true,
  staffAccounts: [
    {
      id: "usr_p25_sa_01",
      fullName: "Arjun Deshmukh",
      email: "superadmin@property25.in",
      status: "ACTIVE",
      roles: ["SUPER_ADMIN"],
      emailVerified: true,
      activeSessionCount: 2,
      lastLoginAt: "2026-12-17T06:15:00.000Z",
      createdAt: "2026-09-12T08:00:00.000Z",
    },
    {
      id: "usr_p25_ops_02",
      fullName: "Neha Rajagopal",
      email: "operations@property25.in",
      status: "ACTIVE",
      roles: ["ADMIN"],
      emailVerified: true,
      activeSessionCount: 1,
      lastLoginAt: "2026-12-17T05:30:00.000Z",
      createdAt: "2026-10-18T10:15:00.000Z",
    },
    {
      id: "usr_p25_mod_03",
      fullName: "Kavita Kulkarni",
      email: "moderation@property25.in",
      status: "ACTIVE",
      roles: ["MODERATOR"],
      emailVerified: true,
      activeSessionCount: 1,
      lastLoginAt: "2026-12-16T16:40:00.000Z",
      createdAt: "2026-11-04T09:00:00.000Z",
    },
    {
      id: "usr_p25_sup_04",
      fullName: "Rohan Chatterjee",
      email: "support.lead@property25.in",
      status: "ACTIVE",
      roles: ["SUPPORT_STAFF"],
      emailVerified: true,
      activeSessionCount: 1,
      lastLoginAt: "2026-12-16T13:10:00.000Z",
      createdAt: "2026-11-20T11:30:00.000Z",
    },
  ],
  activeAdminSessions: [
    {
      id: "sess_qa_1",
      userId: "usr_p25_sa_01",
      userName: "Arjun Deshmukh",
      userEmail: "superadmin@property25.in",
      activeRole: "SUPER_ADMIN",
      userAgent:
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36",
      createdAt: "2026-12-16T08:00:00.000Z",
      lastSeenAt: "2026-12-17T06:15:00.000Z",
      expiresAt: "2026-12-23T08:00:00.000Z",
    },
    {
      id: "sess_qa_2",
      userId: "usr_p25_ops_02",
      userName: "Neha Rajagopal",
      userEmail: "operations@property25.in",
      activeRole: "ADMIN",
      userAgent:
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Edg/131.0.0.0 Safari/537.36",
      createdAt: "2026-12-17T04:10:00.000Z",
      lastSeenAt: "2026-12-17T05:30:00.000Z",
      expiresAt: "2026-12-24T04:10:00.000Z",
    },
  ],
  recentSecurityEvents: [
    {
      id: "aud_1",
      action: "admin.user.role.assign",
      entityType: "User",
      entityId: "usr_p25_mod_03",
      actorName: "Arjun Deshmukh",
      createdAt: "2026-12-16T11:20:00.000Z",
    },
    {
      id: "aud_2",
      action: "admin.business_verification.verified",
      entityType: "BusinessVerification",
      entityId: "ver_ggn_0419",
      actorName: "Neha Rajagopal",
      createdAt: "2026-12-16T09:45:00.000Z",
    },
    {
      id: "aud_3",
      action: "feature.flag.updated",
      entityType: "FeatureFlag",
      entityId: "admin_blog_guides_and_faqs",
      actorName: "Arjun Deshmukh",
      createdAt: "2026-12-15T15:10:00.000Z",
    },
    {
      id: "aud_4",
      action: "cms.settings.published",
      entityType: "CmsSiteSettings",
      entityId: "site_global_v5",
      actorName: "Arjun Deshmukh",
      createdAt: "2026-12-15T12:00:00.000Z",
    },
  ],
};

const PREVIEW_SETTINGS_DATA: AdminGlobalSettingsData = {
  brandName: "Property25",
  publicAppUrl: "https://property25-new-476a7f.vercel.app",
  postingSummary: {
    maxImages: 15,
    maxVideos: 2,
    maxFloorPlans: 4,
    maxBrochures: 2,
    moderationRequired: true,
    reReviewOnPublishedEdit: true,
    allowedPurposes: ["BUY", "RENT", "LEASE"],
    allowedRoles: ["OWNER", "BROKER", "AGENCY_ADMIN", "BUILDER", "BUILDER_STAFF"],
  },
  mediaSummary: {
    maxImageSizeMb: 8,
    maxVideoSizeMb: 50,
    maxDocSizeMb: 10,
    orphanRetentionDays: 30,
    storageModeLabel: "Cloudinary Signed Cloud Storage",
    storageAvailable: true,
  },
  integrations: [
    {
      id: "postgresql",
      category: "Primary Database",
      name: "PostgreSQL (Prisma ORM)",
      status: "CONFIGURED",
      environment: "production",
      details: "DATABASE_URL detected on server runtime. Credentials remain strictly server-only.",
      manageHref: "/admin/system/performance",
      manageLabel: "System Health",
    },
    {
      id: "razorpay",
      category: "Payment Gateway",
      name: "Razorpay Checkout & Webhooks",
      status: "CONFIGURED",
      environment: "test",
      details: "Test mode API key & HMAC webhook signature verification configured on server.",
      manageHref: "/admin/payments",
      manageLabel: "Payment Operations",
    },
    {
      id: "email",
      category: "Transactional Email",
      name: "Resend Transactional Email",
      status: "CONFIGURED",
      environment: "production",
      details: "Authenticated transactional email sender configured via server environment.",
      manageHref: "/admin/settings/notifications",
      manageLabel: "Notification Settings",
    },
    {
      id: "sms",
      category: "SMS Delivery (DLT)",
      name: "MSG91 DLT Adapter",
      status: "NOT_CONFIGURED",
      environment: "production",
      details: "SMS transactional delivery disabled until DLT entity & template IDs are enabled.",
      manageHref: "/admin/settings/notifications",
      manageLabel: "Notification Settings",
    },
    {
      id: "whatsapp",
      category: "WhatsApp Cloud API",
      name: "Meta WhatsApp Cloud API",
      status: "DEV_CAPTURE",
      environment: "development",
      details: "Templates stored locally; Meta Business approval required before live delivery.",
      manageHref: "/admin/settings/notifications",
      manageLabel: "Notification Settings",
    },
    {
      id: "media-storage",
      category: "File & Media Storage",
      name: "Cloudinary Signed Cloud Storage",
      status: "CONFIGURED",
      environment: "production",
      details: "Active signed media upload & responsive image transformation backend.",
      manageHref: "/admin/settings/media",
      manageLabel: "Media Quotas",
    },
    {
      id: "firebase-auth",
      category: "Authentication Provider",
      name: "Firebase Google Sign-In",
      status: "CONFIGURED",
      environment: "production",
      details: "Server-side ID token verification issues opaque Property25 DB sessions.",
      manageHref: "/admin/security?tab=AUTH_POSTURE",
      manageLabel: "Auth Posture",
    },
    {
      id: "gsc-seo",
      category: "Search Telemetry",
      name: "Google Search Console",
      status: "NOT_CONFIGURED",
      environment: "production",
      details: "Running in Internal Audit Mode — zero fabricated rankings or impressions.",
      manageHref: "/admin/seo",
      manageLabel: "SEO Governance",
    },
  ],
};

export function SuperAdminSecurityGovernancePreviewClient() {
  const searchParams = useSearchParams();
  const rawView = (searchParams.get("view") ?? "security-overview") as PreviewView;

  if (rawView === "access-denied") {
    return <AdminAccessNotice area="Global Platform Settings" />;
  }

  if (rawView === "global-settings" || rawView === "integrations") {
    return (
      <AdminShell
        title="Global Platform Settings & Integrations"
        eyebrow="Platform Governance"
        description="Inspect and navigate Property25's server-enforced brand identity, registration policies, listing limits, Indian localization rules, and live third-party integration readiness."
      >
        <AdminGlobalSettingsConsole
          data={PREVIEW_SETTINGS_DATA}
          initialSection={rawView === "integrations" ? "INTEGRATIONS" : "GENERAL"}
        />
      </AdminShell>
    );
  }

  if (rawView === "audit-logs") {
    return (
      <AdminShell
        title="Audit Logs"
        eyebrow="Platform Compliance"
        description="Immutable change history across access control, CMS publications, taxonomy definitions, and platform settings."
      >
        <div className="space-y-4">
          <AdminGovernanceSubnav active="audit-logs" />

          <section className="overflow-hidden rounded-2xl border border-p25-neutral-200 bg-surface shadow-subtle">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-p25-neutral-200 px-5 py-3.5">
              <div>
                <h2 className="font-display text-sm font-bold text-p25-neutral-900">
                  Immutable Administrative Audit Trail
                </h2>
                <p className="text-[11px] text-slate-blue-700">
                  Sensitive tokens, passwords, and secrets are automatically redacted on inspection.
                </p>
              </div>
              <GovernanceStatusBadge status="PROTECTED" />
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[780px] border-collapse text-left text-xs">
                <thead className="border-b border-p25-neutral-200 bg-ivory-50/70 text-[11px] uppercase tracking-wider text-slate-blue-700">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Timestamp (IST)</th>
                    <th className="px-4 py-3 font-semibold">Authorized Actor</th>
                    <th className="px-4 py-3 font-semibold">Action</th>
                    <th className="px-4 py-3 font-semibold">Entity</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-p25-neutral-200">
                  {PREVIEW_SECURITY_DATA.recentSecurityEvents.map((row) => (
                    <tr key={row.id} className="hover:bg-ivory-50/40">
                      <td className="whitespace-nowrap px-4 py-3 text-slate-blue-700">
                        {row.createdAt.slice(0, 16).replace("T", " ")}
                      </td>
                      <td className="px-4 py-3 font-semibold text-p25-neutral-900">
                        {row.actorName}
                      </td>
                      <td className="px-4 py-3">
                        <code className="rounded bg-burgundy-50 px-2 py-0.5 font-mono text-[11px] font-semibold text-burgundy-800">
                          {row.action}
                        </code>
                      </td>
                      <td className="px-4 py-3">
                        <span className="font-semibold text-p25-neutral-900">{row.entityType}</span>{" "}
                        <span className="font-mono text-[11px] text-slate-blue-600">
                          ({row.entityId})
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <LockedSecurityGovernanceCard domain="security" />
        </div>
      </AdminShell>
    );
  }

  const initialTab =
    rawView === "staff"
      ? "STAFF"
      : rawView === "roles-matrix"
        ? "ROLES_MATRIX"
        : rawView === "sessions"
          ? "SESSIONS"
          : "OVERVIEW";

  return (
    <AdminShell
      title="Security Center & Access Governance"
      eyebrow="Platform Security & RBAC"
      description="Inspect internal administrative staff accounts, authoritative server RBAC permissions, active opaque sessions, and authentication security posture."
    >
      <AdminSecurityCenterConsole data={PREVIEW_SECURITY_DATA} initialTab={initialTab} />
    </AdminShell>
  );
}
