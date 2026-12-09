import Link from "next/link";
import {
  ArrowRight,
  Building2,
  Clock,
  Database,
  FileText,
  History,
  Image as ImageIcon,
  Inbox,
  Lock,
  MessageSquare,
  PlusCircle,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { getCurrentActor, assertPermission, AuthorizationError } from "@/lib/auth/session";
import { prisma, isDatabaseConfigured } from "@/lib/db/client";
import { formatIndianPrice } from "@/lib/utils/format";
import { listResolvedFeatures } from "@/modules/features/service";
import { AdminAccessNotice } from "@/components/admin/admin-access-notice";
import {
  AdminEmptyState,
  AdminKpiCard,
  AdminStatusBadge,
} from "@/components/admin/admin-primitives";
import { AdminShell } from "@/components/admin/admin-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const dynamic = "force-dynamic";

const CORE_ADMIN_CARDS = [
  {
    href: "/admin/properties",
    title: "Property Management",
    description:
      "Search, inspect, edit, publish, or unpublish property inventory along with photos, floor plans, and pricing.",
    icon: Building2,
  },
  {
    href: "/admin/properties/new",
    title: "Add New Property",
    description:
      "Create a new residential, commercial, plot, or PG listing with category-aware specifications and media uploads.",
    icon: Sparkles,
  },
  {
    href: "/admin/cms",
    title: "Edit Pages & Text",
    description:
      "Update Homepage hero copy, About Us, Contact, and legal policy pages using draft and publish snapshots.",
    icon: FileText,
  },
  {
    href: "/admin/media",
    title: "Images & Videos",
    description:
      "Upload photos, walkthrough videos, and PDF brochures, manage alt text, and reuse CDN assets across pages.",
    icon: ImageIcon,
  },
  {
    href: "/admin/website/branding",
    title: "Logo & Branding",
    description:
      "Configure website header/footer logos, browser favicons, and social Open Graph share imagery.",
    icon: ShieldCheck,
  },
] as const;

function formatShortDate(date: Date | string): string {
  try {
    return new Intl.DateTimeFormat("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    }).format(new Date(date));
  } catch {
    return "—";
  }
}

async function getAdminOverviewData() {
  if (!isDatabaseConfigured()) {
    return null;
  }

  try {
    const [
      totalProperties,
      publishedProperties,
      draftProperties,
      pendingProperties,
      totalMediaAssets,
      videoMediaAssets,
      publishedPages,
      draftPages,
      totalPages,
      publishedArticles,
      totalEnquiries,
      newEnquiries,
      listingRequests,
      callbackRequests,
      recentProperties,
      recentEnquiries,
      recentAuditLogs,
    ] = await Promise.all([
      prisma.property.count({ where: { deletedAt: null } }),
      prisma.property.count({ where: { status: "ACTIVE", deletedAt: null } }),
      prisma.property.count({ where: { status: "DRAFT", deletedAt: null } }),
      prisma.property.count({
        where: {
          status: { in: ["PENDING_MODERATION", "CHANGES_REQUESTED"] },
          deletedAt: null,
        },
      }),
      prisma.cmsAsset.count({ where: { deletedAt: null } }),
      prisma.cmsAsset.count({ where: { deletedAt: null, type: "VIDEO" } }),
      prisma.cmsPage.count({ where: { status: "PUBLISHED" } }),
      prisma.cmsPage.count({ where: { status: "DRAFT" } }),
      prisma.cmsPage.count(),
      prisma.editorialArticle.count({ where: { status: "PUBLISHED" } }),
      prisma.enquiry.count(),
      prisma.enquiry.count({ where: { status: "NEW" } }),
      prisma.enquiry.count({ where: { source: "LISTING_REQUEST" } }),
      prisma.enquiry.count({
        where: { intent: "CALLBACK_REQUEST", source: { not: "LISTING_REQUEST" } },
      }),
      prisma.property.findMany({
        where: { deletedAt: null },
        orderBy: [{ updatedAt: "desc" }],
        take: 6,
        select: {
          id: true,
          title: true,
          referenceCode: true,
          status: true,
          price: true,
          category: true,
          updatedAt: true,
          location: { select: { city: true, locality: true } },
          media: {
            take: 1,
            orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }],
            select: { url: true },
          },
        },
      }),
      prisma.enquiry.findMany({
        orderBy: [{ createdAt: "desc" }],
        take: 5,
        select: {
          id: true,
          guestName: true,
          intent: true,
          source: true,
          status: true,
          createdAt: true,
          property: { select: { title: true, referenceCode: true } },
        },
      }),
      prisma.auditLog.findMany({
        orderBy: [{ createdAt: "desc" }],
        take: 6,
        select: {
          id: true,
          action: true,
          entityType: true,
          createdAt: true,
          actor: { select: { fullName: true } },
        },
      }),
    ]);

    return {
      fetchedAtIso: new Date().toISOString(),
      counts: {
        totalProperties,
        publishedProperties,
        draftProperties,
        pendingProperties,
        totalMediaAssets,
        videoMediaAssets,
        publishedPages,
        draftPages,
        totalPages,
        publishedArticles,
        totalEnquiries,
        newEnquiries,
        listingRequests,
        callbackRequests,
      },
      recentProperties,
      recentEnquiries,
      recentAuditLogs,
    };
  } catch {
    return null;
  }
}

