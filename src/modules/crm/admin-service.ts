import { randomBytes } from "node:crypto";
import type { Prisma } from "@/lib/db/types";
import { AuthorizationError, assertPermission, type AuthorizationActor } from "@/lib/auth/session";
import { isDatabaseConfigured, prisma } from "@/lib/db/client";
import { processNotificationOutboxBatch } from "@/modules/crm/notifications-outbox";
import {
  PropertyNotFoundError,
  PropertyValidationError,
} from "@/modules/properties/errors";
import {
  adminCrmListQuerySchema,
  type LeadStatusValue,
} from "@/validations/crm";

function maskEmail(email: string): string {
  const [local, domain] = email.split("@");
  if (!local || !domain) return "***";
  return `${local.slice(0, 2)}***@${domain}`;
}

function maskPhone(phone: string): string {
  if (phone.length < 6) return "******";
  return `${phone.slice(0, 4)}****${phone.slice(-2)}`;
}

export async function listAdminCrmOverview(
  actor: AuthorizationActor | null,
  rawQuery?: unknown
) {
  if (!actor) {
    throw new AuthorizationError("Authentication required.", 401, "UNAUTHENTICATED");
  }
  assertPermission(actor, "admin:view_users");
  const query = adminCrmListQuerySchema.parse(rawQuery ?? {});

  if (!isDatabaseConfigured()) {
    return {
      enquiries: { items: [], totalCount: 0, page: query.page, pageSize: query.pageSize },
      counts: {
        totalEnquiries: 0,
        newEnquiries: 0,
        callbackRequests: 0,
        listingRequests: 0,
      },
      visits: [],
      outbox: [],
      canRevealSensitiveContacts: Boolean(actor?.roles.includes("SUPER_ADMIN")),
    };
  }

  const categoryFilter: Prisma.EnquiryWhereInput =
    query.category === "LISTING_REQUESTS"
      ? { source: "LISTING_REQUEST" }
      : query.category === "CALLBACKS"
        ? { intent: "CALLBACK_REQUEST", source: { not: "LISTING_REQUEST" } }
        : query.category === "PROPERTY_ENQUIRIES"
          ? {
              source: { not: "LISTING_REQUEST" },
              intent: { not: "CALLBACK_REQUEST" },
            }
          : {};

  const enquiryWhere: Prisma.EnquiryWhereInput = {
    ...categoryFilter,
    ...(query.status !== "ALL" ? { status: query.status } : {}),
    ...(query.propertyId ? { propertyId: query.propertyId } : {}),
    ...(query.organizationId ? { organizationId: query.organizationId } : {}),
    ...(query.q?.trim()
      ? {
          OR: [
            { guestName: { contains: query.q.trim(), mode: "insensitive" } },
            { guestEmail: { contains: query.q.trim(), mode: "insensitive" } },
            { guestPhone: { contains: query.q.trim(), mode: "insensitive" } },
            { message: { contains: query.q.trim(), mode: "insensitive" } },
            { timelineNote: { contains: query.q.trim(), mode: "insensitive" } },
            { property: { title: { contains: query.q.trim(), mode: "insensitive" } } },
            { property: { referenceCode: { contains: query.q.trim(), mode: "insensitive" } } },
            { project: { name: { contains: query.q.trim(), mode: "insensitive" } } },
          ],
        }
      : {}),
  };

  const skip = (query.page - 1) * query.pageSize;
  const [
    enquiries,
    totalCount,
    totalEnquiries,
    newEnquiries,
    callbackRequests,
    listingRequests,
    visits,
    outbox,
  ] = await Promise.all([
    prisma.enquiry.findMany({
      where: enquiryWhere,
      orderBy: [{ createdAt: "desc" }],
      skip,
      take: query.pageSize,
      include: {
        property: { select: { id: true, title: true, referenceCode: true, slug: true } },
        project: { select: { id: true, name: true, slug: true } },
        recipientUser: { select: { id: true, fullName: true } },
        organization: { select: { id: true, name: true } },
        lead: {
          select: {
            id: true,
            status: true,
            priority: true,
            qualificationNote: true,
            nextFollowUpAt: true,
            preferredLocality: true,
            budgetNote: true,
            assignedAgent: { select: { fullName: true } },
          },
        },
      },
    }),
    prisma.enquiry.count({ where: enquiryWhere }),
    prisma.enquiry.count(),
    prisma.enquiry.count({ where: { status: "NEW" } }),
    prisma.enquiry.count({ where: { intent: "CALLBACK_REQUEST" } }),
    prisma.enquiry.count({ where: { source: "LISTING_REQUEST" } }),
    prisma.siteVisit.findMany({
      where: query.visitStatus !== "ALL" ? { status: query.visitStatus } : undefined,
      orderBy: [{ createdAt: "desc" }],
      take: 30,
      include: {
        property: { select: { id: true, title: true, referenceCode: true } },
        project: { select: { id: true, name: true, slug: true } },
        assignedAgent: { select: { fullName: true } },
      },
    }),
    prisma.notificationOutboxEvent.findMany({
      where: query.outboxStatus !== "ALL" ? { status: query.outboxStatus } : undefined,
      orderBy: [{ createdAt: "desc" }],
      take: 35,
      select: {
        id: true,
        channel: true,
        eventType: true,
        entityType: true,
        entityId: true,
        status: true,
        attemptCount: true,
        providerName: true,
        lastError: true,
        createdAt: true,
        processedAt: true,
      },
    }),
  ]);

  return {
    enquiries: {
      items: enquiries.map((e) => ({
        id: e.id,
        leadId: e.lead?.id ?? null,
        propertyId: e.property?.id ?? null,
        propertyTitle:
          e.property?.title ??
          (e.project?.name
            ? `Project: ${e.project.name}`
            : e.source === "LISTING_REQUEST"
              ? `Listing Request: ${e.timelineNote ?? "Public Property Submission"}`
              : "General Inquiry"),
        propertyRef:
          e.property?.referenceCode ??
          (e.project?.slug
            ? `PRJ-${e.project.slug.slice(0, 12).toUpperCase()}`
            : e.source === "LISTING_REQUEST"
              ? e.buyerStatusSummary ?? "LISTING_REQ"
              : ""),
        buyerName: e.guestName,
        maskedEmail: maskEmail(e.guestEmail),
        maskedPhone: maskPhone(e.guestPhone),
        intent: e.intent,
        status: e.status,
        leadPriority: e.lead?.priority ?? "WARM",
        recipientName: e.recipientUser?.fullName ?? null,
        organizationName: e.organization?.name ?? null,
        assignedAgentName: e.lead?.assignedAgent?.fullName ?? null,
        source: e.source,
        message: e.message ?? null,
        timelineNote: e.timelineNote ?? null,
        preferredCallbackTime: e.preferredCallbackTime ?? null,
        preferredContactMethod: e.preferredContactMethod,
        adminNote: e.lead?.qualificationNote ?? null,
        nextFollowUpAt: e.lead?.nextFollowUpAt ? e.lead.nextFollowUpAt.toISOString() : null,
        createdAt: e.createdAt.toISOString(),
      })),
      totalCount,
      page: query.page,
      pageSize: query.pageSize,
    },
    counts: {
      totalEnquiries,
      newEnquiries,
      callbackRequests,
      listingRequests,
    },
    visits: visits.map((v) => ({
      id: v.id,
      propertyTitle:
        v.property?.title ?? (v.project?.name ? `Project: ${v.project.name}` : "Listing"),
      propertyRef:
        v.property?.referenceCode ??
        (v.project?.slug ? `PRJ-${v.project.slug.slice(0, 12).toUpperCase()}` : ""),
      scheduledAt: v.scheduledAt.toISOString(),
      requestedWindow: v.requestedWindow,
      status: v.status,
      assignedAgentName: v.assignedAgent?.fullName ?? null,
      createdAt: v.createdAt.toISOString(),
    })),
    outbox: outbox.map((o) => ({
      id: o.id,
      channel: o.channel,
      eventType: o.eventType,
      entityType: o.entityType,
      entityId: o.entityId,
      status: o.status,
      attemptCount: o.attemptCount,
      providerName: o.providerName,
      lastError: o.lastError,
      createdAt: o.createdAt.toISOString(),
      processedAt: o.processedAt?.toISOString() ?? null,
    })),
    canRevealSensitiveContacts: Boolean(actor?.roles.includes("SUPER_ADMIN")),
  };
}

