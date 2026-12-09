import { NextResponse } from "next/server";
import { z } from "zod";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { readJsonBody } from "@/lib/auth/http";
import {
  assertPermission,
  getCurrentActor,
} from "@/lib/auth/session";
import { revalidatePropertySurfaces } from "@/lib/cache/property-revalidation";
import { domainErrorResponse } from "@/lib/taxonomy/http";
import { isDatabaseConfigured, prisma } from "@/lib/db/client";
import { validatePropertyForPublication } from "@/lib/admin/bulk-property-helpers";
import {
  ALLOWED_PROPERTY_TRANSITIONS,
  type ListingStatusValue,
} from "@/validations/property-admin";

export const dynamic = "force-dynamic";

const bulkPropertyActionSchema = z
  .object({
    action: z.enum([
      "PUBLISH",
      "UNPUBLISH",
      "ARCHIVE",
      "MARK_VERIFIED",
      "MARK_FEATURED",
    ]),
    propertyIds: z.array(z.string().min(4).max(64)).min(1).max(50),
    reason: z.string().trim().max(500).optional(),
  })
  .strict();

/**
 * Safe Validated Bulk Property Operations API (UI-17 Phases 19–20)
 * - Strictly requires CSRF same-origin + `property:moderate` authorization.
 * - Bounded to 50 records per batch; NO uncontrolled mass deletion.
 * - Validates EVERY property individually before publication (never publishes incomplete drafts).
 * - Writes an immutable AuditLog summary and returns exact per-record succeeded/failed outcomes.
 */
export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const actor = await getCurrentActor();
    assertPermission(actor, "property:moderate");

    if (!isDatabaseConfigured()) {
      return NextResponse.json(
        { error: "Database connection is not configured." },
        { status: 503 }
      );
    }

    const rawBody = await readJsonBody(request, 24_000);
    const parsed = bulkPropertyActionSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ??
            "Invalid bulk property operation payload.",
        },
        { status: 400 }
      );
    }

    const { action, propertyIds, reason } = parsed.data;
    const uniqueIds = Array.from(new Set(propertyIds));

    if (action === "ARCHIVE" && (!reason || reason.trim().length < 5)) {
      return NextResponse.json(
        {
          error:
            "Please provide an archive reason (at least 5 characters) before archiving listings.",
        },
        { status: 400 }
      );
    }

    const existingRows = await prisma.property.findMany({
      where: {
        id: { in: uniqueIds },
        deletedAt: null,
      },
      select: {
        id: true,
        title: true,
        description: true,
        price: true,
        category: true,
        propertyType: true,
        status: true,
        publishedAt: true,
        isVerified: true,
        isFeatured: true,
        location: { select: { city: true, locality: true } },
        _count: { select: { media: true } },
      },
    });

    const rowMap = new Map(existingRows.map((r) => [r.id, r]));
    const succeededIds: string[] = [];
    const failedRecords: Array<{ id: string; title: string; reason: string }> = [];

    for (const id of uniqueIds) {
      const row = rowMap.get(id);
      if (!row) {
        failedRecords.push({
          id,
          title: id,
          reason: "Listing not found or already deleted.",
        });
        continue;
      }

      const currentStatus = row.status as ListingStatusValue;

      if (action === "PUBLISH") {
        const eligibility = validatePropertyForPublication({
          id: row.id,
          title: row.title,
          description: row.description,
          price: Number(row.price),
          category: row.category,
          propertyType: row.propertyType,
          status: row.status,
          location: row.location,
          mediaCount: row._count.media,
        });
        if (!eligibility.eligible) {
          failedRecords.push({
            id: row.id,
            title: row.title || row.id,
            reason: `Incomplete for publication: ${eligibility.reasons.join(" ")}`,
          });
          continue;
        }
        const canTransition =
          currentStatus === "ACTIVE" ||
          ALLOWED_PROPERTY_TRANSITIONS[currentStatus]?.includes("ACTIVE");
        if (!canTransition) {
          failedRecords.push({
            id: row.id,
            title: row.title,
            reason: `Transition from ${currentStatus} to ACTIVE is not allowed.`,
          });
          continue;
        }
        await prisma.property.update({
          where: { id: row.id },
          data: {
            status: "ACTIVE",
            moderatedAt: new Date(),
            pausedAt: null,
            ...(row.publishedAt ? {} : { publishedAt: new Date() }),
          },
        });
        succeededIds.push(row.id);
        continue;
      }

      if (action === "UNPUBLISH") {
        if (currentStatus === "PAUSED" || currentStatus === "DRAFT") {
          failedRecords.push({
            id: row.id,
            title: row.title,
            reason: `Already hidden from public search (${currentStatus}).`,
          });
          continue;
        }
        const canPause = ALLOWED_PROPERTY_TRANSITIONS[currentStatus]?.includes("PAUSED");
        if (!canPause) {
          failedRecords.push({
            id: row.id,
            title: row.title,
            reason: `Cannot unpublish listing from status ${currentStatus}.`,
          });
          continue;
        }
        await prisma.property.update({
          where: { id: row.id },
          data: {
            status: "PAUSED",
            pausedAt: new Date(),
            moderatedAt: new Date(),
            ...(reason ? { moderationReason: reason } : {}),
          },
        });
        succeededIds.push(row.id);
        continue;
      }

      if (action === "ARCHIVE") {
        const canArchive =
          currentStatus === "ARCHIVED" ||
          ALLOWED_PROPERTY_TRANSITIONS[currentStatus]?.includes("ARCHIVED");
        if (!canArchive) {
          failedRecords.push({
            id: row.id,
            title: row.title,
            reason: `Cannot archive listing from status ${currentStatus}.`,
          });
          continue;
        }
        await prisma.property.update({
          where: { id: row.id },
          data: {
            status: "ARCHIVED",
            moderatedAt: new Date(),
            moderationReason: reason ?? "Archived via Super Admin bulk action",
          },
        });
        succeededIds.push(row.id);
        continue;
      }

      if (action === "MARK_VERIFIED") {
        await prisma.property.update({
          where: { id: row.id },
          data: { isVerified: true, moderatedAt: new Date() },
        });
        succeededIds.push(row.id);
        continue;
      }

      if (action === "MARK_FEATURED") {
        await prisma.property.update({
          where: { id: row.id },
          data: { isFeatured: true, moderatedAt: new Date() },
        });
        succeededIds.push(row.id);
      }
    }

    await prisma.auditLog.create({
      data: {
        actorId: actor.userId,
        action: `admin.property.bulk_${action.toLowerCase()}`,
        entityType: "Property",
        entityId: succeededIds[0] ?? uniqueIds[0]!,
        previousState: { requestedCount: uniqueIds.length },
        nextState: {
          action,
          succeededCount: succeededIds.length,
          failedCount: failedRecords.length,
          succeededIds: succeededIds.slice(0, 50),
          reason: reason ?? null,
        },
      },
    });

    if (succeededIds.length > 0) {
      revalidatePropertySurfaces();
    }

    return NextResponse.json(
      {
        action,
        requestedCount: uniqueIds.length,
        succeededCount: succeededIds.length,
        failedCount: failedRecords.length,
        succeededIds,
        failedRecords,
      },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    return domainErrorResponse(error);
  }
}
