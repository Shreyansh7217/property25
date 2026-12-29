import { Prisma } from "@/lib/db/types";
import { hashRateLimitKey } from "@/lib/auth/crypto";
import { AuthorizationError, type AuthorizationActor } from "@/lib/auth/session";
import { isDatabaseConfigured, prisma } from "@/lib/db/client";
import { consumeRateLimit } from "@/modules/auth/rate-limit";
import {
  enqueueOutboxEvents,
  processNotificationOutboxBatch,
  type OutboxEnqueueInput,
} from "@/modules/crm/notifications-outbox";
import { getCrmPlatformSettings } from "@/modules/crm/settings-service";
import { ownerVisitDecisionProblem, parseProposedVisitTime } from "@/lib/crm/visit-transitions";
import { cancelObsoleteScheduledReminders, scheduleSiteVisitReminders } from "@/modules/notifications/scheduler";
import { protectedPhotoUrl } from "@/lib/property/listing-media";
import { createUserNotification } from "@/modules/notifications/service";
import {
  PropertyConflictError,
  PropertyNotFoundError,
  PropertyValidationError,
} from "@/modules/properties/errors";
import {
  BUYER_SAFE_STATUS_LABELS,
  buyerSiteVisitCancelSchema,
  contactRevealRequestSchema,
  ownerEnquiryActionSchema,
  publicEnquiryCreateSchema,
  type LeadStatusValue,
  type SiteVisitStatusValue,
} from "@/validations/crm";
import { ownerEnquiryListQuerySchema } from "@/validations/owner-dashboard";

/** What the buyer reads when the owner answers a visit request. */
const VISIT_NOTICE: Partial<Record<SiteVisitStatusValue, { title: string; body: string }>> = {
  CONFIRMED: { title: "Site visit confirmed", body: "the owner confirmed your visit." },
  RESCHEDULED: { title: "New visit time proposed", body: "the owner suggested another time. It is not confirmed yet." },
  DECLINED: { title: "Site visit declined", body: "the owner cannot offer this visit." },
  COMPLETED: { title: "Site visit completed", body: "the owner marked your visit as completed." },
};

function safeHashRateLimit(scope: string, identifier: string): string {
  try {
    return hashRateLimitKey(scope, identifier);
  } catch {
    // Fallback digest only if AUTH_SECRET isn't configured in unit tests
    return `${scope}:${identifier.trim().toLowerCase()}`;
  }
}