export async function revealAdminEnquiryContact(
  actor: AuthorizationActor | null,
  enquiryId: string
) {
  if (!actor || !actor.isAuthenticated || !actor.userId) {
    throw new AuthorizationError("Authentication required.", 401, "UNAUTHENTICATED");
  }
  assertPermission(actor, "admin:manage_users");

  const enquiry = await prisma.enquiry.findUnique({
    where: { id: enquiryId },
    select: { id: true, guestName: true, guestEmail: true, guestPhone: true, organizationId: true },
  });
  if (!enquiry) throw new PropertyNotFoundError("Enquiry was not found.");

  await prisma.auditLog.create({
    data: {
      actorId: actor.userId,
      organizationId: enquiry.organizationId,
      action: "admin.crm.contact_revealed",
      entityType: "Enquiry",
      entityId: enquiry.id,
      nextState: { reason: "Operational support inspection" },
    },
  });

  return {
    id: enquiry.id,
    guestName: enquiry.guestName,
    guestEmail: enquiry.guestEmail,
    guestPhone: enquiry.guestPhone,
  };
}

export async function updateAdminEnquiryManagement(
  actor: AuthorizationActor | null,
  input: {
    enquiryId: string;
    status?: LeadStatusValue;
    adminNote?: string | null;
    nextFollowUpAt?: string | null;
  }
) {
  if (!actor || !actor.isAuthenticated || !actor.userId) {
    throw new AuthorizationError("Authentication required.", 401, "UNAUTHENTICATED");
  }
  assertPermission(actor, "admin:access_dashboard");

  const existing = await prisma.enquiry.findUnique({
    where: { id: input.enquiryId },
    include: { lead: true },
  });
  if (!existing) {
    throw new PropertyNotFoundError("Enquiry record not found.");
  }

  const nextStatus = input.status ?? existing.status;
  const parsedFollowUp =
    input.nextFollowUpAt && input.nextFollowUpAt.trim()
      ? new Date(input.nextFollowUpAt)
      : input.nextFollowUpAt === null
        ? null
        : existing.lead?.nextFollowUpAt ?? null;
  const validFollowUp =
    parsedFollowUp && !Number.isNaN(parsedFollowUp.getTime()) ? parsedFollowUp : null;

  const updated = await prisma.$transaction(async (tx) => {
    const enq = await tx.enquiry.update({
      where: { id: existing.id },
      data: {
        status: nextStatus,
        ...(nextStatus !== "NEW" && !existing.respondedAt
          ? { respondedAt: new Date() }
          : {}),
      },
    });

    let leadId = existing.lead?.id ?? null;
    if (existing.lead) {
      await tx.lead.update({
        where: { id: existing.lead.id },
        data: {
          status: nextStatus,
          ...(input.adminNote !== undefined
            ? { qualificationNote: input.adminNote?.trim() || null }
            : {}),
          ...(input.nextFollowUpAt !== undefined
            ? { nextFollowUpAt: validFollowUp }
            : {}),
          lastActivityAt: new Date(),
        },
      });
    } else {
      const createdLead = await tx.lead.create({
        data: {
          enquiryId: existing.id,
          propertyId: existing.propertyId,
          advertiserUserId: actor.userId,
          status: nextStatus,
          priority: "WARM",
          source: existing.source,
          qualificationNote: input.adminNote?.trim() || null,
          nextFollowUpAt: validFollowUp,
        },
      });
      leadId = createdLead.id;
    }

    if (leadId && input.adminNote && input.adminNote.trim().length >= 2) {
      await tx.leadNote.create({
        data: {
          leadId,
          authorId: actor.userId!,
          content: input.adminNote.trim(),
          isInternal: true,
        },
      });
    }

    await tx.auditLog.create({
      data: {
        actorId: actor.userId,
        action: "admin.crm.enquiry_updated",
        entityType: "Enquiry",
        entityId: existing.id,
        previousState: { status: existing.status },
        nextState: {
          status: nextStatus,
          adminNote: input.adminNote ?? undefined,
          nextFollowUpAt: validFollowUp ? validFollowUp.toISOString() : null,
        },
      },
    });

    return enq;
  });

  return {
    id: updated.id,
    status: updated.status,
    adminNote: input.adminNote ?? existing.lead?.qualificationNote ?? null,
    nextFollowUpAt: validFollowUp ? validFollowUp.toISOString() : null,
  };
}

