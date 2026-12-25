import type { Metadata } from "next";
import { AdminAccessNotice } from "@/components/admin/admin-access-notice";
import {
  AdminGlobalSettingsConsole,
  type AdminGlobalSettingsData,
  type GlobalSettingsSection,
  type PlatformIntegrationStatusCard,
} from "@/components/admin/admin-global-settings-console";
import { AdminShell } from "@/components/admin/admin-shell";
import {
  AuthorizationError,
  assertPermission,
  getCurrentActor,
} from "@/lib/auth/session";
import { BRAND_NAME } from "@/lib/constants/brand";
import { isDatabaseConfigured } from "@/lib/db/client";
import { getRazorpayConfigStatus } from "@/modules/billing/razorpay-adapter";
import { getUnifiedMediaStorageStatus } from "@/modules/media/providers";
import { getMediaPlatformSettings } from "@/modules/media/service";
import { getNotificationProvidersHealth } from "@/modules/notifications/providers";
import { getPropertyPostingSettings } from "@/modules/properties/posting-service";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Global Platform Settings & Integrations | Property25 Super Admin",
  robots: { index: false, follow: false },
};

export default async function AdminGlobalSettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ section?: string }>;
}) {
  const actor = await getCurrentActor();
  try {
    assertPermission(actor, "admin:manage_system_settings");
  } catch (error) {
    if (error instanceof AuthorizationError) {
      return <AdminAccessNotice area="Global Platform Settings" />;
    }
    throw error;
  }

  const params = await searchParams;
  const rawSection = (params.section ?? "GENERAL").toUpperCase();
  const initialSection: GlobalSettingsSection = [
    "GENERAL",
    "REGISTRATION",
    "LISTINGS_MEDIA",
    "REGIONAL",
    "INTEGRATIONS",
    "MAINTENANCE_BACKUPS",
  ].includes(rawSection)
    ? (rawSection as GlobalSettingsSection)
    : "GENERAL";

  const [postingSettings, mediaSettings] = await Promise.all([
    getPropertyPostingSettings(),
    getMediaPlatformSettings(),
  ]);

  const dbConfigured = isDatabaseConfigured();
  const razorpayStatus = getRazorpayConfigStatus();
  const mediaStorage = getUnifiedMediaStorageStatus();
  const notifHealth = getNotificationProvidersHealth();
  const firebaseConfigured = Boolean(
    process.env.NEXT_PUBLIC_FIREBASE_API_KEY && process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID
  );
  const gscConfigured = Boolean(process.env.GSC_SITE_URL?.trim());
  const runtimeEnv = process.env.NODE_ENV ?? "development";

  const integrations: PlatformIntegrationStatusCard[] = [
    {
      id: "postgresql",
      category: "Primary Database",
      name: "PostgreSQL (Prisma ORM)",
      status: dbConfigured ? "CONFIGURED" : "NOT_CONFIGURED",
      environment: runtimeEnv,
      details: dbConfigured
        ? "DATABASE_URL detected on server runtime. Connection credentials remain server-only."
        : "DATABASE_URL is not configured in the current environment.",
      manageHref: "/admin/system/performance",
      manageLabel: "System Health",
    },
    {
      id: "razorpay",
      category: "Payment Gateway",
      name: "Razorpay Checkout & Webhooks",
      status: razorpayStatus.configured ? "CONFIGURED" : "NOT_CONFIGURED",
      environment: razorpayStatus.mode ?? runtimeEnv,
      details: razorpayStatus.configured
        ? "Server Razorpay API & webhook signature verification are configured. Secret keys are never exposed."
        : "Razorpay credentials are not configured; checkout remains guarded in non-live mode.",
      manageHref: "/admin/payments",
      manageLabel: "Payment Operations",
    },
    {
      id: "email",
      category: "Transactional Email",
      name: notifHealth.email.providerName,
      status:
        notifHealth.email.status === "CONFIGURED"
          ? "CONFIGURED"
          : notifHealth.email.status === "DEV_CAPTURE"
            ? "DEV_CAPTURE"
            : "NOT_CONFIGURED",
      environment: runtimeEnv,
      details: notifHealth.email.details,
      manageHref: "/admin/settings/notifications",
      manageLabel: "Notification Settings",
    },
    {
      id: "sms",
      category: "SMS Delivery (DLT)",
      name: notifHealth.sms.providerName,
      status:
        notifHealth.sms.status === "CONFIGURED"
          ? "CONFIGURED"
          : notifHealth.sms.status === "DEV_CAPTURE"
            ? "DEV_CAPTURE"
            : "NOT_CONFIGURED",
      environment: runtimeEnv,
      details: notifHealth.sms.details,
      manageHref: "/admin/settings/notifications",
      manageLabel: "Notification Settings",
    },
    {
      id: "whatsapp",
      category: "WhatsApp Cloud API",
      name: notifHealth.whatsapp.providerName,
      status:
        notifHealth.whatsapp.status === "CONFIGURED"
          ? "CONFIGURED"
          : notifHealth.whatsapp.status === "DEV_CAPTURE"
            ? "DEV_CAPTURE"
            : "NOT_CONFIGURED",
      environment: runtimeEnv,
      details: notifHealth.whatsapp.details,
      manageHref: "/admin/settings/notifications",
      manageLabel: "Notification Settings",
    },
    {
      id: "media-storage",
      category: "File & Media Storage",
      name: mediaStorage.modeLabel,
      status: mediaStorage.cloudinaryConfigured
        ? "CONFIGURED"
        : mediaStorage.available
          ? "DEV_CAPTURE"
          : "NOT_CONFIGURED",
      environment: mediaStorage.environmentLabel,
      details:
        mediaStorage.reason ??
        "Active media upload and responsive image delivery backend verified on server.",
      manageHref: "/admin/settings/media",
      manageLabel: "Media Quotas",
    },
    {
      id: "firebase-auth",
      category: "Authentication Provider",
      name: "Firebase Google Sign-In",
      status: firebaseConfigured ? "CONFIGURED" : "NOT_CONFIGURED",
      environment: runtimeEnv,
      details: firebaseConfigured
        ? "Client Firebase project config detected; ID tokens are verified server-side before issuing opaque DB sessions."
        : "Firebase web credentials are not configured; email/password authentication remains primary.",
      manageHref: "/admin/security?tab=AUTH_POSTURE",
      manageLabel: "Auth Posture",
    },
    {
      id: "gsc-seo",
      category: "Search Telemetry",
      name: "Google Search Console",
      status: gscConfigured ? "CONFIGURED" : "NOT_CONFIGURED",
      environment: runtimeEnv,
      details: gscConfigured
        ? "Search Console site property identifier configured."
        : "Running in Internal Audit Mode — zero fabricated keyword rankings or impressions.",
      manageHref: "/admin/seo",
      manageLabel: "SEO Governance",
    },
  ];

  const data: AdminGlobalSettingsData = {
    brandName: BRAND_NAME,
    publicAppUrl:
      process.env.NEXT_PUBLIC_APP_URL ?? "https://property25-new-476a7f.vercel.app",
    postingSummary: {
      maxImages: postingSettings.maxImages,
      maxVideos: postingSettings.maxVideos,
      maxFloorPlans: postingSettings.maxFloorPlans,
      maxBrochures: postingSettings.maxBrochures,
      moderationRequired: postingSettings.requireModeration,
      reReviewOnPublishedEdit: postingSettings.reReviewOnCriticalEdit,
      allowedPurposes: postingSettings.allowedPurposes,
      allowedRoles: postingSettings.allowedRoles,
    },
    mediaSummary: {
      maxImageSizeMb: mediaSettings.maxImageSizeMb,
      maxVideoSizeMb: mediaSettings.maxVideoSizeMb,
      maxDocSizeMb: mediaSettings.maxDocSizeMb,
      orphanRetentionDays: mediaSettings.orphanRetentionDays,
      storageModeLabel: mediaStorage.modeLabel,
      storageAvailable: mediaStorage.available,
    },
    integrations,
  };

  return (
    <AdminShell
      title="Global Platform Settings & Integrations"
      eyebrow="Platform Governance"
      description="Inspect and navigate Property25's server-enforced brand identity, registration policies, listing limits, Indian localization rules, and live third-party integration readiness."
    >
      <AdminGlobalSettingsConsole data={data} initialSection={initialSection} />
    </AdminShell>
  );
}
