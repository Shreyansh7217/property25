"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRightLeft,
  CheckCircle2,
  Code2,
  FileCheck2,
  Globe,
  History,
  Loader2,
  MapPin,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
} from "lucide-react";
import { AdminMetricCard } from "@/components/admin/admin-enterprise-primitives";
import { AdminShell } from "@/components/admin/admin-shell";
import { CmsStatusPill, type CmsSaveStatus } from "@/components/admin/cms-save-bar";
import {
  AdminCmsSubnav,
  LockedPlatformOpsCapabilitiesCard,
  PlatformStatusBadge,
  PublishingConfirmationDialog,
  SearchResultSnippetPreview,
} from "@/components/admin/platform-ops-primitives";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  DEFAULT_SEO_GLOBAL_CONFIG,
  type SeoGlobalConfigInput,
} from "@/validations/seo";

function Label({
  htmlFor,
  children,
}: {
  htmlFor?: string;
  children: React.ReactNode;
}) {
  return (
    <label htmlFor={htmlFor} className="block text-xs font-semibold text-foreground">
      {children}
    </label>
  );
}

export type AdminSeoTab =
  | "OVERVIEW"
  | "GLOBAL_CMS"
  | "TEMPLATES"
  | "LOCATIONS"
  | "REDIRECTS"
  | "STRUCTURED_DATA";

interface SeoAuditData {
  generatedAt: string;
  gscStatus: {
    connected: boolean;
    siteUrl: string | null;
    guidance: string;
  };
  summary: {
    publishedCmsPagesCount: number;
    cmsPagesMissingSeoDescription: number;
    cmsPagesMissingCanonical: number;
    activePropertiesCount: number;
    demoPropertiesCount: number;
    propertyImagesMissingAltCount: number;
    publishedArticlesCount: number;
    articlesMissingSeoDescription: number;
    activeRedirectsCount: number;
    brokenOrCyclicRedirectsCount: number;
    duplicateTitlesCount: number;
    locationSeoPublishedCount: number;
  };
  structuredDataValidation: Array<{
    scope: string;
    valid: boolean;
    schemaTypes: string[];
    errors: string[];
  }>;
  issues: Array<{
    severity: "WARNING" | "INFO";
    category: string;
    entity: string;
    message: string;
  }>;
}

interface LocationSeoItem {
  id: string;
  targetType: "CITY" | "SEARCH_REGION" | "LOCALITY" | "CATEGORY";
  targetSlug: string;
  targetLabel: string;
  seoTitle: string | null;
  metaDescription: string | null;
  h1Heading: string | null;
  introContent: string | null;
  featuredImageUrl: string | null;
  featuredImageAlt: string | null;
  isIndexable: boolean;
  status: string;
  version: number;
  publishedVersion: number;
}

interface RedirectItem {
  id: string;
  sourcePath: string;
  destinationPath: string;
  statusCode: number;
  isActive: boolean;
  reason: string | null;
  updatedAt: string;
}

interface RevisionItem {
  id: string;
  scopeType: string;
  scopeKey: string;
  version: number;
  event: string;
  changeNote: string | null;
  createdAt: string;
}