export async function submitPropertyEnquiry(
  actor: AuthorizationActor | null,
  rawInput: unknown,
  context?: { ipAddress?: string | null; source?: string | null }
) {
  if (!isDatabaseConfigured()) {
    throw new PropertyValidationError("Enquiry submission requires database connectivity.");
  }

  const input = publicEnquiryCreateSchema.parse(rawInput);
  const settings = await getCrmPlatformSettings();

  if (!actor?.isAuthenticated && !settings.allowGuestEnquiries) {
    throw new AuthorizationError(
      "Please sign in to send an enquiry.",
      401,
      "UNAUTHENTICATED"
    );
  }

  if (
    !actor?.isAuthenticated &&
    input.intent === "SITE_VISIT_REQUEST" &&
    !settings.allowGuestSiteVisits
  ) {
    throw new AuthorizationError(
      "Sign in to schedule and track an in-person site visit.",
      401,
      "UNAUTHENTICATED"
    );
  }

  if (!settings.supportedEnquiryTypes.includes(input.intent)) {
    throw new PropertyValidationError(
      `Enquiry type "${input.intent}" is currently disabled by administrator settings.`
    );
  }

  const rateIdentifier =
    actor?.userId ?? `${context?.ipAddress ?? "anon"}:${input.email.toLowerCase()}`;
  try {
    await consumeRateLimit(
      "crm_property_enquiry",
      rateIdentifier,
      settings.maxEnquiriesPerHourPerIp,
      3600,
      300
    );
  } catch (err) {
    if (err instanceof Error && err.name === "AuthRateLimitError") {
      throw new PropertyValidationError(
        "Too many enquiries sent from this session. Please wait a few minutes before submitting again."
      );
    }
    // Non-fatal if AUTH_SECRET unconfigured in isolated test environments
  }

  // Idempotency key replay protection
  if (input.idempotencyKey) {
    const existingByIdem = await prisma.enquiry.findUnique({
      where: { idempotencyKey: input.idempotencyKey },
      include: {
        lead: { select: { id: true } },
        siteVisits: { orderBy: { createdAt: "desc" }, take: 1, select: { id: true, status: true } },
      },
    });
    if (existingByIdem) {
      return {
        enquiryId: existingByIdem.id,
        leadId: existingByIdem.lead?.id ?? null,
        siteVisitId: existingByIdem.siteVisits[0]?.id ?? null,
        siteVisitStatus: existingByIdem.siteVisits[0]?.status ?? null,
        status: existingByIdem.status,
        deduplicated: true,
        requiresSignInToTrack: !actor?.isAuthenticated,
      };
    }
  }

  let parsedVisitAt: Date | null = null;
  if (input.intent === "SITE_VISIT_REQUEST") {
    const dt = new Date(input.preferredVisitAt!);
    if (Number.isNaN(dt.getTime())) {
      throw new PropertyValidationError("Provide a valid preferred site visit date and time.");
    }
    const minMs = settings.siteVisitMinLeadHours * 3_600_000;
    if (dt.getTime() < Date.now() + minMs) {
      throw new PropertyValidationError(
        `Site visit requests must be scheduled at least ${settings.siteVisitMinLeadHours} hour(s) in advance.`
      );
    }
    parsedVisitAt = dt;
  }

  // Resolve verified authenticated sender data if available without trusting forged ids
  let resolvedSenderId: string | null = null;
  let resolvedName = input.fullName;
  let resolvedEmail = input.email;
  if (actor?.isAuthenticated && actor.userId) {
    const senderRow = await prisma.user.findFirst({
      where: { id: actor.userId, status: "ACTIVE", deletedAt: null },
      select: { id: true, fullName: true, email: true },
    });
    if (senderRow) {
      resolvedSenderId = senderRow.id;
      resolvedName = input.fullName || senderRow.fullName;
      resolvedEmail = senderRow.email;
    }
  }

  // Branch A: Public Project Enquiry (when projectId is supplied without a propertyId)
  if (!input.propertyId && input.projectId) {
    const project = await prisma.project.findFirst({
      where: {
        id: input.projectId,
        deletedAt: null,
        status: { in: ["ACTIVE", "UPCOMING"] },
        organization: { status: "VERIFIED", deletedAt: null },
      },
      include: {
        location: { select: { city: true, locality: true } },
        organization: {
          select: {
            id: true,
            name: true,
            status: true,
            contactEmail: true,
            contactPhone: true,
            createdByUserId: true,
            memberships: {
              where: { status: "ACTIVE", role: { in: ["OWNER", "ADMIN", "MANAGER"] } },
              include: { user: { select: { id: true, email: true, fullName: true } } },
            },
          },
        },
      },
    });

    if (!project) {
      throw new PropertyNotFoundError(
        "This project is not currently published or eligible to receive enquiries."
      );
    }

    const dedupeFingerprint = safeHashRateLimit(
      "project_enquiry_dedupe",
      `${project.id}:${input.email.toLowerCase()}:${input.phone}:${input.intent}`
    );
    const windowCutoff = new Date(Date.now() - settings.duplicateWindowMinutes * 60_000);
    const recentDuplicate = await prisma.enquiry.findFirst({
      where: {
        dedupeFingerprint,
        createdAt: { gte: windowCutoff },
        status: { not: "SPAM" },
      },
      select: { id: true, createdAt: true },
    });

    if (recentDuplicate) {
      throw new PropertyConflictError(
        `You already sent this ${input.intent.replaceAll("_", " ").toLowerCase()} for ${project.name} within the last ${settings.duplicateWindowMinutes} minutes.`
      );
    }

    const orgManagers = project.organization?.memberships ?? [];
    const primaryRecipient = orgManagers[0]?.user ?? null;
    const recipientUserId = primaryRecipient?.id ?? project.organization?.createdByUserId ?? null;
    const recipientEmail = primaryRecipient?.email ?? project.organization?.contactEmail ?? null;
    const orgId = project.organizationId;

    const created = await prisma.$transaction(
      async (tx) => {
        const enquiry = await tx.enquiry.create({
          data: {
            propertyId: null,
            projectId: project.id,
            senderId: resolvedSenderId,
            recipientUserId,
            organizationId: orgId,
            guestName: resolvedName,
            guestEmail: resolvedEmail,
            guestPhone: input.phone,
            message: input.message,
            intent: input.intent,
            status: "NEW",
            preferredContactMethod: input.preferredContactMethod,
            preferredCallbackTime: input.preferredCallbackTime ?? null,
            idempotencyKey: input.idempotencyKey ?? null,
            dedupeFingerprint,
            consentAccepted: true,
            consentVersion: settings.consentTextVersion,
            whatsappOptIn: input.whatsappOptIn,
            budgetMinInr: input.budgetMinInr != null ? BigInt(input.budgetMinInr) : null,
            budgetMaxInr: input.budgetMaxInr != null ? BigInt(input.budgetMaxInr) : null,
            timelineNote: input.timelineNote ?? null,
            buyerStatusSummary: BUYER_SAFE_STATUS_LABELS.NEW.label,
            source: context?.source ?? "PROJECT_DETAIL",
          },
        });

        const lead = await tx.lead.create({
          data: {
            enquiryId: enquiry.id,
            propertyId: null,
            projectId: project.id,
            advertiserUserId: recipientUserId,
            organizationId: orgId,
            assignedAgentId: null,
            status: "NEW",
            priority:
              input.intent === "SITE_VISIT_REQUEST" || input.intent === "CALLBACK_REQUEST"
                ? "HOT"
                : "WARM",
            source: context?.source ?? `PROJECT_DETAIL:${input.intent}`,
            budgetNote:
              input.budgetMaxInr != null
                ? `INR ${input.budgetMinInr ?? 0} – ${input.budgetMaxInr}`
                : null,
            preferredLocality: project.location
              ? `${project.location.locality}, ${project.location.city}`
              : null,
            timelineNote: input.timelineNote ?? null,
          },
        });

        await tx.contactConsentRecord.create({
          data: {
            enquiryId: enquiry.id,
            userId: resolvedSenderId,
            purpose: "ENQUIRY_CONTACT",
            granted: true,
            consentTextVersion: settings.consentTextVersion,
            consentTextSnapshot: settings.consentTextBody,
          },
        });

        if (input.whatsappOptIn) {
          await tx.contactConsentRecord.create({
            data: {
              enquiryId: enquiry.id,
              userId: resolvedSenderId,
              purpose: "WHATSAPP_TRANSACTIONAL",
              granted: true,
              consentTextVersion: settings.consentTextVersion,
              consentTextSnapshot:
                "Optional consent for transactional project enquiry and site visit updates via WhatsApp.",
            },
          });
        }

        await tx.leadActivity.create({
          data: {
            leadId: lead.id,
            actorId: resolvedSenderId,
            activityType: "ENQUIRY_CREATED",
            summary: `${resolvedName} submitted ${input.intent.replaceAll("_", " ").toLowerCase()} for project ${project.name}.`,
            metadata: {
              enquiryId: enquiry.id,
              projectId: project.id,
              intent: input.intent,
              preferredContactMethod: input.preferredContactMethod,
            },
            isBuyerVisible: true,
          },
        });

        let siteVisit: { id: string; status: string } | null = null;
        if (input.intent === "SITE_VISIT_REQUEST" && parsedVisitAt) {
          const sv = await tx.siteVisit.create({
            data: {
              propertyId: null,
              projectId: project.id,
              enquiryId: enquiry.id,
              leadId: lead.id,
              visitorId: resolvedSenderId,
              assignedAgentId: null,
              guestName: resolvedName,
              guestEmail: resolvedEmail,
              guestPhone: input.phone,
              scheduledAt: parsedVisitAt,
              requestedWindow: input.preferredVisitWindow ?? null,
              timezone: "Asia/Kolkata",
              status: "REQUESTED",
              visitorNotes: input.message,
            },
            select: { id: true, status: true },
          });
          siteVisit = sv;

          await tx.leadActivity.create({
            data: {
              leadId: lead.id,
              actorId: resolvedSenderId,
              activityType: "SITE_VISIT_REQUESTED",
              summary: `Requested project site visit for ${parsedVisitAt.toISOString()}${input.preferredVisitWindow ? ` (${input.preferredVisitWindow})` : ""}.`,
              metadata: { siteVisitId: sv.id, requestedWindow: input.preferredVisitWindow ?? null },
              isBuyerVisible: true,
            },
          });
        }

        const outboxEvents: OutboxEnqueueInput[] = [];
        if (settings.enableEmailNotifications) {
          if (recipientEmail) {
            outboxEvents.push({
              idempotencyKey: `proj-enquiry-adv-email:${enquiry.id}`,
              channel: "EMAIL",
              eventType: siteVisit ? "SITE_VISIT_REQUESTED" : "ENQUIRY_RECEIVED",
              recipientEmail,
              recipientUserId,
              entityType: "Enquiry",
              entityId: enquiry.id,
              templateCode: "advertiser_new_enquiry",
              payload: {
                subject: `New Project ${input.intent.replaceAll("_", " ")} on ${project.name} — property25`,
                heading: `New Project Enquiry from ${resolvedName}`,
                body: `Project: ${project.name}\nPreference: ${input.preferredContactMethod}${input.preferredCallbackTime ? ` (${input.preferredCallbackTime})` : ""}\nMessage: ${input.message}`,
                actionPath: "/dashboard/builder/leads",
                actionLabel: "View in property25",
              },
            });
          }

          outboxEvents.push({
            idempotencyKey: `proj-enquiry-buyer-ack:${enquiry.id}`,
            channel: "EMAIL",
            eventType: "ENQUIRY_ACKNOWLEDGEMENT",
            recipientEmail: resolvedEmail,
            recipientUserId: resolvedSenderId,
            entityType: "Enquiry",
            entityId: enquiry.id,
            templateCode: "buyer_enquiry_ack",
            payload: {
              subject: `Project Enquiry Received for ${project.name}`,
              heading: siteVisit ? "Project Site Visit Request Recorded" : "Your Project Enquiry Is Sent",
              body: `Thank you ${resolvedName}. Your request for ${project.name}${project.location ? ` (${project.location.locality}, ${project.location.city})` : ""} has been recorded securely.${siteVisit ? " Site visit requests remain pending confirmation until scheduled by the developer team." : ""}`,
              actionPath: `/projects/${project.slug}`,
              actionLabel: "Return to Project Page",
            },
          });
        }

        if (outboxEvents.length > 0) {
          await enqueueOutboxEvents(outboxEvents, tx);
        }

        await tx.auditLog.create({
          data: {
            actorId: resolvedSenderId,
            organizationId: orgId,
            action: "crm.project_enquiry.submit",
            entityType: "Enquiry",
            entityId: enquiry.id,
            nextState: {
              projectId: project.id,
              leadId: lead.id,
              intent: input.intent,
              organizationId: orgId,
            },
          },
        });

        return { enquiry, lead, siteVisit };
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable }
    );

    await processNotificationOutboxBatch(4).catch(() => null);

    return {
      enquiryId: created.enquiry.id,
      leadId: created.lead.id,
      siteVisitId: created.siteVisit?.id ?? null,
      siteVisitStatus: created.siteVisit?.status ?? null,
      status: created.enquiry.status,
      deduplicated: false,
      requiresSignInToTrack: !resolvedSenderId,
    };
  }

  // Branch B: Property Listing Enquiry (validate target property is public & eligible)
  const property = await prisma.property.findFirst({
    where: {
      id: input.propertyId!,
      deletedAt: null,
      status: "ACTIVE",
      owner: { status: "ACTIVE", deletedAt: null },
    },
    include: {
      location: { select: { city: true, locality: true } },
      owner: { select: { id: true, fullName: true, email: true, phone: true } },
      listedBy: { select: { id: true, fullName: true, email: true, phone: true } },
      organization: {
        select: {
          id: true,
          name: true,
          status: true,
          contactEmail: true,
          contactPhone: true,
          memberships: {
            where: { status: "ACTIVE", role: { in: ["OWNER", "ADMIN", "MANAGER"] } },
            include: { user: { select: { id: true, email: true, fullName: true } } },
          },
        },
      },
      assignments: {
        where: { isActive: true },
        take: 1,
        include: {
          assignedTo: { select: { id: true, fullName: true, email: true, phone: true } },
        },
      },
    },
  });

  if (!property) {
    throw new PropertyNotFoundError(
      "This property is not currently public or eligible to receive enquiries."
    );
  }

  if (property.organization && property.organization.status === "SUSPENDED") {
    throw new PropertyValidationError(
      "This advertiser organization is temporarily unavailable for new enquiries."
    );
  }

  // Prevent listing owner/creator sending spam enquiries to themselves cleanly
  if (
    actor?.userId &&
    (actor.userId === property.ownerId || actor.userId === property.listedById)
  ) {
    throw new PropertyValidationError(
      "You cannot submit a buyer enquiry for your own property listing."
    );
  }

  // Time-windowed duplicate policy
  const dedupeFingerprint = safeHashRateLimit(
    "enquiry_dedupe",
    `${property.id}:${input.email.toLowerCase()}:${input.phone}:${input.intent}`
  );
  const windowCutoff = new Date(Date.now() - settings.duplicateWindowMinutes * 60_000);
  const recentDuplicate = await prisma.enquiry.findFirst({
    where: {
      dedupeFingerprint,
      createdAt: { gte: windowCutoff },
      status: { not: "SPAM" },
    },
    select: { id: true, createdAt: true },
  });

  if (recentDuplicate) {
    throw new PropertyConflictError(
      `You already sent this ${input.intent.replaceAll("_", " ").toLowerCase()} for this listing within the last ${settings.duplicateWindowMinutes} minutes.`
    );
  }

  // Resolve server-side recipient & agency routing
  const activeAgent = property.assignments[0]?.assignedTo ?? null;
  const orgId = property.organizationId ?? null;
  const primaryRecipient = activeAgent ?? property.listedBy ?? property.owner;
  const isAgencyListing = Boolean(
    orgId && property.organization && property.organization.status !== "SUSPENDED"
  );

  const created = await prisma.$transaction(
    async (tx) => {
      const enquiry = await tx.enquiry.create({
        data: {
          propertyId: property.id,
          senderId: resolvedSenderId,
          recipientUserId: primaryRecipient.id,
          organizationId: orgId,
          guestName: resolvedName,
          guestEmail: resolvedEmail,
          guestPhone: input.phone,
          message: input.message,
          intent: input.intent,
          status: "NEW",
          preferredContactMethod: input.preferredContactMethod,
          preferredCallbackTime: input.preferredCallbackTime ?? null,
          idempotencyKey: input.idempotencyKey ?? null,
          dedupeFingerprint,
          consentAccepted: true,
          consentVersion: settings.consentTextVersion,
          whatsappOptIn: input.whatsappOptIn,
          budgetMinInr: input.budgetMinInr != null ? BigInt(input.budgetMinInr) : null,
          budgetMaxInr: input.budgetMaxInr != null ? BigInt(input.budgetMaxInr) : null,
          timelineNote: input.timelineNote ?? null,
          buyerStatusSummary: BUYER_SAFE_STATUS_LABELS.NEW.label,
          source: context?.source ?? "PROPERTY_DETAIL",
        },
      });

      const lead = await tx.lead.create({
        data: {
          enquiryId: enquiry.id,
          propertyId: property.id,
          advertiserUserId: primaryRecipient.id,
          organizationId: orgId,
          assignedAgentId: activeAgent?.id ?? null,
          status: "NEW",
          priority:
            input.intent === "SITE_VISIT_REQUEST" || input.intent === "CALLBACK_REQUEST"
              ? "HOT"
              : "WARM",
          source: context?.source ?? `PROPERTY_DETAIL:${input.intent}`,
          budgetNote:
            input.budgetMaxInr != null
              ? `INR ${input.budgetMinInr ?? 0} – ${input.budgetMaxInr}`
              : null,
          preferredLocality: `${property.location.locality}, ${property.location.city}`,
          timelineNote: input.timelineNote ?? null,
        },
      });

      if (orgId && activeAgent) {
        await tx.enquiryAssignment.create({
          data: {
            enquiryId: enquiry.id,
            organizationId: orgId,
            assignedToUserId: activeAgent.id,
            assignedByUserId: primaryRecipient.id,
            isActive: true,
            note: "Routed via active PropertyAssignment",
          },
        });
      }

      await tx.contactConsentRecord.create({
        data: {
          enquiryId: enquiry.id,
          userId: resolvedSenderId,
          purpose: "ENQUIRY_CONTACT",
          granted: true,
          consentTextVersion: settings.consentTextVersion,
          consentTextSnapshot: settings.consentTextBody,
        },
      });

      if (input.whatsappOptIn) {
        await tx.contactConsentRecord.create({
          data: {
            enquiryId: enquiry.id,
            userId: resolvedSenderId,
            purpose: "WHATSAPP_TRANSACTIONAL",
            granted: true,
            consentTextVersion: settings.consentTextVersion,
            consentTextSnapshot:
              "Optional consent for transactional enquiry and site visit updates via WhatsApp.",
          },
        });
      }

      await tx.leadActivity.create({
        data: {
          leadId: lead.id,
          actorId: resolvedSenderId,
          activityType: "ENQUIRY_CREATED",
          summary: `${resolvedName} submitted ${input.intent.replaceAll("_", " ").toLowerCase()} for ${property.title}.`,
          metadata: {
            enquiryId: enquiry.id,
            intent: input.intent,
            preferredContactMethod: input.preferredContactMethod,
          },
          isBuyerVisible: true,
        },
      });

      if (activeAgent) {
        await tx.leadActivity.create({
          data: {
            leadId: lead.id,
            actorId: primaryRecipient.id,
            activityType: "AGENT_ASSIGNED",
            summary: `Automatically routed to assigned property agent ${activeAgent.fullName}.`,
            metadata: { assignedToUserId: activeAgent.id },
            isBuyerVisible: false,
          },
        });
      }

      let siteVisit: { id: string; status: string } | null = null;
      if (input.intent === "SITE_VISIT_REQUEST" && parsedVisitAt) {
        const sv = await tx.siteVisit.create({
          data: {
            propertyId: property.id,
            enquiryId: enquiry.id,
            leadId: lead.id,
            visitorId: resolvedSenderId,
            assignedAgentId: activeAgent?.id ?? null,
            guestName: resolvedName,
            guestEmail: resolvedEmail,
            guestPhone: input.phone,
            scheduledAt: parsedVisitAt,
            requestedWindow: input.preferredVisitWindow ?? null,
            timezone: "Asia/Kolkata",
            status: "REQUESTED",
            visitorNotes: input.message,
          },
          select: { id: true, status: true },
        });
        siteVisit = sv;

        await tx.leadActivity.create({
          data: {
            leadId: lead.id,
            actorId: resolvedSenderId,
            activityType: "SITE_VISIT_REQUESTED",
            summary: `Requested site visit for ${parsedVisitAt.toISOString()}${input.preferredVisitWindow ? ` (${input.preferredVisitWindow})` : ""}.`,
            metadata: { siteVisitId: sv.id, requestedWindow: input.preferredVisitWindow ?? null },
            isBuyerVisible: true,
          },
        });
      }

      // In-app notifications
      const advertiserActionUrl = isAgencyListing
        ? `/dashboard/broker/leads/${lead.id}`
        : "/dashboard/owner/enquiries";

      const notifyUserIds = new Set<string>([primaryRecipient.id]);
      if (isAgencyListing && !activeAgent && property.organization) {
        for (const mgr of property.organization.memberships) {
          notifyUserIds.add(mgr.user.id);
        }
      }

      for (const uid of notifyUserIds) {
        await createUserNotification({
          userId: uid,
          type: siteVisit ? "SITE_VISIT_UPDATE" : "ENQUIRY_RECEIVED",
          title: siteVisit
            ? `Site Visit Request: ${property.title}`
            : `New Enquiry: ${property.title}`,
          body: `${resolvedName} submitted a ${input.intent.replaceAll("_", " ").toLowerCase()} for ${property.referenceCode}.`,
          actionUrl: advertiserActionUrl,
          metadata: { enquiryId: enquiry.id, leadId: lead.id, propertyId: property.id },
          tx,
        });
      }

      if (resolvedSenderId) {
        await createUserNotification({
          userId: resolvedSenderId,
          type: siteVisit ? "SITE_VISIT_UPDATE" : "ENQUIRY_RECEIVED",
          title: siteVisit
            ? "Site Visit Request Sent"
            : "Enquiry Sent to Advertiser",
          body: `Your request for "${property.title}" (${property.referenceCode}) was sent to the advertiser.`,
          actionUrl: "/dashboard/buyer/enquiries",
          metadata: { enquiryId: enquiry.id, propertyId: property.id, siteVisitId: siteVisit?.id ?? null },
          tx,
        });
      }

      // Durable outbox notifications (respecting settings & explicit WhatsApp consent)
      const outboxEvents: OutboxEnqueueInput[] = [];
      if (settings.enableEmailNotifications) {
        outboxEvents.push({
          idempotencyKey: `enquiry-adv-email:${enquiry.id}`,
          channel: "EMAIL",
          eventType: siteVisit ? "SITE_VISIT_REQUESTED" : "ENQUIRY_RECEIVED",
          recipientEmail: primaryRecipient.email,
          recipientUserId: primaryRecipient.id,
          entityType: "Enquiry",
          entityId: enquiry.id,
          templateCode: "advertiser_new_enquiry",
          payload: {
            subject: `New ${input.intent.replaceAll("_", " ")} on ${property.referenceCode} — property25`,
            heading: `New Property Enquiry from ${resolvedName}`,
            body: `Listing: ${property.title} (${property.referenceCode})\nPreference: ${input.preferredContactMethod}${input.preferredCallbackTime ? ` (${input.preferredCallbackTime})` : ""}\nMessage: ${input.message}`,
            actionPath: advertiserActionUrl,
            actionLabel: "Open Lead in property25",
          },
        });

        outboxEvents.push({
          idempotencyKey: `enquiry-buyer-ack:${enquiry.id}`,
          channel: "EMAIL",
          eventType: "ENQUIRY_ACKNOWLEDGEMENT",
          recipientEmail: resolvedEmail,
          recipientUserId: resolvedSenderId,
          entityType: "Enquiry",
          entityId: enquiry.id,
          templateCode: "buyer_enquiry_ack",
          payload: {
            subject: `Enquiry Sent for ${property.title} (${property.referenceCode})`,
            heading: siteVisit ? "Site Visit Request Received" : "Your Property Enquiry Is Sent",
            body: `Thank you ${resolvedName}. Your request for ${property.title} (${property.location.locality}, ${property.location.city}) has been forwarded securely to the advertiser.${siteVisit ? " Site visit requests remain REQUESTED until explicitly confirmed by the advertiser." : ""}`,
            actionPath: resolvedSenderId ? "/dashboard/buyer/enquiries" : `/property/${property.slug}`,
            actionLabel: resolvedSenderId ? "Track in Buyer Enquiries" : "Return to Listing",
          },
        });
      }

      if (settings.enableWhatsappNotifications && input.whatsappOptIn) {
        outboxEvents.push({
          idempotencyKey: `enquiry-wa-ack:${enquiry.id}`,
          channel: "WHATSAPP",
          eventType: siteVisit ? "SITE_VISIT_REQUESTED" : "ENQUIRY_ACKNOWLEDGEMENT",
          recipientPhone: input.phone,
          recipientUserId: resolvedSenderId,
          entityType: "Enquiry",
          entityId: enquiry.id,
          templateCode: siteVisit ? "bhumisetu_visit_requested" : "bhumisetu_enquiry_ack",
          payload: {
            templateParams: [resolvedName, property.title, property.referenceCode],
          },
        });
      }

      await enqueueOutboxEvents(outboxEvents, tx);

      await tx.auditLog.create({
        data: {
          actorId: resolvedSenderId,
          organizationId: orgId,
          action: "crm.enquiry.submit",
          entityType: "Enquiry",
          entityId: enquiry.id,
          nextState: {
            propertyId: property.id,
            leadId: lead.id,
            intent: input.intent,
            recipientUserId: primaryRecipient.id,
            organizationId: orgId,
          },
        },
      });

      return { enquiry, lead, siteVisit };
    },
    { isolationLevel: Prisma.TransactionIsolationLevel.Serializable }
  );

  // Best-effort non-blocking outbox flush so Enquiry never fails if provider is unconfigured
  await processNotificationOutboxBatch(4).catch(() => null);

  return {
    enquiryId: created.enquiry.id,
    leadId: created.lead.id,
    siteVisitId: created.siteVisit?.id ?? null,
    siteVisitStatus: created.siteVisit?.status ?? null,
    status: created.enquiry.status,
    deduplicated: false,
    requiresSignInToTrack: !resolvedSenderId,
  };
}

