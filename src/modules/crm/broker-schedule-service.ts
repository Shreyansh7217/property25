import type { AuthorizationActor } from "@/lib/auth/session";
import { isDatabaseConfigured, prisma } from "@/lib/db/client";
import { resolveBrokerScopeWhere } from "@/modules/crm/lead-crm-service";

/**
 * Read-only views over records the CRM already stores. Every query is limited by the same tenant
 * scope as the lead list, and neither view returns buyer phone numbers or email addresses: those
 * stay inside the authorised lead record.
 */

export interface BrokerSiteVisitItem {
  id: string;
  leadId: string;
  contactName: string;
  status: string;
  scheduledAt: string;
  requestedWindow: string | null;
  visitorNotes: string | null;
  agentNotes: string | null;
  outcomeNote: string | null;
  cancellationReason: string | null;
  assignedToName: string | null;
  respondedAt: string | null;
  createdAt: string;
  property: {
    id: string;
    title: string;
    referenceCode: string;
    city: string;
    locality: string;
    coverImageUrl: string | null;
  } | null;
}

export interface BrokerCallbackItem {
  leadId: string;
  contactName: string;
  leadStatus: string;
  preferredTime: string | null;
  message: string;
  requestedAt: string;
  nextFollowUpAt: string | null;
  assignedToName: string | null;
  propertyTitle: string | null;
  propertyRef: string | null;
}

const VISIT_LIMIT = 200;
const CALLBACK_LIMIT = 100;

export async function listBrokerSiteVisits(
  actor: AuthorizationActor | null
): Promise<BrokerSiteVisitItem[]> {
  const { whereScope } = await resolveBrokerScopeWhere(actor);
  if (!isDatabaseConfigured()) return [];

  const rows = await prisma.siteVisit.findMany({
    where: { lead: whereScope },
    orderBy: [{ scheduledAt: "desc" }],
    take: VISIT_LIMIT,
    include: {
      assignedAgent: { select: { fullName: true } },
      lead: { select: { id: true, enquiry: { select: { guestName: true } } } },
      property: {
        select: {
          id: true,
          title: true,
          referenceCode: true,
          location: { select: { city: true, locality: true } },
          media: {
            where: { mediaType: { in: ["IMAGE", "SITE_PLAN"] } },
            orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }],
            take: 1,
            select: { url: true },
          },
        },
      },
    },
  });

  return rows
    .filter((row) => row.lead?.enquiry)
    .map((row) => ({
      id: row.id,
      leadId: row.lead.id,
      contactName: row.lead.enquiry.guestName,
      status: row.status,
      scheduledAt: row.scheduledAt.toISOString(),
      requestedWindow: row.requestedWindow ?? null,
      visitorNotes: row.visitorNotes ?? null,
      agentNotes: row.agentNotes ?? null,
      outcomeNote: row.outcomeNote ?? null,
      cancellationReason: row.cancellationReason ?? null,
      assignedToName: row.assignedAgent?.fullName ?? null,
      respondedAt: row.respondedAt?.toISOString() ?? null,
      createdAt: row.createdAt.toISOString(),
      property: row.property
        ? {
            id: row.property.id,
            title: row.property.title,
            referenceCode: row.property.referenceCode,
            city: row.property.location?.city ?? "",
            locality: row.property.location?.locality ?? "",
            coverImageUrl: row.property.media?.[0]?.url ?? null,
          }
        : null,
    }));
}

export async function listBrokerCallbackRequests(
  actor: AuthorizationActor | null
): Promise<BrokerCallbackItem[]> {
  const { whereScope } = await resolveBrokerScopeWhere(actor);
  if (!isDatabaseConfigured()) return [];

  const rows = await prisma.lead.findMany({
    where: { AND: [whereScope, { enquiry: { intent: "CALLBACK_REQUEST" } }] },
    orderBy: [{ createdAt: "desc" }],
    take: CALLBACK_LIMIT,
    include: {
      enquiry: {
        select: {
          guestName: true,
          preferredCallbackTime: true,
          message: true,
          createdAt: true,
        },
      },
      property: { select: { title: true, referenceCode: true } },
      assignedAgent: { select: { fullName: true } },
    },
  });

  return rows
    .filter((row) => row.enquiry)
    .map((row) => ({
      leadId: row.id,
      contactName: row.enquiry.guestName,
      leadStatus: row.status,
      preferredTime: row.enquiry.preferredCallbackTime ?? null,
      message: row.enquiry.message ?? "",
      requestedAt: row.enquiry.createdAt.toISOString(),
      nextFollowUpAt: row.nextFollowUpAt?.toISOString() ?? null,
      assignedToName: row.assignedAgent?.fullName ?? null,
      propertyTitle: row.property?.title ?? null,
      propertyRef: row.property?.referenceCode ?? null,
    }));
}