export default async function AdminHomePage() {
  try {
    assertPermission(await getCurrentActor(), "admin:access_dashboard");
  } catch (error) {
    if (error instanceof AuthorizationError) {
      return <AdminAccessNotice area="The admin dashboard" />;
    }
    throw error;
  }

  const [overview, featuresOverview] = await Promise.all([
    getAdminOverviewData(),
    listResolvedFeatures(),
  ]);

  const activeKeySet = new Set(
    featuresOverview.features
      .filter((f) => f.currentState === "ACTIVE")
      .map((f) => f.featureKey)
  );
  const enquiriesUnlocked = activeKeySet.has("admin_enquiries_and_listing_requests");
  const auditLogsUnlocked = activeKeySet.has("admin_contact_and_essential_settings");

  const unlockedExtraModules = featuresOverview.features.filter(
    (f) => f.showInLockedAdminSidebar && f.currentState === "ACTIVE"
  );

  const counts = overview?.counts ?? null;

  const fetchedAtLabel = overview?.fetchedAtIso
    ? new Intl.DateTimeFormat("en-IN", {
        hour: "2-digit",
        minute: "2-digit",
        day: "2-digit",
        month: "short",
        timeZone: "Asia/Kolkata",
      }).format(new Date(overview.fetchedAtIso))
    : null;

  const priorityQueueItems: Array<{
    id: string;
    title: string;
    category: string;
    count: number;
    tone: "warning" | "accent" | "default";
    href: string;
    cta: string;
  }> = [];

  if (counts) {
    if (enquiriesUnlocked && counts.newEnquiries > 0) {
      priorityQueueItems.push({
        id: "queue-new-enquiries",
        title: `${counts.newEnquiries} new buyer ${counts.newEnquiries === 1 ? "enquiry" : "enquiries"} awaiting first response`,
        category: "Enquiries",
        count: counts.newEnquiries,
        tone: "warning",
        href: "/admin/enquiries?status=NEW",
        cta: "Open Queue",
      });
    }
    if (counts.pendingProperties > 0) {
      priorityQueueItems.push({
        id: "queue-pending-props",
        title: `${counts.pendingProperties} ${counts.pendingProperties === 1 ? "property" : "properties"} awaiting moderation review`,
        category: "Moderation",
        count: counts.pendingProperties,
        tone: "warning",
        href: "/admin/properties?status=PENDING_MODERATION",
        cta: "Review Now",
      });
    }
    if (enquiriesUnlocked && counts.listingRequests > 0) {
      priorityQueueItems.push({
        id: "queue-listing-requests",
        title: `${counts.listingRequests} public listing ${counts.listingRequests === 1 ? "request" : "requests"} available for draft conversion`,
        category: "Listing Intake",
        count: counts.listingRequests,
        tone: "accent",
        href: "/admin/enquiries?category=LISTING_REQUESTS",
        cta: "Inspect Requests",
      });
    }
    if (counts.draftProperties > 0) {
      priorityQueueItems.push({
        id: "queue-draft-props",
        title: `${counts.draftProperties} unpublished draft ${counts.draftProperties === 1 ? "property" : "properties"}`,
        category: "Inventory Drafts",
        count: counts.draftProperties,
        tone: "default",
        href: "/admin/properties?status=DRAFT",
        cta: "View Drafts",
      });
    }
    if (counts.draftPages > 0) {
      priorityQueueItems.push({
        id: "queue-draft-cms",
        title: `${counts.draftPages} CMS ${counts.draftPages === 1 ? "page draft" : "page drafts"} awaiting publication`,
        category: "Website CMS",
        count: counts.draftPages,
        tone: "default",
        href: "/admin/website/pages",
        cta: "Open Builder",
      });
    }
  }

  return (
    <AdminShell
      title="Operations Overview"
      eyebrow="Super Admin Console"
      description="Monitor live inventory, inbound requests, website content, and feature governance across property25."
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <Button asChild variant="accent" size="sm" className="gap-1.5">
            <Link href="/admin/properties/new">
              <PlusCircle className="h-4 w-4" aria-hidden="true" />
              <span>Add Property</span>
            </Link>
          </Button>
          <Button asChild variant="outline" size="sm" className="gap-1.5">
            <Link href="/admin/media">
              <ImageIcon className="h-4 w-4" aria-hidden="true" />
              <span>Upload Media</span>
            </Link>
          </Button>
          <Badge
            variant={overview ? "success" : "warning"}
            className="hidden gap-1.5 px-2.5 py-1 text-[11px] sm:inline-flex"
            title="Live database counts fetched on page load (not a WebSocket stream)"
          >
            <Database className="h-3 w-3" aria-hidden="true" />
            <span>
              {fetchedAtLabel ? `Snapshot: ${fetchedAtLabel} IST` : "DB Unavailable"}
            </span>
          </Badge>
        </div>
      }
    >
      <div className="space-y-6">
        {/* Compact Operational KPI Grid (Real DB Counts Only) */}
        <section
          aria-label="Live operational metrics"
          className="grid grid-cols-2 gap-3.5 md:grid-cols-3 xl:grid-cols-6"
        >
          <AdminKpiCard
            label="Total Properties"
            value={counts ? counts.totalProperties.toLocaleString("en-IN") : "—"}
            detail={
              counts
                ? `${counts.publishedProperties} live · ${counts.draftProperties} drafts`
                : "Database unavailable"
            }
            icon={<Building2 className="h-4 w-4" aria-hidden="true" />}
            tone="accent"
            href="/admin/properties"
          />
          <AdminKpiCard
            label="Pending Review"
            value={counts ? counts.pendingProperties.toLocaleString("en-IN") : "—"}
            detail="Awaiting moderation"
            icon={<Clock className="h-4 w-4" aria-hidden="true" />}
            tone={counts && counts.pendingProperties > 0 ? "warning" : "default"}
            href="/admin/properties?status=PENDING_MODERATION"
          />
          <AdminKpiCard
            label="Enquiries"
            value={counts ? counts.totalEnquiries.toLocaleString("en-IN") : "—"}
            detail={
              counts
                ? `${counts.newEnquiries} new · ${counts.callbackRequests} callbacks`
                : "Database unavailable"
            }
            icon={<MessageSquare className="h-4 w-4" aria-hidden="true" />}
            tone={counts && counts.newEnquiries > 0 ? "accent" : "default"}
            href={enquiriesUnlocked ? "/admin/enquiries?status=NEW" : undefined}
          />
          <AdminKpiCard
            label="Listing Requests"
            value={counts ? counts.listingRequests.toLocaleString("en-IN") : "—"}
            detail="Public intake submissions"
            icon={<Inbox className="h-4 w-4" aria-hidden="true" />}
            href={enquiriesUnlocked ? "/admin/enquiries?category=LISTING_REQUESTS" : undefined}
          />
          <AdminKpiCard
            label="Media Assets"
            value={counts ? counts.totalMediaAssets.toLocaleString("en-IN") : "—"}
            detail={counts ? `${counts.videoMediaAssets} videos · photos & PDFs` : "Media Library"}
            icon={<ImageIcon className="h-4 w-4" aria-hidden="true" />}
            href="/admin/media"
          />
          <AdminKpiCard
            label="Published CMS"
            value={counts ? `${counts.publishedPages} / ${counts.totalPages}` : "—"}
            detail={counts ? `${counts.publishedArticles} published articles` : "CMS snapshots"}
            icon={<FileText className="h-4 w-4" aria-hidden="true" />}
            tone="success"
            href="/admin/cms"
          />
        </section>

        {/* Actionable Operational Priority Queue (UI-17 Phase 12 — Real Persisted Counts Only) */}
        <section aria-label="Operational Priority Queue">
          <Card className="overflow-hidden border-border bg-surface shadow-subtle">
            <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 border-b border-border py-3.5">
              <div>
                <CardTitle className="font-display text-sm font-bold text-primary sm:text-base">
                  Operational Priority Queue
                </CardTitle>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Actionable items derived strictly from live database statuses—press{" "}
                  <kbd className="rounded border border-border bg-section px-1 py-0.5 font-mono text-[10px]">
                    ⌘K
                  </kbd>{" "}
                  for instant command search.
                </p>
              </div>
              <Badge variant="outline" className="text-[11px]">
                {priorityQueueItems.length} Active{" "}
                {priorityQueueItems.length === 1 ? "Task" : "Tasks"}
              </Badge>
            </CardHeader>
            <CardContent className="p-0">
              {priorityQueueItems.length === 0 ? (
                <div className="px-4 py-4 text-xs text-muted-foreground sm:px-5">
                  All clear — zero pending moderation tasks, unread enquiries, or unpublished drafts detected in the current snapshot.
                </div>
              ) : (
                <div className="divide-y divide-border">
                  {priorityQueueItems.map((task) => (
                    <div
                      key={task.id}
                      className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-xs sm:px-5"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <Badge
                          variant={
                            task.tone === "warning"
                              ? "warning"
                              : task.tone === "accent"
                                ? "accent"
                                : "secondary"
                          }
                          className="shrink-0 text-[10px]"
                        >
                          {task.category}
                        </Badge>
                        <p className="truncate font-semibold text-primary">{task.title}</p>
                      </div>
                      <Button asChild variant="outline" size="sm" className="h-8 shrink-0 gap-1 text-xs">
                        <Link href={task.href}>
                          <span>{task.cta}</span>
                          <ArrowRight className="h-3 w-3" aria-hidden="true" />
                        </Link>
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </section>

        {/* Main 12-Column Operational Workspace */}
        <div className="grid gap-6 xl:grid-cols-12">
          {/* Primary Left Column: Live Tables + Active Module Launchpad */}
          <div className="space-y-6 xl:col-span-8">
            {/* Recently Updated Properties */}
            <Card className="overflow-hidden border-border bg-surface shadow-subtle">
              <CardHeader className="flex flex-row items-center justify-between gap-3 border-b border-border py-4">
                <div>
                  <CardTitle className="font-display text-base font-bold text-primary">
                    Recently Updated Properties
                  </CardTitle>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    Latest property inventory records synced with the live marketplace.
                  </p>
                </div>
                <Button asChild variant="outline" size="sm" className="h-8 text-xs">
                  <Link href="/admin/properties">View All</Link>
                </Button>
              </CardHeader>
              <CardContent className="p-0">
                {!overview || overview.recentProperties.length === 0 ? (
                  <div className="p-5">
                    <AdminEmptyState
                      icon={<Building2 className="h-5 w-5" aria-hidden="true" />}
                      title="No properties have been added yet"
                      description="Create your first property listing to populate the live marketplace search and discovery pages."
                      primaryAction={{ label: "Add Property", href: "/admin/properties/new" }}
                    />
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[640px] border-collapse text-left text-xs">
                      <thead className="border-b border-border bg-section/60 text-[11px] uppercase tracking-wider text-muted-foreground">
                        <tr>
                          <th className="px-4 py-2.5 font-semibold">Property</th>
                          <th className="px-4 py-2.5 font-semibold">Location</th>
                          <th className="px-4 py-2.5 font-semibold">Price</th>
                          <th className="px-4 py-2.5 font-semibold">Status</th>
                          <th className="px-4 py-2.5 text-right font-semibold">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {overview.recentProperties.map((prop) => {
                          const thumb = prop.media?.[0]?.url ?? null;
                          return (
                            <tr
                              key={prop.id}
                              className="transition-colors hover:bg-section/50"
                            >
                              <td className="px-4 py-3">
                                <div className="flex items-center gap-3">
                                  <div className="flex h-9 w-12 shrink-0 items-center justify-center overflow-hidden rounded-md border border-border bg-section">
                                    {thumb ? (
                                      // eslint-disable-next-line @next/next/no-img-element
                                      <img
                                        src={thumb}
                                        alt={prop.title}
                                        className="h-full w-full object-cover"
                                        loading="lazy"
                                      />
                                    ) : (
                                      <Building2
                                        className="h-4 w-4 text-muted-foreground"
                                        aria-hidden="true"
                                      />
                                    )}
                                  </div>
                                  <div className="min-w-0">
                                    <p className="max-w-[220px] truncate font-semibold text-primary">
                                      {prop.title}
                                    </p>
                                    <p className="font-mono text-[11px] text-muted-foreground">
                                      {prop.referenceCode} · {formatShortDate(prop.updatedAt)}
                                    </p>
                                  </div>
                                </div>
                              </td>
                              <td className="px-4 py-3 text-muted-foreground">
                                <p className="font-medium text-primary">
                                  {prop.location?.locality ?? "—"}
                                </p>
                                <p className="text-[11px] text-muted-foreground">
                                  {prop.location?.city ?? "—"}
                                </p>
                              </td>
                              <td className="whitespace-nowrap px-4 py-3 font-semibold text-primary">
                                {formatIndianPrice(Number(prop.price)).compactFormatted}
                              </td>
                              <td className="px-4 py-3">
                                <AdminStatusBadge status={prop.status} />
                              </td>
                              <td className="whitespace-nowrap px-4 py-3 text-right">
                                <div className="inline-flex items-center gap-1.5">
                                  <Button
                                    asChild
                                    variant="ghost"
                                    size="sm"
                                    className="h-7 px-2 text-xs"
                                  >
                                    <Link href={`/admin/properties/${prop.id}`}>Inspect</Link>
                                  </Button>
                                  <Button
                                    asChild
                                    variant="outline"
                                    size="sm"
                                    className="h-7 px-2.5 text-xs"
                                  >
                                    <Link href={`/admin/properties/${prop.id}/edit`}>Edit</Link>
                                  </Button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Recent Enquiries & Listing Requests Preview */}
            <Card className="overflow-hidden border-border bg-surface shadow-subtle">
              <CardHeader className="flex flex-row items-center justify-between gap-3 border-b border-border py-4">
                <div>
                  <CardTitle className="font-display text-base font-bold text-primary">
                    Recent Enquiries &amp; Listing Requests
                  </CardTitle>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    Latest visitor enquiries, callback requests, and property listing requests.
                  </p>
                </div>
                {enquiriesUnlocked ? (
                  <Button asChild variant="outline" size="sm" className="h-8 text-xs">
                    <Link href="/admin/enquiries">Manage Inbox</Link>
                  </Button>
                ) : (
                  <Badge variant="secondary" className="gap-1 text-[10px]">
                    <Lock className="h-3 w-3" aria-hidden="true" />
                    <span>Inbox Locked</span>
                  </Badge>
                )}
              </CardHeader>
              <CardContent className="p-0">
                {!overview || overview.recentEnquiries.length === 0 ? (
                  <div className="p-5">
                    <AdminEmptyState
                      icon={<MessageSquare className="h-5 w-5" aria-hidden="true" />}
                      title="No recent enquiries or listing requests"
                      description="Inbound guest property enquiries, callbacks, and public listing requests will appear here automatically."
                    />
                  </div>
                ) : (
                  <div className="divide-y divide-border">
                    {overview.recentEnquiries.map((enq) => {
                      const typeLabel =
                        enq.source === "LISTING_REQUEST"
                          ? "Listing Request"
                          : enq.intent === "CALLBACK_REQUEST"
                            ? "Callback"
                            : "Property Enquiry";

                      return (
                        <div
                          key={enq.id}
                          className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-xs transition-colors hover:bg-section/50"
                        >
                          <div className="min-w-0 space-y-0.5">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-semibold text-primary">
                                {enq.guestName || "Guest Visitor"}
                              </span>
                              <Badge variant="outline" className="text-[10px]">
                                {typeLabel}
                              </Badge>
                            </div>
                            <p className="truncate text-muted-foreground">
                              {enq.property?.title
                                ? `${enq.property.title} (${enq.property.referenceCode})`
                                : "General / Listing Intake Request"}
                            </p>
                          </div>
                          <div className="flex items-center gap-3">
                            <AdminStatusBadge status={enq.status} />
                            <span className="whitespace-nowrap text-[11px] text-muted-foreground">
                              {formatShortDate(enq.createdAt)}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Core Publishing & Active Modules Directory */}
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-base font-bold text-primary">
                  Active Operations &amp; Content Modules
                </h2>
                <span className="text-xs text-muted-foreground">
                  {CORE_ADMIN_CARDS.length + unlockedExtraModules.length} active
                </span>
              </div>
              <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
                {CORE_ADMIN_CARDS.map((card) => {
                  const Icon = card.icon;
                  return (
                    <Link
                      key={card.href}
                      href={card.href}
                      className="group flex flex-col justify-between rounded-xl border border-border bg-surface p-4 shadow-subtle transition-all hover:-translate-y-0.5 hover:border-accent/40 hover:shadow-card"
                    >
                      <div>
                        <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-section text-accent transition-colors group-hover:border-accent/30 group-hover:bg-accent-subtle">
                          <Icon className="h-4 w-4" aria-hidden="true" />
                        </div>
                        <h3 className="mt-3 font-display text-sm font-bold text-primary group-hover:text-accent">
                          {card.title}
                        </h3>
                        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                          {card.description}
                        </p>
                      </div>
                      <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-accent">
                        <span>Open module</span>
                        <ArrowRight
                          className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                          aria-hidden="true"
                        />
                      </span>
                    </Link>
                  );
                })}

                {unlockedExtraModules.map((mod) => (
                  <Link
                    key={mod.featureKey}
                    href={mod.adminHref}
                    className="group flex flex-col justify-between rounded-xl border border-emerald-200 bg-surface p-4 shadow-subtle transition-all hover:-translate-y-0.5 hover:border-emerald-400 hover:shadow-card"
                  >
                    <div>
                      <Badge
                        variant="outline"
                        className="border-emerald-200 bg-emerald-50 text-[10px] text-emerald-700"
                      >
                        Unlocked
                      </Badge>
                      <h3 className="mt-2.5 font-display text-sm font-bold text-primary group-hover:text-accent">
                        {mod.displayName}
                      </h3>
                      <p className="mt-1 line-clamp-3 text-xs leading-relaxed text-muted-foreground">
                        {mod.description}
                      </p>
                    </div>
                    <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-accent">
                      <span>Open module</span>
                      <ArrowRight
                        className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                        aria-hidden="true"
                      />
                    </span>
                  </Link>
                ))}
              </div>
            </section>
          </div>

          {/* Right Sidebar Column: Module Governance & Recent Admin Activity */}
          <div className="space-y-6 xl:col-span-4">
            {/* Module Lock Governance Card */}
            <Card className="border-border bg-surface shadow-subtle">
              <CardHeader className="border-b border-border py-4">
                <div className="flex items-center justify-between gap-2">
                  <CardTitle className="flex items-center gap-2 font-display text-base font-bold text-primary">
                    <Lock className="h-4 w-4 text-accent" aria-hidden="true" />
                    <span>Module Access Status</span>
                  </CardTitle>
                  <Badge variant="secondary" className="text-[11px]">
                    {featuresOverview.summary.locked} Locked
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-4 pt-4">
                <p className="text-xs leading-relaxed text-muted-foreground">
                  Current launch scope keeps Public Website and Super Admin core operations active while future portals and secondary tools remain server-side locked until verified and unlocked.
                </p>

                <div className="grid grid-cols-2 gap-2.5 text-center">
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3">
                    <p className="font-display text-xl font-bold text-emerald-800">
                      {featuresOverview.summary.active}
                    </p>
                    <p className="text-[11px] font-medium text-emerald-700">
                      Active Modules
                    </p>
                  </div>
                  <div className="rounded-xl border border-border bg-section p-3">
                    <p className="font-display text-xl font-bold text-primary">
                      {featuresOverview.summary.locked}
                    </p>
                    <p className="text-[11px] font-medium text-muted-foreground">
                      Locked Modules
                    </p>
                  </div>
                </div>

                <Button asChild variant="outline" size="sm" className="w-full gap-1.5">
                  <Link href="/admin/settings/features">
                    <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Manage Feature Locks</span>
                  </Link>
                </Button>
              </CardContent>
            </Card>

            {/* Recent Admin Activity Feed */}
            <Card className="border-border bg-surface shadow-subtle">
              <CardHeader className="flex flex-row items-center justify-between gap-2 border-b border-border py-4">
                <CardTitle className="flex items-center gap-2 font-display text-base font-bold text-primary">
                  <History className="h-4 w-4 text-accent" aria-hidden="true" />
                  <span>Recent Admin Activity</span>
                </CardTitle>
                {auditLogsUnlocked ? (
                  <Link
                    href="/admin/audit-logs"
                    className="text-xs font-semibold text-accent hover:underline"
                  >
                    Audit Logs
                  </Link>
                ) : null}
              </CardHeader>
              <CardContent className="p-0">
                {!overview || overview.recentAuditLogs.length === 0 ? (
                  <div className="px-5 py-8 text-center text-xs text-muted-foreground">
                    No recent activity recorded yet.
                  </div>
                ) : (
                  <ul className="divide-y divide-border">
                    {overview.recentAuditLogs.map((log) => (
                      <li key={log.id} className="px-4 py-3 text-xs">
                        <div className="flex items-center justify-between gap-2">
                          <code className="truncate rounded bg-accent-subtle px-1.5 py-0.5 font-mono text-[11px] font-semibold text-accent">
                            {log.action}
                          </code>
                          <span className="shrink-0 text-[11px] text-muted-foreground">
                            {formatShortDate(log.createdAt)}
                          </span>
                        </div>
                        <p className="mt-1 text-muted-foreground">
                          <strong className="font-semibold text-primary">
                            {log.actor?.fullName ?? "System"}
                          </strong>{" "}
                          · {log.entityType}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </AdminShell>
  );
}
