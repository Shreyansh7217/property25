import { randomUUID } from "node:crypto";
import { connectToMongoDB } from "@/lib/db/mongodb";
import { isDatabaseConfigured, prisma } from "@/lib/db/client";
import { assertPermission, type AuthorizationActor } from "@/lib/auth/session";
import { AuthServiceError } from "@/modules/auth/auth-errors";
import { createUserNotification } from "@/modules/notifications/service";
import { enqueueOutboxEvents, processNotificationOutboxBatch } from "@/modules/crm/notifications-outbox";
import { EarlyAccessCampaignSettings, EarlyAccessEvent, EarlyAccessLead } from "@/modules/accounts/models";
import {
  EARLY_ACCESS_LEAD_SOURCE,
  EARLY_ACCESS_LEAD_STATUSES,
  getEarlyAccessConsentText,
  getEarlyAccessConsentVersion,
} from "@/lib/constants/launch-waitlist";
import { getEarlyAccessCampaignConfig } from "@/lib/config/early-access";
import { hashRateLimitKey } from "@/lib/auth/crypto";
import {
  earlyAccessCampaignSettingsSchema,
  earlyAccessLeadStatusSchema,
  earlyAccessLeadUpdateSchema,
  earlyAccessRegistrationSchema,
} from "@/validations/early-access";
import { z } from "zod";

export async function recordEarlyAccessRegistration(
  rawInput: unknown,
  scheduleEmailDelivery?: (keys: string[]) => void,
) {
  const config = await getEarlyAccessCampaignConfig();
  if (!config.enabled) throw new AuthServiceError("CAMPAIGN_CLOSED", "This campaign is not accepting registrations.", 410);
  const input = earlyAccessRegistrationSchema.parse(rawInput);
  if (input.website) return { success: true as const, created: false };
  if (!isDatabaseConfigured()) throw new AuthServiceError("DATABASE_UNAVAILABLE", "Registration is temporarily unavailable.", 503);

  await connectToMongoDB();
  const now = new Date();
  const leadId = `early_${hashRateLimitKey("early-access-lead", input.phone)}`;
  const leadFields = {
    name: input.name,
    phone: input.phone,
    countryCode: "+91",
    propertiesCount: input.propertiesCount,
    profession: input.profession ?? null,
    city: input.city ?? null,
    offerPrice: config.offerPrice,
    consentStatus: true,
    consentAt: now,
    consentTextVersion: getEarlyAccessConsentVersion(config.offerPrice),
    consentText: getEarlyAccessConsentText(config.offerPrice),
    source: EARLY_ACCESS_LEAD_SOURCE,
    campaignId: config.campaignId,
    landingPage: input.landingPage,
    utmSource: input.utmSource ?? null,
    utmMedium: input.utmMedium ?? null,
    utmCampaign: input.utmCampaign ?? null,
  };

  let created = false;
  try {
    const result = await EarlyAccessLead.updateOne(
      { phone: input.phone },
      {
        $set: leadFields,
        $setOnInsert: {
          _id: leadId,
          registeredAt: now,
          leadStatus: "NEW",
          followUpStatus: "NOT_SCHEDULED",
          internalNotes: [],
        },
        $addToSet: { registeredCampaignIds: config.campaignId },
        $inc: { submissionCount: 1 },
      },
      { upsert: true, setDefaultsOnInsert: false },
    );
    if (!result.acknowledged || (!result.upsertedCount && !result.matchedCount)) {
      throw new AuthServiceError("REGISTRATION_NOT_SAVED", "Registration could not be saved. Please try again.", 503);
    }
    created = result.upsertedCount === 1;
  } catch (error) {
    const duplicate = typeof error === "object" && error !== null && "code" in error && error.code === 11000;
    if (!duplicate) throw error;
    const result = await EarlyAccessLead.updateOne(
      { phone: input.phone },
      { $set: leadFields, $addToSet: { registeredCampaignIds: config.campaignId }, $inc: { submissionCount: 1 } },
      { upsert: false },
    );
    if (!result.acknowledged || !result.matchedCount) {
      throw new AuthServiceError("REGISTRATION_NOT_SAVED", "Registration could not be saved. Please try again.", 503);
    }
  }

  await notifyEarlyAccessAdmins({
    id: leadId,
    submissionId: randomUUID(),
    created,
    name: input.name,
    phone: input.phone,
    propertiesCount: input.propertiesCount,
    profession: input.profession ?? "—",
    city: input.city ?? "—",
    offerPrice: config.offerPrice,
    consentStatus: true,
    registeredAt: now,
    campaignId: config.campaignId,
    landingPage: input.landingPage,
    utmSource: input.utmSource,
    utmMedium: input.utmMedium,
    utmCampaign: input.utmCampaign,
  }, scheduleEmailDelivery).catch(() => {
    // The claim remains saved and visible even if the notification store is unavailable.
    console.error("Early access claim saved, but admin alerts could not be completed.");
  });

  return { success: true as const, created };
}

