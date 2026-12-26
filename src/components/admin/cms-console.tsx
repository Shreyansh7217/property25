"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowDown,
  ArrowUp,
  Check,
  ChevronDown,
  ChevronRight,
  ExternalLink,
  Eye,
  EyeOff,
  FilePlus2,
  FileText,
  Film,
  FolderTree,
  Image as ImageIcon,
  Layers,
  LayoutTemplate,
  Loader2,
  MapPin,
  Menu,
  Plus,
  Search,
  Send,
  Settings2,
  Trash2,
  Upload,
} from "lucide-react";
import { AdminShell } from "@/components/admin/admin-shell";
import { AdminCmsSubnav } from "@/components/admin/platform-ops-primitives";
import { CmsNavigationManager } from "@/components/admin/cms-navigation-manager";
import {
  HomepageCategoryCmsEditor,
  HomepageLocationCmsEditor,
} from "@/components/admin/cms-showcase-editors";
import { MediaLibraryWorkspace } from "@/components/admin/media-library-workspace";
import { MediaPickerTriggerButton } from "@/components/media/global-media-picker";
import { MarketplaceImage } from "@/components/shared/marketplace-media";
import { cmsPageInputSchema, type CmsPageInput, type CmsSectionInput } from "@/validations/cms";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

type CmsPageListItem = {
  id: string;
  slug: string;
  publishedSlug: string | null;
  title: string;
  status: "DRAFT" | "PUBLISHED" | "UNPUBLISHED" | "ARCHIVED";
  draftVersion: number;
  publishedVersion: number | null;
  updatedAt: string;
};

type SimpleTab = "pages" | "homepage-cards" | "navigation" | "media" | "site-info";

const PRIORITY_PAGE_ORDER: Record<string, { order: number; friendlyName: string; livePath: string }> = {
  home: { order: 1, friendlyName: "Homepage", livePath: "/" },
  about: { order: 2, friendlyName: "About Us", livePath: "/about" },
  "how-it-works": { order: 3, friendlyName: "How It Works", livePath: "/how-it-works" },
  "for-buyers": { order: 4, friendlyName: "For Buyers & Tenants", livePath: "/for-buyers" },
  "for-owners": { order: 5, friendlyName: "For Property Owners", livePath: "/for-owners" },
  "for-brokers": { order: 6, friendlyName: "For Brokers & Agencies", livePath: "/for-brokers" },
  "for-builders": { order: 7, friendlyName: "For Builders", livePath: "/for-builders" },
  careers: { order: 8, friendlyName: "Careers", livePath: "/careers" },
  "privacy-policy": { order: 9, friendlyName: "Privacy Policy", livePath: "/privacy-policy" },
  "terms-and-conditions": { order: 10, friendlyName: "Terms & Conditions", livePath: "/terms-and-conditions" },
  "cookie-policy": { order: 11, friendlyName: "Cookie Policy", livePath: "/cookie-policy" },
  disclaimer: { order: 12, friendlyName: "Disclaimer", livePath: "/disclaimer" },
  "listing-policy": { order: 13, friendlyName: "Listing Policy", livePath: "/listing-policy" },
  "grievance-redressal": { order: 14, friendlyName: "Support & Grievance", livePath: "/grievance-redressal" },
};

const INTERNAL_SYSTEM_SLUGS = new Set([
  "notifications",
  "owner-dashboard",
  "broker-dashboard",
  "crm-portals",
  "contact-advertiser",
  "dashboard-buyer",
  "dashboard-owner",
  "dashboard-broker",
  "dashboard-builder",
  "auth-login",
  "auth-register",
  "auth-forgot-password",
  "auth-reset-password",
  "auth-verify-email",
  "auth-onboarding",
  "properties-browse",
  "search-page",
  "property-details",
  "post-property-guide",
]);

const SECTION_LABELS: Record<string, string> = {
  HERO: "Hero Banner",
  SPLIT_HERO: "Hero Banner + Image",
  TEXT: "Text Block",
  TEXT_IMAGE: "Text + Image",
  IMAGE: "Image Banner",
  IMAGE_GALLERY: "Photo Gallery",
  VIDEO_SECTION: "Video Block",
  CTA: "Call-to-Action Button",
  CONTACT_SUPPORT_CTA: "Contact / CTA Box",
  FEATURE_GRID: "Feature Cards",
  PROCESS_STEPS: "Step-by-Step Guide",
  ROLE_ECOSYSTEM: "Role Cards",
  FAQ: "Questions & Answers (FAQ)",
  CALLOUT: "Highlight / Notice Box",
  LEGAL_DOCUMENT: "Policy / Legal Text",
  CATEGORY_SHOWCASE: "Homepage Categories",
  LOCATION_SHOWCASE: "Homepage Cities",
  DIVIDER_SPACER: "Divider Line",
};

const blankPage: CmsPageInput = {
  slug: "new-page",
  title: "Untitled page",
  summary: "",
  seoTitle: "",
  seoDescription: "",
  canonicalUrl: null,
  noIndex: false,
  sections: [],
};

function errorText(body: { message?: string; error?: string | { message?: string } }) {
  if (typeof body.error === "object" && body.error?.message) return body.error.message;
  return body.message ?? (typeof body.error === "string" ? body.error : "Something went wrong. Please try again.");
}

