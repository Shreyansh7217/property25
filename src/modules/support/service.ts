import type { Prisma } from "@/lib/db/types";
import { randomBytes } from "node:crypto";
import { AuthorizationError, assertPermission, type AuthorizationActor } from "@/lib/auth/session";
import { isDatabaseConfigured, prisma } from "@/lib/db/client";
import { consumeRateLimit } from "@/modules/auth/rate-limit";
import { enqueueOutboxEvents } from "@/modules/crm/notifications-outbox";
import { createUserNotification } from "@/modules/notifications/service";
import { PropertyNotFoundError, PropertyValidationError } from "@/modules/properties/errors";
import { normalizeIndianPhone } from "@/validations/crm";
import {
  adminSupportTicketUpdateSchema,
  supportTicketCreateSchema,
  supportTicketReplyCreateSchema,
  type SupportTicketCategoryValue,
  type SupportTicketPriorityValue,
  type SupportTicketStatusValue,
} from "@/validations/website-content";

function generateSupportReference(): string {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  const rand = randomBytes(3).toString("hex").toUpperCase();
  return `BHM-SUP-${datePart}-${rand}`;
}

function requireSupportAdmin(actor: AuthorizationActor | null): AuthorizationActor {
  if (!actor || !actor.isAuthenticated || !actor.userId) {
    throw new AuthorizationError("Authentication required.", 401, "UNAUTHENTICATED");
  }
  assertPermission(actor, "support:access_tickets");
  return actor;
}

export async function submitSupportTicket(
  actor: AuthorizationActor | null,
  rawInput: unknown,
  context?: { ipAddress?: string | null }
) {
  if (!isDatabaseConfigured()) {
    throw new PropertyValidationError("Database connection is required to submit a support ticket.");
  }

  const input = supportTicketCreateSchema.parse(rawInput);

  const rateKey =
    actor?.userId ?? `${context?.ipAddress ?? "anon"}:${input.email.toLowerCase()}`;
  try {
    await consumeRateLimit("support_ticket_create", rateKey, 10, 3600, 300);
  } catch (err) {
    if (err instanceof Error && err.name === "AuthRateLimitError") {
      throw new PropertyValidationError(
        "Too many support requests submitted recently. Please wait a few minutes before trying again."
      );
    }
  }

  const normalizedPhone = input.phone ? normalizeIndianPhone(input.phone) : null;
  const reference = generateSupportReference();
  const priority: SupportTicketPriorityValue =
    input.category === "REPORT_LISTING" || input.category === "TECHNICAL_SUPPORT"
      ? "HIGH"
      : "MEDIUM";

  const created = await prisma.$transaction(async (tx) => {
    const ticket = await tx.supportTicket.create({
      data: {
        reference,
        userId: actor?.isAuthenticated && actor.userId ? actor.userId : null,
        name: input.name,
        email: input.email,
        phone: normalizedPhone,
        category: input.category,
        subject: input.subject,
        message: input.message,
        reportedPropertyRef: input.reportedPropertyRef ?? null,
        consentAccepted: true,
        status: "OPEN",
        priority,
      },
    });

    if (actor?.isAuthenticated && actor.userId) {
      await createUserNotification({
        userId: actor.userId,
        type: "SYSTEM_ANNOUNCEMENT",
        title: `Support Ticket Logged (${ticket.reference})`,
        body: `Your support request "${ticket.subject}" has been recorded. Track updates in your Support Desk.`,
        actionUrl: "/dashboard/support",
        metadata: { ticketId: ticket.id, reference: ticket.reference },
        tx,
      });
    }

    await enqueueOutboxEvents(
      [
        {
          idempotencyKey: `support-ticket-ack:${ticket.id}`,
          channel: "EMAIL",
          eventType: "SUPPORT_TICKET_CREATED",
          recipientEmail: ticket.email,
          recipientUserId: ticket.userId,
          entityType: "SupportTicket",
          entityId: ticket.id,
          templateCode: "support_ticket_ack",
          payload: {
            subject: `[${ticket.reference}] Support Request Received — property25`,
            heading: `Support Ticket ${ticket.reference}`,
            body: `Hello ${ticket.name},\n\nYour support request ("${ticket.subject}") under category ${ticket.category.replaceAll("_", " ")} has been persisted in our support system.`,
            actionPath: ticket.userId ? "/dashboard/support" : "/support",
            actionLabel: ticket.userId ? "Open My Support Tickets" : "Visit Support Center",
          },
        },
      ],
      tx
    );

    await tx.auditLog.create({
      data: {
        actorId: actor?.userId ?? null,
        action: "support.ticket.created",
        entityType: "SupportTicket",
        entityId: ticket.id,
        nextState: {
          reference: ticket.reference,
          category: ticket.category,
          priority: ticket.priority,
        },
      },
    });

    return ticket;
  });

  return {
    id: created.id,
    reference: created.reference,
    status: created.status,
    priority: created.priority,
    createdAt: created.createdAt.toISOString(),
  };
}