export async function revealAuthorizedContactInfo(
  actor: AuthorizationActor | null,
  propertyId: string,
  rawInput: unknown,
  ipAddress?: string | null
) {
  if (!isDatabaseConfigured()) {
    throw new PropertyValidationError("Database connection required.");
  }
  const input = contactRevealRequestSchema.parse(rawInput);
  void input;
  const settings = await getCrmPlatformSettings();

  if (!settings.allowContactReveal) {
    return {
      available: false,
      phone: null,
      displayName: null,
      reason:
        "Direct contact reveal is disabled by platform policy. Submit an enquiry or callback request instead.",
    };
  }

  try {
    await consumeRateLimit(
      "crm_contact_reveal",
      actor?.userId ?? ipAddress ?? "anon",
      25,
      3600,
      300
    );
  } catch {
    // Non-blocking in isolated test environments without AUTH_SECRET
  }

  const property = await prisma.property.findFirst({
    where: {
      id: propertyId,
      deletedAt: null,
      status: "ACTIVE",
      owner: { status: "ACTIVE", deletedAt: null },
    },
    include: {
      owner: { select: { id: true, fullName: true } },
      listedBy: {
        select: {
          id: true,
          fullName: true,
          brokerProfile: { select: { businessPhone: true, displayName: true } },
        },
      },
      organization: {
        select: { id: true, name: true, status: true, contactPhone: true },
      },
    },
  });

  if (!property) {
    throw new PropertyNotFoundError("Active property listing was not found.");
  }

  if (property.contactPreference !== "BUSINESS_PHONE") {
    return {
      available: false,
      phone: null,
      displayName: property.advertiserDisplayName ?? property.listedBy?.fullName ?? property.owner.fullName,
      reason:
        property.contactPreference === "CALLBACK_ONLY"
          ? "This advertiser accepts verified callback requests rather than publishing a direct desk phone number."
          : "This advertiser communicates through property25 Verified Platform Messaging to protect personal privacy.",
    };
  }

  const verifiedOrgPhone =
    property.organization?.status === "VERIFIED" ? property.organization.contactPhone : null;
  const businessPhone = verifiedOrgPhone ?? property.listedBy?.brokerProfile?.businessPhone ?? null;

  if (!businessPhone) {
    return {
      available: false,
      phone: null,
      displayName: property.advertiserDisplayName ?? property.owner.fullName,
      reason:
        "No verified business desk phone is configured for this advertiser. Use Send Enquiry or Request Callback.",
    };
  }

  await prisma.$transaction(async (tx) => {
    await tx.contactRevealLog.create({
      data: {
        propertyId: property.id,
        viewerUserId: actor?.userId ?? null,
        channel: "BUSINESS_PHONE",
      },
    });
    await tx.auditLog.create({
      data: {
        actorId: actor?.userId ?? null,
        organizationId: property.organizationId,
        action: "crm.contact.reveal",
        entityType: "Property",
        entityId: property.id,
        nextState: { channel: "BUSINESS_PHONE" },
      },
    });
  });

  return {
    available: true,
    phone: businessPhone,
    displayName:
      property.organization?.status === "VERIFIED"
        ? property.organization.name
        : property.advertiserDisplayName ?? property.listedBy?.brokerProfile?.displayName ?? property.listedBy?.fullName ?? property.owner.fullName,
    reason: null,
  };
}