export async function retryAdminOutboxEvents(
  actor: AuthorizationActor | null,
  eventId?: string
) {
  if (!actor?.userId) {
    throw new AuthorizationError("Authentication required.", 401, "UNAUTHENTICATED");
  }
  assertPermission(actor, "admin:manage_system_settings");

  if (eventId) {
    await prisma.notificationOutboxEvent.updateMany({
      where: {
        id: eventId,
        status: { in: ["FAILED", "DEAD_LETTER", "NOT_CONFIGURED"] },
      },
      data: {
        status: "PENDING",
        nextAttemptAt: new Date(),
        attemptCount: 0,
      },
    });
  }

  const result = await processNotificationOutboxBatch(20);
  await prisma.auditLog.create({
    data: {
      actorId: actor.userId,
      action: "admin.crm.outbox_retry",
      entityType: "NotificationOutboxEvent",
      entityId: eventId ?? "batch",
      nextState: result,
    },
  });
  return result;
}

function slugifyDraftSegment(input: string): string {
  const cleaned = input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
  return cleaned || "draft-property";
}

/**
 * Safely converts an inbound public Property Listing Request into an UNPUBLISHED DRAFT property
 * for Super Admin review & completion (UI-17 Phase 36).
 * - Strictly enforces `admin:access_dashboard` AND `property:moderate`.
 * - NEVER auto-publishes (`status` is always `"DRAFT"`, `isVerified: false`, `price: 0`).
 * - Idempotent: if already converted to a draft property, returns the existing draft link.
 * - Writes an immutable AuditLog entry.
 */
