import type { AuthorizationActor } from "@/lib/auth/session";
import { prisma } from "@/lib/db/client";
import { connectToMongoDB } from "@/lib/db/mongodb";
import {
  effectiveListingStatus,
  holdsListingSlot,
  listingEventTitle,
  listingReadiness,
  pickCurrentListing,
  SLOT_STATUSES,
  type OwnerStage,
  type ReadinessItem,
} from "@/lib/owner/listing-state";
import { ListingOrder, ListingPeriod } from "@/modules/listing-payments/models";
import { LISTING_DAYS, LISTING_FEES } from "@/modules/listing-payments/rules";
import { assertOwnerAccountAccess } from "@/modules/owner/service";
import { getPropertyPostingSettings } from "@/modules/properties/posting-service";
import type { SiteVisitStatusValue } from "@/validations/crm";
import type { ListingStatusValue } from "@/validations/property";

export interface OwnerListingSummary {
  id: string;
  title: string;
  referenceCode: string;
  slug: string;
  status: ListingStatusValue;
  place: string;
  coverImageUrl: string | null;
  createdAt: string;
  updatedAt: string;
  submittedAt: string | null;
  publishedAt: string | null;
  expiresAt: string | null;
  moderationReason: string | null;
  hasPendingRevision: boolean;
  readiness: ReadinessItem[];
  version: number;
  /** Paid for, but not live yet: its 30 days have not started. */
  paidAndWaiting: boolean;
}

export interface OwnerVisitSummary {
  id: string;
  enquiryId: string | null;
  status: SiteVisitStatusValue;
  scheduledAt: string;
  visitorName: string;
  propertyTitle: string;
}

export interface OwnerActivityItem {
  id: string;
  at: string;
  kind: "listing" | "enquiry" | "visit" | "payment";
  title: string;
  detail: string;
  href: string;
}

export interface OwnerWorkspaceState {
  stage: OwnerStage;
  current: OwnerListingSummary | null;
  /** The listing that holds the owner's one slot, if any. */
  slot: { id: string; title: string; status: ListingStatusValue } | null;
  draftCount: number;
  liveCount: number;
  fees: { initialPaise: number; renewalPaise: number; days: number };
  newEnquiries: number | null;
  visits: { pending: number; confirmed: number; next: OwnerVisitSummary[] } | null;
  activity: OwnerActivityItem[] | null;
}

const PENDING_VISIT: SiteVisitStatusValue[] = ["REQUESTED", "PENDING_CONFIRMATION", "RESCHEDULE_REQUESTED"];

/** A failed read is `null`, so the page can say so. It must never look like a real zero. */
async function known<T>(read: Promise<T>): Promise<T | null> {
  try {
    return await read;
  } catch {
    console.error("[owner-dashboard] A section could not be read.");
    return null;
  }
}

export async function listOwnerListingSummaries(actor: AuthorizationActor): Promise<OwnerListingSummary[]> {
  const { userId } = assertOwnerAccountAccess(actor, "OWNER");
  const [settings, rows] = await Promise.all([
    getPropertyPostingSettings(),
    prisma.property.findMany({
      where: { ownerId: userId, deletedAt: null },
      orderBy: { updatedAt: "desc" },
      take: 100,
      include: {
        location: { select: { city: true, locality: true } },
        media: {
          where: { mediaType: { in: ["IMAGE", "SITE_PLAN"] } },
          orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }],
          select: { url: true },
        },
      },
    }),
  ]);
  await connectToMongoDB();
  const waiting = new Set(
    (await ListingPeriod.find({ propertyId: { $in: rows.map((row) => row.id) }, status: "READY" }).select("propertyId").lean()).map((period) => String(period.propertyId))
  );
  return rows.map((row) => ({
    id: row.id,
    title: row.title,
    referenceCode: row.referenceCode,
    slug: row.slug,
    status: row.status as ListingStatusValue,
    place: [row.location.locality, row.location.city].filter(Boolean).join(", "),
    coverImageUrl: row.media[0]?.url ?? null,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    submittedAt: row.submittedAt?.toISOString() ?? null,
    publishedAt: row.publishedAt?.toISOString() ?? null,
    expiresAt: row.expiresAt?.toISOString() ?? null,
    moderationReason: row.moderationReason,
    hasPendingRevision: Boolean(row.pendingRevisionSubmittedAt),
    version: row.version,
    paidAndWaiting: waiting.has(row.id),
    readiness: listingReadiness({
      title: row.title,
      description: row.description,
      price: Number(row.price.toString()),
      hasPropertyType: Boolean(row.propertyTypeDefinitionId),
      city: row.location.city,
      locality: row.location.locality,
      hasPrivateAddress: (row.privateAddress ?? "").trim().length >= 5,
      photoCount: row.media.length,
      photoRequired: settings.requireCoverImage,
    }),
  }));
}