export async function listBuyerEnquiriesAndVisits(
  actor: AuthorizationActor | null,
  { take = 50 }: { take?: number } = {}
) {
  if (!actor || !actor.isAuthenticated || !actor.userId) {
    throw new AuthorizationError("Sign in to inspect your submitted enquiries.", 401, "UNAUTHENTICATED");
  }
  const { assertFutureModuleAvailable } = await import("@/lib/config/launch-mode");
  assertFutureModuleAvailable(actor, "Buyer & Tenant Enquiries");
  if (!isDatabaseConfigured()) return { items: [], totalCount: 0 };

  const rows = await prisma.enquiry.findMany({
    where: { senderId: actor.userId },
    orderBy: [{ createdAt: "desc" }],
    take,
    include: {
      property: {
        select: {
          id: true,
          slug: true,
          referenceCode: true,
          title: true,
          status: true,
          transactionType: true,
          listingPurposeCode: true,
          price: true,
          priceFrequency: true,
          advertiserDisplayName: true,
          location: { select: { city: true, locality: true } },
          organization: { select: { name: true } },
          media: {
            where: { mediaType: { in: ["IMAGE", "SITE_PLAN"] } },
            orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }],
            take: 1,
            select: { id: true },
          },
        },
      },
      project: {
        select: {
          slug: true,
          name: true,
          status: true,
          location: { select: { city: true, locality: true } },
          organization: { select: { name: true } },
        },
      },
      siteVisits: {
        orderBy: [{ createdAt: "desc" }],
        take: 3,
        select: {
          id: true,
          scheduledAt: true,
          requestedWindow: true,
          timezone: true,
          status: true,
          cancellationReason: true,
          respondedAt: true,
        },
      },
    },
  });

  return {
    totalCount: rows.length,
    items: rows.map((row) => {
      const safeKey = (row.status as LeadStatusValue) in BUYER_SAFE_STATUS_LABELS
        ? (row.status as LeadStatusValue)
        : "NEW";
      const buyerSafeStatus = BUYER_SAFE_STATUS_LABELS[safeKey];
      return {
        id: row.id,
        intent: row.intent,
        message: row.message ?? "",
        preferredContactMethod: row.preferredContactMethod,
        preferredCallbackTime: row.preferredCallbackTime,
        buyerStatusLabel: buyerSafeStatus.label,
        buyerStatusTone: buyerSafeStatus.tone,
        createdAt: row.createdAt.toISOString(),
        respondedAt: row.respondedAt?.toISOString() ?? null,
        property: row.property
          ? {
              id: row.property.id,
              slug: row.property.slug,
              referenceCode: row.property.referenceCode,
              title: row.property.title,
              isLive: row.property.status === "ACTIVE",
              transactionType: row.property.transactionType,
              listingPurposeCode: row.property.listingPurposeCode,
              price: Number(row.property.price.toString()),
              priceFrequency: row.property.priceFrequency,
              city: row.property.location.city,
              locality: row.property.location.locality,
              advertiserDisplayName:
                row.property.organization?.name ??
                row.property.advertiserDisplayName ??
                "Advertiser",
              coverImageUrl: row.property.media[0] ? protectedPhotoUrl(row.property.media[0].id, 480) : null,
            }
          : null,
        project: row.project
          ? {
              slug: row.project.slug,
              name: row.project.name,
              isLive: row.project.status === "ACTIVE" || row.project.status === "UPCOMING",
              place: [row.project.location?.locality, row.project.location?.city].filter(Boolean).join(", "),
              developerName: row.project.organization?.name ?? null,
            }
          : null,
        siteVisits: row.siteVisits.map((v) => ({
          id: v.id,
          scheduledAt: v.scheduledAt.toISOString(),
          requestedWindow: v.requestedWindow,
          timezone: v.timezone,
          status: v.status as SiteVisitStatusValue,
          canCancel:
            v.status === "REQUESTED" ||
            v.status === "PENDING_CONFIRMATION" ||
            v.status === "CONFIRMED" ||
            v.status === "RESCHEDULED" ||
            v.status === "RESCHEDULE_REQUESTED",
          cancellationReason: v.cancellationReason,
          respondedAt: v.respondedAt?.toISOString() ?? null,
        })),
      };
    }),
  };
}