export async function listUserSupportTickets(actor: AuthorizationActor | null) {
  if (!actor || !actor.isAuthenticated || !actor.userId) {
    throw new AuthorizationError("Sign in to view your support tickets.", 401, "UNAUTHENTICATED");
  }
  if (!isDatabaseConfigured()) return { items: [] };

  const rows = await prisma.supportTicket.findMany({
    where: { userId: actor.userId },
    orderBy: [{ updatedAt: "desc" }],
    take: 100,
    include: {
      replies: {
        where: { visibility: "PUBLIC_THREAD" },
        orderBy: [{ createdAt: "asc" }],
      },
    },
  });

  return {
    items: rows.map((t) => ({
      id: t.id,
      reference: t.reference,
      category: t.category as SupportTicketCategoryValue,
      subject: t.subject,
      message: t.message,
      reportedPropertyRef: t.reportedPropertyRef,
      status: t.status as SupportTicketStatusValue,
      priority: t.priority as SupportTicketPriorityValue,
      createdAt: t.createdAt.toISOString(),
      updatedAt: t.updatedAt.toISOString(),
      resolvedAt: t.resolvedAt?.toISOString() ?? null,
      replies: t.replies.map((r) => ({
        id: r.id,
        authorName: r.authorName,
        authorRoleLabel: r.authorRoleLabel,
        message: r.message,
        createdAt: r.createdAt.toISOString(),
      })),
    })),
  };
}

export async function getUserSupportTicketDetail(
  actor: AuthorizationActor | null,
  ticketId: string
) {
  if (!actor || !actor.isAuthenticated || !actor.userId) {
    throw new AuthorizationError("Authentication required.", 401, "UNAUTHENTICATED");
  }
  if (!isDatabaseConfigured()) {
    throw new PropertyNotFoundError("Support ticket not found.");
  }

  const row = await prisma.supportTicket.findUnique({
    where: { id: ticketId },
    include: {
      replies: {
        where: { visibility: "PUBLIC_THREAD" },
        orderBy: [{ createdAt: "asc" }],
      },
    },
  });

  if (!row || row.userId !== actor.userId) {
    throw new AuthorizationError(
      "You do not have permission to view this support ticket.",
      403,
      "FORBIDDEN"
    );
  }

  return {
    id: row.id,
    reference: row.reference,
    category: row.category as SupportTicketCategoryValue,
    subject: row.subject,
    message: row.message,
    reportedPropertyRef: row.reportedPropertyRef,
    status: row.status as SupportTicketStatusValue,
    priority: row.priority as SupportTicketPriorityValue,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    resolvedAt: row.resolvedAt?.toISOString() ?? null,
    replies: row.replies.map((r) => ({
      id: r.id,
      authorName: r.authorName,
      authorRoleLabel: r.authorRoleLabel,
      message: r.message,
      createdAt: row.createdAt.toISOString(),
    })),
  };
}