async function notifyEarlyAccessAdmins(lead: {
  id: string;
  submissionId: string;
  created: boolean;
  name: string;
  phone: string;
  propertiesCount: string;
  profession: string;
  city: string;
  offerPrice: number;
  consentStatus: boolean;
  registeredAt: Date;
  campaignId: string;
  landingPage: string;
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
}, scheduleEmailDelivery?: (keys: string[]) => void) {
  const admins = await prisma.user.findMany({
    where: {
      status: "ACTIVE",
      deletedAt: null,
      roleAssignments: {
        some: {
          status: "ACTIVE",
          role: { in: ["SUPER_ADMIN", "ADMIN", "MODERATOR", "SUPPORT_STAFF"] },
        },
      },
    },
    select: { id: true, fullName: true, email: true },
  });
  const registeredAt = lead.registeredAt.toISOString();
  const title = `${lead.created ? "New" : "Updated"} Property25 ₹${lead.offerPrice} Offer Registration`;
  const body = [
    `Name: ${lead.name}`,
    `Mobile: ${lead.phone}`,
    `Number of Properties: ${lead.propertiesCount}`,
    `Offer Price: ₹${lead.offerPrice}`,
    `Profession: ${lead.profession}`,
    `City: ${lead.city}`,
    `Consent: ${lead.consentStatus ? "Received" : "Not received"}`,
    `Registration Time: ${registeredAt}`,
    `Campaign: ${lead.campaignId}`,
    `Landing Page: ${lead.landingPage}`,
    `UTM Source: ${lead.utmSource ?? "—"}`,
    `UTM Medium: ${lead.utmMedium ?? "—"}`,
    `UTM Campaign: ${lead.utmCampaign ?? "—"}`,
    `Consent Text: ${getEarlyAccessConsentText(lead.offerPrice)}`,
  ].join("\n");

  // Queue email before attempting delivery so failures are retained for the existing retry worker.
  const recipients = new Map<string, string | null>();
  for (const admin of admins) {
    if (admin.email) recipients.set(admin.email.trim().toLowerCase(), admin.id);
  }
  for (const email of (process.env.EARLY_ACCESS_NOTIFICATION_EMAILS ?? "").split(",")) {
    const address = email.trim().toLowerCase();
    if (z.string().email().safeParse(address).success && !recipients.has(address)) recipients.set(address, null);
  }
  const emailEvents = Array.from(recipients, ([email, userId]) => ({
    idempotencyKey: `early-access-email:${lead.submissionId}:${email}`,
    channel: "EMAIL" as const,
    priority: "HIGH" as const,
    eventType: "EARLY_ACCESS_LEAD_CREATED",
    recipientEmail: email,
    recipientUserId: userId,
    entityType: "EarlyAccessLead",
    entityId: lead.id,
    payload: { subject: title, heading: title, body, actionPath: "/admin/leads/early-access", actionLabel: "Open Early Access Leads" },
  }));
  await enqueueOutboxEvents(emailEvents);

  await Promise.allSettled(admins.map((admin) => createUserNotification({
      userId: admin.id,
      type: "SYSTEM_ANNOUNCEMENT",
      eventKey: "EARLY_ACCESS_LEAD_CREATED",
      category: "SYSTEM",
      priority: "HIGH",
      title,
      body,
      actionUrl: "/admin/leads/early-access",
      relatedEntityType: "EarlyAccessLead",
      relatedEntityId: lead.id,
      idempotencyKey: `early-access-lead:${lead.submissionId}:${admin.id}`,
      metadata: { leadId: lead.id, source: EARLY_ACCESS_LEAD_SOURCE },
    })));
  if (emailEvents.length) {
    const keys = emailEvents.map((event) => event.idempotencyKey);
    if (scheduleEmailDelivery) scheduleEmailDelivery(keys);
    else await processNotificationOutboxBatch(keys.length, { idempotencyKeys: keys });
  }
}