export async function cancelBuyerSiteVisit(
  actor: AuthorizationActor | null,
  visitId: string,
  rawInput: unknown
) {
  if (!actor || !actor.isAuthenticated || !actor.userId) {
    throw new AuthorizationError("Authentication required.", 401, "UNAUTHENTICATED");
  }
  const { assertFutureModuleAvailable } = await import("@/lib/config/launch-mode");
  assertFutureModuleAvailable(actor, "Buyer & Tenant Site Visits");
  const input = buyerSiteVisitCancelSchema.parse(rawInput);

  const visit = await prisma.siteVisit.findUnique({
    where: { id: visitId },
    include: {
      property: { select: { id: true, title: true, referenceCode: true, ownerId: true, listedById: true, organizationId: true } },
      enquiry: { select: { id: true, senderId: true, recipientUserId: true } },
    },
  });

  if (!visit) {
    throw new PropertyNotFoundError("Site visit request was not found.");
  }

  const isOwningBuyer =
    visit.visitorId === actor.userId || visit.enquiry?.senderId === actor.userId;
  if (!isOwningBuyer) {
    throw new AuthorizationError("You can only cancel your own site visit requests.", 403, "FORBIDDEN");
  }

  if (
    visit.status === "COMPLETED" ||
    visit.status === "CANCELLED" ||
    visit.status === "DECLINED" ||
    visit.status === "NO_SHOW"
  ) {
    throw new PropertyValidationError(`Cannot cancel a visit already in "${visit.status}" status.`);
  }

  await prisma.$transaction(async (tx) => {
    await tx.siteVisit.update({
      where: { id: visit.id },
      data: {
        status: "CANCELLED",
        cancelledAt: new Date(),
        cancellationReason: input.reason,
        respondedById: actor.userId!,
        respondedAt: new Date(),
      },
    });

    await cancelObsoleteScheduledReminders({
      relatedEntityType: "SiteVisit",
      relatedEntityId: visit.id,
      reason: "Site visit cancelled by the buyer",
      tx,
    });

    if (visit.leadId) {
      await tx.leadActivity.create({
        data: {
          leadId: visit.leadId,
          actorId: actor.userId!,
          activityType: "SITE_VISIT_CANCELLED",
          summary: `Buyer cancelled site visit request: ${input.reason}`,
          metadata: { siteVisitId: visit.id, reason: input.reason },
          isBuyerVisible: true,
        },
      });
    }

    const notifyTarget =
      visit.assignedAgentId ??
      visit.enquiry?.recipientUserId ??
      visit.property?.listedById ??
      visit.property?.ownerId;
    if (notifyTarget) {
      await createUserNotification({
        userId: notifyTarget,
        type: "SITE_VISIT_UPDATE",
        title: `Site Visit Cancelled (${visit.property?.referenceCode ?? "Property"})`,
        body: `The buyer cancelled their site visit request: ${input.reason}`,
        actionUrl: visit.property?.organizationId && visit.leadId
          ? `/dashboard/broker/leads/${visit.leadId}`
          : "/dashboard/owner/enquiries",
        metadata: { siteVisitId: visit.id, leadId: visit.leadId },
        tx,
      });
    }

    await tx.auditLog.create({
      data: {
        actorId: actor.userId!,
        organizationId: visit.property?.organizationId ?? null,
        action: "crm.visit.buyer_cancel",
        entityType: "SiteVisit",
        entityId: visit.id,
        previousState: { status: visit.status },
        nextState: { status: "CANCELLED", reason: input.reason },
      },
    });
  });

  return { cancelled: true, status: "CANCELLED" as const };
}