export async function addUserSupportTicketReply(
  actor: AuthorizationActor | null,
  ticketId: string,
  rawInput: unknown
) {
  if (!actor || !actor.isAuthenticated || !actor.userId) {
    throw new AuthorizationError("Authentication required.", 401, "UNAUTHENTICATED");
  }
  const input = supportTicketReplyCreateSchema.parse(rawInput);

  const ticket = await prisma.supportTicket.findUnique({ where: { id: ticketId } });
  if (!ticket || ticket.userId !== actor.userId) {
    throw new AuthorizationError(
      "You do not have permission to reply to this support ticket.",
      403,
      "FORBIDDEN"
    );
  }

  if (ticket.status === "CLOSED") {
    throw new PropertyValidationError("This support ticket is closed. Submit a new ticket if needed.");
  }

  const user = await prisma.user.findUnique({
    where: { id: actor.userId },
    select: { fullName: true },
  });

  const reply = await prisma.$transaction(async (tx) => {
    const created = await tx.supportTicketReply.create({
      data: {
        ticketId: ticket.id,
        authorId: actor.userId,
        authorName: user?.fullName ?? ticket.name,
        authorRoleLabel: "Customer",
        message: input.message,
        visibility: "PUBLIC_THREAD",
      },
    });

    if (ticket.status === "WAITING_FOR_CUSTOMER" || ticket.status === "RESOLVED") {
      await tx.supportTicket.update({
        where: { id: ticket.id },
        data: { status: "IN_PROGRESS", updatedAt: new Date() },
      });
    } else {
      await tx.supportTicket.update({
        where: { id: ticket.id },
        data: { updatedAt: new Date() },
      });
    }

    return created;
  });

  return {
    id: reply.id,
    authorName: reply.authorName,
    authorRoleLabel: reply.authorRoleLabel,
    message: reply.message,
    createdAt: reply.createdAt.toISOString(),
  };
}

// ============================================================================
// ADMIN SUPPORT TICKET OPERATIONS
// ============================================================================

export async function listAdminSupportTickets(
  actor: AuthorizationActor | null,
  rawQuery?: {
    q?: string;
    status?: string;
    category?: string;
    priority?: string;
  }
) {
  requireSupportAdmin(actor);
  if (!isDatabaseConfigured()) {
    return { items: [], totalCount: 0 };
  }

  const where: Prisma.SupportTicketWhereInput = {
    ...(rawQuery?.status && rawQuery.status !== "ALL"
      ? { status: rawQuery.status as SupportTicketStatusValue }
      : {}),
    ...(rawQuery?.category && rawQuery.category !== "ALL"
      ? { category: rawQuery.category as SupportTicketCategoryValue }
      : {}),
    ...(rawQuery?.priority && rawQuery.priority !== "ALL"
      ? { priority: rawQuery.priority as SupportTicketPriorityValue }
      : {}),
    ...(rawQuery?.q?.trim()
      ? {
          OR: [
            { reference: { contains: rawQuery.q.trim(), mode: "insensitive" } },
            { subject: { contains: rawQuery.q.trim(), mode: "insensitive" } },
            { email: { contains: rawQuery.q.trim(), mode: "insensitive" } },
            { name: { contains: rawQuery.q.trim(), mode: "insensitive" } },
          ],
        }
      : {}),
  };

  const rows = await prisma.supportTicket.findMany({
    where,
    orderBy: [{ createdAt: "desc" }],
    take: 80,
    include: {
      assignedAdmin: { select: { id: true, fullName: true } },
      replies: { orderBy: [{ createdAt: "asc" }] },
    },
  });

  return {
    totalCount: rows.length,
    items: rows.map((t) => ({
      id: t.id,
      reference: t.reference,
      userId: t.userId,
      name: t.name,
      email: t.email,
      phone: t.phone,
      category: t.category,
      subject: t.subject,
      message: t.message,
      reportedPropertyRef: t.reportedPropertyRef,
      status: t.status,
      priority: t.priority,
      assignedAdminName: t.assignedAdmin?.fullName ?? null,
      createdAt: t.createdAt.toISOString(),
      updatedAt: t.updatedAt.toISOString(),
      resolvedAt: t.resolvedAt?.toISOString() ?? null,
      replies: t.replies.map((r) => ({
        id: r.id,
        authorName: r.authorName,
        authorRoleLabel: r.authorRoleLabel,
        message: r.message,
        visibility: r.visibility,
        createdAt: r.createdAt.toISOString(),
      })),
    })),
  };
}

