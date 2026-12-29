import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  ExternalLink,
  FileText,
  Globe,
  HelpCircle,
  History,
  Image as ImageIcon,
  LayoutTemplate,
  Lock,
  Palette,
  Search,
  Settings2,
  Sparkles,
  Upload,
} from "lucide-react";
import { AdminAccessNotice } from "@/components/admin/admin-access-notice";
import { AdminMetricCard } from "@/components/admin/admin-enterprise-primitives";
import { AdminEmptyState } from "@/components/admin/admin-primitives";
import { AdminShell } from "@/components/admin/admin-shell";
import {
  AdminCmsSubnav,
  LockedPlatformOpsCapabilitiesCard,
  PlatformStatusBadge,
} from "@/components/admin/platform-ops-primitives";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  AuthorizationError,
  assertPermission,
  getCurrentActor,
} from "@/lib/auth/session";
import { isDatabaseConfigured, prisma } from "@/lib/db/client";
import { listResolvedFeatures } from "@/modules/features/service";
import { formatCodeWords } from "@/lib/property/listing-words";

export const dynamic = "force-dynamic";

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

async function getWebsiteControlCenterData() {
  if (!isDatabaseConfigured()) return null;

  try {
    const [
      totalPages,
      publishedPages,
      draftPages,
      totalMediaAssets,
      publishedArticles,
      draftArticles,
      totalFaqs,
      activeRedirects,
      recentPages,
      recentCmsActivity,
    ] = await Promise.all([
      prisma.cmsPage.count(),
      prisma.cmsPage.count({ where: { status: "PUBLISHED" } }),
      prisma.cmsPage.count({ where: { status: "DRAFT" } }),
      prisma.cmsAsset.count({ where: { deletedAt: null } }),
      prisma.editorialArticle.count({ where: { status: "PUBLISHED" } }),
      prisma.editorialArticle.count({ where: { status: "DRAFT" } }),
      prisma.faqItem.count(),
      prisma.cmsRedirect.count({ where: { isActive: true } }),
      prisma.cmsPage.findMany({
        orderBy: [{ updatedAt: "desc" }],
        take: 8,
        select: {
          id: true,
          slug: true,
          title: true,
          status: true,
          draftVersion: true,
          publishedVersion: true,
          updatedAt: true,
        },
      }),
      prisma.auditLog.findMany({
        where: {
          entityType: {
            in: [
              "CmsPage",
              "CmsNavigationMenu",
              "CmsSiteSettings",
              "CmsAsset",
              "EditorialArticle",
              "SeoConfig",
              "FeatureFlag",
            ],
          },
        },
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
      counts: {
        totalPages,
        publishedPages,
        draftPages,
        totalMediaAssets,
        publishedArticles,
        draftArticles,
        totalFaqs,
        activeRedirects,
      },
      recentPages,
      recentCmsActivity,
    };
  } catch {
    return null;
  }
}

export default async function WebsiteControlCenterPage() {
  try {
    assertPermission(await getCurrentActor(), "admin:manage_cms_content");
  } catch (error) {
    if (error instanceof AuthorizationError) {
      return <AdminAccessNotice area="Website Management Control Center" />;
    }
    throw error;
  }

  const [data, featuresOverview] = await Promise.all([
    getWebsiteControlCenterData(),
    listResolvedFeatures(),
  ]);

  const activeKeys = new Set(
    featuresOverview.features
      .filter((f) => f.currentState === "ACTIVE")
      .map((f) => f.featureKey)
  );

  const blogUnlocked = activeKeys.has("admin_blog_guides_and_faqs");
  const seoUnlocked = activeKeys.has("admin_branding_and_seo");
  const counts = data?.counts ?? null;

  const controlModules = [
    {
      title: "Simple Content & Homepage Studio",
      description:
        "Edit Homepage hero text, featured category/city showcases, footer text, and section images with 1-click publish.",
      href: "/admin/cms",
      icon: FileText,
      status: "ACTIVE" as const,
      meta: counts ? `${counts.publishedPages} published pages` : "CMS Snapshot Engine",
    },
    {
      title: "Visual Page Builder & Revisions",
      description:
        "Build and reorder structured page sections, preview Desktop/Tablet/Mobile viewports, inspect revisions, and manage URL redirects.",
      href: "/admin/website/pages",
      icon: LayoutTemplate,
      status: "ACTIVE" as const,
      meta: counts ? `${counts.totalPages} total pages` : "Typed Block Builder",
    },
    {
      title: "Centralized Media Library",
      description:
        "Upload photos, walkthrough videos, and PDFs, toggle Grid/List views, edit alt text, and reuse CDN assets across pages.",
      href: "/admin/media",
      icon: ImageIcon,
      status: "ACTIVE" as const,
      meta: counts ? `${counts.totalMediaAssets} media assets` : "Cloudinary / Local CDN",
    },
    {
      title: "Branding, Logos & Favicons",
      description:
        "Manage property25 horizontal/white logos, favicons, Apple Touch icons, and Open Graph share previews.",
      href: "/admin/website/branding",
      icon: Palette,
      status: "ACTIVE" as const,
      meta: "Light & Dark Lockup Preview",
    },
    {
      title: "Blog, Guides, Help & FAQs",
      description:
        "Author real estate blog posts, buying guides, help documentation, categories, tags, and platform FAQ items.",
      href: "/admin/content/blog",
      icon: BookOpen,
      status: blogUnlocked ? ("ACTIVE" as const) : ("LOCKED" as const),
      meta: counts
        ? `${counts.publishedArticles} published · ${counts.totalFaqs} FAQs`
        : "Editorial Studio",
    },
    {
      title: "Technical SEO & Redirects",
      description:
        "Configure global meta templates, city/locality SEO overrides, JSON-LD validation, sitemaps, and 308 redirects.",
      href: "/admin/seo",
      icon: Search,
      status: seoUnlocked ? ("ACTIVE" as const) : ("LOCKED" as const),
      meta: counts ? `${counts.activeRedirects} active redirects` : "SEO Audit Suite",
    },
    {
      title: "₹25 Promotional Popup & Campaign",
      description:
        "Configure the once-per-visitor ₹25 registration popup headline, offer price, CTA text, and active schedule window.",
      href: "/admin/leads/early-access",
      icon: Sparkles,
      status: "ACTIVE" as const,
      meta: "Single-Offer Launch Popup",
    },
    {
      title: "Feature Management",
      description:
        "Control active launch modules, inspect readiness dependencies, and maintain strict locks on roadmap portals.",
      href: "/admin/settings/features",
      icon: Lock,
      status: "ACTIVE" as const,
      meta: `${featuresOverview.summary.active} active · ${featuresOverview.summary.locked} locked`,
    },
  ];

  return (
    <AdminShell
      title="Website Management"
      eyebrow="Website Control Center"
      description="Everything visitors see: pages, text, images, menus and branding."
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <Button asChild variant="outline" size="sm" className="gap-1.5">
            <Link href="/" target="_blank">
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Open Live Site</span>
            </Link>
          </Button>
          <Button asChild variant="outline" size="sm" className="gap-1.5">
            <Link href="/admin/media">
              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Upload Media</span>
            </Link>
          </Button>
          <Button asChild variant="accent" size="sm" className="gap-1.5">
            <Link href="/admin/website/pages">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Open Page Builder</span>
            </Link>
          </Button>
        </div>
      }
    >
      <div className="space-y-6">
        <AdminCmsSubnav active="control-center" />

        {/* Genuine Website CMS KPI Cards */}
        <section
          aria-label="Website publishing metrics"
          className="grid grid-cols-2 gap-3 sm:gap-3.5 lg:grid-cols-3 2xl:grid-cols-6"
        >
          <AdminMetricCard
            label="Published Pages"
            value={counts ? counts.publishedPages : "—"}
            supportingText={counts ? `${counts.draftPages} drafts · ${counts.totalPages} total` : "CMS Pages"}
            icon={<Globe className="h-4 w-4" aria-hidden="true" />}
            tone="success"
            href="/admin/website/pages"
          />
          <AdminMetricCard
            label="Media Assets"
            value={counts ? counts.totalMediaAssets : "—"}
            supportingText="Images, videos & brochures"
            icon={<ImageIcon className="h-4 w-4" aria-hidden="true" />}
            tone="brand"
            href="/admin/media"
          />
          <AdminMetricCard
            label="Editorial Articles"
            value={counts ? counts.publishedArticles : "—"}
            supportingText={counts ? `${counts.draftArticles} drafts in studio` : "Blog & Guides"}
            icon={<BookOpen className="h-4 w-4" aria-hidden="true" />}
            tone="slate"
            href={blogUnlocked ? "/admin/content/blog" : undefined}
          />
          <AdminMetricCard
            label="FAQ Entries"
            value={counts ? counts.totalFaqs : "—"}
            supportingText="Help & FAQ knowledge base"
            icon={<HelpCircle className="h-4 w-4" aria-hidden="true" />}
            tone="slate"
            href={blogUnlocked ? "/admin/content/blog" : undefined}
          />
          <AdminMetricCard
            label="Active Redirects"
            value={counts ? counts.activeRedirects : "—"}
            supportingText="Permanent 308/301 rules"
            icon={<Settings2 className="h-4 w-4" aria-hidden="true" />}
            tone="warning"
            href="/admin/seo"
          />
          <AdminMetricCard
            label="Active Modules"
            value={featuresOverview.summary.active}
            supportingText={`${featuresOverview.summary.locked} modules safely locked`}
            icon={<Lock className="h-4 w-4" aria-hidden="true" />}
            tone="brand"
            href="/admin/settings/features"
          />
        </section>

        {/* Website Management Modules Grid */}
        <section className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-base font-bold text-primary">
                Website Management Studios
              </h2>
              <p className="text-xs text-muted-foreground">
                All CMS editors read and write directly to the published snapshot database with version tracking.
              </p>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {controlModules.map((mod) => {
              const Icon = mod.icon;
              const isLocked = mod.status === "LOCKED";
              return (
                <Link
                  key={mod.href}
                  href={isLocked ? "/admin/settings/features" : mod.href}
                  className={`group flex flex-col justify-between rounded-xl border bg-surface p-5 shadow-subtle transition-all hover:-translate-y-0.5 hover:shadow-card ${
                    isLocked
                      ? "border-border/80 opacity-85 hover:border-slate-300"
                      : "border-border hover:border-accent/40"
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`flex h-9 w-9 items-center justify-center rounded-lg border ${
                          isLocked
                            ? "border-border bg-section text-slate-500"
                            : "border-accent/20 bg-accent-subtle text-accent"
                        }`}
                      >
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </span>
                      {isLocked ? (
                        <Badge variant="secondary" className="gap-1 text-[10px]">
                          <Lock className="h-2.5 w-2.5" aria-hidden="true" />
                          <span>Locked</span>
                        </Badge>
                      ) : (
                        <Badge variant="success" className="text-[10px]">
                          Active
                        </Badge>
                      )}
                    </div>
                    <h3 className="mt-3.5 font-display text-sm font-bold text-primary group-hover:text-accent">
                      {mod.title}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                      {mod.description}
                    </p>
                  </div>
                  <div className="mt-4 flex items-center justify-between border-t border-border/80 pt-3 text-xs">
                    <span className="truncate text-[11px] font-medium text-muted-foreground">
                      {mod.meta}
                    </span>
                    <span className="inline-flex shrink-0 items-center gap-1 font-semibold text-accent">
                      <span>{isLocked ? "Manage Lock" : "Open"}</span>
                      <ArrowRight className="h-3 w-3" aria-hidden="true" />
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>

        {/* Bottom 12-Column Live Pages & Recent CMS Activity */}
        <div className="grid gap-6 xl:grid-cols-12">
          <Card className="overflow-hidden border-border bg-surface shadow-subtle xl:col-span-8">
            <CardHeader className="flex flex-row items-center justify-between gap-3 border-b border-border py-4">
              <div>
                <CardTitle className="font-display text-base font-bold text-primary">
                  Recently Updated CMS Pages
                </CardTitle>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Draft and published snapshot status across property25 public pages.
                </p>
              </div>
              <Button asChild size="sm" variant="outline" className="h-8 text-xs">
                <Link href="/admin/website/pages">All Pages</Link>
              </Button>
            </CardHeader>
            <CardContent className="p-0">
              {!data || data.recentPages.length === 0 ? (
                <div className="p-5">
                  <AdminEmptyState
                    icon={<FileText className="h-5 w-5" aria-hidden="true" />}
                    title="No CMS pages found"
                    description="Open the Visual Page Builder to create or publish website pages."
                    primaryAction={{ label: "Open Page Builder", href: "/admin/website/pages" }}
                  />
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[600px] border-collapse text-left text-xs">
                    <thead className="border-b border-border bg-section/60 text-[11px] uppercase tracking-wider text-muted-foreground">
                      <tr>
                        <th className="px-4 py-2.5 font-semibold">Page</th>
                        <th className="px-4 py-2.5 font-semibold">URL Path</th>
                        <th className="px-4 py-2.5 font-semibold">Status</th>
                        <th className="px-4 py-2.5 font-semibold">Versions</th>
                        <th className="px-4 py-2.5 font-semibold">Last Updated</th>
                        <th className="px-4 py-2.5 text-right font-semibold">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {data.recentPages.map((pg) => {
                        const liveHref = pg.slug === "home" ? "/" : `/${pg.slug}`;
                        return (
                          <tr key={pg.id} className="hover:bg-section/50">
                            <td className="px-4 py-3 font-semibold text-primary">
                              {pg.title}
                            </td>
                            <td className="px-4 py-3 font-mono text-[11px] text-muted-foreground">
                              {liveHref}
                            </td>
                            <td className="px-4 py-3">
                              <PlatformStatusBadge status={pg.status} />
                            </td>
                            <td className="whitespace-nowrap px-4 py-3 font-mono text-[11px] text-muted-foreground">
                              Draft v{pg.draftVersion}
                              {pg.publishedVersion ? ` · Live v${pg.publishedVersion}` : ""}
                            </td>
                            <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">
                              {formatShortDate(pg.updatedAt)}
                            </td>
                            <td className="whitespace-nowrap px-4 py-3 text-right">
                              <div className="inline-flex items-center gap-1.5">
                                <Button
                                  asChild
                                  size="sm"
                                  variant="outline"
                                  className="h-7 px-2.5 text-[11px]"
                                >
                                  <Link href={`/admin/website/pages/${pg.id}`}>Edit</Link>
                                </Button>
                                {pg.status === "PUBLISHED" ? (
                                  <Button
                                    asChild
                                    size="sm"
                                    variant="ghost"
                                    className="h-7 px-2 text-[11px]"
                                  >
                                    <Link href={liveHref} target="_blank">
                                      View
                                    </Link>
                                  </Button>
                                ) : null}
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

          <Card className="border-border bg-surface shadow-subtle xl:col-span-4">
            <CardHeader className="border-b border-border py-4">
              <CardTitle className="flex items-center gap-2 font-display text-base font-bold text-primary">
                <History className="h-4 w-4 text-accent" aria-hidden="true" />
                <span>Recent CMS Activity</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {!data || data.recentCmsActivity.length === 0 ? (
                <div className="px-5 py-8 text-center text-xs text-muted-foreground">
                  No recent CMS publishing or branding changes recorded yet.
                </div>
              ) : (
                <ul className="divide-y divide-border">
                  {data.recentCmsActivity.map((log) => (
                    <li key={log.id} className="px-4 py-3 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <code className="truncate rounded bg-accent-subtle px-1.5 py-0.5 font-mono text-[11px] font-semibold text-accent">
                          {formatCodeWords(log.action)}
                        </code>
                        <span className="shrink-0 text-[11px] text-muted-foreground">
                          {formatShortDate(log.createdAt)}
                        </span>
                      </div>
                      <p className="mt-1 text-muted-foreground">
                        <strong className="font-semibold text-primary">
                          {log.actor?.fullName ?? "Super Admin"}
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

        <LockedPlatformOpsCapabilitiesCard domain="cms" />
      </div>
    </AdminShell>
  );
}