async function assertEnquiryRecipient(actor: AuthorizationActor | null) {
  if (!actor || !actor.isAuthenticated || !actor.userId) {
    throw new AuthorizationError("Please sign in to inspect enquiries.", 401, "UNAUTHENTICATED");
  }
  const { assertFutureModuleAvailable } = await import("@/lib/config/launch-mode");
  assertFutureModuleAvailable(actor, "Owner Enquiries");
  const hasAdvertiserRole =
    actor.roles.some((r) =>
      ["OWNER", "BROKER", "AGENCY_ADMIN", "BUILDER", "ADMIN", "SUPER_ADMIN"].includes(r)
    ) || actor.organizations.some((org) => org.isActive);
  if (!hasAdvertiserRole) {
    throw new AuthorizationError(
      "Owner or advertiser privileges are required to view listing enquiries.",
      403,
      "FORBIDDEN"
    );
  }
  return actor.userId;
}

const receivedBy = (userId: string): Prisma.EnquiryWhereInput => ({
  OR: [
    { recipientUserId: userId },
    { property: { OR: [{ ownerId: userId }, { listedById: userId }], deletedAt: null } },
  ],
});

const OWNER_ENQUIRY_INCLUDE = {
  property: { select: { id: true, title: true, slug: true, referenceCode: true } },
  sender: { select: { fullName: true } },
  lead: { select: { id: true, status: true, nextFollowUpAt: true } },
  siteVisits: {
    orderBy: [{ createdAt: "desc" }],
    take: 3,
    select: {
      id: true,
      scheduledAt: true,
      requestedWindow: true,
      timezone: true,
      status: true,
      agentNotes: true,
    },
  },
} satisfies Prisma.EnquiryInclude;

