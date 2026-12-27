import { cache } from "react";
import type { AuthorizationActor } from "@/lib/auth/session";
import { prisma } from "@/lib/db/client";
import { protectedPhotoUrl } from "@/lib/property/listing-media";
import { buildPublicActivePropertyWhere } from "@/modules/properties/service";
import type { SiteVisitStatusValue } from "@/validations/crm";

const CLOSED_ENQUIRY = ["CLOSED_WON", "CLOSED_LOST", "NOT_INTERESTED", "SPAM"] as const;
const PENDING_VISIT: readonly SiteVisitStatusValue[] = [
  "REQUESTED",
  "PENDING_CONFIRMATION",
  "RESCHEDULED",
  "RESCHEDULE_REQUESTED",
];

function userIdOf(actor: AuthorizationActor): string {
  if (!actor.isAuthenticated || !actor.userId) throw new Error("A signed-in buyer is required.");
  return actor.userId;
}

/** Visits this person asked for, or that were arranged from an enquiry they sent. */
const ownVisits = (userId: string) => ({
  OR: [{ visitorId: userId }, { enquiry: { senderId: userId } }],
});

/** A failed read is `null`, so a page can say so. It must never look like a real zero. */
async function known<T>(read: Promise<T>): Promise<T | null> {
  try {
    return await read;
  } catch {
    console.error("[buyer-dashboard] A section could not be read.");
    return null;
  }
}

export interface BuyerOverviewCounts {
  saved: number | null;
  activeEnquiries: number | null;
  savedSearches: number | null;
  confirmedVisits: number | null;
}

export const getBuyerOverviewCounts = cache(async (actor: AuthorizationActor): Promise<BuyerOverviewCounts> => {
  const userId = userIdOf(actor);
  const [saved, activeEnquiries, savedSearches, confirmedVisits] = await Promise.all([
    known(prisma.savedProperty.count({ where: { userId, property: buildPublicActivePropertyWhere() } })),
    known(prisma.enquiry.count({ where: { senderId: userId, status: { notIn: [...CLOSED_ENQUIRY] } } })),
    known(prisma.savedSearch.count({ where: { userId, isActive: true } })),
    known(
      prisma.siteVisit.count({
        where: { ...ownVisits(userId), status: "CONFIRMED", scheduledAt: { gte: new Date() } },
      })
    ),
  ]);
  return { saved, activeEnquiries, savedSearches, confirmedVisits };
});

export const getBuyerWelcome = cache(async (actor: AuthorizationActor) => {
  const user = await prisma.user.findUnique({
    where: { id: userIdOf(actor) },
    select: { fullName: true, profile: { select: { preferredCity: true } } },
  });
  return { fullName: user?.fullName ?? "", preferredCity: user?.profile?.preferredCity?.trim() || null };
});

/** upcoming: confirmed and ahead. pending: nobody has confirmed it. past: over, declined or cancelled. */
export type BuyerVisitGroup = "upcoming" | "pending" | "past";

export function classifyBuyerVisit(status: SiteVisitStatusValue, scheduledAt: Date, now = new Date()): BuyerVisitGroup {
  if (scheduledAt < now) return "past";
  if (status === "CONFIRMED") return "upcoming";
  return PENDING_VISIT.includes(status) ? "pending" : "past";
}

export interface BuyerVisitDto {
  id: string;
  enquiryId: string | null;
  scheduledAt: string;
  scheduledEndAt: string | null;
  requestedWindow: string | null;
  status: SiteVisitStatusValue;
  group: BuyerVisitGroup;
  canCancel: boolean;
  cancellationReason: string | null;
  notes: string | null;
  requestedAt: string;
  title: string;
  place: string;
  href: string | null;
  coverImageUrl: string | null;
  advertiserName: string | null;
}

