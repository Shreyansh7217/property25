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

export async function getCrmPlatformSettings(): Promise<CrmPlatformSettingsInput> {
  if (!isDatabaseConfigured()) return DEFAULT_CRM_PLATFORM_SETTINGS;

  try {
    const row = await prisma.crmPlatformSettings.findUnique({
      where: { id: "default" },
    });
    if (!row) return DEFAULT_CRM_PLATFORM_SETTINGS;

    return {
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

  return input;
}