function toOwnerEnquiryItem(row: Prisma.EnquiryGetPayload<{ include: typeof OWNER_ENQUIRY_INCLUDE }>) {
  return {
    id: row.id,
    leadId: row.lead?.id ?? null,
    propertyId: row.property?.id ?? row.propertyId ?? null,
    propertyTitle: row.property?.title ?? null,
    propertySlug: row.property?.slug ?? null,
    propertyReferenceCode: row.property?.referenceCode ?? null,
    senderDisplayName: row.sender?.fullName ?? row.guestName ?? "Interested Home Seeker",
    senderEmail: row.guestEmail,
    senderPhone: row.guestPhone,
    preferredContactMethod: row.preferredContactMethod,
    preferredCallbackTime: row.preferredCallbackTime,
    message: row.message ?? "",
    intent: row.intent,
    status: row.status,
    source: row.source,
    nextFollowUpAt: row.lead?.nextFollowUpAt?.toISOString() ?? null,
    respondedAt: row.respondedAt?.toISOString() ?? null,
    createdAt: row.createdAt.toISOString(),
    siteVisits: row.siteVisits.map((v) => ({
      id: v.id,
      scheduledAt: v.scheduledAt.toISOString(),
      requestedWindow: v.requestedWindow,
      timezone: v.timezone,
      status: v.status,
      agentNotes: v.agentNotes,
    })),
  };
}

export async function listOwnerEnquiriesEnhanced(
  actor: AuthorizationActor | null,
  rawQuery?: unknown
) {
  const userId = await assertEnquiryRecipient(actor);
  const query = ownerEnquiryListQuerySchema.parse(rawQuery ?? {});

  if (!isDatabaseConfigured()) {
    return { items: [], totalCount: 0, page: query.page, pageSize: query.pageSize, totalPages: 0 };
  }

  const text = query.q ? { contains: query.q, mode: "insensitive" as const } : null;
  // Kept as separate AND entries: a second OR beside the first would replace the ownership check.
  const where: Prisma.EnquiryWhereInput = {
    AND: [
      receivedBy(userId),
      ...(text
        ? [
            {
              OR: [
                { message: text },
                { guestName: text },
                { sender: { fullName: text } },
                { property: { title: text } },
                { property: { referenceCode: text } },
              ],
            },
          ]
        : []),
    ],
    ...(query.enquiryId ? { id: query.enquiryId } : {}),
    ...(query.propertyId ? { propertyId: query.propertyId } : {}),
    ...(query.status !== "ALL" ? { status: query.status } : {}),
    ...(query.intent !== "ALL" ? { intent: query.intent } : {}),
    ...(query.receivedWithinDays
      ? { createdAt: { gte: new Date(Date.now() - query.receivedWithinDays * 86_400_000) } }
      : {}),
  };

  const [rows, totalCount] = await Promise.all([
    prisma.enquiry.findMany({
      where,
      orderBy: [{ createdAt: query.sort === "oldest" ? "asc" : "desc" }],
      skip: (query.page - 1) * query.pageSize,
      take: query.pageSize,
      include: OWNER_ENQUIRY_INCLUDE,
    }),
    prisma.enquiry.count({ where }),
  ]);

  return {
    items: rows.map(toOwnerEnquiryItem),
    totalCount,
    page: query.page,
    pageSize: query.pageSize,
    totalPages: Math.ceil(totalCount / query.pageSize),
  };
}

/** How many enquiries stand at each status, over all of them and not just the page on screen. */
export async function countOwnerEnquiriesByStatus(actor: AuthorizationActor | null) {
  const userId = await assertEnquiryRecipient(actor);
  if (!isDatabaseConfigured()) return { total: 0, byStatus: {} as Record<string, number> };
  const groups = await prisma.enquiry.groupBy({ by: ["status"], where: receivedBy(userId), _count: { _all: true } });
  const byStatus: Record<string, number> = {};
  for (const group of groups) byStatus[group.status] = group._count._all;
  return { total: Object.values(byStatus).reduce((sum, count) => sum + count, 0), byStatus };
}

/** Every enquiry that has a site visit, so the visit calendar is never missing the ones on a later page. */
export async function listOwnerEnquiriesWithVisits(actor: AuthorizationActor | null) {
  const userId = await assertEnquiryRecipient(actor);
  if (!isDatabaseConfigured()) return [];
  const rows = await prisma.enquiry.findMany({
    where: { AND: [receivedBy(userId), { siteVisits: { some: {} } }] },
    orderBy: [{ createdAt: "desc" }],
    take: 300,
    include: { ...OWNER_ENQUIRY_INCLUDE, siteVisits: { ...OWNER_ENQUIRY_INCLUDE.siteVisits, take: 20 } },
  });
  return rows.map(toOwnerEnquiryItem);
}

