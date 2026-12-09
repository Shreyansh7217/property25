import { NextResponse } from "next/server";
import {
  AuthorizationError,
  assertPermission,
  getCurrentActor,
} from "@/lib/auth/session";
import { isDatabaseConfigured, prisma } from "@/lib/db/client";
import { buildAuthorizedPropertyCsv } from "@/lib/admin/bulk-property-helpers";
import type { Prisma } from "@/lib/db/types";

export const dynamic = "force-dynamic";

const MAX_EXPORT_ROWS = 250;

/**
 * Authorized Property Inventory CSV Export API (UI-17 Phase 21)
 * - Strictly requires `property:moderate` authorization.
 * - Bounded to 250 records max — never allows unrestricted full-database dumps.
 * - Exports ONLY approved non-PII listing columns (zero owner emails/phones, zero enquiry contacts).
 * - Neutralizes CSV formula injection and logs an AuditLog event.
 */
export async function GET(request: Request) {
  try {
    const actor = await getCurrentActor();
    assertPermission(actor, "property:moderate");

    if (!isDatabaseConfigured()) {
      return NextResponse.json(
        { error: "Database connection is not configured." },
        { status: 503 }
      );
    }

    const url = new URL(request.url);
    const idsParam = url.searchParams.get("ids")?.trim();
    const status = url.searchParams.get("status")?.trim() || "ALL";
    const category = url.searchParams.get("category")?.trim() || "ALL";
    const transactionType = url.searchParams.get("transactionType")?.trim() || "ALL";
    const q = url.searchParams.get("q")?.trim() || "";

    const requestedIds = idsParam
      ? idsParam
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean)
          .slice(0, MAX_EXPORT_ROWS)
      : [];

    const where: Prisma.PropertyWhereInput = {
      deletedAt: null,
      ...(requestedIds.length > 0 ? { id: { in: requestedIds } } : {}),
      ...(status !== "ALL" ? { status: status as Prisma.PropertyWhereInput["status"] } : {}),
      ...(category !== "ALL" ? { category: category as Prisma.PropertyWhereInput["category"] } : {}),
      ...(transactionType !== "ALL"
        ? {
            transactionType:
              transactionType as Prisma.PropertyWhereInput["transactionType"],
          }
        : {}),
      ...(q
        ? {
            OR: [
              { title: { contains: q, mode: "insensitive" } },
              { referenceCode: { contains: q, mode: "insensitive" } },
              { location: { city: { contains: q, mode: "insensitive" } } },
              { location: { locality: { contains: q, mode: "insensitive" } } },
            ],
          }
        : {}),
    };

    const rows = await prisma.property.findMany({
      where,
      orderBy: [{ updatedAt: "desc" }],
      take: MAX_EXPORT_ROWS,
      select: {
        id: true,
        referenceCode: true,
        title: true,
        status: true,
        transactionType: true,
        category: true,
        propertyType: true,
        price: true,
        isVerified: true,
        isFeatured: true,
        updatedAt: true,
        location: { select: { city: true, locality: true, state: true } },
        _count: { select: { media: true } },
      },
    });

    const csv = buildAuthorizedPropertyCsv(
      rows.map((r) => ({
        referenceCode: r.referenceCode,
        title: r.title,
        status: r.status,
        transactionType: r.transactionType,
        category: r.category,
        propertyType: r.propertyType,
        city: r.location.city,
        locality: r.location.locality,
        state: r.location.state,
        price: Number(r.price),
        mediaCount: r._count.media,
        isVerified: r.isVerified,
        isFeatured: r.isFeatured,
        updatedAt: r.updatedAt.toISOString(),
      }))
    );

    await prisma.auditLog.create({
      data: {
        actorId: actor.userId,
        action: "admin.property.csv_export",
        entityType: "Property",
        entityId: rows[0]?.id ?? "export-batch",
        nextState: {
          exportedCount: rows.length,
          selectedOnly: requestedIds.length > 0,
          statusFilter: status,
          categoryFilter: category,
        },
      },
    });

    const dateStamp = new Date().toISOString().slice(0, 10);
    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="landspacefinder-properties-${dateStamp}.csv"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    if (error instanceof AuthorizationError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.statusCode }
      );
    }
    return NextResponse.json(
      { error: "Unable to export property CSV right now." },
      { status: 500 }
    );
  }
}