export async function updateAdminSupportTicket(
  actor: AuthorizationActor | null,
  ticketId: string,
  rawInput: unknown
) {
  const admin = requireSupportAdmin(actor);
  const input = adminSupportTicketUpdateSchema.parse(rawInput);

  const ticket = await prisma.supportTicket.findUnique({ where: { id: ticketId } });
  if (!ticket) throw new PropertyNotFoundError("Support ticket not found.");

  const now = new Date();
  const updated = await prisma.$transaction(async (tx) => {
    const row = await tx.supportTicket.update({
      where: { id: ticketId },
      data: {
        ...(input.status ? { status: input.status } : {}),
        ...(input.priority ? { priority: input.priority } : {}),
        ...(input.assignedAdminId !== undefined ? { assignedAdminId: input.assignedAdminId } : {}),
        ...(input.status === "RESOLVED" ? { resolvedAt: now } : {}),
        ...(input.status === "CLOSED" ? { closedAt: now } : {}),
      },
    });

    if (ticket.userId && input.status && input.status !== ticket.status) {
      await createUserNotification({
        userId: ticket.userId,
        type: "SYSTEM_ANNOUNCEMENT",
        title: `Support Ticket ${ticket.reference}: ${input.status.replaceAll("_", " ")}`,
        body: `Your support ticket "${ticket.subject}" is now ${input.status.replaceAll("_", " ")}.`,
        actionUrl: "/dashboard/support",
        metadata: { ticketId: ticket.id, status: input.status },
        tx,
      });
    }

    await tx.auditLog.create({
      data: {
        actorId: admin.userId,
        action: "admin.support.ticket_updated",
        entityType: "SupportTicket",
        entityId: ticket.id,
        nextState: input as Prisma.InputJsonValue,
      },
    });

    return row;
  });

  return {
    id: updated.id,
    reference: updated.reference,
    status: updated.status,
    priority: updated.priority,
  };
}

export async function addAdminSupportTicketReply(
  actor: AuthorizationActor | null,
  ticketId: string,
  rawInput: unknown
) {
  const admin = requireSupportAdmin(actor);
  const input = supportTicketReplyCreateSchema.parse(rawInput);

  const ticket = await prisma.supportTicket.findUnique({ where: { id: ticketId } });
  if (!ticket) throw new PropertyNotFoundError("Support ticket not found.");

  const adminUser = await prisma.user.findUnique({
    where: { id: admin.userId! },
    select: { fullName: true },
  });

  const created = await prisma.$transaction(async (tx) => {
    const reply = await tx.supportTicketReply.create({
      data: {
        ticketId: ticket.id,
        authorId: admin.userId,
        authorName: adminUser?.fullName ?? "property25 Support Desk",
        authorRoleLabel:
          input.visibility === "INTERNAL_ADMIN_NOTE" ? "Internal Note" : "Support Team",
        message: input.message,
        visibility: input.visibility,
      },
    });

    await tx.supportTicket.update({
      where: { id: ticket.id },
      data: {
        updatedAt: new Date(),
        ...(input.visibility === "PUBLIC_THREAD" && ticket.status === "OPEN"
          ? { status: "WAITING_FOR_CUSTOMER" }
          : {}),
      },
    });

    if (ticket.userId && input.visibility === "PUBLIC_THREAD") {
      await createUserNotification({
        userId: ticket.userId,
        type: "SYSTEM_ANNOUNCEMENT",
        title: `New Reply on Ticket ${ticket.reference}`,
        body: `Support responded to "${ticket.subject}".`,
        actionUrl: "/dashboard/support",
        metadata: { ticketId: ticket.id },
        tx,
      });
    }

    await tx.auditLog.create({
      data: {
        actorId: admin.userId,
        action:
          input.visibility === "INTERNAL_ADMIN_NOTE"
            ? "admin.support.internal_note_added"
            : "admin.support.reply_sent",
        entityType: "SupportTicket",
        entityId: ticket.id,
        nextState: { replyId: reply.id, visibility: reply.visibility },
      },
    });

    return reply;
  });

  return {
    id: created.id,
    authorName: created.authorName,
    authorRoleLabel: created.authorRoleLabel,
    message: created.message,
    visibility: created.visibility,
    createdAt: created.createdAt.toISOString(),
  };
}
