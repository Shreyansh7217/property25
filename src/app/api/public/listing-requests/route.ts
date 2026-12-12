import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { readJsonBody } from "@/lib/auth/http";
import { getCurrentActor } from "@/lib/auth/session";
import { isDatabaseConfigured, prisma } from "@/lib/db/client";
import { domainErrorResponse } from "@/lib/taxonomy/http";
import { consumeRateLimit } from "@/modules/auth/rate-limit";
import { createUserNotification } from "@/modules/notifications/service";
import { PropertyValidationError } from "@/modules/properties/errors";
import { publicListingRequestCreateSchema } from "@/validations/crm";
import { rejectPublicWrite } from "@/lib/auth/public-read-only";

export const dynamic = "force-dynamic";

function extractClientIp(request: Request): string | null {
  const fwd = request.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0]?.trim() ?? null;
  return request.headers.get("x-real-ip")?.trim() ?? null;
}

function generateListingRequestRef(): string {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  const rand = randomBytes(3).toString("hex").toUpperCase();
  return `BHM-LST-${datePart}-${rand}`;
}

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const actor = await getCurrentActor();
    const readOnlyResponse = rejectPublicWrite(actor);
    if (readOnlyResponse) return readOnlyResponse;
    if (!isDatabaseConfigured()) {
      throw new PropertyValidationError("Listing request submission requires PostgreSQL connectivity.");
    }

    const rawBody = await readJsonBody(request, 24_000);
    const input = publicListingRequestCreateSchema.parse(rawBody);

    if (input.websiteHoneypot && input.websiteHoneypot.trim().length > 0) {
      throw new PropertyValidationError("Automated spam submission rejected.");
    }

    const clientIp = extractClientIp(request);
    const rateKey = `${clientIp ?? "anon"}:${input.email.toLowerCase()}`;

    try {
      await consumeRateLimit("public_listing_request", rateKey, 8, 3600, 300);
    } catch (err) {
      if (err instanceof Error && err.name === "AuthRateLimitError") {
        throw new PropertyValidationError(
          "Too many property listing requests submitted recently. Please wait a few minutes before submitting again."
        );
      }
    }

    const referenceCode = generateListingRequestRef();
    const summaryLabel = `${input.intention} • ${input.propertyType} • ${input.locality}, ${input.city}${
      input.expectedPriceInr ? ` • Expected: ${input.expectedPriceInr}` : ""
    }`;

    const created = await prisma.$transaction(async (tx) => {
      const superAdmin = await tx.user.findFirst({
        where: {
          status: "ACTIVE",
          deletedAt: null,
          roleAssignments: {
            some: { role: "SUPER_ADMIN", status: "ACTIVE" },
          },
        },
        select: { id: true, email: true, fullName: true },
        orderBy: { createdAt: "asc" },
      });

      const enquiry = await tx.enquiry.create({
        data: {
          propertyId: null,
          senderId: actor.isAuthenticated ? actor.userId : null,
          recipientUserId: superAdmin?.id ?? null,
          guestName: input.fullName,
          guestEmail: input.email,
          guestPhone: input.phone,
          intent: input.intention === "RENT" ? "RENT_ENQUIRY" : "BUY_ENQUIRY",
          status: "NEW",
          preferredContactMethod: "PHONE",
          timelineNote: summaryLabel.slice(0, 120),
          buyerStatusSummary: `Reference ${referenceCode}`,
          message: `[${referenceCode}] Property Listing Request (${summaryLabel})\n\n${input.message}`,
          consentAccepted: true,
          consentVersion: "v1.0",
          source: "LISTING_REQUEST",
        },
      });

      const lead = await tx.lead.create({
        data: {
          enquiryId: enquiry.id,
          propertyId: null,
          advertiserUserId: superAdmin?.id ?? null,
          status: "NEW",
          priority: "HOT",
          source: "LISTING_REQUEST",
          preferredLocality: `${input.locality}, ${input.city}`.slice(0, 120),
          budgetNote: (input.expectedPriceInr || input.intention).slice(0, 100),
          timelineNote: `${input.intention} • ${input.propertyType}`.slice(0, 120),
          qualificationNote: `Reference ${referenceCode} — Public Property Listing Request (${summaryLabel})`,
        },
      });

      await tx.leadActivity.create({
        data: {
          leadId: lead.id,
          actorId: actor.userId ?? null,
          activityType: "LEAD_CREATED",
          summary: `Public property listing request submitted by ${input.fullName} (${summaryLabel}).`,
          metadata: {
            referenceCode,
            intention: input.intention,
            propertyType: input.propertyType,
            city: input.city,
            locality: input.locality,
            expectedPriceInr: input.expectedPriceInr ?? null,
          },
        },
      });

      await tx.contactConsentRecord.create({
        data: {
          enquiryId: enquiry.id,
          userId: actor.userId ?? null,
          purpose: "PROPERTY_ENQUIRY",
          granted: true,
          consentTextVersion: "v1.0",
          consentTextSnapshot:
            "I authorize property25 to contact me to verify and onboard my property listing request.",
        },
      });

      if (superAdmin?.id) {
        await createUserNotification({
          userId: superAdmin.id,
          type: "ENQUIRY_RECEIVED",
          title: `New Property Listing Request (${referenceCode})`,
          body: `${input.fullName} requested to list a ${input.propertyType} (${input.intention}) in ${input.locality}, ${input.city}.`,
          actionUrl: "/admin/enquiries",
          metadata: {
            enquiryId: enquiry.id,
            leadId: lead.id,
            referenceCode,
            source: "LISTING_REQUEST",
          },
          tx,
        });
      }

      await tx.auditLog.create({
        data: {
          actorId: actor.userId ?? null,
          action: "public.listing_request.submitted",
          entityType: "Enquiry",
          entityId: enquiry.id,
          nextState: {
            referenceCode,
            intention: input.intention,
            propertyType: input.propertyType,
            city: input.city,
            locality: input.locality,
          },
        },
      });

      return { enquiry, lead };
    });

    revalidatePath("/admin/enquiries");
    revalidatePath("/admin");

    return NextResponse.json(
      {
        enquiryId: created.enquiry.id,
        leadId: created.lead.id,
        referenceCode,
        status: created.enquiry.status,
        message:
          "Your property listing request has been recorded in our onboarding queue. Our team will verify the details with you before creating and publishing the listing.",
      },
      { status: 201 }
    );
  } catch (error) {
    return domainErrorResponse(error);
  }
}