export function AdminSeoWorkspace({
  initialTab = "OVERVIEW",
}: {
  initialTab?: AdminSeoTab;
}) {
  const [activeTab, setActiveTab] = React.useState<AdminSeoTab>(initialTab);
  const [loading, setLoading] = React.useState(true);
  const [busy, setBusy] = React.useState(false);
  const [confirmPublishOpen, setConfirmPublishOpen] = React.useState(false);
  const [saveStatus, setSaveStatus] = React.useState<CmsSaveStatus>("idle");
  const [notice, setNotice] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  const [audit, setAudit] = React.useState<SeoAuditData | null>(null);
  const [config, setConfig] = React.useState<SeoGlobalConfigInput>(
    DEFAULT_SEO_GLOBAL_CONFIG
  );
  const [version, setVersion] = React.useState(1);
  const [publishedVersion, setPublishedVersion] = React.useState(1);
  const [locations, setLocations] = React.useState<LocationSeoItem[]>([]);
  const [redirects, setRedirects] = React.useState<RedirectItem[]>([]);
  const [revisions, setRevisions] = React.useState<RevisionItem[]>([]);
  const [allowedVariables, setAllowedVariables] = React.useState<string[]>([
    "pageTitle",
    "siteName",
    "propertyType",
    "categoryName",
    "purpose",
    "bhkLabel",
    "locality",
    "city",
    "state",
    "location",
    "price",
  ]);

  // Location SEO editor state
  const [locTargetType, setLocTargetType] = React.useState<
    "CITY" | "SEARCH_REGION" | "LOCALITY" | "CATEGORY"
  >("CITY");
  const [locSlug, setLocSlug] = React.useState("gurugram");
  const [locLabel, setLocLabel] = React.useState("Gurugram");
  const [locTitle, setLocTitle] = React.useState(
    "Properties for Sale & Rent in Gurugram | property25"
  );
  const [locDescription, setLocDescription] = React.useState(
    "Explore RERA-registered apartments, builder floors, villas, and commercial offices in Gurugram on property25."
  );
  const [locH1, setLocH1] = React.useState("Verified Properties in Gurugram");
  const [locIntro, setLocIntro] = React.useState(
    "Gurugram is one of India's premier residential and corporate real estate markets."
  );
  const [locIndexable, setLocIndexable] = React.useState(true);

  // Redirect form state
  const [redirectSource, setRedirectSource] = React.useState("");
  const [redirectDest, setRedirectDest] = React.useState("");
  const [redirectCode, setRedirectCode] = React.useState<301 | 302 | 307 | 308>(308);
  const [redirectReason, setRedirectReason] = React.useState("");

  const fetchOverview = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/seo/overview", { cache: "no-store" });
      const body = await res.json();
      if (!res.ok) {
        setError(body.message ?? "Unable to load SEO workspace.");
        return;
      }
      if (body.data?.audit) {
        setAudit(body.data.audit);
      }
      if (body.data?.workspace) {
        const ws = body.data.workspace;
        setConfig(ws.globalDraft ?? ws.globalConfig ?? DEFAULT_SEO_GLOBAL_CONFIG);
        setVersion(ws.version ?? 1);
        setPublishedVersion(ws.publishedVersion ?? 1);
        setLocations(ws.locations ?? []);
        setRedirects(ws.redirects ?? []);
        setRevisions(ws.revisions ?? []);
        if (Array.isArray(ws.allowedVariables)) {
          setAllowedVariables(ws.allowedVariables);
        }
      }
    } catch {
      setError("Network error while loading SEO workspace.");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void fetchOverview();
  }, [fetchOverview]);

  async function handleSaveGlobalDraft() {
    setBusy(true);
    setSaveStatus("saving");
    setNotice(null);
    setError(null);
    try {
      const res = await fetch("/api/admin/seo/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          config,
          changeNote: "Saved SEO configuration draft via Admin Studio",
        }),
      });
      const body = await res.json();
      if (!res.ok) {
        setError(body.message ?? "Failed to save SEO draft.");
        setSaveStatus("failed");
        return;
      }
      setNotice(`Saved SEO draft (v${body.data?.version ?? version + 1}).`);
      await fetchOverview();
      setSaveStatus("saved");
    } catch {
      setError("Could not save SEO draft.");
      setSaveStatus("failed");
    } finally {
      setBusy(false);
    }
  }

  async function handlePublishGlobalConfig() {
    setBusy(true);
    setSaveStatus("publishing");
    setNotice(null);
    setError(null);
    try {
      const res = await fetch("/api/admin/seo/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "PUBLISH",
          config,
          changeNote: "Published live SEO configuration & revalidated public caches",
        }),
      });
      const body = await res.json();
      if (!res.ok) {
        setError(body.message ?? "Failed to publish SEO configuration.");
        setSaveStatus("failed");
        return;
      }
      setNotice(
        `Published live SEO configuration (v${body.data?.publishedVersion ?? publishedVersion + 1}) and invalidated public caches.`
      );
      await fetchOverview();
      setSaveStatus("published");
    } catch {
      setError("Could not publish SEO configuration.");
      setSaveStatus("failed");
    } finally {
      setBusy(false);
    }
  }

  async function handleRestoreRevision(revisionId: string) {
    setBusy(true);
    setNotice(null);
    setError(null);
    try {
      const res = await fetch("/api/admin/seo/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "RESTORE",
          revisionId,
        }),
      });
      const body = await res.json();
      if (!res.ok) {
        setError(body.message ?? "Failed to restore revision.");
        return;
      }
      setNotice("Restored SEO configuration from historical revision.");
      await fetchOverview();
    } catch {
      setError("Could not restore SEO revision.");
    } finally {
      setBusy(false);
    }
  }

  async function handleSaveLocationSeo(publish: boolean) {
    setBusy(true);
    setNotice(null);
    setError(null);
    try {
      const res = await fetch("/api/admin/seo/locations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          publish,
          entry: {
            targetType: locTargetType,
            targetSlug: locSlug.trim().toLowerCase(),
            targetLabel: locLabel.trim(),
            seoTitle: locTitle.trim() || null,
            metaDescription: locDescription.trim() || null,
            h1Heading: locH1.trim() || null,
            introContent: locIntro.trim() || null,
            isIndexable: locIndexable,
          },
        }),
      });
      const body = await res.json();
      if (!res.ok) {
        setError(body.message ?? "Failed to save location SEO override.");
        return;
      }
      setNotice(
        `${publish ? "Published" : "Saved draft for"} ${locTargetType} "${locLabel}" (${locSlug}).`
      );
      await fetchOverview();
    } catch {
      setError("Could not save location SEO metadata.");
    } finally {
      setBusy(false);
    }
  }

  async function handleAddRedirect(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setNotice(null);
    setError(null);
    try {
      const res = await fetch("/api/admin/seo/redirects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sourcePath: redirectSource.trim(),
          destinationPath: redirectDest.trim(),
          statusCode: redirectCode,
          isActive: true,
          reason: redirectReason.trim() || null,
        }),
      });
      const body = await res.json();
      if (!res.ok) {
        setError(body.message ?? "Redirect validation failed.");
        return;
      }
      setNotice(`Saved safe redirect ${redirectSource} -> ${redirectDest}.`);
      setRedirectSource("");
      setRedirectDest("");
      setRedirectReason("");
      await fetchOverview();
    } catch {
      setError("Could not save redirect rule.");
    } finally {
      setBusy(false);
    }
  }

  async function handleDeleteRedirect(id: string) {
    setBusy(true);
    setNotice(null);
    setError(null);
    try {
      const res = await fetch(`/api/admin/seo/redirects?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        setError("Failed to delete redirect.");
        return;
      }
      setNotice("Deleted redirect rule.");
      await fetchOverview();
    } catch {
      setError("Could not delete redirect.");
    } finally {
      setBusy(false);
    }
  }

  const samplePropertyPreviewTitle = config.propertyTitleTemplate
    .replace("{{bhkLabel}}", "3 BHK ")
    .replace("{{propertyType}}", "Apartment")
    .replace("{{purpose}}", "Sale")
    .replace("{{locality}}", "Golf Course Road")
    .replace("{{city}}", "Gurugram")
    .replace("{{price}}", "₹4.25 Cr");

  const samplePropertyPreviewDesc = config.propertyDescriptionTemplate
    .replace("{{bhkLabel}}", "3 BHK ")
    .replace("{{propertyType}}", "Apartment")
    .replace("{{purpose}}", "Sale")
    .replace("{{locality}}", "Golf Course Road")
    .replace("{{city}}", "Gurugram")
    .replace("{{price}}", "₹4.25 Cr");

  return (
    <AdminShell
      title="Technical SEO & Discovery Governance"
      description="Manage dynamic metadata templates, canonical indexability rules, XML sitemaps, JSON-LD structured data, location SEO overrides, and safe redirects."
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <CmsStatusPill
            status={saveStatus}
            draftVersion={version}
            publishedVersion={publishedVersion}
          />
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void fetchOverview()}
            disabled={loading || busy}
          >
            <RefreshCw className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
            <span>Re-Run SEO Audit</span>
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link href="/sitemap.xml" target="_blank">
              View Live Sitemap
            </Link>
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link href="/robots.txt" target="_blank">
              View robots.txt
            </Link>
          </Button>
        </div>
      }
    >
      <div className="space-y-6">
        <AdminCmsSubnav active="seo" />

        {/* Navigation Tabs */}
        <div
          role="tablist"
          aria-label="SEO governance sections"
          className="flex flex-wrap gap-1.5 rounded-xl border border-p25-neutral-200 bg-surface p-1.5 shadow-subtle"
        >
          {(
            [
              { id: "OVERVIEW", label: "SEO Overview & Audit", icon: Search },
              { id: "GLOBAL_CMS", label: "Global SEO & Indexing CMS", icon: Globe },
              { id: "TEMPLATES", label: "Property & Category Templates", icon: Sparkles },
              { id: "LOCATIONS", label: "City & Category SEO Overrides", icon: MapPin },
              { id: "REDIRECTS", label: "Redirects & URL Rules", icon: ArrowRightLeft },
              { id: "STRUCTURED_DATA", label: "Structured Data & Revision Log", icon: Code2 },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const isSelected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                  isSelected
                    ? "bg-burgundy-700 text-white shadow-subtle"
                    : "text-slate-blue-700 hover:bg-ivory-100 hover:text-p25-neutral-900"
                }`}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {notice ? (
          <div className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-xs font-medium text-emerald-900">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
            <span>{notice}</span>
          </div>
        ) : null}

        {error ? (
          <div className="flex items-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs font-medium text-rose-900">
            <AlertTriangle className="h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
            <span>{error}</span>
          </div>
        ) : null}

        {loading ? (
          <div className="flex items-center justify-center rounded-2xl border border-border bg-surface py-16">
            <Loader2 className="mr-2 h-5 w-5 animate-spin text-accent" aria-hidden="true" />
            <span className="text-sm text-muted-foreground">
              Auditing PostgreSQL SEO metadata, redirects, and structured data...
            </span>
          </div>
        ) : null}

        {!loading && activeTab === "OVERVIEW" && audit ? (
          <div className="space-y-6">
            {/* Honest Google Search Console Connection Status */}
            <Card className="border-border bg-surface">
              <CardContent className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="h-4 w-4 text-accent" aria-hidden="true" />
                    <span className="text-sm font-bold text-foreground">
                      External Search Console Telemetry Status
                    </span>
                    <Badge variant={audit.gscStatus.connected ? "success" : "secondary"}>
                      {audit.gscStatus.connected ? "GSC Connected" : "Internal Audit Mode"}
                    </Badge>
                  </div>
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    {audit.gscStatus.guidance}
                  </p>
                </div>
                <Badge variant="outline" className="shrink-0 font-mono text-[11px]">
                  Zero Fabricated Rankings Policy
                </Badge>
              </CardContent>
            </Card>

            {/* Real Database SEO Metrics */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <AdminMetricCard
                label="Published CMS Pages"
                value={audit.summary.publishedCmsPagesCount}
                supportingText={`${audit.summary.cmsPagesMissingSeoDescription} missing meta · ${audit.summary.duplicateTitlesCount} duplicate titles`}
                icon={<Globe className="h-4 w-4" aria-hidden="true" />}
                tone="brand"
              />
              <AdminMetricCard
                label="Eligible Active Properties"
                value={audit.summary.activePropertiesCount}
                supportingText={`${audit.summary.demoPropertiesCount} demo listings · ${audit.summary.propertyImagesMissingAltCount} fallback alt`}
                icon={<Search className="h-4 w-4" aria-hidden="true" />}
                tone="success"
              />
              <AdminMetricCard
                label="Location & Category SEO"
                value={audit.summary.locationSeoPublishedCount}
                supportingText="Published city & category discovery overrides"
                icon={<MapPin className="h-4 w-4" aria-hidden="true" />}
                tone="slate"
              />
              <AdminMetricCard
                label="Redirects / Editorial"
                value={`${audit.summary.activeRedirectsCount} / ${audit.summary.publishedArticlesCount}`}
                supportingText={`${audit.summary.brokenOrCyclicRedirectsCount} redirect cycles · ${audit.summary.articlesMissingSeoDescription} missing meta`}
                icon={<ArrowRightLeft className="h-4 w-4" aria-hidden="true" />}
                tone="warning"
              />
            </div>

            {/* Technical SEO Crawl Protection & Sitemap Transparency */}
            <Card className="border-p25-neutral-200 bg-ivory-50/70">
              <CardContent className="grid grid-cols-1 gap-4 p-5 md:grid-cols-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="h-4 w-4 text-burgundy-700" aria-hidden="true" />
                    <span className="text-xs font-bold uppercase tracking-wider text-p25-neutral-900">
                      Protected Admin &amp; Private Paths
                    </span>
                  </div>
                  <p className="text-xs leading-relaxed text-slate-blue-700">
                    <code>/robots.txt</code> disallows crawling of <code>/admin/</code>,{" "}
                    <code>/dashboard/</code>, <code>/api/</code>, <code>/login</code>,{" "}
                    <code>/register</code>, and <code>/dev-mail</code>.
                  </p>
                </div>
                <div className="space-y-1">
                  <span className="text-xs font-bold uppercase tracking-wider text-p25-neutral-900">
                    Dynamic Sitemap Scope
                  </span>
                  <p className="text-xs leading-relaxed text-slate-blue-700">
                    <code>/sitemap.xml</code> indexes active public properties, published CMS
                    pages, editorial guides, projects, and canonical city pages only.
                  </p>
                </div>
                <div className="flex flex-wrap items-center justify-start gap-2 md:justify-end">
                  <PlatformStatusBadge
                    status={config.allowSearchIndexing ? "PUBLISHED" : "UNPUBLISHED"}
                  />
                  <PlatformStatusBadge
                    status={config.excludeDemoPropertiesFromSitemap ? "ACTIVE" : "DRAFT"}
                  />
                </div>
              </CardContent>
            </Card>

            {/* Structured Data Validation Matrix */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">
                  Live JSON-LD Structured Data Validation
                </CardTitle>
                <CardDescription className="text-xs">
                  Verifies schema.org syntax, required properties, and strict anti-fabrication rules across public page types.
                </CardDescription>
              </CardHeader>
              <CardContent className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {audit.structuredDataValidation.map((item) => (
                  <div
                    key={item.scope}
                    className="flex items-start justify-between gap-3 rounded-xl border border-border bg-surface-muted/30 p-3.5"
                  >
                    <div className="space-y-1">
                      <p className="text-xs font-semibold text-foreground">{item.scope}</p>
                      <div className="flex flex-wrap gap-1">
                        {item.schemaTypes.map((t) => (
                          <Badge key={t} variant="outline" className="font-mono text-[10px]">
                            {t}
                          </Badge>
                        ))}
                      </div>
                      {item.errors.length > 0 ? (
                        <p className="text-xs text-rose-600">{item.errors.join("; ")}</p>
                      ) : null}
                    </div>
                    <Badge variant={item.valid ? "success" : "destructive"}>
                      {item.valid ? "Valid Schema" : "Invalid"}
                    </Badge>
                  </div>
                ))}
              </CardContent>
            </Card>

            {/* Audit Findings List */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">
                  Technical SEO Audit Findings ({audit.issues.length})
                </CardTitle>
                <CardDescription className="text-xs">
                  Real database checks across CMS pages, property media, editorial articles, and redirect rules.
                </CardDescription>
              </CardHeader>
              <CardContent>
                {audit.issues.length === 0 ? (
                  <div className="flex items-center gap-2 rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-4 text-xs text-emerald-800">
                    <FileCheck2 className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                    <span>
                      All audited CMS pages, editorial articles, redirects, and structured data schemas passed validation with 0 warnings.
                    </span>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {audit.issues.map((issue, idx) => (
                      <div
                        key={`${issue.entity}-${idx}`}
                        className="flex flex-col justify-between gap-2 rounded-lg border border-border p-3 text-xs sm:flex-row sm:items-center"
                      >
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-2">
                            <Badge variant="warning">{issue.category}</Badge>
                            <span className="font-mono font-semibold text-foreground">
                              {issue.entity}
                            </span>
                          </div>
                          <p className="text-muted-foreground">{issue.message}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            <LockedPlatformOpsCapabilitiesCard domain="seo-marketing" />
          </div>
        ) : null}

        {!loading && activeTab === "GLOBAL_CMS" ? (
          <Card>
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <CardTitle className="text-base">
                    Global SEO Configuration & Indexing Policy
                  </CardTitle>
                  <CardDescription className="text-xs">
                    Draft v{version} · Published v{publishedVersion} — Controls canonical domain, brand identity, robots indexing, and demo separation.
                  </CardDescription>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => void handleSaveGlobalDraft()}
                    disabled={busy}
                  >
                    <Save className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
                    <span>Save Draft</span>
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    className="bg-burgundy-700 text-white hover:bg-burgundy-800"
                    onClick={() => setConfirmPublishOpen(true)}
                    disabled={busy}
                  >
                    <Send className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
                    <span>Publish Live</span>
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="seo-site-name">Approved Brand Name</Label>
                  <Input
                    id="seo-site-name"
                    value={config.siteName}
                    onChange={(e) =>
                      setConfig((prev) => ({ ...prev, siteName: e.target.value }))
                    }
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="seo-canonical-domain">Canonical Domain</Label>
                  <Input
                    id="seo-canonical-domain"
                    value={config.canonicalDomain}
                    onChange={(e) =>
                      setConfig((prev) => ({ ...prev, canonicalDomain: e.target.value }))
                    }
                  />
                </div>
                <div className="space-y-1.5 md:col-span-2">
                  <Label htmlFor="seo-default-title">Default Title Template</Label>
                  <Input
                    id="seo-default-title"
                    value={config.defaultTitleTemplate}
                    onChange={(e) =>
                      setConfig((prev) => ({
                        ...prev,
                        defaultTitleTemplate: e.target.value,
                      }))
                    }
                  />
                </div>
                <div className="space-y-1.5 md:col-span-2">
                  <Label htmlFor="seo-default-desc">Default Meta Description</Label>
                  <Input
                    id="seo-default-desc"
                    value={config.defaultMetaDescription}
                    onChange={(e) =>
                      setConfig((prev) => ({
                        ...prev,
                        defaultMetaDescription: e.target.value,
                      }))
                    }
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="seo-og-image">Default Social / Open Graph Image</Label>
                  <Input
                    id="seo-og-image"
                    value={config.defaultOgImageUrl}
                    onChange={(e) =>
                      setConfig((prev) => ({
                        ...prev,
                        defaultOgImageUrl: e.target.value,
                      }))
                    }
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="seo-min-inv">
                    Min Active Listings for Location Indexability
                  </Label>
                  <Input
                    id="seo-min-inv"
                    type="number"
                    min={0}
                    max={50}
                    value={config.minInventoryForLocationIndex}
                    onChange={(e) =>
                      setConfig((prev) => ({
                        ...prev,
                        minInventoryForLocationIndex: Number(e.target.value) || 0,
                      }))
                    }
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 rounded-xl border border-border bg-surface-muted/30 p-4 sm:grid-cols-3">
                <label className="flex items-start gap-2.5 text-xs">
                  <input
                    type="checkbox"
                    checked={config.allowSearchIndexing}
                    onChange={(e) =>
                      setConfig((prev) => ({
                        ...prev,
                        allowSearchIndexing: e.target.checked,
                      }))
                    }
                    className="mt-0.5 rounded border-border"
                  />
                  <span>
                    <strong className="block font-semibold text-foreground">
                      Allow Public Search Engine Indexing
                    </strong>
                    Enables index,follow on eligible public marketplace pages.
                  </span>
                </label>

                <label className="flex items-start gap-2.5 text-xs">
                  <input
                    type="checkbox"
                    checked={config.noindexStagingAndDemo}
                    onChange={(e) =>
                      setConfig((prev) => ({
                        ...prev,
                        noindexStagingAndDemo: e.target.checked,
                      }))
                    }
                    className="mt-0.5 rounded border-border"
                  />
                  <span>
                    <strong className="block font-semibold text-foreground">
                      Enforce Staging Noindex Protection
                    </strong>
                    Automatically emits noindex when NEXT_PUBLIC_APP_ENV=staging.
                  </span>
                </label>

                <label className="flex items-start gap-2.5 text-xs">
                  <input
                    type="checkbox"
                    checked={config.excludeDemoPropertiesFromSitemap}
                    onChange={(e) =>
                      setConfig((prev) => ({
                        ...prev,
                        excludeDemoPropertiesFromSitemap: e.target.checked,
                      }))
                    }
                    className="mt-0.5 rounded border-border"
                  />
                  <span>
                    <strong className="block font-semibold text-foreground">
                      Exclude Demo Inventory from Sitemap
                    </strong>
                    Omits @avenueindia.local demo listings from production XML sitemaps.
                  </span>
                </label>
              </div>

              <SearchResultSnippetPreview
                headingLabel="Default Homepage Search Snippet Preview"
                title={config.defaultTitleTemplate.replace("{{siteName}}", config.siteName)}
                description={config.defaultMetaDescription}
                canonicalUrl={config.canonicalDomain}
                isIndexable={config.allowSearchIndexing}
              />
            </CardContent>
          </Card>
        ) : null}

        {!loading && activeTab === "TEMPLATES" ? (
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <CardTitle className="text-base">
                      Dynamic Property, Category, City & Locality SEO Templates
                    </CardTitle>
                    <CardDescription className="text-xs">
                      Controlled variable interpolation — operational values (price, BHK, locality, city) are resolved strictly from PostgreSQL.
                    </CardDescription>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => void handleSaveGlobalDraft()}
                      disabled={busy}
                    >
                      Save Draft
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      className="bg-burgundy-700 text-white hover:bg-burgundy-800"
                      onClick={() => setConfirmPublishOpen(true)}
                      disabled={busy}
                    >
                      Publish Live
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex flex-wrap items-center gap-1.5 rounded-lg border border-border bg-surface-muted/40 p-3">
                  <span className="text-xs font-semibold text-foreground">
                    Allowed Template Variables:
                  </span>
                  {allowedVariables.map((v) => (
                    <Badge key={v} variant="outline" className="font-mono text-[11px]">
                      {`{{${v}}}`}
                    </Badge>
                  ))}
                </div>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="tpl-prop-title">Property Detail Title Template</Label>
                    <Input
                      id="tpl-prop-title"
                      value={config.propertyTitleTemplate}
                      onChange={(e) =>
                        setConfig((prev) => ({
                          ...prev,
                          propertyTitleTemplate: e.target.value,
                        }))
                      }
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="tpl-prop-desc">Property Detail Description Template</Label>
                    <Input
                      id="tpl-prop-desc"
                      value={config.propertyDescriptionTemplate}
                      onChange={(e) =>
                        setConfig((prev) => ({
                          ...prev,
                          propertyDescriptionTemplate: e.target.value,
                        }))
                      }
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="tpl-cat-title">Category Discovery Title Template</Label>
                    <Input
                      id="tpl-cat-title"
                      value={config.categoryTitleTemplate}
                      onChange={(e) =>
                        setConfig((prev) => ({
                          ...prev,
                          categoryTitleTemplate: e.target.value,
                        }))
                      }
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="tpl-cat-desc">Category Discovery Description Template</Label>
                    <Input
                      id="tpl-cat-desc"
                      value={config.categoryDescriptionTemplate}
                      onChange={(e) =>
                        setConfig((prev) => ({
                          ...prev,
                          categoryDescriptionTemplate: e.target.value,
                        }))
                      }
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="tpl-city-title">City Landing Title Template</Label>
                    <Input
                      id="tpl-city-title"
                      value={config.cityTitleTemplate}
                      onChange={(e) =>
                        setConfig((prev) => ({
                          ...prev,
                          cityTitleTemplate: e.target.value,
                        }))
                      }
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="tpl-city-desc">City Landing Description Template</Label>
                    <Input
                      id="tpl-city-desc"
                      value={config.cityDescriptionTemplate}
                      onChange={(e) =>
                        setConfig((prev) => ({
                          ...prev,
                          cityDescriptionTemplate: e.target.value,
                        }))
                      }
                    />
                  </div>
                </div>

                {/* Live SERP Preview */}
                <SearchResultSnippetPreview
                  headingLabel="Live Search Engine Snippet Preview (Sample 3 BHK Gurugram Listing)"
                  title={samplePropertyPreviewTitle}
                  description={samplePropertyPreviewDesc}
                  canonicalUrl={`${config.canonicalDomain}/property/3-bhk-corner-residence-golf-course-road-gurugram`}
                  isIndexable={config.allowSearchIndexing}
                />
              </CardContent>
            </Card>

            <LockedPlatformOpsCapabilitiesCard domain="seo-marketing" />
          </div>
        ) : null}

        {!loading && activeTab === "LOCATIONS" ? (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <Card className="lg:col-span-5">
              <CardHeader>
                <CardTitle className="text-base">
                  Edit City, Locality or Category SEO
                </CardTitle>
                <CardDescription className="text-xs">
                  Controls custom H1 headings, editorial introductions, meta tags, and indexability for canonical discovery pages.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <Label htmlFor="loc-type">Target Scope</Label>
                    <select
                      id="loc-type"
                      value={locTargetType}
                      onChange={(e) =>
                        setLocTargetType(
                          e.target.value as "CITY" | "SEARCH_REGION" | "LOCALITY" | "CATEGORY"
                        )
                      }
                      className="h-9 w-full rounded-md border border-border bg-surface px-3 text-xs"
                    >
                      <option value="CITY">CITY</option>
                      <option value="CATEGORY">CATEGORY</option>
                      <option value="SEARCH_REGION">SEARCH_REGION</option>
                      <option value="LOCALITY">LOCALITY</option>
                    </select>
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="loc-slug">Canonical Slug</Label>
                    <Input
                      id="loc-slug"
                      value={locSlug}
                      onChange={(e) => setLocSlug(e.target.value)}
                      placeholder="gurugram"
                    />
                  </div>
                </div>
                <div className="space-y-1">
                  <Label htmlFor="loc-label">Display Name</Label>
                  <Input
                    id="loc-label"
                    value={locLabel}
                    onChange={(e) => setLocLabel(e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="loc-h1">Page H1 Heading</Label>
                  <Input
                    id="loc-h1"
                    value={locH1}
                    onChange={(e) => setLocH1(e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="loc-seo-title">SEO Title Override</Label>
                  <Input
                    id="loc-seo-title"
                    value={locTitle}
                    onChange={(e) => setLocTitle(e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="loc-seo-desc">Meta Description Override</Label>
                  <Input
                    id="loc-seo-desc"
                    value={locDescription}
                    onChange={(e) => setLocDescription(e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="loc-intro">Editorial Intro Paragraph</Label>
                  <Input
                    id="loc-intro"
                    value={locIntro}
                    onChange={(e) => setLocIntro(e.target.value)}
                  />
                </div>
                <label className="flex items-center gap-2 text-xs">
                  <input
                    type="checkbox"
                    checked={locIndexable}
                    onChange={(e) => setLocIndexable(e.target.checked)}
                  />
                  <span>Allow search engines to index this discovery page</span>
                </label>
                <SearchResultSnippetPreview
                  headingLabel="Location Override Snippet Preview"
                  title={locTitle || `${locLabel} Properties | ${config.siteName}`}
                  description={locDescription}
                  canonicalUrl={`${config.canonicalDomain}/${locTargetType === "CATEGORY" ? "categories" : "cities"}/${locSlug || "city"}`}
                  isIndexable={locIndexable}
                />

                <div className="flex items-center gap-2 pt-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => void handleSaveLocationSeo(false)}
                    disabled={busy}
                  >
                    Save Draft
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    className="bg-burgundy-700 text-white hover:bg-burgundy-800"
                    onClick={() => void handleSaveLocationSeo(true)}
                    disabled={busy}
                  >
                    Publish Location SEO
                  </Button>
                </div>
              </CardContent>
            </Card>

            <Card className="lg:col-span-7">
              <CardHeader>
                <CardTitle className="text-base">
                  Published Location & Category SEO Entries ({locations.length})
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2.5">
                {locations.map((loc) => (
                  <div
                    key={loc.id}
                    className="flex flex-col justify-between gap-2 rounded-xl border border-border p-3.5 text-xs sm:flex-row sm:items-center"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="outline">{loc.targetType}</Badge>
                        <span className="font-semibold text-foreground">
                          {loc.targetLabel}
                        </span>
                        <span className="font-mono text-muted-foreground">
                          ({loc.targetSlug})
                        </span>
                        <Badge variant={loc.isIndexable ? "success" : "secondary"}>
                          {loc.isIndexable ? "Indexable" : "Noindex"}
                        </Badge>
                      </div>
                      <p className="font-medium text-foreground/90">{loc.seoTitle}</p>
                      <p className="line-clamp-2 text-muted-foreground">
                        {loc.metaDescription}
                      </p>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setLocTargetType(loc.targetType);
                        setLocSlug(loc.targetSlug);
                        setLocLabel(loc.targetLabel);
                        setLocTitle(loc.seoTitle ?? "");
                        setLocDescription(loc.metaDescription ?? "");
                        setLocH1(loc.h1Heading ?? "");
                        setLocIntro(loc.introContent ?? "");
                        setLocIndexable(loc.isIndexable);
                      }}
                    >
                      Edit
                    </Button>
                  </div>
                ))}
              </CardContent>
            </Card>

            <LockedPlatformOpsCapabilitiesCard domain="seo-marketing" />
          </div>
        ) : null}

        {!loading && activeTab === "REDIRECTS" ? (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <Card className="lg:col-span-5">
              <CardHeader>
                <CardTitle className="text-base">Create Safe Redirect Rule</CardTitle>
                <CardDescription className="text-xs">
                  Protected against self-loops, multi-hop cycles, open redirects, and /admin or /dashboard overrides.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleAddRedirect} className="space-y-3">
                  <div className="space-y-1">
                    <Label htmlFor="red-src">Source Path</Label>
                    <Input
                      id="red-src"
                      value={redirectSource}
                      onChange={(e) => setRedirectSource(e.target.value)}
                      placeholder="/old-gurugram-flats"
                      required
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="red-dst">Destination Path</Label>
                    <Input
                      id="red-dst"
                      value={redirectDest}
                      onChange={(e) => setRedirectDest(e.target.value)}
                      placeholder="/properties?purpose=buy&city=gurugram"
                      required
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <Label htmlFor="red-code">HTTP Status</Label>
                      <select
                        id="red-code"
                        value={redirectCode}
                        onChange={(e) =>
                          setRedirectCode(Number(e.target.value) as 301 | 302 | 307 | 308)
                        }
                        className="h-9 w-full rounded-md border border-border bg-surface px-3 text-xs"
                      >
                        <option value={308}>308 Permanent</option>
                        <option value={301}>301 Moved Permanently</option>
                        <option value={307}>307 Temporary</option>
                        <option value={302}>302 Found</option>
                      </select>
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor="red-reason">Reason</Label>
                      <Input
                        id="red-reason"
                        value={redirectReason}
                        onChange={(e) => setRedirectReason(e.target.value)}
                        placeholder="Legacy slug migration"
                      />
                    </div>
                  </div>
                  <Button type="submit" size="sm" disabled={busy}>
                    Save Redirect Rule
                  </Button>
                </form>
              </CardContent>
            </Card>

            <Card className="lg:col-span-7">
              <CardHeader>
                <CardTitle className="text-base">
                  Active Redirect Rules ({redirects.length})
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {redirects.length === 0 ? (
                  <p className="text-xs text-muted-foreground">
                    No custom redirect rules configured yet.
                  </p>
                ) : (
                  redirects.map((r) => (
                    <div
                      key={r.id}
                      className="flex items-center justify-between gap-2 rounded-lg border border-border p-3 text-xs"
                    >
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-2 font-mono">
                          <span className="font-semibold text-foreground">
                            {r.sourcePath}
                          </span>
                          <span className="text-muted-foreground">→</span>
                          <span className="text-accent">{r.destinationPath}</span>
                          <Badge variant="outline">{r.statusCode}</Badge>
                        </div>
                        {r.reason ? (
                          <p className="text-muted-foreground">{r.reason}</p>
                        ) : null}
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => void handleDeleteRedirect(r.id)}
                        disabled={busy}
                        aria-label={`Delete redirect ${r.sourcePath}`}
                      >
                        <Trash2 className="h-4 w-4 text-rose-600" aria-hidden="true" />
                      </Button>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>

            <LockedPlatformOpsCapabilitiesCard domain="seo-marketing" />
          </div>
        ) : null}

        {!loading && activeTab === "STRUCTURED_DATA" ? (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <History className="h-4 w-4 text-accent" aria-hidden="true" />
                <span>SEO Configuration Revision History ({revisions.length})</span>
              </CardTitle>
              <CardDescription className="text-xs">
                Immutable snapshots of Global and Location SEO changes with one-click rollback.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              {revisions.length === 0 ? (
                <p className="text-xs text-muted-foreground">
                  No SEO configuration revisions recorded yet. Save a draft or publish to create a snapshot.
                </p>
              ) : (
                revisions.map((rev) => (
                  <div
                    key={rev.id}
                    className="flex flex-col justify-between gap-2 rounded-lg border border-border p-3 text-xs sm:flex-row sm:items-center"
                  >
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2">
                        <Badge variant="outline">{rev.scopeType}</Badge>
                        <span className="font-mono font-semibold">{rev.scopeKey}</span>
                        <Badge variant="secondary">v{rev.version}</Badge>
                        <Badge
                          variant={rev.event === "PUBLISHED" ? "success" : "outline"}
                        >
                          {rev.event}
                        </Badge>
                      </div>
                      <p className="text-muted-foreground">
                        {rev.changeNote ?? "Configuration snapshot"} ·{" "}
                        {new Date(rev.createdAt).toLocaleString("en-IN")}
                      </p>
                    </div>
                    {rev.scopeType === "GLOBAL" ? (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => void handleRestoreRevision(rev.id)}
                        disabled={busy}
                      >
                        <RotateCcw className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
                        <span>Restore v{rev.version}</span>
                      </Button>
                    ) : null}
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        ) : null}
      </div>

      <PublishingConfirmationDialog
        open={confirmPublishOpen}
        onOpenChange={setConfirmPublishOpen}
        title="Publish Live SEO Configuration?"
        description="Publishing updates global meta templates, canonical indexing rules, and immediately revalidates public marketplace caches."
        scopeSummary={`Canonical domain: ${config.canonicalDomain} · Public indexing: ${config.allowSearchIndexing ? "Enabled" : "Disabled"} · Demo sitemap exclusion: ${config.excludeDemoPropertiesFromSitemap ? "Active" : "Off"}`}
        confirmLabel="Confirm & Publish SEO"
        busy={busy}
        onConfirm={async () => {
          setConfirmPublishOpen(false);
          await handlePublishGlobalConfig();
        }}
      />
    </AdminShell>
  );
}