const adminLeadQuerySchema = z.object({
  q: z.string().trim().max(120).optional().default(""),
  status: z.union([earlyAccessLeadStatusSchema, z.literal("")]).optional().default(""),
  campaign: z.string().trim().max(80).optional().default(""),
  page: z.coerce.number().int().min(1).max(10000).optional().default(1),
});

export async function listEarlyAccessLeads(actor: AuthorizationActor, searchParams: URLSearchParams) {
  assertPermission(actor, "admin:view_users");
  await connectToMongoDB();
  const query = adminLeadQuerySchema.parse({
    q: searchParams.get("q") ?? "",
    status: searchParams.get("status") ?? "",
    campaign: searchParams.get("campaign") ?? "",
    page: searchParams.get("page") ?? "1",
  });
  const filter: Record<string, unknown> = { source: EARLY_ACCESS_LEAD_SOURCE };
  if (query.status) filter.leadStatus = query.status;
  if (query.campaign) filter.registeredCampaignIds = query.campaign;
  if (query.q) {
    const escaped = query.q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    filter.$or = [
      { name: { $regex: escaped, $options: "i" } },
      { phone: { $regex: escaped, $options: "i" } },
      { city: { $regex: escaped, $options: "i" } },
      { profession: { $regex: escaped, $options: "i" } },
    ];
  }
  const metricFilter: Record<string, unknown> = {
    source: EARLY_ACCESS_LEAD_SOURCE,
    ...(query.campaign ? { registeredCampaignIds: query.campaign } : {}),
  };
  const [items, total, campaigns, totalRegistered, totalNew, totalContacted, totalInterested, totalConverted, consentReceived, eventCounts] = await Promise.all([
    EarlyAccessLead.find(filter).sort({ registeredAt: -1 }).skip((query.page - 1) * 25).limit(25).lean(),
    EarlyAccessLead.countDocuments(filter),
    EarlyAccessLead.distinct("registeredCampaignIds", { source: EARLY_ACCESS_LEAD_SOURCE }),
    EarlyAccessLead.countDocuments(metricFilter),
    EarlyAccessLead.countDocuments({ ...metricFilter, leadStatus: "NEW" }),
    EarlyAccessLead.countDocuments({ ...metricFilter, leadStatus: "CONTACTED" }),
    EarlyAccessLead.countDocuments({ ...metricFilter, leadStatus: "INTERESTED" }),
    EarlyAccessLead.countDocuments({ ...metricFilter, leadStatus: "CONVERTED" }),
    EarlyAccessLead.countDocuments({ ...metricFilter, consentStatus: true }),
    EarlyAccessEvent.aggregate([
      ...(query.campaign ? [{ $match: { campaignId: query.campaign } }] : []),
      { $group: { _id: "$event", count: { $sum: 1 } } },
    ]),
  ]);
  const eventMetric = (key: string) => Number(eventCounts.find((item: { _id: string }) => item._id === key)?.count ?? 0);
  const impressions = eventMetric("welcome_popup_viewed");
  const offerClicks = eventMetric("offer_cta_clicked");
  const formStarts = eventMetric("registration_form_started");
  const successfulRegistrations = totalRegistered;
  return {
    items,
    total,
    page: query.page,
    pageSize: 25,
    campaigns: campaigns.map(String).sort(),
    summary: {
      total: totalRegistered,
      new: totalNew,
      contacted: totalContacted,
      interested: totalInterested,
      converted: totalConverted,
      consentReceived,
      impressions,
      offerClicks,
      formStarts,
      successfulRegistrations,
      clickThroughRate: impressions ? Math.round((offerClicks / impressions) * 1000) / 10 : 0,
      conversionRate: impressions ? Math.round((successfulRegistrations / impressions) * 1000) / 10 : 0,
    },
    leadStatuses: EARLY_ACCESS_LEAD_STATUSES,
  };
}