/** Every visit of this person, newest date first. Agent notes and outcome notes stay on the seller's side. */
export async function listBuyerVisits(actor: AuthorizationActor, now = new Date()): Promise<BuyerVisitDto[]> {
  const rows = await prisma.siteVisit.findMany({
    where: ownVisits(userIdOf(actor)),
    orderBy: [{ scheduledAt: "desc" }],
    take: 200,
    select: {
      id: true,
      enquiryId: true,
      scheduledAt: true,
      scheduledEndAt: true,
      requestedWindow: true,
      status: true,
      cancellationReason: true,
      visitorNotes: true,
      createdAt: true,
      property: {
        select: {
          slug: true,
          title: true,
          status: true,
          advertiserDisplayName: true,
          location: { select: { city: true, locality: true } },
          organization: { select: { name: true } },
          media: {
            where: { mediaType: "IMAGE" },
            orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }],
            take: 1,
            select: { id: true },
          },
        },
      },
      project: {
        select: { slug: true, name: true, status: true, location: { select: { city: true, locality: true } } },
      },
    },
  });

  return rows.map((row) => {
    const status = row.status as SiteVisitStatusValue;
    const group = classifyBuyerVisit(status, row.scheduledAt, now);
    const location = row.property?.location ?? row.project?.location;
    const cover = row.property?.media?.[0];
    return {
      id: row.id,
      enquiryId: row.enquiryId,
      scheduledAt: row.scheduledAt.toISOString(),
      scheduledEndAt: row.scheduledEndAt?.toISOString() ?? null,
      requestedWindow: row.requestedWindow,
      status,
      group,
      canCancel: group !== "past",
      cancellationReason: row.cancellationReason,
      notes: row.visitorNotes,
      requestedAt: row.createdAt.toISOString(),
      title: row.property?.title ?? row.project?.name ?? "Listing no longer available",
      place: [location?.locality, location?.city].filter(Boolean).join(", "),
      href:
        row.property?.status === "ACTIVE"
          ? `/property/${row.property.slug}`
          : row.project && ["ACTIVE", "UPCOMING"].includes(row.project.status)
            ? `/projects/${row.project.slug}`
            : null,
      coverImageUrl: cover ? protectedPhotoUrl(cover.id, 480) : null,
      advertiserName: row.property?.organization?.name ?? row.property?.advertiserDisplayName ?? null,
    };
  });
}

export type BuyerActivityKind =
  | "saved"
  | "search_saved"
  | "enquiry_sent"
  | "enquiry_answered"
  | "visit_requested"
  | "visit_confirmed"
  | "visit_cancelled"
  | "visit_completed";

export interface BuyerActivityItem {
  key: string;
  kind: BuyerActivityKind;
  at: string;
  title: string;
  subject: string;
  href: string;
}

/** What this account actually did or was told, read from the records themselves. */
export async function listBuyerActivity(actor: AuthorizationActor, limit = 6): Promise<BuyerActivityItem[] | null> {
  const userId = userIdOf(actor);
  return known(
    (async () => {
      const recent = { orderBy: [{ createdAt: "desc" as const }], take: limit };
      const [saved, searches, enquiries, visits] = await Promise.all([
        prisma.savedProperty.findMany({
          where: { userId, property: buildPublicActivePropertyWhere() },
          ...recent,
          select: { id: true, createdAt: true, property: { select: { title: true, slug: true } } },
        }),
        prisma.savedSearch.findMany({
          where: { userId, isActive: true },
          ...recent,
          select: { id: true, name: true, createdAt: true },
        }),
        prisma.enquiry.findMany({
          where: { senderId: userId },
          orderBy: [{ updatedAt: "desc" }],
          take: limit,
          select: {
            id: true,
            createdAt: true,
            respondedAt: true,
            property: { select: { title: true } },
            project: { select: { name: true } },
          },
        }),
        prisma.siteVisit.findMany({
          where: ownVisits(userId),
          orderBy: [{ updatedAt: "desc" }],
          take: limit,
          select: {
            id: true,
            status: true,
            createdAt: true,
            respondedAt: true,
            cancelledAt: true,
            completedAt: true,
            property: { select: { title: true } },
            project: { select: { name: true } },
          },
        }),
      ]);

      const items: BuyerActivityItem[] = [];
      const add = (kind: BuyerActivityKind, id: string, at: Date | null, title: string, subject: string, href: string) => {
        if (at) items.push({ key: `${kind}:${id}`, kind, at: at.toISOString(), title, subject, href });
      };
      for (const row of saved) {
        add("saved", row.id, row.createdAt, "You saved a property", row.property.title, `/property/${row.property.slug}`);
      }
      for (const row of searches) {
        add("search_saved", row.id, row.createdAt, "You saved a search", row.name, "/dashboard/buyer/saved-searches");
      }
      for (const row of enquiries) {
        const subject = row.property?.title ?? row.project?.name ?? "Listing";
        const href = `/dashboard/buyer/enquiries?enquiry=${row.id}`;
        add("enquiry_sent", row.id, row.createdAt, "You sent an enquiry", subject, href);
        add("enquiry_answered", row.id, row.respondedAt, "The advertiser responded", subject, href);
      }
      for (const row of visits) {
        const subject = row.property?.title ?? row.project?.name ?? "Listing";
        const href = `/dashboard/buyer/visits?visit=${row.id}`;
        add("visit_requested", row.id, row.createdAt, "Site visit requested", subject, href);
        if (row.status === "CONFIRMED") add("visit_confirmed", row.id, row.respondedAt, "Site visit confirmed", subject, href);
        if (row.status === "CANCELLED") add("visit_cancelled", row.id, row.cancelledAt, "Site visit cancelled", subject, href);
        if (row.status === "COMPLETED") add("visit_completed", row.id, row.completedAt, "Site visit completed", subject, href);
      }
      return items.sort((a, b) => b.at.localeCompare(a.at)).slice(0, limit);
    })()
  );
}