/** The property that already holds this owner's single live-or-under-review place. Same rule as submission. */
export async function getOwnerListingSlot(actor: AuthorizationActor): Promise<OwnerWorkspaceState["slot"]> {
  if (!actor.userId || !actor.roles.includes("OWNER")) return null;
  const row = await prisma.property.findFirst({
    where: {
      ownerId: actor.userId,
      deletedAt: null,
      status: { in: [...SLOT_STATUSES] },
      OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
    },
    orderBy: { updatedAt: "desc" },
    select: { id: true, title: true, status: true },
  });
  return row ? { id: row.id, title: row.title, status: row.status as ListingStatusValue } : null;
}

async function readVisits(userId: string) {
  const mine = { property: { ownerId: userId, deletedAt: null } };
  const ahead = { gte: new Date() };
  const [pending, confirmed, next] = await Promise.all([
    prisma.siteVisit.count({ where: { ...mine, status: { in: PENDING_VISIT }, scheduledAt: ahead } }),
    prisma.siteVisit.count({ where: { ...mine, status: "CONFIRMED", scheduledAt: ahead } }),
    prisma.siteVisit.findMany({
      where: { ...mine, status: { in: [...PENDING_VISIT, "CONFIRMED", "RESCHEDULED"] }, scheduledAt: ahead },
      orderBy: { scheduledAt: "asc" },
      take: 3,
      select: {
        id: true,
        enquiryId: true,
        status: true,
        scheduledAt: true,
        property: { select: { title: true } },
        enquiry: { select: { guestName: true, sender: { select: { fullName: true } } } },
      },
    }),
  ]);
  return {
    pending,
    confirmed,
    next: next.map((visit) => ({
      id: visit.id,
      enquiryId: visit.enquiryId ?? null,
      status: visit.status as SiteVisitStatusValue,
      scheduledAt: visit.scheduledAt.toISOString(),
      visitorName: visit.enquiry?.sender?.fullName ?? visit.enquiry?.guestName ?? "Interested buyer",
      propertyTitle: visit.property?.title ?? "Your property",
    })),
  };
}