export async function updateEarlyAccessLead(
  actor: AuthorizationActor,
  id: string,
  rawInput: unknown,
) {
  assertPermission(actor, "admin:manage_users");
  if (!actor.userId) throw new AuthServiceError("UNAUTHENTICATED", "Sign in to continue.", 401);
  await connectToMongoDB();
  const input = earlyAccessLeadUpdateSchema.parse(rawInput);
  let update: Record<string, unknown>;
  if (input.action === "status") {
    update = {
      $set: {
        leadStatus: input.leadStatus,
        updatedByUserId: actor.userId,
        ...(input.leadStatus === "CONTACTED" ? { lastContactedAt: new Date() } : {}),
      },
    };
  } else if (input.action === "follow_up") {
    update = {
      $set: {
        followUpAt: new Date(input.followUpAt),
        followUpStatus: "SCHEDULED",
        updatedByUserId: actor.userId,
      },
    };
  } else {
    update = {
      $push: {
        internalNotes: { text: input.note, createdAt: new Date(), createdByUserId: actor.userId },
      },
      $set: { updatedByUserId: actor.userId },
    };
  }
  const lead = await EarlyAccessLead.findOneAndUpdate(
    { _id: id, source: EARLY_ACCESS_LEAD_SOURCE },
    update,
    { new: true },
  ).lean();
  if (!lead) throw new AuthServiceError("LEAD_NOT_FOUND", "Early access lead not found.", 404);
  return lead;
}

