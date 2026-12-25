import { Prisma } from "@/lib/db/types";
import { assertPermission, type AuthorizationActor } from "@/lib/auth/session";
import { isDatabaseConfigured, prisma } from "@/lib/db/client";
import { PropertyValidationError } from "@/modules/properties/errors";
import {
  crmPlatformSettingsUpdateSchema,
  DEFAULT_CRM_PLATFORM_SETTINGS,
  type CrmPlatformSettingsInput,
  type EnquiryIntentValue,
} from "@/validations/crm";

const CRM_SETTINGS_CACHE_TTL_MS = 60_000;
let crmSettingsCache: {
  value: CrmPlatformSettingsInput;
  expiresAt: number;
} | null = null;

export async function getCrmPlatformSettings(): Promise<CrmPlatformSettingsInput> {
  if (!isDatabaseConfigured()) return DEFAULT_CRM_PLATFORM_SETTINGS;

  if (
    process.env.NODE_ENV !== "test" &&
    crmSettingsCache &&
    crmSettingsCache.expiresAt > Date.now()
  ) {
    return crmSettingsCache.value;
  }

  try {
    const row = await prisma.crmPlatformSettings.findUnique({
      where: { id: "default" },
    });
    if (!row) {
      if (process.env.NODE_ENV !== "test") {
        crmSettingsCache = {
          value: DEFAULT_CRM_PLATFORM_SETTINGS,
          expiresAt: Date.now() + CRM_SETTINGS_CACHE_TTL_MS,
        };
      }
      return DEFAULT_CRM_PLATFORM_SETTINGS;
    }

    const resolved: CrmPlatformSettingsInput = {
      supportedEnquiryTypes: row.supportedEnquiryTypes as EnquiryIntentValue[],
      statusLabels: (row.statusLabels as Record<string, string> | null) ?? null,
      priorityLabels: (row.priorityLabels as Record<string, string> | null) ?? null,
      defaultFollowUpHours: row.defaultFollowUpHours,
      duplicateWindowMinutes: row.duplicateWindowMinutes,
      maxEnquiriesPerHourPerIp: row.maxEnquiriesPerHourPerIp,
      siteVisitMinLeadHours: row.siteVisitMinLeadHours,
      allowGuestEnquiries: row.allowGuestEnquiries,
      allowGuestSiteVisits: row.allowGuestSiteVisits,
      allowOwnerFollowUps: row.allowOwnerFollowUps,
      allowContactReveal: row.allowContactReveal,
      enableEmailNotifications: row.enableEmailNotifications,
      enableWhatsappNotifications: row.enableWhatsappNotifications,
      retentionDays: row.retentionDays,
      consentTextVersion: row.consentTextVersion,
      consentTextBody: row.consentTextBody,
    };

    if (process.env.NODE_ENV !== "test") {
      crmSettingsCache = {
        value: resolved,
        expiresAt: Date.now() + CRM_SETTINGS_CACHE_TTL_MS,
      };
    }

    return resolved;
  } catch {
    return DEFAULT_CRM_PLATFORM_SETTINGS;
  }
}

export async function updateCrmPlatformSettings(
  actor: AuthorizationActor,
  rawInput: unknown
): Promise<CrmPlatformSettingsInput> {
  assertPermission(actor, "admin:manage_system_settings");
  if (!isDatabaseConfigured() || !actor.userId) {
    throw new PropertyValidationError("Database and authenticated admin session are required.");
  }

  const input = crmPlatformSettingsUpdateSchema.parse(rawInput);

  await prisma.$transaction(async (tx) => {
    const previous = await tx.crmPlatformSettings.findUnique({ where: { id: "default" } });

    await tx.crmPlatformSettings.upsert({
      where: { id: "default" },
      create: {
        id: "default",
        supportedEnquiryTypes: input.supportedEnquiryTypes,
        statusLabels: input.statusLabels ?? Prisma.DbNull,
        priorityLabels: input.priorityLabels ?? Prisma.DbNull,
        defaultFollowUpHours: input.defaultFollowUpHours,
        duplicateWindowMinutes: input.duplicateWindowMinutes,
        maxEnquiriesPerHourPerIp: input.maxEnquiriesPerHourPerIp,
        siteVisitMinLeadHours: input.siteVisitMinLeadHours,
        allowGuestEnquiries: input.allowGuestEnquiries,
        allowGuestSiteVisits: input.allowGuestSiteVisits,
        allowOwnerFollowUps: input.allowOwnerFollowUps,
        allowContactReveal: input.allowContactReveal,
        enableEmailNotifications: input.enableEmailNotifications,
        enableWhatsappNotifications: input.enableWhatsappNotifications,
        retentionDays: input.retentionDays,
        consentTextVersion: input.consentTextVersion,
        consentTextBody: input.consentTextBody,
        updatedById: actor.userId!,
      },
      update: {
        supportedEnquiryTypes: input.supportedEnquiryTypes,
        statusLabels: input.statusLabels ?? Prisma.DbNull,
        priorityLabels: input.priorityLabels ?? Prisma.DbNull,
        defaultFollowUpHours: input.defaultFollowUpHours,
        duplicateWindowMinutes: input.duplicateWindowMinutes,
        maxEnquiriesPerHourPerIp: input.maxEnquiriesPerHourPerIp,
        siteVisitMinLeadHours: input.siteVisitMinLeadHours,
        allowGuestEnquiries: input.allowGuestEnquiries,
        allowGuestSiteVisits: input.allowGuestSiteVisits,
        allowOwnerFollowUps: input.allowOwnerFollowUps,
        allowContactReveal: input.allowContactReveal,
        enableEmailNotifications: input.enableEmailNotifications,
        enableWhatsappNotifications: input.enableWhatsappNotifications,
        retentionDays: input.retentionDays,
        consentTextVersion: input.consentTextVersion,
        consentTextBody: input.consentTextBody,
        updatedById: actor.userId!,
      },
    });

    await tx.auditLog.create({
      data: {
        actorId: actor.userId!,
        action: "admin.crm.settings.update",
        entityType: "CrmPlatformSettings",
        entityId: "default",
        previousState: previous ? (previous as unknown as Prisma.InputJsonValue) : undefined,
        nextState: input as unknown as Prisma.InputJsonValue,
      },
    });
  });

  crmSettingsCache = null;
  return input;
}