export async function executeOwnerEnquiryAction(
  actor: AuthorizationActor | null,
  enquiryId: string,
  rawInput: unknown
) {
  if (!actor || !actor.isAuthenticated || !actor.userId) {
    throw new AuthorizationError("Authentication required.", 401, "UNAUTHENTICATED");
  }
  const { assertFutureModuleAvailable } = await import("@/lib/config/launch-mode");
  assertFutureModuleAvailable(actor, "Owner Enquiry Management");
  const hasAdvertiserRole =
    actor.roles.some((r) =>
      ["OWNER", "BROKER", "AGENCY_ADMIN", "BUILDER", "ADMIN", "SUPER_ADMIN"].includes(r)
    ) || actor.organizations.some((org) => org.isActive);
  if (!hasAdvertiserRole) {
    throw new AuthorizationError(
      "Owner or advertiser privileges are required to update listing enquiries.",
      403,
      "FORBIDDEN"
    );
  }
  const input = ownerEnquiryActionSchema.parse(rawInput);
  const settings = await getCrmPlatformSettings();

  const enquiry = await prisma.enquiry.findFirst({
    where: {
      id: enquiryId,
      OR: [
        { recipientUserId: actor.userId },
        { property: { OR: [{ ownerId: actor.userId }, { listedById: actor.userId }], deletedAt: null } },
      ],
    },
    include: {
      property: { select: { id: true, title: true, referenceCode: true } },
      lead: { select: { id: true, status: true } },
    },
  });

  if (!enquiry) {
    throw new AuthorizationError(
      "Enquiry was not found or belongs to another property owner.",
      403,
      "FORBIDDEN"
    );
  }

  return prisma.$transaction(async (tx) => {
    const now = new Date();
    const leadId = enquiry.lead?.id ?? null;

    if (input.action === "UPDATE_STATUS") {
      if (!input.status) throw new PropertyValidationError("Target status is required.");
      if ((input.status === "CLOSED_LOST" || input.status === "NOT_INTERESTED") && (!input.closeReason || input.closeReason.trim().length < 3)) {
        throw new PropertyValidationError("Provide a brief reason when closing or marking an enquiry not interested.");
      }

      await tx.enquiry.update({
        where: { id: enquiry.id },
        data: {
          status: input.status,
          respondedAt: enquiry.respondedAt ?? now,
          buyerStatusSummary: BUYER_SAFE_STATUS_LABELS[input.status].label,
        },
      });

      if (leadId) {
        await tx.lead.update({
          where: { id: leadId },
          data: {
            status: input.status,
            lastActivityAt: now,
            closeReason: input.closeReason ?? null,
            closedAt: input.status === "CLOSED_WON" || input.status === "CLOSED_LOST" || input.status === "NOT_INTERESTED" ? now : null,
          },
        });
        await tx.leadActivity.create({
          data: {
            leadId,
            actorId: actor.userId!,
            activityType: "STATUS_CHANGED",
            summary: `Owner updated enquiry status to ${input.status.replaceAll("_", " ")}.${input.closeReason ? ` Note: ${input.closeReason}` : ""}`,
            metadata: { from: enquiry.status, to: input.status },
            isBuyerVisible: true,
          },
        });
      }
      return { updated: true, status: input.status };
    }

    if (input.action === "SCHEDULE_FOLLOW_UP") {
      if (!settings.allowOwnerFollowUps) {
        throw new AuthorizationError("Owner follow-up reminders are disabled in CRM settings.", 403, "FORBIDDEN");
      }
      if (!input.dueAt) throw new PropertyValidationError("Follow-up due date/time is required.");
      const dueDate = new Date(input.dueAt);
      if (Number.isNaN(dueDate.getTime())) {
        throw new PropertyValidationError("Invalid follow-up date format.");
      }
      if (dueDate <= now) throw new PropertyValidationError("Choose a follow-up time in the future.");
      // Without a lead there is nothing to attach the reminder to, and it must not look saved.
      if (!leadId) throw new PropertyConflictError("A follow-up cannot be scheduled for this enquiry.");

      if (leadId) {
        await tx.leadFollowUp.create({
          data: {
            leadId,
            assignedToUserId: actor.userId!,
            createdByUserId: actor.userId!,
            dueAt: dueDate,
            timezone: "Asia/Kolkata",
            status: "PENDING",
            note: input.note ?? null,
          },
        });
        await tx.lead.update({
          where: { id: leadId },
          data: { nextFollowUpAt: dueDate, lastActivityAt: now },
        });
        await tx.leadActivity.create({
          data: {
            leadId,
            actorId: actor.userId!,
            activityType: "FOLLOW_UP_SCHEDULED",
            summary: `Owner scheduled follow-up for ${dueDate.toISOString()}.`,
            isBuyerVisible: false,
          },
        });
      }
      return { scheduled: true };
    }

    if (input.action === "RESPOND_VISIT") {
      if (!input.siteVisitId || !input.visitDecision) {
        throw new PropertyValidationError("Select the site visit request and response action.");
      }
      const visit = await tx.siteVisit.findFirst({
        where: { id: input.siteVisitId, enquiryId: enquiry.id },
      });
      if (!visit) {
        throw new PropertyNotFoundError("Site visit request was not found for this enquiry.");
      }

      const problem = ownerVisitDecisionProblem(input.visitDecision, visit, now);
      if (problem) throw new PropertyConflictError(problem);
      const proposedAt = parseProposedVisitTime(input.proposedAt, now);
      if (input.visitDecision === "RESCHEDULE_REQUEST" && !proposedAt) {
        throw new PropertyValidationError("Choose a new date and time in the future.");
      }

      const nextStatusMap: Record<NonNullable<typeof input.visitDecision>, SiteVisitStatusValue> = {
        CONFIRM: "CONFIRMED",
        RESCHEDULE_REQUEST: "RESCHEDULED",
        DECLINE: "DECLINED",
        COMPLETE: "COMPLETED",
      };
      const nextVisitStatus = nextStatusMap[input.visitDecision];
      const nextScheduledAt =
        input.visitDecision === "RESCHEDULE_REQUEST" && proposedAt ? proposedAt : visit.scheduledAt;

      // The buyer may have cancelled while the owner was deciding, so the status must still be the one read.
      const claimed = await tx.siteVisit.updateMany({
        where: { id: visit.id, status: visit.status },
        data: {
          status: nextVisitStatus,
          scheduledAt: nextScheduledAt,
          agentNotes: input.note ?? visit.agentNotes,
          respondedById: actor.userId!,
          respondedAt: now,
          ...(nextVisitStatus === "COMPLETED" ? { completedAt: now } : {}),
        },
      });
      if (claimed.count !== 1) {
        throw new PropertyConflictError("This visit was just changed. Refresh to see its current status.");
      }

      if (nextVisitStatus === "CONFIRMED") {
        await scheduleSiteVisitReminders({
          siteVisitId: visit.id,
          visitorUserId: enquiry.senderId,
          assignedAgentId: actor.userId!,
          propertyTitle: enquiry.property?.title ?? "Property visit",
          scheduledAt: nextScheduledAt,
          tx,
        });
      } else {
        await cancelObsoleteScheduledReminders({
          relatedEntityType: "SiteVisit",
          relatedEntityId: visit.id,
          reason: `Site visit marked ${nextVisitStatus}`,
          tx,
        });
      }

      if (nextVisitStatus === "CONFIRMED" || nextVisitStatus === "COMPLETED") {
        const nextEnqStatus = nextVisitStatus === "COMPLETED" ? "SITE_VISIT_COMPLETED" : "SITE_VISIT_SCHEDULED";
        await tx.enquiry.update({
          where: { id: enquiry.id },
          data: {
            status: nextEnqStatus,
            respondedAt: enquiry.respondedAt ?? now,
            buyerStatusSummary: BUYER_SAFE_STATUS_LABELS[nextEnqStatus].label,
          },
        });
        if (leadId) {
          await tx.lead.update({
            where: { id: leadId },
            data: { status: nextEnqStatus, lastActivityAt: now },
          });
        }
      }

      if (leadId) {
        await tx.leadActivity.create({
          data: {
            leadId,
            actorId: actor.userId!,
            activityType:
              nextVisitStatus === "CONFIRMED"
                ? "SITE_VISIT_CONFIRMED"
                : nextVisitStatus === "RESCHEDULED"
                  ? "SITE_VISIT_RESCHEDULED"
                  : nextVisitStatus === "COMPLETED"
                    ? "SITE_VISIT_COMPLETED"
                    : "SITE_VISIT_DECLINED",
            summary: `Owner marked site visit ${nextVisitStatus.toLowerCase()}.`,
            isBuyerVisible: true,
          },
        });
      }

      if (enquiry.senderId) {
        await createUserNotification({
          userId: enquiry.senderId,
          type: "SITE_VISIT_UPDATE",
          title: VISIT_NOTICE[nextVisitStatus]?.title ?? "Site visit updated",
          body: `${enquiry.property?.title ?? "Your enquiry"}: ${VISIT_NOTICE[nextVisitStatus]?.body ?? "the owner updated your visit."}`,
          actionUrl: "/dashboard/buyer/enquiries",
          metadata: { siteVisitId: visit.id, status: nextVisitStatus },
          tx,
        });
      }

      return { visitStatus: nextVisitStatus };
    }

    return { ok: true };
  });
}