async function readActivity(userId: string, listings: OwnerListingSummary[]): Promise<OwnerActivityItem[]> {
  const titles = new Map(listings.map((listing) => [listing.id, listing.title]));
  const ids = [...titles.keys()];
  const [statuses, revisions, enquiries, visits, orders] = await Promise.all([
    ids.length
      ? prisma.propertyStatusHistory.findMany({ where: { propertyId: { in: ids } }, orderBy: { createdAt: "desc" }, take: 8 })
      : [],
    ids.length
      ? prisma.propertyModerationHistory.findMany({
          where: { propertyId: { in: ids }, action: { in: ["REVISION_SUBMITTED", "REVISION_APPROVED", "REVISION_REJECTED"] } },
          orderBy: { createdAt: "desc" },
          take: 5,
        })
      : [],
    prisma.enquiry.findMany({
      where: { property: { ownerId: userId, deletedAt: null } },
      orderBy: { createdAt: "desc" },
      take: 5,
      select: { id: true, createdAt: true, property: { select: { title: true } } },
    }),
    prisma.siteVisit.findMany({
      where: { property: { ownerId: userId, deletedAt: null } },
      orderBy: { createdAt: "desc" },
      take: 5,
      select: { id: true, createdAt: true, scheduledAt: true, property: { select: { title: true } } },
    }),
    ListingOrder.find({ brokerId: userId, status: "CAPTURED", capturedAt: { $ne: null } }).sort({ capturedAt: -1 }).limit(5).select("capturedAt purchaseKind").lean(),
  ]);
  const items: OwnerActivityItem[] = [
    ...statuses
      .filter((row) => row.fromStatus !== row.toStatus && row.fromStatus)
      .map((row) => ({
        id: `status-${row.id}`,
        at: row.createdAt.toISOString(),
        kind: "listing" as const,
        title: listingEventTitle(row.toStatus),
        detail: titles.get(row.propertyId) ?? "",
        href: `/dashboard/owner/properties/${row.propertyId}`,
      })),
    ...revisions.map((row) => ({
      id: `revision-${row.id}`,
      at: row.createdAt.toISOString(),
      kind: "listing" as const,
      title: listingEventTitle(row.toStatus, row.action),
      detail: titles.get(row.propertyId) ?? "",
      href: `/dashboard/owner/properties/${row.propertyId}`,
    })),
    ...listings.slice(0, 5).map((listing) => ({
      id: `created-${listing.id}`,
      at: listing.createdAt,
      kind: "listing" as const,
      title: "Draft created",
      detail: listing.title,
      href: `/dashboard/owner/properties/${listing.id}`,
    })),
    ...enquiries.map((row) => ({
      id: `enquiry-${row.id}`,
      at: row.createdAt.toISOString(),
      kind: "enquiry" as const,
      title: "Enquiry received",
      detail: row.property?.title ?? "",
      href: `/dashboard/owner/enquiries?enquiryId=${encodeURIComponent(row.id)}`,
    })),
    ...visits.map((row) => ({
      id: `visit-${row.id}`,
      at: row.createdAt.toISOString(),
      kind: "visit" as const,
      title: "Site visit requested",
      detail: row.property?.title ?? "",
      href: "/dashboard/owner/visits",
    })),
    ...orders.map((order) => ({
      id: `payment-${order._id}`,
      at: new Date(order.capturedAt!).toISOString(),
      kind: "payment" as const,
      title: order.purchaseKind === "RENEWAL" ? "Renewal payment received" : "Listing payment received",
      detail: `${LISTING_DAYS} days`,
      href: `/dashboard/owner/payments/${order._id}`,
    })),
  ];
  return items.sort((a, b) => b.at.localeCompare(a.at)).slice(0, 7);
}

/** Where the owner stands, from recorded listings and the same rules checkout and submission enforce. */
export async function getOwnerWorkspaceState(actor: AuthorizationActor): Promise<OwnerWorkspaceState | null> {
  if (!actor.userId) return null;
  const userId = actor.userId;
  const listings = await known(listOwnerListingSummaries(actor));
  if (!listings) return null;
  const { stage, listing } = pickCurrentListing(listings);
  const slot = listings.find((item) => holdsListingSlot(item)) ?? null;
  const [newEnquiries, visits, activity] = await Promise.all([
    known(prisma.enquiry.count({ where: { property: { ownerId: userId, deletedAt: null }, status: "NEW" } })),
    known(readVisits(userId)),
    known(readActivity(userId, listings)),
  ]);
  return {
    stage,
    current: listing,
    slot: slot ? { id: slot.id, title: slot.title, status: slot.status } : null,
    draftCount: listings.filter((item) => item.status === "DRAFT").length,
    liveCount: listings.filter((item) => effectiveListingStatus(item) === "ACTIVE").length,
    fees: { initialPaise: LISTING_FEES.OWNER.initial, renewalPaise: LISTING_FEES.OWNER.renewal, days: LISTING_DAYS },
    newEnquiries,
    visits,
    activity,
  };
}
