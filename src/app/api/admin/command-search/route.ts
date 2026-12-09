import { NextResponse } from "next/server";
import { hasPermission } from "@/lib/auth/rbac";
import {
  AuthorizationError,
  assertPermission,
  getCurrentActor,
} from "@/lib/auth/session";
import { isDatabaseConfigured, prisma } from "@/lib/db/client";

export const dynamic = "force-dynamic";

export interface CommandSearchItem {
  id: string;
  group: "PROPERTIES" | "ENQUIRIES" | "LOCATIONS" | "CMS_PAGES";
  title: string;
  subtitle: string;
  badge?: string;
  href: string;
}

/**
 * Authorized Super Admin Global Command Search API (UI-17 Phases 07–08)
 * - Strictly enforces server-side RBAC per resource group.
 * - Bounded queries (`take: 5` per group) — never scans full collections.
 * - Never returns raw private enquiry phone numbers or emails.
 */
export async function GET(request: Request) {
  try {
    const actor = await getCurrentActor();
    assertPermission(actor, "admin:access_dashboard");

    const url = new URL(request.url);
    const q = (url.searchParams.get("q") ?? "").trim().slice(0, 80);

    if (q.length < 2 || !isDatabaseConfigured()) {
      return NextResponse.json(
        { query: q, results: [] as CommandSearchItem[] },
        { status: 200, headers: { "Cache-Control": "no-store" } }
      );
    }

    const canProperties = hasPermission(actor, "property:moderate");
    const canEnquiries = hasPermission(actor, "admin:view_users");
    const canLocations = hasPermission(actor, "admin:manage_locations");
    const canCms = hasPermission(actor, "admin:manage_cms_content");

    const [properties, enquiries, cities, pages] = await Promise.all([
      canProperties
        ? prisma.property.findMany({
            where: {
              deletedAt: null,
              OR: [
                { title: { contains: q, mode: "insensitive" } },
                { referenceCode: { contains: q, mode: "insensitive" } },
                { slug: { contains: q, mode: "insensitive" } },
                { location: { city: { contains: q, mode: "insensitive" } } },
                { location: { locality: { contains: q, mode: "insensitive" } } },
              ],
            },
            orderBy: [{ updatedAt: "desc" }],
            take: 5,
            select: {
              id: true,
              title: true,
              referenceCode: true,
              status: true,
              location: { select: { city: true, locality: true } },
            },
          })
        : Promise.resolve([]),
      canEnquiries
        ? prisma.enquiry.findMany({
            where: {
              OR: [
                { guestName: { contains: q, mode: "insensitive" } },
                { property: { title: { contains: q, mode: "insensitive" } } },
                { property: { referenceCode: { contains: q, mode: "insensitive" } } },
              ],
            },
            orderBy: [{ createdAt: "desc" }],
            take: 5,
            select: {
              id: true,
              guestName: true,
              status: true,
              source: true,
              property: { select: { title: true, referenceCode: true } },
            },
          })
        : Promise.resolve([]),
      canLocations
        ? prisma.city.findMany({
            where: {
              isActive: true,
              OR: [
                { name: { contains: q, mode: "insensitive" } },
                { slug: { contains: q, mode: "insensitive" } },
              ],
            },
            orderBy: [{ isPopular: "desc" }, { name: "asc" }],
            take: 5,
            select: {
              id: true,
              name: true,
              slug: true,
              state: { select: { name: true } },
            },
          })
        : Promise.resolve([]),
      canCms
        ? prisma.cmsPage.findMany({
            where: {
              OR: [
                { title: { contains: q, mode: "insensitive" } },
                { slug: { contains: q, mode: "insensitive" } },
              ],
            },
            orderBy: [{ updatedAt: "desc" }],
            take: 5,
            select: {
              id: true,
              title: true,
              slug: true,
              status: true,
            },
          })
        : Promise.resolve([]),
    ]);

    const results: CommandSearchItem[] = [
      ...properties.map((p) => ({
        id: `prop-${p.id}`,
        group: "PROPERTIES" as const,
        title: p.title,
        subtitle: `${p.referenceCode} · ${p.location?.locality ?? ""}, ${p.location?.city ?? ""}`,
        badge: p.status,
        href: `/admin/properties/${p.id}/edit`,
      })),
      ...enquiries.map((e) => ({
        id: `enq-${e.id}`,
        group: "ENQUIRIES" as const,
        title: e.guestName || "Guest Enquiry",
        subtitle:
          e.property?.title
            ? `${e.property.title}${e.property.referenceCode ? ` (${e.property.referenceCode})` : ""}`
            : e.source === "LISTING_REQUEST"
              ? "Public Property Listing Request"
              : "General Platform Enquiry",
        badge: e.status,
        href: `/admin/enquiries?q=${encodeURIComponent(e.guestName || "")}`,
      })),
      ...cities.map((c) => ({
        id: `loc-${c.id}`,
        group: "LOCATIONS" as const,
        title: c.name,
        subtitle: c.state?.name ? `${c.state.name} · Canonical City` : "Canonical City",
        badge: "CITY",
        href: "/admin/locations",
      })),
      ...pages.map((pg) => ({
        id: `cms-${pg.id}`,
        group: "CMS_PAGES" as const,
        title: pg.title,
        subtitle: `/${pg.slug} · Website Page`,
        badge: pg.status,
        href: "/admin/website/pages",
      })),
    ];

    return NextResponse.json(
      { query: q, results },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    if (error instanceof AuthorizationError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.statusCode, headers: { "Cache-Control": "no-store" } }
      );
    }
    return NextResponse.json(
      { error: "Unable to complete global admin search right now." },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}