function slugifyTitle(title: string) {
  return title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

export function CmsConsole() {
  const [tab, setTab] = React.useState<SimpleTab>("pages");
  const [homeCardMode, setHomeCardMode] = React.useState<"categories" | "cities">("categories");

  const tabs: Array<{ id: SimpleTab; label: string; icon: React.ReactNode }> = [
    { id: "pages", label: "Edit Pages & Text", icon: <FileText className="h-4 w-4" /> },
    { id: "homepage-cards", label: "Homepage Cards", icon: <FolderTree className="h-4 w-4" /> },
    { id: "navigation", label: "Header & Footer Menus", icon: <Menu className="h-4 w-4" /> },
    { id: "media", label: "Images & Videos", icon: <ImageIcon className="h-4 w-4" /> },
    { id: "site-info", label: "Site Name & Footer", icon: <Settings2 className="h-4 w-4" /> },
  ];

  return (
    <AdminShell
      title="Edit Website Text, Images & Pages"
      eyebrow="Website CMS Studio"
      description="Pick any page below to edit its text sections, manage homepage cards and header/footer menus, swap media, and publish live."
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <Button asChild variant="outline" size="sm">
            <Link href="/admin/website">
              <Layers className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Control Center</span>
            </Link>
          </Button>
          <Button asChild variant="accent" size="sm">
            <Link href="/admin/website/pages">
              <LayoutTemplate className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Visual Page Builder</span>
            </Link>
          </Button>
        </div>
      }
    >
      <div className="mb-5">
        <AdminCmsSubnav active="homepage-cms" />
      </div>

      <nav
        className="mb-6 flex flex-wrap gap-1.5 rounded-xl border border-p25-neutral-200 bg-surface p-1.5 shadow-subtle"
        aria-label="Content Editor Tabs"
      >
        {tabs.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition ${
              tab === item.id
                ? "bg-burgundy-700 text-white shadow-subtle"
                : "text-slate-blue-700 hover:bg-ivory-100 hover:text-p25-neutral-900"
            }`}
          >
            {item.icon}
            {item.label}
          </button>
        ))}
      </nav>

      {tab === "pages" ? (
        <SimplePageEditor
          onOpenHomepageCards={(mode) => {
            setHomeCardMode(mode);
            setTab("homepage-cards");
          }}
        />
      ) : null}

      {tab === "homepage-cards" ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant={homeCardMode === "categories" ? "accent" : "outline"}
              size="sm"
              onClick={() => setHomeCardMode("categories")}
            >
              <FolderTree className="h-4 w-4" /> Homepage Categories
            </Button>
            <Button
              type="button"
              variant={homeCardMode === "cities" ? "accent" : "outline"}
              size="sm"
              onClick={() => setHomeCardMode("cities")}
            >
              <MapPin className="h-4 w-4" /> Homepage Cities
            </Button>
          </div>
          {homeCardMode === "categories" ? (
            <HomepageCategoryCmsEditor />
          ) : (
            <HomepageLocationCmsEditor />
          )}
        </div>
      ) : null}

      {tab === "navigation" ? <CmsNavigationManager /> : null}

      {tab === "media" ? <MediaLibraryWorkspace canPermanentDelete={true} /> : null}

      {tab === "site-info" ? <SimpleSiteInfoEditor /> : null}
    </AdminShell>
  );
}

function SimplePageEditor({
  onOpenHomepageCards,
}: {
  onOpenHomepageCards: (mode: "categories" | "cities") => void;
}) {
  const [pages, setPages] = React.useState<CmsPageListItem[]>([]);
  const [selectedId, setSelectedId] = React.useState<string | null>(null);
  const [version, setVersion] = React.useState(0);
  const [draft, setDraft] = React.useState<CmsPageInput>(blankPage);
  const [dirty, setDirty] = React.useState(false);
  const [loading, setLoading] = React.useState(true);
  const [busy, setBusy] = React.useState(false);
  const [notice, setNotice] = React.useState("");
  const [error, setError] = React.useState("");
  const [pageSearch, setPageSearch] = React.useState("");
  const [showSystemPages, setShowSystemPages] = React.useState(false);
  const [showCreateForm, setShowCreateForm] = React.useState(false);
  const [showPageSettings, setShowPageSettings] = React.useState(false);
  const [newTitle, setNewTitle] = React.useState("");
  const [newSlug, setNewSlug] = React.useState("");

  const sortedVisiblePages = React.useMemo(() => {
    const q = pageSearch.trim().toLowerCase();
    return [...pages]
      .filter((p) => {
        if (!showSystemPages && INTERNAL_SYSTEM_SLUGS.has(p.slug)) return false;
        if (!q) return true;
        const friendly = PRIORITY_PAGE_ORDER[p.slug]?.friendlyName ?? "";
        return (
          p.title.toLowerCase().includes(q) ||
          p.slug.toLowerCase().includes(q) ||
          friendly.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        const orderA = PRIORITY_PAGE_ORDER[a.slug]?.order ?? (INTERNAL_SYSTEM_SLUGS.has(a.slug) ? 900 : 100);
        const orderB = PRIORITY_PAGE_ORDER[b.slug]?.order ?? (INTERNAL_SYSTEM_SLUGS.has(b.slug) ? 900 : 100);
        if (orderA !== orderB) return orderA - orderB;
        return a.title.localeCompare(b.title);
      });
  }, [pages, pageSearch, showSystemPages]);

  const syncSections = React.useCallback((nextSections: CmsSectionInput[]) => {
    const normalized = nextSections.map((s, index) => ({ ...s, sortOrder: index })) as CmsSectionInput[];
    setDraft((current) => ({ ...current, sections: normalized }));
    setDirty(true);
  }, []);

  const loadEditor = React.useCallback(async (id: string) => {
    setError("");
    setNotice("");
    const response = await fetch(`/api/admin/cms/pages/${id}`, { cache: "no-store" });
    const body = await response.json();
    if (!response.ok) throw new Error(errorText(body));
    const page: CmsPageInput = {
      slug: body.slug,
      title: body.title,
      summary: body.summary ?? "",
      seoTitle: body.seoTitle ?? "",
      seoDescription: body.seoDescription ?? "",
      canonicalUrl: body.canonicalUrl,
      noIndex: Boolean(body.noIndex),
      sections: body.sections.map((section: Record<string, unknown>) => ({
        key: section.key,
        type: section.type,
        heading: section.heading ?? null,
        payload: section.payload,
        sortOrder: section.sortOrder,
        isEnabled: section.isEnabled,
        assetId: section.assetId ?? null,
      })) as CmsPageInput["sections"],
    };
    setSelectedId(id);
    setVersion(body.draftVersion);
    setDraft(page);
    setDirty(false);
    setShowPageSettings(false);
  }, []);

  const loadList = React.useCallback(
    async (chooseId?: string) => {
      setLoading(true);
      setError("");
      try {
        const response = await fetch("/api/admin/cms/pages?page=1&pageSize=100", { cache: "no-store" });
        const body = await response.json();
        if (!response.ok) throw new Error(errorText(body));
        const items: CmsPageListItem[] = body.items ?? [];
        setPages(items);
        const homeItem = items.find((p) => p.slug === "home");
        const firstPublic = items.find((p) => !INTERNAL_SYSTEM_SLUGS.has(p.slug));
        const nextId = chooseId ?? selectedId ?? homeItem?.id ?? firstPublic?.id ?? items[0]?.id ?? null;
        if (nextId) await loadEditor(nextId);
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : "Could not load website pages.");
      } finally {
        setLoading(false);
      }
    },
    [loadEditor, selectedId]
  );

  React.useEffect(() => {
    void loadList();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  async function saveAndPublishLive() {
    if (!selectedId) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const parsed = cmsPageInputSchema.safeParse(draft);
      if (!parsed.success) {
        const firstIssue = parsed.error.issues[0];
        throw new Error(firstIssue?.message ?? "Please check the text/link fields before saving.");
      }

      let targetVersion = version;
      if (dirty) {
        const saveRes = await fetch(`/api/admin/cms/pages/${selectedId}`, {
          method: "PUT",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ expectedVersion: version, page: parsed.data }),
        });
        const saveBody = await saveRes.json();
        if (!saveRes.ok) throw new Error(errorText(saveBody));
        targetVersion = saveBody.draftVersion as number;
        setVersion(targetVersion);
        setDraft(parsed.data);
        setDirty(false);
      }

      const pubRes = await fetch(`/api/admin/cms/pages/${selectedId}/publish`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ expectedVersion: targetVersion }),
      });
      const pubBody = await pubRes.json();
      if (!pubRes.ok) throw new Error(errorText(pubBody));

      setNotice("Saved & published! Your changes are now live on the website.");
      await loadList(selectedId);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not save and publish.");
    } finally {
      setBusy(false);
    }
  }

  async function handleCreatePage(event: React.FormEvent) {
    event.preventDefault();
    const finalSlug = (newSlug.trim() || slugifyTitle(newTitle)).toLowerCase();
    if (!newTitle.trim() || !finalSlug) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/admin/cms/pages", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          ...blankPage,
          slug: finalSlug,
          title: newTitle.trim(),
          sections: [
            {
              key: "intro-text-1",
              type: "TEXT",
              heading: newTitle.trim(),
              sortOrder: 0,
              isEnabled: true,
              payload: { body: "Write your page content here." },
            },
          ],
        }),
      });
      const body = await response.json();
      if (!response.ok) throw new Error(errorText(body));
      setNewTitle("");
      setNewSlug("");
      setShowCreateForm(false);
      setNotice(`Created "${newTitle.trim()}". Edit sections below and click Save & Publish Live.`);
      await loadList(body.id);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not create page.");
    } finally {
      setBusy(false);
    }
  }

  function addSection(
    type: "TEXT" | "TEXT_IMAGE" | "IMAGE" | "VIDEO_SECTION" | "HERO" | "FEATURE_GRID" | "FAQ" | "CTA"
  ) {
    const suffix = Date.now().toString(36).slice(-4);
    const templates: Record<typeof type, CmsSectionInput> = {
      TEXT: {
        key: `text-${suffix}`,
        type: "TEXT",
        heading: "New Text Section",
        sortOrder: draft.sections.length,
        isEnabled: true,
        payload: { body: "Write your paragraph text here." },
      },
      TEXT_IMAGE: {
        key: `text-image-${suffix}`,
        type: "TEXT_IMAGE",
        heading: "Text & Image Section",
        sortOrder: draft.sections.length,
        isEnabled: true,
        payload: {
          body: "Describe your highlight here.",
          imageUrl: "/images/hero/luxury-living-interior.jpg",
          imageAlt: "Property highlight photo",
          imagePosition: "right",
        },
      },
      IMAGE: {
        key: `image-${suffix}`,
        type: "IMAGE",
        heading: null,
        sortOrder: draft.sections.length,
        isEnabled: true,
        payload: {
          url: "/images/hero/luxury-living-interior.jpg",
          alt: "Website banner image",
          caption: "",
        },
      },
      VIDEO_SECTION: {
        key: `video-${suffix}`,
        type: "VIDEO_SECTION",
        heading: "Video Showcase",
        sortOrder: draft.sections.length,
        isEnabled: true,
        payload: {
          description: "Watch our property tour.",
          posterImageUrl: "/images/marketplace-hero.jpg",
          posterAlt: "Video preview cover",
        },
      },
      HERO: {
        key: `hero-${suffix}`,
        type: "HERO",
        heading: null,
        sortOrder: draft.sections.length,
        isEnabled: true,
        payload: {
          eyebrow: "property25",
          heading: "Main Banner Headline",
          description: "Short supporting description for visitors.",
          imageUrl: "/images/marketplace-hero.jpg",
          imageAlt: "Banner photo",
        },
      },
      FEATURE_GRID: {
        key: `cards-${suffix}`,
        type: "FEATURE_GRID",
        heading: "Key Highlights",
        sortOrder: draft.sections.length,
        isEnabled: true,
        payload: {
          items: [{ title: "Highlight 1", description: "Short description here." }],
        },
      },
      FAQ: {
        key: `faq-${suffix}`,
        type: "FAQ",
        heading: "Frequently Asked Questions",
        sortOrder: draft.sections.length,
        isEnabled: true,
        payload: {
          items: [{ question: "Your question here?", answer: "Write the answer here." }],
        },
      },
      CTA: {
        key: `cta-${suffix}`,
        type: "CTA",
        heading: "Ready to Explore?",
        sortOrder: draft.sections.length,
        isEnabled: true,
        payload: {
          description: "Browse verified listings or connect with our team.",
          buttonLabel: "Browse Properties",
          buttonHref: "/properties",
        },
      },
    };
    syncSections([...draft.sections, templates[type]]);
  }

  function updateSectionAt(index: number, nextSection: CmsSectionInput) {
    const next = [...draft.sections];
    next[index] = nextSection;
    syncSections(next);
  }

  function moveSection(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= draft.sections.length) return;
    const next = [...draft.sections];
    const [moved] = next.splice(index, 1);
    if (!moved) return;
    next.splice(target, 0, moved);
    syncSections(next);
  }

  function removeSection(index: number) {
    syncSections(draft.sections.filter((_, idx) => idx !== index));
  }

  const selectedPage = pages.find((p) => p.id === selectedId);
  const liveHref = selectedPage
    ? PRIORITY_PAGE_ORDER[selectedPage.slug]?.livePath ?? `/${selectedPage.slug}`
    : "/";
  const friendlyPageName = selectedPage
    ? PRIORITY_PAGE_ORDER[selectedPage.slug]?.friendlyName ?? selectedPage.title
    : "Select a page";

  return (
    <div className="grid gap-5 xl:grid-cols-[290px_minmax(0,1fr)]">
      {/* LEFT: Simple Page Picker */}
      <aside className="space-y-3">
        <div className="overflow-hidden rounded-2xl border border-border bg-surface shadow-subtle">
          <div className="flex items-center justify-between border-b border-border px-4 py-3">
            <div>
              <h2 className="text-sm font-bold text-foreground">Website Pages</h2>
              <p className="text-[11px] text-muted-foreground">Click any page to edit</p>
            </div>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => setShowCreateForm((v) => !v)}
              className="h-8 gap-1 px-2.5 text-xs"
            >
              <FilePlus2 className="h-3.5 w-3.5" /> New
            </Button>
          </div>

          {showCreateForm ? (
            <form onSubmit={handleCreatePage} className="space-y-2 border-b border-border bg-surface-muted/40 p-3">
              <input
                aria-label="New page name"
                required
                value={newTitle}
                onChange={(e) => {
                  setNewTitle(e.target.value);
                  setNewSlug(slugifyTitle(e.target.value));
                }}
                placeholder="Page name (e.g. Our Services)"
                className="h-9 w-full rounded-lg border border-input bg-surface px-3 text-xs outline-none focus:border-accent"
              />
              <input
                aria-label="URL path"
                required
                pattern="[a-z0-9]+(-[a-z0-9]+)*"
                value={newSlug}
                onChange={(e) => setNewSlug(e.target.value)}
                placeholder="url-slug (e.g. our-services)"
                className="h-9 w-full rounded-lg border border-input bg-surface px-3 font-mono text-xs outline-none focus:border-accent"
              />
              <div className="flex gap-2">
                <Button type="submit" variant="accent" size="sm" disabled={busy} className="flex-1 text-xs">
                  Create Page
                </Button>
                <Button type="button" variant="outline" size="sm" onClick={() => setShowCreateForm(false)} className="text-xs">
                  Cancel
                </Button>
              </div>
            </form>
          ) : null}

          <div className="border-b border-border p-2.5">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
              <input
                type="search"
                value={pageSearch}
                onChange={(e) => setPageSearch(e.target.value)}
                placeholder="Find a page..."
                className="h-8 w-full rounded-lg border border-input bg-background pl-8 pr-2.5 text-xs outline-none focus:border-accent"
              />
            </div>
          </div>

          {loading ? (
            <div className="p-5 text-xs text-muted-foreground">Loading pages…</div>
          ) : (
            <div className="max-h-[60vh] space-y-1 overflow-y-auto p-2">
              {sortedVisiblePages.map((page) => {
                const meta = PRIORITY_PAGE_ORDER[page.slug];
                const isSelected = selectedId === page.id;
                return (
                  <button
                    key={page.id}
                    type="button"
                    onClick={() => void loadEditor(page.id)}
                    className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left transition ${
                      isSelected
                        ? "bg-accent text-accent-foreground shadow-subtle"
                        : "hover:bg-surface-muted text-foreground"
                    }`}
                  >
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-semibold">
                        {meta?.friendlyName ?? page.title}
                      </span>
                      <span
                        className={`block truncate text-[11px] ${
                          isSelected ? "text-accent-foreground/80" : "text-muted-foreground"
                        }`}
                      >
                        {meta?.livePath ?? `/${page.slug}`}
                      </span>
                    </span>
                    <span
                      className={`ml-2 shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        isSelected
                          ? "bg-white/20 text-white"
                          : page.status === "PUBLISHED"
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {page.status === "PUBLISHED" ? "LIVE" : "DRAFT"}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          <div className="border-t border-border px-3 py-2.5">
            <label className="flex cursor-pointer items-center gap-2 text-xs text-muted-foreground">
              <input
                type="checkbox"
                checked={showSystemPages}
                onChange={(e) => setShowSystemPages(e.target.checked)}
                className="h-3.5 w-3.5 accent-accent"
              />
              Show internal system pages
            </label>
          </div>
        </div>
      </aside>

      {/* RIGHT: Simple Section-by-Section Editor */}
      <section className="min-w-0 space-y-4">
        {error ? (
          <div role="alert" className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm font-medium text-destructive">
            {error}
          </div>
        ) : null}
        {notice ? (
          <div role="status" className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-900">
            <Check className="h-4 w-4 shrink-0 text-emerald-600" />
            <span>{notice}</span>
          </div>
        ) : null}

        {!selectedId ? (
          <div className="rounded-2xl border border-dashed border-border bg-surface p-10 text-center text-sm text-muted-foreground">
            Select a page from the left to edit its text and images.
          </div>
        ) : (
          <>
            {/* Sticky Save & Publish Bar */}
            <div className="sticky top-[73px] z-20 flex flex-col justify-between gap-3 rounded-2xl border border-border bg-surface/95 p-4 shadow-subtle backdrop-blur sm:flex-row sm:items-center sm:px-5">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="truncate font-display text-xl font-bold text-foreground">
                    {friendlyPageName}
                  </h2>
                  {dirty ? (
                    <Badge variant="warning">Unsaved changes</Badge>
                  ) : (
                    <Badge variant="success">Live</Badge>
                  )}
                </div>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {draft.sections.length} section{draft.sections.length === 1 ? "" : "s"} · Edit text or images below, then click Save &amp; Publish Live.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {!INTERNAL_SYSTEM_SLUGS.has(draft.slug) ? (
                  <Button asChild variant="outline" size="sm">
                    <a href={liveHref} target="_blank" rel="noreferrer">
                      <ExternalLink className="h-3.5 w-3.5" /> View Page
                    </a>
                  </Button>
                ) : null}
                <Button
                  type="button"
                  variant="accent"
                  disabled={busy}
                  onClick={() => void saveAndPublishLive()}
                  className="gap-2 px-5"
                >
                  {busy ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Send className="h-4 w-4" />
                  )}
                  <span>{busy ? "Publishing..." : "Save & Publish Live"}</span>
                </Button>
              </div>
            </div>

            {/* Collapsible Page Title & Summary (Clean & Out of the Way) */}
            <div className="rounded-2xl border border-border bg-surface shadow-subtle">
              <button
                type="button"
                onClick={() => setShowPageSettings((v) => !v)}
                className="flex w-full items-center justify-between px-5 py-3.5 text-left"
              >
                <span className="flex items-center gap-2 text-sm font-semibold text-foreground">
                  {showPageSettings ? (
                    <ChevronDown className="h-4 w-4 text-muted-foreground" />
                  ) : (
                    <ChevronRight className="h-4 w-4 text-muted-foreground" />
                  )}
                  Page Title &amp; Summary
                  <span className="font-normal text-xs text-muted-foreground">
                    ({draft.title})
                  </span>
                </span>
                <span className="text-xs font-medium text-accent">
                  {showPageSettings ? "Hide" : "Edit"}
                </span>
              </button>
              {showPageSettings ? (
                <div className="grid gap-4 border-t border-border p-5 md:grid-cols-2">
                  <SimpleField label="Page Title">
                    <input
                      value={draft.title}
                      onChange={(e) => {
                        setDraft({ ...draft, title: e.target.value });
                        setDirty(true);
                      }}
                    />
                  </SimpleField>
                  <SimpleField label="SEO Title (optional)">
                    <input
                      value={draft.seoTitle ?? ""}
                      onChange={(e) => {
                        setDraft({ ...draft, seoTitle: e.target.value });
                        setDirty(true);
                      }}
                      placeholder="Shown on Google search"
                    />
                  </SimpleField>
                  <SimpleField label="Page Summary (optional)" wide>
                    <textarea
                      rows={2}
                      value={draft.summary ?? ""}
                      onChange={(e) => {
                        setDraft({ ...draft, summary: e.target.value });
                        setDirty(true);
                      }}
                    />
                  </SimpleField>
                </div>
              ) : null}
            </div>

            {/* Sections List */}
            <div className="space-y-4">
              {draft.sections.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-border bg-surface p-8 text-center">
                  <LayoutTemplate className="mx-auto h-7 w-7 text-muted-foreground" />
                  <p className="mt-2 text-sm font-semibold text-foreground">
                    No sections on this page yet
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Click any button below to add a text, image, or video section.
                  </p>
                </div>
              ) : (
                draft.sections.map((section, index) => (
                  <EasySectionCard
                    key={`${section.key}-${index}`}
                    section={section}
                    index={index}
                    total={draft.sections.length}
                    onChange={(next) => updateSectionAt(index, next)}
                    onMove={(dir) => moveSection(index, dir)}
                    onRemove={() => removeSection(index)}
                    onOpenHomepageCards={onOpenHomepageCards}
                  />
                ))
              )}
            </div>

            {/* Easy Add Section Bar */}
            <div className="rounded-2xl border border-border bg-surface p-5 shadow-subtle">
              <p className="text-sm font-bold text-foreground">Add a New Section to This Page</p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Click any block type to add it at the bottom of {friendlyPageName}:
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {(
                  [
                    { type: "TEXT", label: "Text Block" },
                    { type: "TEXT_IMAGE", label: "Text + Image" },
                    { type: "IMAGE", label: "Image Banner" },
                    { type: "VIDEO_SECTION", label: "Video Block" },
                    { type: "HERO", label: "Hero Banner" },
                    { type: "FEATURE_GRID", label: "Feature Cards" },
                    { type: "FAQ", label: "FAQ" },
                    { type: "CTA", label: "Button / CTA" },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.type}
                    type="button"
                    onClick={() => addSection(item.type)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-background px-3.5 py-2 text-xs font-semibold text-foreground transition hover:border-accent hover:bg-accent-subtle hover:text-accent"
                  >
                    <Plus className="h-3.5 w-3.5" /> {item.label}
                  </button>
                ))}
              </div>
            </div>
          </>
        )}
      </section>
    </div>
  );
}

/**
 * Direct 1-click file upload widget used inline inside any image/video CMS section.
 */
function DirectMediaField({
  label,
  imageUrl,
  altText,
  accept = "image/jpeg,image/png,image/webp",
  purpose = "CMS_CONTENT_IMAGE",
  allowClear = false,
  onUploadedOrPicked,
  onClear,
}: {
  label: string;
  imageUrl?: string | null;
  altText?: string | null;
  accept?: string;
  purpose?: "HOMEPAGE_BANNER" | "CMS_CONTENT_IMAGE" | "PROPERTY_VIDEO";
  allowClear?: boolean;
  onUploadedOrPicked: (asset: { id: string; url: string; alt: string }) => void;
  onClear?: () => void;
}) {
  const inputRef = React.useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = React.useState(false);
  const [uploadErr, setUploadErr] = React.useState("");

  async function handleDirectFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setUploading(true);
    setUploadErr("");
    try {
      const form = new FormData();
      form.append("file", file);
      form.append("purpose", file.type.startsWith("video/") ? "PROPERTY_VIDEO" : purpose);
      form.append("altText", file.name.replace(/\.[^.]+$/, ""));
      const res = await fetch("/api/media/assets", { method: "POST", body: form });
      const json = await res.json();
      if (!res.ok || !json?.data?.publicUrl) {
        throw new Error(json?.error?.message ?? json?.message ?? "Upload failed.");
      }
      onUploadedOrPicked({
        id: json.data.id,
        url: json.data.publicUrl,
        alt: json.data.altText || json.data.displayName || label,
      });
    } catch (err) {
      setUploadErr(err instanceof Error ? err.message : "Could not upload file.");
    } finally {
      setUploading(false);
    }
  }

  const isVideo = purpose === "PROPERTY_VIDEO";

  return (
    <div className="space-y-2.5 rounded-xl border border-border bg-surface-muted/40 p-3.5 md:col-span-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-semibold text-foreground">{label}</span>
        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={inputRef}
            type="file"
            accept={accept}
            onChange={(e) => void handleDirectFile(e)}
            className="hidden"
          />
          <Button
            type="button"
            variant="accent"
            size="sm"
            disabled={uploading}
            onClick={() => inputRef.current?.click()}
            className="h-8 gap-1.5 text-xs"
          >
            {uploading ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Upload className="h-3.5 w-3.5" />
            )}
            <span>{uploading ? "Uploading..." : isVideo ? "Upload Video" : "Upload New Image"}</span>
          </Button>
          <MediaPickerTriggerButton
            label={isVideo ? "Pick Video" : "Pick Existing"}
            defaultPurpose={purpose}
            selectionMode={isVideo ? "video" : "single-image"}
            onAssetSelected={(asset) =>
              onUploadedOrPicked({
                id: asset.id,
                url: asset.publicUrl,
                alt: asset.altText || asset.displayName || label,
              })
            }
          />
          {allowClear && imageUrl && onClear ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onClear}
              className="h-8 gap-1 text-xs text-destructive hover:text-destructive"
            >
              <Trash2 className="h-3.5 w-3.5" /> Remove
            </Button>
          ) : null}
        </div>
      </div>

      {uploadErr ? (
        <p className="text-xs font-medium text-destructive">{uploadErr}</p>
      ) : null}

      {imageUrl && !isVideo ? (
        <MarketplaceImage
          src={imageUrl}
          alt={altText || label}
          aspectClassName="aspect-[21/9] max-h-44 rounded-lg border border-border bg-surface"
          hoverZoom={false}
        />
      ) : imageUrl && isVideo ? (
        <div className="flex items-center gap-2 rounded-lg border border-border bg-surface px-3 py-2 text-xs text-foreground">
          <Film className="h-4 w-4 text-accent" />
          <span className="truncate font-mono">{imageUrl}</span>
        </div>
      ) : null}
    </div>
  );
}

function EasySectionCard({
  section,
  index,
  total,
  onChange,
  onMove,
  onRemove,
  onOpenHomepageCards,
}: {
  section: CmsSectionInput;
  index: number;
  total: number;
  onChange: (next: CmsSectionInput) => void;
  onMove: (dir: -1 | 1) => void;
  onRemove: () => void;
  onOpenHomepageCards: (mode: "categories" | "cities") => void;
}) {
  const friendlyType = SECTION_LABELS[section.type] ?? section.type.replaceAll("_", " ");
  const [confirmDelete, setConfirmDelete] = React.useState(false);

  return (
    <div
      className={`rounded-2xl border bg-surface p-5 shadow-subtle transition ${
        section.isEnabled ? "border-border" : "border-dashed border-slate-300 opacity-75"
      }`}
    >
      {/* Section Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3.5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-accent-subtle text-xs font-bold text-accent">
            {index + 1}
          </span>
          <span className="text-sm font-bold text-foreground">{friendlyType}</span>
          {!section.isEnabled ? (
            <Badge variant="secondary" className="text-[10px]">Hidden</Badge>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => onChange({ ...section, isEnabled: !section.isEnabled })}
            className="inline-flex items-center gap-1 rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs font-medium text-foreground hover:bg-surface-muted"
          >
            {section.isEnabled ? <Eye className="h-3.5 w-3.5 text-emerald-600" /> : <EyeOff className="h-3.5 w-3.5 text-muted-foreground" />}
            <span>{section.isEnabled ? "Visible" : "Hidden"}</span>
          </button>
          <button
            type="button"
            disabled={index === 0}
            onClick={() => onMove(-1)}
            aria-label="Move section up"
            className="rounded-lg border border-border bg-background p-1.5 text-muted-foreground hover:text-foreground disabled:opacity-30"
          >
            <ArrowUp className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            disabled={index === total - 1}
            onClick={() => onMove(1)}
            aria-label="Move section down"
            className="rounded-lg border border-border bg-background p-1.5 text-muted-foreground hover:text-foreground disabled:opacity-30"
          >
            <ArrowDown className="h-3.5 w-3.5" />
          </button>
          {confirmDelete ? (
            <div className="inline-flex items-center gap-1 rounded-lg border border-destructive/30 bg-destructive/10 px-2 py-1 text-xs">
              <button
                type="button"
                onClick={onRemove}
                className="font-bold text-destructive hover:underline"
              >
                Delete
              </button>
              <span className="text-muted-foreground">/</span>
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="text-muted-foreground hover:text-foreground"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              aria-label="Delete section"
              className="rounded-lg border border-border bg-background p-1.5 text-muted-foreground hover:border-destructive/40 hover:text-destructive"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Section Content Fields */}
      <div className="mt-4 space-y-4">
        {section.type === "CATEGORY_SHOWCASE" || section.type === "LOCATION_SHOWCASE" ? (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-accent/25 bg-accent-subtle/50 p-4 text-sm">
            <div>
              <p className="font-semibold text-foreground">
                {section.type === "CATEGORY_SHOWCASE"
                  ? "Homepage Property Category Cards"
                  : "Homepage Popular City Cards"}
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Change card titles, descriptions, and card images easily in the Homepage Cards tab.
              </p>
            </div>
            <Button
              type="button"
              variant="accent"
              size="sm"
              onClick={() =>
                onOpenHomepageCards(
                  section.type === "CATEGORY_SHOWCASE" ? "categories" : "cities"
                )
              }
            >
              Edit Cards &amp; Images
            </Button>
          </div>
        ) : null}

        {section.type !== "IMAGE" &&
        section.type !== "HERO" &&
        section.type !== "SPLIT_HERO" &&
        section.type !== "DIVIDER_SPACER" &&
        section.type !== "CATEGORY_SHOWCASE" &&
        section.type !== "LOCATION_SHOWCASE" ? (
          <SimpleField label="Section Heading">
            <input
              value={section.heading ?? ""}
              placeholder="Enter section heading..."
              onChange={(e) => onChange({ ...section, heading: e.target.value || null })}
            />
          </SimpleField>
        ) : null}

        {section.type === "HERO" ? (
          <div className="grid gap-4 md:grid-cols-2">
            <SimpleField label="Small Top Label (optional)">
              <input
                value={section.payload.eyebrow ?? ""}
                onChange={(e) =>
                  onChange({
                    ...section,
                    payload: { ...section.payload, eyebrow: e.target.value || undefined },
                  })
                }
              />
            </SimpleField>
            <SimpleField label="Main Headline">
              <input
                value={section.payload.heading}
                onChange={(e) =>
                  onChange({ ...section, payload: { ...section.payload, heading: e.target.value } })
                }
              />
            </SimpleField>
            <SimpleField label="Sub-headline / Description" wide>
              <textarea
                rows={3}
                value={section.payload.description}
                onChange={(e) =>
                  onChange({
                    ...section,
                    payload: { ...section.payload, description: e.target.value },
                  })
                }
              />
            </SimpleField>
            <DirectMediaField
              label="Banner Background Image (optional)"
              imageUrl={section.payload.imageUrl}
              altText={section.payload.imageAlt ?? section.payload.heading}
              purpose="HOMEPAGE_BANNER"
              allowClear={true}
              onUploadedOrPicked={(asset) =>
                onChange({
                  ...section,
                  assetId: asset.id,
                  payload: { ...section.payload, imageUrl: asset.url, imageAlt: asset.alt },
                })
              }
              onClear={() =>
                onChange({
                  ...section,
                  assetId: null,
                  payload: { ...section.payload, imageUrl: undefined, imageAlt: undefined },
                })
              }
            />
          </div>
        ) : null}

        {section.type === "SPLIT_HERO" ? (
          <div className="grid gap-4 md:grid-cols-2">
            <SimpleField label="Small Top Label (optional)">
              <input
                value={section.payload.eyebrow ?? ""}
                onChange={(e) =>
                  onChange({
                    ...section,
                    payload: { ...section.payload, eyebrow: e.target.value || undefined },
                  })
                }
              />
            </SimpleField>
            <SimpleField label="Main Headline">
              <input
                value={section.payload.heading}
                onChange={(e) =>
                  onChange({ ...section, payload: { ...section.payload, heading: e.target.value } })
                }
              />
            </SimpleField>
            <SimpleField label="Description" wide>
              <textarea
                rows={3}
                value={section.payload.description}
                onChange={(e) =>
                  onChange({
                    ...section,
                    payload: { ...section.payload, description: e.target.value },
                  })
                }
              />
            </SimpleField>
            <SimpleField label="Primary Button Text (optional)">
              <input
                value={section.payload.primaryButtonLabel ?? ""}
                onChange={(e) =>
                  onChange({
                    ...section,
                    payload: {
                      ...section.payload,
                      primaryButtonLabel: e.target.value || undefined,
                    },
                  })
                }
              />
            </SimpleField>
            <SimpleField label="Primary Button Link (e.g. /properties)">
              <input
                value={section.payload.primaryButtonHref ?? ""}
                onChange={(e) =>
                  onChange({
                    ...section,
                    payload: {
                      ...section.payload,
                      primaryButtonHref: e.target.value || undefined,
                    },
                  })
                }
              />
            </SimpleField>
            <DirectMediaField
              label="Hero Image"
              imageUrl={section.payload.imageUrl}
              altText={section.payload.imageAlt}
              purpose="HOMEPAGE_BANNER"
              onUploadedOrPicked={(asset) =>
                onChange({
                  ...section,
                  assetId: asset.id,
                  payload: { ...section.payload, imageUrl: asset.url, imageAlt: asset.alt },
                })
              }
            />
          </div>
        ) : null}

        {section.type === "TEXT" ? (
          <SimpleField label="Paragraph Text">
            <textarea
              rows={5}
              value={section.payload.body}
              onChange={(e) => onChange({ ...section, payload: { body: e.target.value } })}
            />
          </SimpleField>
        ) : null}

        {section.type === "TEXT_IMAGE" ? (
          <div className="grid gap-4 md:grid-cols-2">
            <SimpleField label="Small Top Label (optional)">
              <input
                value={section.payload.eyebrow ?? ""}
                onChange={(e) =>
                  onChange({
                    ...section,
                    payload: { ...section.payload, eyebrow: e.target.value || undefined },
                  })
                }
              />
            </SimpleField>
            <SimpleField label="Image Side">
              <select
                value={section.payload.imagePosition ?? "right"}
                onChange={(e) =>
                  onChange({
                    ...section,
                    payload: {
                      ...section.payload,
                      imagePosition: e.target.value as "left" | "right",
                    },
                  })
                }
              >
                <option value="right">Image on Right</option>
                <option value="left">Image on Left</option>
              </select>
            </SimpleField>
            <SimpleField label="Content Text" wide>
              <textarea
                rows={4}
                value={section.payload.body}
                onChange={(e) =>
                  onChange({ ...section, payload: { ...section.payload, body: e.target.value } })
                }
              />
            </SimpleField>
            <DirectMediaField
              label="Section Image"
              imageUrl={section.payload.imageUrl}
              altText={section.payload.imageAlt}
              purpose="CMS_CONTENT_IMAGE"
              onUploadedOrPicked={(asset) =>
                onChange({
                  ...section,
                  assetId: asset.id,
                  payload: { ...section.payload, imageUrl: asset.url, imageAlt: asset.alt },
                })
              }
            />
          </div>
        ) : null}

        {section.type === "IMAGE" ? (
          <div className="grid gap-4 md:grid-cols-2">
            <DirectMediaField
              label="Section Image"
              imageUrl={section.payload.url}
              altText={section.payload.alt}
              purpose="CMS_CONTENT_IMAGE"
              onUploadedOrPicked={(asset) =>
                onChange({
                  ...section,
                  assetId: asset.id,
                  payload: { ...section.payload, url: asset.url, alt: asset.alt },
                })
              }
            />
            <SimpleField label="Image Caption (optional)">
              <input
                value={section.payload.caption ?? ""}
                onChange={(e) =>
                  onChange({
                    ...section,
                    payload: { ...section.payload, caption: e.target.value || undefined },
                  })
                }
              />
            </SimpleField>
            <SimpleField label="Image Alt Description">
              <input
                value={section.payload.alt}
                onChange={(e) =>
                  onChange({ ...section, payload: { ...section.payload, alt: e.target.value } })
                }
              />
            </SimpleField>
          </div>
        ) : null}

        {section.type === "VIDEO_SECTION" ? (
          <div className="grid gap-4 md:grid-cols-2">
            <SimpleField label="Video Description" wide>
              <textarea
                rows={2}
                value={section.payload.description ?? ""}
                onChange={(e) =>
                  onChange({
                    ...section,
                    payload: { ...section.payload, description: e.target.value || undefined },
                  })
                }
              />
            </SimpleField>
            <DirectMediaField
              label="Upload Video File (MP4 / WebM)"
              imageUrl={section.payload.videoUrl}
              altText={section.heading ?? "Video"}
              accept="video/mp4,video/webm"
              purpose="PROPERTY_VIDEO"
              allowClear={true}
              onUploadedOrPicked={(asset) =>
                onChange({
                  ...section,
                  assetId: asset.id,
                  payload: { ...section.payload, videoUrl: asset.url },
                })
              }
              onClear={() =>
                onChange({
                  ...section,
                  payload: { ...section.payload, videoUrl: undefined },
                })
              }
            />
            <SimpleField label="Or YouTube / Vimeo Link (optional)" wide>
              <input
                value={section.payload.videoUrl ?? ""}
                placeholder="https://www.youtube.com/watch?v=... or uploaded video link"
                onChange={(e) =>
                  onChange({
                    ...section,
                    payload: { ...section.payload, videoUrl: e.target.value || undefined },
                  })
                }
              />
            </SimpleField>
            <DirectMediaField
              label="Video Cover / Thumbnail Image"
              imageUrl={section.payload.posterImageUrl}
              altText={section.payload.posterAlt}
              purpose="CMS_CONTENT_IMAGE"
              onUploadedOrPicked={(asset) =>
                onChange({
                  ...section,
                  payload: {
                    ...section.payload,
                    posterImageUrl: asset.url,
                    posterAlt: asset.alt,
                  },
                })
              }
            />
          </div>
        ) : null}

        {section.type === "CTA" ? (
          <div className="grid gap-4 md:grid-cols-2">
            <SimpleField label="Message Text" wide>
              <textarea
                rows={2}
                value={section.payload.description}
                onChange={(e) =>
                  onChange({
                    ...section,
                    payload: { ...section.payload, description: e.target.value },
                  })
                }
              />
            </SimpleField>
            <SimpleField label="Button Text">
              <input
                value={section.payload.buttonLabel}
                onChange={(e) =>
                  onChange({
                    ...section,
                    payload: { ...section.payload, buttonLabel: e.target.value },
                  })
                }
              />
            </SimpleField>
            <SimpleField label="Button Link">
              <input
                value={section.payload.buttonHref}
                onChange={(e) =>
                  onChange({
                    ...section,
                    payload: { ...section.payload, buttonHref: e.target.value },
                  })
                }
              />
            </SimpleField>
          </div>
        ) : null}

        {section.type === "CONTACT_SUPPORT_CTA" ? (
          <div className="grid gap-4 md:grid-cols-2">
            <SimpleField label="Message Text" wide>
              <textarea
                rows={2}
                value={section.payload.description}
                onChange={(e) =>
                  onChange({
                    ...section,
                    payload: { ...section.payload, description: e.target.value },
                  })
                }
              />
            </SimpleField>
            <SimpleField label="Primary Button Text">
              <input
                value={section.payload.primaryLabel}
                onChange={(e) =>
                  onChange({
                    ...section,
                    payload: { ...section.payload, primaryLabel: e.target.value },
                  })
                }
              />
            </SimpleField>
            <SimpleField label="Primary Button Link">
              <input
                value={section.payload.primaryHref}
                onChange={(e) =>
                  onChange({
                    ...section,
                    payload: { ...section.payload, primaryHref: e.target.value },
                  })
                }
              />
            </SimpleField>
            <SimpleField label="Footer Note (optional)" wide>
              <input
                value={section.payload.supportNote ?? ""}
                onChange={(e) =>
                  onChange({
                    ...section,
                    payload: { ...section.payload, supportNote: e.target.value || undefined },
                  })
                }
              />
            </SimpleField>
          </div>
        ) : null}

        {section.type === "CALLOUT" ? (
          <SimpleField label="Notice Box Text">
            <textarea
              rows={3}
              value={section.payload.body}
              onChange={(e) =>
                onChange({ ...section, payload: { ...section.payload, body: e.target.value } })
              }
            />
          </SimpleField>
        ) : null}

        {section.type === "FEATURE_GRID" ? (
          <div className="space-y-3">
            {section.payload.items.map((item, idx) => (
              <div key={idx} className="grid gap-2.5 rounded-xl border border-border bg-background p-3 md:grid-cols-[1fr_1.5fr_auto]">
                <input
                  aria-label="Card title"
                  value={item.title}
                  placeholder="Card title"
                  onChange={(e) => {
                    const items = [...section.payload.items];
                    items[idx] = { ...item, title: e.target.value };
                    onChange({ ...section, payload: { items } });
                  }}
                  className="h-9 rounded-lg border border-input bg-surface px-3 text-sm font-medium outline-none focus:border-accent"
                />
                <input
                  aria-label="Card text"
                  value={item.description}
                  placeholder="Short description"
                  onChange={(e) => {
                    const items = [...section.payload.items];
                    items[idx] = { ...item, description: e.target.value };
                    onChange({ ...section, payload: { items } });
                  }}
                  className="h-9 rounded-lg border border-input bg-surface px-3 text-sm outline-none focus:border-accent"
                />
                <Button
                  aria-label="Remove"
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={section.payload.items.length <= 1}
                  onClick={() =>
                    onChange({
                      ...section,
                      payload: { items: section.payload.items.filter((_, i) => i !== idx) },
                    })
                  }
                  className="h-9 text-destructive hover:text-destructive"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            ))}
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() =>
                onChange({
                  ...section,
                  payload: {
                    items: [...section.payload.items, { title: "New Highlight", description: "Describe this feature." }],
                  },
                })
              }
            >
              <Plus className="h-3.5 w-3.5" /> Add Card
            </Button>
          </div>
        ) : null}

        {section.type === "PROCESS_STEPS" ? (
          <div className="space-y-3">
            {section.payload.steps.map((step, idx) => (
              <div key={idx} className="grid gap-2.5 rounded-xl border border-border bg-background p-3 md:grid-cols-[1fr_1.5fr_auto]">
                <input
                  aria-label="Step title"
                  value={step.title}
                  onChange={(e) => {
                    const steps = [...section.payload.steps];
                    steps[idx] = { ...step, title: e.target.value };
                    onChange({ ...section, payload: { ...section.payload, steps } });
                  }}
                  className="h-9 rounded-lg border border-input bg-surface px-3 text-sm font-medium outline-none focus:border-accent"
                />
                <input
                  aria-label="Step description"
                  value={step.description}
                  onChange={(e) => {
                    const steps = [...section.payload.steps];
                    steps[idx] = { ...step, description: e.target.value };
                    onChange({ ...section, payload: { ...section.payload, steps } });
                  }}
                  className="h-9 rounded-lg border border-input bg-surface px-3 text-sm outline-none focus:border-accent"
                />
                <Button
                  aria-label="Remove"
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={section.payload.steps.length <= 1}
                  onClick={() =>
                    onChange({
                      ...section,
                      payload: {
                        ...section.payload,
                        steps: section.payload.steps
                          .filter((_, i) => i !== idx)
                          .map((s, newI) => ({ ...s, stepNumber: newI + 1 })),
                      },
                    })
                  }
                  className="h-9 text-destructive hover:text-destructive"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            ))}
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() =>
                onChange({
                  ...section,
                  payload: {
                    ...section.payload,
                    steps: [
                      ...section.payload.steps,
                      {
                        stepNumber: section.payload.steps.length + 1,
                        title: "New Step",
                        description: "Explain what happens in this step.",
                      },
                    ],
                  },
                })
              }
            >
              <Plus className="h-3.5 w-3.5" /> Add Step
            </Button>
          </div>
        ) : null}

        {section.type === "ROLE_ECOSYSTEM" ? (
          <div className="space-y-3">
            {section.payload.roles.map((role, idx) => (
              <div key={idx} className="space-y-2 rounded-xl border border-border bg-background p-3.5">
                <div className="grid gap-2 md:grid-cols-2">
                  <input
                    aria-label="Role title"
                    value={role.title}
                    onChange={(e) => {
                      const roles = [...section.payload.roles];
                      roles[idx] = { ...role, title: e.target.value };
                      onChange({ ...section, payload: { ...section.payload, roles } });
                    }}
                    className="h-9 rounded-lg border border-input bg-surface px-3 text-sm font-semibold outline-none focus:border-accent"
                  />
                  <input
                    aria-label="Role subtitle"
                    value={role.subtitle ?? ""}
                    placeholder="Short subtitle"
                    onChange={(e) => {
                      const roles = [...section.payload.roles];
                      roles[idx] = { ...role, subtitle: e.target.value || undefined };
                      onChange({ ...section, payload: { ...section.payload, roles } });
                    }}
                    className="h-9 rounded-lg border border-input bg-surface px-3 text-sm outline-none focus:border-accent"
                  />
                </div>
                <textarea
                  rows={2}
                  aria-label="Role description"
                  value={role.description}
                  onChange={(e) => {
                    const roles = [...section.payload.roles];
                    roles[idx] = { ...role, description: e.target.value };
                    onChange({ ...section, payload: { ...section.payload, roles } });
                  }}
                  className="w-full rounded-lg border border-input bg-surface px-3 py-2 text-sm outline-none focus:border-accent"
                />
              </div>
            ))}
          </div>
        ) : null}

        {section.type === "FAQ" ? (
          <div className="space-y-3">
            {section.payload.items.map((item, idx) => (
              <div key={idx} className="space-y-2 rounded-xl border border-border bg-background p-3.5">
                <div className="flex items-center gap-2">
                  <input
                    aria-label="Question"
                    value={item.question}
                    placeholder="Question"
                    onChange={(e) => {
                      const items = [...section.payload.items];
                      items[idx] = { ...item, question: e.target.value };
                      onChange({ ...section, payload: { items } });
                    }}
                    className="h-9 flex-1 rounded-lg border border-input bg-surface px-3 text-sm font-medium outline-none focus:border-accent"
                  />
                  <Button
                    aria-label="Remove"
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={section.payload.items.length <= 1}
                    onClick={() =>
                      onChange({
                        ...section,
                        payload: { items: section.payload.items.filter((_, i) => i !== idx) },
                      })
                    }
                    className="h-9 text-destructive hover:text-destructive"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
                <textarea
                  rows={2}
                  aria-label="Answer"
                  value={item.answer}
                  placeholder="Answer"
                  onChange={(e) => {
                    const items = [...section.payload.items];
                    items[idx] = { ...item, answer: e.target.value };
                    onChange({ ...section, payload: { items } });
                  }}
                  className="w-full rounded-lg border border-input bg-surface px-3 py-2 text-sm outline-none focus:border-accent"
                />
              </div>
            ))}
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() =>
                onChange({
                  ...section,
                  payload: {
                    items: [...section.payload.items, { question: "New question?", answer: "Write answer here." }],
                  },
                })
              }
            >
              <Plus className="h-3.5 w-3.5" /> Add Question
            </Button>
          </div>
        ) : null}

        {section.type === "LEGAL_DOCUMENT" ? (
          <div className="space-y-3">
            {section.payload.clauses.map((clause, idx) => (
              <div key={clause.id || idx} className="space-y-2 rounded-xl border border-border bg-background p-3.5">
                <input
                  aria-label="Clause heading"
                  value={clause.title}
                  onChange={(e) => {
                    const clauses = [...section.payload.clauses];
                    clauses[idx] = { ...clause, title: e.target.value };
                    onChange({ ...section, payload: { ...section.payload, clauses } });
                  }}
                  className="h-9 w-full rounded-lg border border-input bg-surface px-3 text-sm font-semibold outline-none focus:border-accent"
                />
                <textarea
                  rows={3}
                  aria-label="Clause text"
                  value={clause.body}
                  onChange={(e) => {
                    const clauses = [...section.payload.clauses];
                    clauses[idx] = { ...clause, body: e.target.value };
                    onChange({ ...section, payload: { ...section.payload, clauses } });
                  }}
                  className="w-full rounded-lg border border-input bg-surface px-3 py-2 text-sm outline-none focus:border-accent"
                />
              </div>
            ))}
          </div>
        ) : null}

        {section.type === "IMAGE_GALLERY" ? (
          <div className="space-y-3">
            {section.payload.items.map((item, idx) => (
              <div key={idx} className="space-y-2 rounded-xl border border-border bg-background p-3.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-foreground">Photo {idx + 1}</span>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={section.payload.items.length <= 1}
                    onClick={() =>
                      onChange({
                        ...section,
                        payload: {
                          ...section.payload,
                          items: section.payload.items.filter((_, i) => i !== idx),
                        },
                      })
                    }
                    className="h-7 text-xs text-destructive"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Remove
                  </Button>
                </div>
                <DirectMediaField
                  label="Gallery Photo"
                  imageUrl={item.url}
                  altText={item.alt}
                  onUploadedOrPicked={(asset) => {
                    const items = [...section.payload.items];
                    items[idx] = { ...item, url: asset.url, alt: asset.alt };
                    onChange({ ...section, payload: { ...section.payload, items } });
                  }}
                />
              </div>
            ))}
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() =>
                onChange({
                  ...section,
                  payload: {
                    ...section.payload,
                    items: [
                      ...section.payload.items,
                      { url: "/images/hero/luxury-living-interior.jpg", alt: "Gallery photo" },
                    ],
                  },
                })
              }
            >
              <Plus className="h-3.5 w-3.5" /> Add Photo
            </Button>
          </div>
        ) : null}
      </div>
    </div>
  );
}

function SimpleSiteInfoEditor() {
  const [settings, setSettings] = React.useState<Record<string, string>>({});
  const [version, setVersion] = React.useState(0);
  const [busy, setBusy] = React.useState(false);
  const [notice, setNotice] = React.useState("");
  const [error, setError] = React.useState("");

  React.useEffect(() => {
    void (async () => {
      try {
        const res = await fetch("/api/admin/cms/settings", { cache: "no-store" });
        const body = await res.json();
        if (res.ok && body?.draftSettings) {
          setSettings(body.draftSettings);
          setVersion(body.version);
        }
      } catch {
        setError("Could not load site settings.");
      }
    })();
  }, []);

  async function saveAndPublish() {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const saveRes = await fetch("/api/admin/cms/settings", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ expectedVersion: version, settings }),
      });
      const saveBody = await saveRes.json();
      if (!saveRes.ok) throw new Error(errorText(saveBody));

      const pubRes = await fetch("/api/admin/cms/settings/publish", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ expectedVersion: saveBody.version }),
      });
      const pubBody = await pubRes.json();
      if (!pubRes.ok) throw new Error(errorText(pubBody));
      setVersion(pubBody.version);
      setNotice("Site name & footer text updated live!");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not save site info.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="max-w-3xl space-y-4">
      {error ? (
        <div role="alert" className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {error}
        </div>
      ) : null}
      {notice ? (
        <div role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
          {notice}
        </div>
      ) : null}

      <div className="space-y-4 rounded-2xl border border-border bg-surface p-6 shadow-subtle">
        <div>
          <h2 className="font-display text-lg font-bold text-foreground">
            Website Name, Tagline &amp; Footer Text
          </h2>
          <p className="text-xs text-muted-foreground">
            Edit global text shown across your website header, footer, and browser title.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <SimpleField label="Website Name">
            <input
              value={settings.siteName ?? ""}
              onChange={(e) => setSettings({ ...settings, siteName: e.target.value })}
            />
          </SimpleField>
          <SimpleField label="Tagline">
            <input
              value={settings.tagline ?? ""}
              onChange={(e) => setSettings({ ...settings, tagline: e.target.value })}
            />
          </SimpleField>
          <SimpleField label="Footer Description" wide>
            <textarea
              rows={3}
              value={settings.footerDescription ?? ""}
              onChange={(e) => setSettings({ ...settings, footerDescription: e.target.value })}
            />
          </SimpleField>
          <SimpleField label="Copyright Text">
            <input
              value={settings.copyrightLabel ?? ""}
              onChange={(e) => setSettings({ ...settings, copyrightLabel: e.target.value })}
            />
          </SimpleField>
          <SimpleField label="Browser Tab Title">
            <input
              value={settings.defaultSeoTitle ?? ""}
              onChange={(e) => setSettings({ ...settings, defaultSeoTitle: e.target.value })}
            />
          </SimpleField>
        </div>

        <div className="flex justify-end pt-2">
          <Button type="button" variant="accent" disabled={busy} onClick={() => void saveAndPublish()}>
            <Send className="h-4 w-4" /> Save &amp; Publish Live
          </Button>
        </div>
      </div>
    </div>
  );
}

function SimpleField({
  label,
  children,
  wide = false,
}: {
  label: string;
  children: React.ReactNode;
  wide?: boolean;
}) {
  return (
    <label
      className={`block space-y-1.5 text-xs font-semibold text-foreground ${
        wide ? "md:col-span-2" : ""
      } [&_input]:h-10 [&_input]:w-full [&_input]:rounded-lg [&_input]:border [&_input]:border-input [&_input]:bg-background [&_input]:px-3 [&_input]:text-sm [&_input]:font-normal [&_input]:outline-none [&_input]:focus:border-accent [&_select]:h-10 [&_select]:w-full [&_select]:rounded-lg [&_select]:border [&_select]:border-input [&_select]:bg-background [&_select]:px-3 [&_select]:text-sm [&_select]:font-normal [&_select]:outline-none [&_select]:focus:border-accent [&_textarea]:w-full [&_textarea]:rounded-lg [&_textarea]:border [&_textarea]:border-input [&_textarea]:bg-background [&_textarea]:p-3 [&_textarea]:text-sm [&_textarea]:font-normal [&_textarea]:outline-none [&_textarea]:focus:border-accent`}
    >
      <span>{label}</span>
      {children}
    </label>
  );
}