function csvCell(value: unknown): string {
  let text = value instanceof Date ? value.toISOString() : String(value ?? "");
  text = text.replace(/[\r\n]+/g, " ");
  if (/^\s*[=+\-@\t]/.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
}

interface EarlyAccessLeadCsvRow {
  name: string;
  phone: string;
  countryCode: string;
  propertiesCount: string;
  profession: string | null;
  city: string | null;
  offerPrice: number;
  consentStatus: boolean;
  consentAt: Date | null;
  consentTextVersion: string | null;
  source: string;
  campaignId: string;
  registeredCampaignIds: string[];
  landingPage: string;
  utmSource: string | null;
  utmMedium: string | null;
  utmCampaign: string | null;
  registeredAt: Date;
  leadStatus: string;
  followUpStatus: string;
  followUpAt: Date | null;
  internalNotes: Array<{ text: string }>;
}

export async function exportEarlyAccessLeads(actor: AuthorizationActor, searchParams: URLSearchParams) {
  assertPermission(actor, "admin:manage_users");
  await connectToMongoDB();
  const query = adminLeadQuerySchema.parse({
    q: searchParams.get("q") ?? "",
    status: searchParams.get("status") ?? "",
    campaign: searchParams.get("campaign") ?? "",
    page: "1",
  });
  const filter: Record<string, unknown> = { source: EARLY_ACCESS_LEAD_SOURCE };
  if (query.status) filter.leadStatus = query.status;
  if (query.campaign) filter.registeredCampaignIds = query.campaign;
  if (query.q) {
    const escaped = query.q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    filter.$or = ["name", "phone", "city", "profession"].map((field) => ({ [field]: { $regex: escaped, $options: "i" } }));
  }
  const rawLeads = await EarlyAccessLead.find(filter).sort({ registeredAt: -1 }).limit(20000).lean();
  const leads = rawLeads as unknown as EarlyAccessLeadCsvRow[];
  const headers = ["Name", "Mobile", "Country Code", "Properties", "Profession", "City", "Offer Price INR", "Consent", "Consent Timestamp", "Consent Text Version", "Lead Source", "Campaign", "Campaigns Registered", "Landing Page", "UTM Source", "UTM Medium", "UTM Campaign", "Registration Timestamp", "Lead Status", "Follow-up Status", "Follow-up At", "Internal Notes"];
  const rows = leads.map((lead) => [
    lead.name, lead.phone, lead.countryCode, lead.propertiesCount, lead.profession, lead.city,
    lead.offerPrice, lead.consentStatus ? "Yes" : "No", lead.consentAt, lead.consentTextVersion,
    lead.source, lead.campaignId, (lead.registeredCampaignIds ?? []).join(" | "), lead.landingPage, lead.utmSource, lead.utmMedium, lead.utmCampaign,
    lead.registeredAt, lead.leadStatus, lead.followUpStatus, lead.followUpAt,
    (lead.internalNotes ?? []).map((note: { text: string }) => note.text).join(" | "),
  ].map(csvCell).join(","));
  return [headers.map(csvCell).join(","), ...rows].join("\r\n");
}

export async function recordEarlyAccessAnalyticsEvent(input: {
  event: string;
  sessionId: string;
  campaignId: string;
  landingPage: string;
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
}) {
  const parsed = z.object({
    event: z.string().max(80),
    sessionId: z.string().max(64),
    campaignId: z.string().max(80),
    landingPage: z.string().max(300),
    utmSource: z.string().max(120).optional(),
    utmMedium: z.string().max(120).optional(),
    utmCampaign: z.string().max(120).optional(),
  }).parse(input);
  await connectToMongoDB();
  const sessionHash = hashRateLimitKey("early-access-analytics-session", parsed.sessionId);
  const day = new Date().toISOString().slice(0, 10);
  const id = hashRateLimitKey("early-access-analytics-event", `${sessionHash}:${parsed.campaignId}:${parsed.event}:${day}`);
  await EarlyAccessEvent.updateOne(
    { _id: id },
    {
      $setOnInsert: {
        event: parsed.event,
        sessionHash,
        campaignId: parsed.campaignId,
        landingPage: parsed.landingPage,
        utmSource: parsed.utmSource ?? null,
        utmMedium: parsed.utmMedium ?? null,
        utmCampaign: parsed.utmCampaign ?? null,
        occurredAt: new Date(),
      },
    },
    { upsert: true, setDefaultsOnInsert: false },
  );
}

export async function saveEarlyAccessCampaignSettings(actor: AuthorizationActor, rawInput: unknown) {
  assertPermission(actor, "admin:manage_cms_settings");
  if (!actor.userId) throw new AuthServiceError("UNAUTHENTICATED", "Sign in to continue.", 401);
  const input = earlyAccessCampaignSettingsSchema.parse(rawInput);
  await connectToMongoDB();
  await EarlyAccessCampaignSettings.findOneAndUpdate(
    { _id: "active" },
    {
      $set: {
        enabled: input.enabled,
        displayDelayMs: input.displayDelayMs,
        repeatFrequencyDays: input.repeatFrequencyDays,
        headline: input.headline,
        offerPrice: input.offerPrice,
        ctaText: input.ctaText,
        campaignId: input.campaignId,
        startsAt: input.startsAt ? new Date(input.startsAt) : null,
        endsAt: input.endsAt ? new Date(input.endsAt) : null,
        updatedByUserId: actor.userId,
      },
    },
    { new: true, upsert: true, setDefaultsOnInsert: true },
  );
  return await getEarlyAccessCampaignConfig(new Date(), true);
}