export async function createDraftPropertyFromListingRequest(
  actor: AuthorizationActor | null,
  enquiryId: string
) {
  if (!actor || !actor.isAuthenticated || !actor.userId) {
    throw new AuthorizationError("Authentication required.", 401, "UNAUTHENTICATED");
  }
  assertPermission(actor, "admin:access_dashboard");
  assertPermission(actor, "property:moderate");

  if (!isDatabaseConfigured()) {
    throw new PropertyValidationError("Database connection is not configured.");
  }

  const enquiry = await prisma.enquiry.findUnique({
    where: { id: enquiryId },
    include: {
      lead: true,
      property: {
        select: { id: true, referenceCode: true, title: true, status: true },
      },
    },
  });

  if (!enquiry) {
    throw new PropertyNotFoundError("Listing request record not found.");
  }

  if (enquiry.source !== "LISTING_REQUEST") {
    throw new PropertyValidationError(
      "Only public Property Listing Requests can be converted into draft properties."
    );
  }

  if (enquiry.property) {
    return {
      propertyId: enquiry.property.id,
      referenceCode: enquiry.property.referenceCode,
      title: enquiry.property.title,
      status: enquiry.property.status,
      editHref: `/admin/properties/${enquiry.property.id}/edit`,
      alreadyCreated: true,
    };
  }

  // Extract locality & city only from genuinely submitted fields; never fabricate specs
  const rawLocationText = String(enquiry.lead?.preferredLocality ?? "").trim();
  const locationParts = rawLocationText
    .split(",")
    .map((p: string) => p.trim())
    .filter(Boolean);
  const parsedLocality = locationParts[0] || "Pending Verification";
  const parsedCity = locationParts[1] || locationParts[0] || "Pending Verification";

  const transactionType = enquiry.intent === "RENT_ENQUIRY" ? "RENT" : "BUY";
  const token = randomBytes(3).toString("hex").toUpperCase();
  const dateStamp = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  const referenceCode = `LSF-DRF-${dateStamp}-${token}`;
  const draftTitle = enquiry.timelineNote?.trim()
    ? `Draft: ${enquiry.timelineNote.trim()}`.slice(0, 140)
    : `Draft Property Request — ${parsedLocality}, ${parsedCity}`.slice(0, 140);
  const draftSlug = `${slugifyDraftSegment(draftTitle)}-${token.toLowerCase()}`;

  const draftDescription = [
    `Created as an unpublished Draft from public Property Listing Request (${enquiry.buyerStatusSummary ?? enquiry.id}).`,
    `Submitted by: ${enquiry.guestName}.`,
    enquiry.message ? `Requester details:\n${enquiry.message}` : "",
    "Super Admin must verify ownership, exact dimensions, pricing, and location before publishing.",
  ]
    .filter(Boolean)
    .join("\n\n");

  const created = await prisma.$transaction(async (tx) => {
    let locationRow = await tx.location.findFirst({
      where: {
        city: { equals: parsedCity, mode: "insensitive" },
        locality: { equals: parsedLocality, mode: "insensitive" },
      },
    });

    if (!locationRow) {
      const matchedCity = await tx.city.findFirst({
        where: { name: { equals: parsedCity, mode: "insensitive" } },
        include: { state: true },
      });

      locationRow = await tx.location.create({
        data: {
          slug: `${slugifyDraftSegment(`${parsedLocality}-${parsedCity}`)}-${token.toLowerCase()}`,
          country: "India",
          state: matchedCity?.state?.name ?? "India",
          city: matchedCity?.name ?? parsedCity,
          locality: parsedLocality,
          subLocality: null,
          pincode: null,
          latitude: matchedCity?.latitude ?? null,
          longitude: matchedCity?.longitude ?? null,
          cityRefId: matchedCity?.id ?? null,
          localityRefId: null,
          subLocalityRefId: null,
        },
      });
    }

    const property = await tx.property.create({
      data: {
        slug: draftSlug,
        referenceCode,
        title: draftTitle,
        description: draftDescription,
        transactionType,
        category: "RESIDENTIAL",
        propertyType: "APARTMENT",
        status: "DRAFT",
        ownerId: actor.userId!,
        listedById: actor.userId!,
        locationId: locationRow.id,
        listingPurposeCode: transactionType,
        price: 0,
        isPriceNegotiable: false,
        coveredParkingCount: 0,
        openParkingCount: 0,
        possessionStatus: "READY_TO_MOVE",
        isVerified: false,
        isFeatured: false,
        isExclusive: false,
        publicLocationSummary: `${locationRow.locality}, ${locationRow.city}`,
        advertiserDisplayName: enquiry.guestName,
        highlightsText: [],
      },
      select: { id: true, referenceCode: true, title: true, status: true },
    });

    await tx.enquiry.update({
      where: { id: enquiry.id },
      data: {
        propertyId: property.id,
        status: enquiry.status === "NEW" ? "CONTACTED" : enquiry.status,
        ...(enquiry.respondedAt ? {} : { respondedAt: new Date() }),
      },
    });

    if (enquiry.lead) {
      const noteText = `Converted to unpublished Draft Property ${property.referenceCode} (${property.id}) for admin completion.`;
      const mergedNote = enquiry.lead.qualificationNote
        ? `${enquiry.lead.qualificationNote}\n${noteText}`
        : noteText;

      await tx.lead.update({
        where: { id: enquiry.lead.id },
        data: {
          propertyId: property.id,
          qualificationNote: mergedNote.slice(0, 2000),
          lastActivityAt: new Date(),
        },
      });

      await tx.leadNote.create({
        data: {
          leadId: enquiry.lead.id,
          authorId: actor.userId!,
          content: noteText,
          isInternal: true,
        },
      });
    }

    await tx.auditLog.create({
      data: {
        actorId: actor.userId!,
        action: "admin.listing_request.draft_created",
        entityType: "Property",
        entityId: property.id,
        previousState: { enquiryId: enquiry.id, source: enquiry.source },
        nextState: {
          propertyId: property.id,
          referenceCode: property.referenceCode,
          status: "DRAFT",
        },
      },
    });

    return property;
  });

  return {
    propertyId: created.id,
    referenceCode: created.referenceCode,
    title: created.title,
    status: "DRAFT" as const,
    editHref: `/admin/properties/${created.id}/edit`,
    alreadyCreated: false,
  };
}
