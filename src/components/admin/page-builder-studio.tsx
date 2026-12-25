"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  ArrowRightLeft,
  CheckCircle2,
  ExternalLink,
  Eye,
  History,
  Monitor,
  Plus,
  RotateCcw,
  Search,
  Smartphone,
  Tablet,
} from "lucide-react";
import {
  AdminSlideDrawer,
  AdminStatusBadge,
} from "@/components/admin/admin-primitives";
import {
  CmsEditorialActionBar,
  type CmsSaveStatus,
} from "@/components/admin/cms-save-bar";
import { CmsDynamicPageRenderer } from "@/components/cms/cms-sections";
import { MediaPickerTriggerButton } from "@/components/media/global-media-picker";
import { Button } from "@/components/ui/button";
import { cmsPageInputSchema, type CmsPageInput, type CmsSectionInput } from "@/validations/cms";

type SectionTypeOption = CmsSectionInput["type"];

const SECTION_TEMPLATE_CATALOG: Array<{
  type: SectionTypeOption;
  label: string;
  category: string;
  defaultHeading: string;
  defaultPayload: Record<string, unknown>;
}> = [
  {
    type: "HERO",
    label: "Hero Banner",
    category: "Hero",
    defaultHeading: "Headline Banner",
    defaultPayload: {
      eyebrow: "property25 Platform",
      headline: "Transparent Real Estate Discovery Across India",
      subheadline: "Structured property listings, location intelligence, and direct advertiser connections.",
      primaryActionLabel: "Explore Listings",
      primaryActionHref: "/search?intent=buy",
    },
  },
  {
    type: "SPLIT_HERO",
    label: "Split Hero with Media",
    category: "Hero",
    defaultHeading: "Split Hero Section",
    defaultPayload: {
      eyebrow: "property25",
      headline: "Built for Serious Property Seekers & Advertisers",
      subheadline: "Every listing, enquiry, and workspace is structured for clarity.",
      primaryActionLabel: "Search Properties",
      primaryActionHref: "/search?intent=buy",
      secondaryActionLabel: "Post Property",
      secondaryActionHref: "/post-property",
      imageUrl: "/images/cities/mumbai.jpg",
      imageAlt: "Mumbai skyline",
      badges: ["RERA-Aware Fields", "Verified Workflows"],
    },
  },
  {
    type: "TEXT_IMAGE",
    label: "Two-Column Text & Image",
    category: "Content",
    defaultHeading: "Structured Marketplace Architecture",
    defaultPayload: {
      eyebrow: "How We Operate",
      body: "property25 combines structured property taxonomy with role-specific workspaces for buyers, owners, and broker agencies.",
      bulletPoints: [
        "Dynamic category-specific property fields",
        "Direct lead and site-visit coordination",
      ],
      imageUrl: "/images/cities/bengaluru.jpg",
      imageAlt: "Bengaluru skyline",
      imagePosition: "right",
    },
  },
  {
    type: "FEATURE_GRID",
    label: "Feature / Value Cards Grid",
    category: "Grid",
    defaultHeading: "Core Platform Capabilities",
    defaultPayload: {
      items: [
        {
          title: "Structured Taxonomy",
          description: "Residential, commercial, and land categories with dedicated specifications.",
        },
        {
          title: "Role Workspaces",
          description: "Dedicated portals for buyers, property owners, and multi-agent brokerages.",
        },
      ],
    },
  },
  {
    type: "VIDEO_SECTION",
    label: "Video / Media Showcase",
    category: "Media",
    defaultHeading: "Platform Walkthrough",
    defaultPayload: {
      description: "Explore how property25 structures real estate workflows.",
      posterImageUrl: "/images/cities/mumbai.jpg",
      posterAlt: "property25 walkthrough cover",
    },
  },
  {
    type: "PROCESS_STEPS",
    label: "Step-by-Step Process Timeline",
    category: "Workflow",
    defaultHeading: "How the Workflow Operates",
    defaultPayload: {
      subtitle: "Clear steps from discovery to site visit.",
      steps: [
        {
          stepNumber: "01",
          title: "Discover & Filter",
          description: "Search by city, locality, budget, BHK, and RERA status.",
        },
        {
          stepNumber: "02",
          title: "Connect & Visit",
          description: "Submit a verified enquiry and coordinate a property visit.",
        },
      ],
    },
  },
  {
    type: "ROLE_ECOSYSTEM",
    label: "Role Ecosystem Cards",
    category: "Roles",
    defaultHeading: "Workspaces for Every Participant",
    defaultPayload: {
      subtitle: "Tailored tools for each real estate role.",
      roles: [
        {
          roleTitle: "Buyers & Tenants",
          badge: "Discovery",
          description: "Search, compare, shortlist, and schedule site visits.",
          highlights: ["Dynamic search filters", "Interactive calculators"],
          actionLabel: "For Buyers",
          actionHref: "/for-buyers",
        },
      ],
    },
  },
  {
    type: "CALLOUT",
    label: "Notice / Trust Callout Banner",
    category: "Callout",
    defaultHeading: "Important Marketplace Notice",
    defaultPayload: {
      tone: "info",
      badge: "Transparency Note",
      body: "property25 operates as an online real estate discovery and workflow platform.",
    },
  },
  {
    type: "TEXT",
    label: "Rich Editorial Narrative",
    category: "Content",
    defaultHeading: "Editorial Overview",
    defaultPayload: {
      paragraphs: [
        "First paragraph of structured editorial content.",
        "Second paragraph providing additional context for readers.",
      ],
    },
  },
  {
    type: "FAQ",
    label: "FAQ Accordion Block",
    category: "Support",
    defaultHeading: "Frequently Asked Questions",
    defaultPayload: {
      items: [
        {
          question: "How do I post a property on property25?",
          answer: "Sign in to your Owner or Broker account and click Post Property in the header.",
        },
      ],
    },
  },
  {
    type: "CTA",
    label: "Conversion Call-to-Action",
    category: "Conversion",
    defaultHeading: "Ready to Get Started?",
    defaultPayload: {
      body: "Explore verified listings or publish your property today.",
      actionLabel: "Explore Listings",
      actionHref: "/search?intent=buy",
    },
  },
  {
    type: "CONTACT_SUPPORT_CTA",
    label: "Support & Help Escalation Block",
    category: "Support",
    defaultHeading: "Need Additional Assistance?",
    defaultPayload: {
      body: "Reach our Support Desk or browse the Help Center.",
      primaryLabel: "Open Support Ticket",
      primaryHref: "/support",
      secondaryLabel: "Help Center",
      secondaryHref: "/help",
      channels: [
        { label: "Support Desk", value: "Online Ticket Reference", note: "24x7 intake" },
      ],
    },
  },
  {
    type: "EDITORIAL_HIGHLIGHTS",
    label: "Editorial & Resource Cards",
    category: "Content",
    defaultHeading: "Recommended Guides & Tools",
    defaultPayload: {
      subtitle: "Explore our latest playbooks and calculators.",
      cards: [
        {
          category: "Calculator",
          title: "Home Loan EMI Calculator",
          excerpt: "Compute monthly EMI and amortization schedule.",
          href: "/resources/emi-calculator",
          readingTime: "Interactive Tool",
        },
      ],
    },
  },
  {
    type: "IMAGE_GALLERY",
    label: "Curated Image Gallery",
    category: "Media",
    defaultHeading: "Visual Showcase",
    defaultPayload: {
      subtitle: "Curated architectural and city imagery.",
      images: [
        {
          imageUrl: "/images/cities/mumbai.jpg",
          alt: "Mumbai skyline",
          caption: "Mumbai Metropolitan Region",
        },
      ],
    },
  },
  {
    type: "LEGAL_DOCUMENT",
    label: "Structured Legal / Policy Document",
    category: "Legal",
    defaultHeading: "Policy Terms & Disclosures",
    defaultPayload: {
      effectiveDate: "18 November 2026",
      lastUpdated: "18 November 2026",
      reviewStatus: "DRAFT_REQUIRES_LEGAL_REVIEW",
      summaryNotice:
        "This policy governs usage of the property25 platform and requires formal legal counsel review prior to commercial production deployment.",
      clauses: [
        {
          number: "1.0",
          title: "Platform Scope",
          paragraphs: [
            "property25 provides online property discovery, listing management, and enquiry routing tools.",
          ],
        },
      ],
    },
  },
  {
    type: "DIVIDER_SPACER",
    label: "Visual Divider / Spacer",
    category: "Layout",
    defaultHeading: "Section Divider",
    defaultPayload: {
      style: "line",
      spacing: "md",
    },
  },
];

interface CmsPageListItem {
  id: string;
  slug: string;
  title: string;
  status: string;
  draftVersion: number;
  publishedVersion: number | null;
  updatedAt: string;
}

interface RedirectItem {
  id: string;
  sourcePath: string;
  destinationPath: string;
  statusCode: number;
  isActive: boolean;
  reason: string | null;
}

export function PageBuilderStudio({
  initialPageId = null,
  startInCreateMode = false,
}: {
  initialPageId?: string | null;
  startInCreateMode?: boolean;
}) {
  const [pages, setPages] = useState<CmsPageListItem[]>([]);
  const [selectedPageId, setSelectedPageId] = useState<string | null>(initialPageId);
  const [version, setVersion] = useState<number>(1);
  const [publishedVersion, setPublishedVersion] = useState<number | null>(null);
  const [pageStatus, setPageStatus] = useState<string>("DRAFT");
  const [saveStatus, setSaveStatus] = useState<CmsSaveStatus>("idle");
  const [previewViewport, setPreviewViewport] = useState<"desktop" | "tablet" | "mobile">("desktop");
  const [mobilePanel, setMobilePanel] = useState<"STRUCTURE" | "EDITOR" | "SETTINGS">("EDITOR");
  const [historyDrawerOpen, setHistoryDrawerOpen] = useState(false);
  const [confirmRestoreId, setConfirmRestoreId] = useState<string | null>(null);
  const [draft, setDraft] = useState<CmsPageInput>({
    slug: "new-custom-page",
    title: "New Custom Page",
    summary: "",
    seoTitle: "",
    seoDescription: "",
    canonicalUrl: null,
    noIndex: false,
    sections: [],
  });
  const [selectedSectionIdx, setSelectedSectionIdx] = useState<number>(0);
  const [centerMode, setCenterMode] = useState<"EDITOR" | "PREVIEW" | "REDIRECTS">("EDITOR");
  const [revisions, setRevisions] = useState<
    Array<{ id: string; revisionNumber: number; event: string; createdAt: string }>
  >([]);
  const [redirects, setRedirects] = useState<RedirectItem[]>([]);
  const [newRedirectSource, setNewRedirectSource] = useState("");
  const [newRedirectDest, setNewRedirectDest] = useState("");

  const [showCreateModal, setShowCreateModal] = useState(startInCreateMode);
  const [newSlug, setNewSlug] = useState("");
  const [newTitle, setNewTitle] = useState("");

  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadPageDetail = useCallback(async (id: string) => {
    setError(null);
    const res = await fetch(`/api/admin/cms/pages/${id}`, { cache: "no-store" });
    const body = await res.json();
    if (!res.ok) {
      setError(body?.error?.message ?? "Failed to load CMS page.");
      return;
    }

    const loaded: CmsPageInput = {
      slug: body.slug,
      title: body.title,
      summary: body.summary ?? "",
      seoTitle: body.seoTitle ?? "",
      seoDescription: body.seoDescription ?? "",
      canonicalUrl: body.canonicalUrl ?? null,
      noIndex: Boolean(body.noIndex),
      sections: (body.sections ?? []).map((s: Record<string, unknown>, idx: number) => ({
        key: String(s.key ?? `section_${idx + 1}`),
        type: s.type as SectionTypeOption,
        heading: String(s.heading ?? "Section Heading"),
        sortOrder: idx,
        isEnabled: s.isEnabled !== false,
        assetId: (s.assetId as string | null) ?? null,
        payload: (s.payload as Record<string, unknown>) ?? {},
      })),
    };

    setSelectedPageId(id);
    setVersion(body.draftVersion ?? 1);
    setPublishedVersion(typeof body.publishedVersion === "number" ? body.publishedVersion : null);
    setPageStatus(body.status ?? "DRAFT");
    setDraft(loaded);
    setSaveStatus("idle");
    setConfirmRestoreId(null);
    setSelectedSectionIdx(0);

    try {
      const revRes = await fetch(`/api/admin/cms/pages/${id}/revisions`, { cache: "no-store" });
      if (revRes.ok) {
        setRevisions(await revRes.json());
      }
    } catch {
      setRevisions([]);
    }
  }, []);

  const loadPagesList = useCallback(
    async (preferId?: string | null) => {
      try {
        const res = await fetch("/api/admin/cms/pages?page=1&pageSize=100", { cache: "no-store" });
        const body = await res.json();
        if (!res.ok) return;
        const items: CmsPageListItem[] = body.items ?? [];
        setPages(items);
        const targetId = preferId ?? selectedPageId ?? items[0]?.id ?? null;
        if (targetId) {
          await loadPageDetail(targetId);
        }
      } catch {
        // Ignore initial fetch errors in offline test environments
      }
    },
    [loadPageDetail, selectedPageId]
  );

  const loadRedirects = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/cms/redirects", { cache: "no-store" });
      const body = await res.json();
      if (res.ok && body?.data) {
        setRedirects(body.data);
      }
    } catch {
      // Ignore
    }
  }, []);

  useEffect(() => {
    void loadPagesList(initialPageId);
    void loadRedirects();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  function updateSections(next: CmsSectionInput[]) {
    const normalized = next.map((sec, idx) => ({
      ...sec,
      sortOrder: idx,
    })) as CmsSectionInput[];
    setDraft((prev) => ({ ...prev, sections: normalized }));
    setSaveStatus("unsaved");
  }

  function handleAddSection(type: SectionTypeOption) {
    const template =
      SECTION_TEMPLATE_CATALOG.find((t) => t.type === type) ?? SECTION_TEMPLATE_CATALOG[0]!;
    const nextKey = `${type.toLowerCase()}_${Date.now().toString(36).slice(-4)}`;
    const newSec = {
      key: nextKey,
      type: template.type,
      heading: template.defaultHeading,
      sortOrder: draft.sections.length,
      isEnabled: true,
      assetId: null,
      payload: structuredClone(template.defaultPayload),
    } as CmsSectionInput;

    const updated = [...draft.sections, newSec];
    updateSections(updated);
    setSelectedSectionIdx(updated.length - 1);
    setNotice(`Added ${template.label} section.`);
  }

  function handleMoveSection(idx: number, direction: -1 | 1) {
    const target = idx + direction;
    if (target < 0 || target >= draft.sections.length) return;
    const copy = [...draft.sections];
    const [moved] = copy.splice(idx, 1);
    copy.splice(target, 0, moved!);
    updateSections(copy);
    setSelectedSectionIdx(target);
  }

  function handleDuplicateSection(idx: number) {
    const source = draft.sections[idx];
    if (!source) return;
    const dup = {
      ...structuredClone(source),
      key: `${source.key}_copy_${Date.now().toString(36).slice(-3)}`,
      heading: `${source.heading} (Copy)`,
    } as CmsSectionInput;
    const copy = [...draft.sections];
    copy.splice(idx + 1, 0, dup);
    updateSections(copy);
    setSelectedSectionIdx(idx + 1);
  }

  function handleToggleSectionVisibility(idx: number) {
    const copy = draft.sections.map((s, i) =>
      i === idx ? ({ ...s, isEnabled: !s.isEnabled } as CmsSectionInput) : s
    );
    updateSections(copy);
  }

  function handleDeleteSection(idx: number) {
    const copy = draft.sections.filter((_, i) => i !== idx);
    updateSections(copy);
    setSelectedSectionIdx(Math.max(0, idx - 1));
  }

  async function handleSaveDraft(): Promise<number | null> {
    if (!selectedPageId) return null;
    setBusy(true);
    setSaveStatus("saving");
    setError(null);
    setNotice(null);

    try {
      const parsed = cmsPageInputSchema.safeParse(draft);
      if (!parsed.success) {
        setError(parsed.error.issues[0]?.message ?? "Invalid section or page configuration.");
        setSaveStatus("failed");
        return null;
      }

      const res = await fetch(`/api/admin/cms/pages/${selectedPageId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ expectedVersion: version, page: parsed.data }),
      });
      const body = await res.json();
      if (!res.ok) {
        setError(body?.error?.message ?? "Failed to save draft.");
        setSaveStatus("failed");
        return null;
      }

      setVersion(body.draftVersion);
      setSaveStatus("saved");
      setNotice(`Saved draft version v${body.draftVersion}.`);
      await loadPagesList(selectedPageId);
      setSaveStatus("saved");
      return body.draftVersion as number;
    } catch {
      setError("Network error while saving page draft.");
      setSaveStatus("failed");
      return null;
    } finally {
      setBusy(false);
    }
  }

  async function handlePublishPage() {
    const savedVer = await handleSaveDraft();
    if (savedVer === null || !selectedPageId) return;
    setBusy(true);
    setSaveStatus("publishing");
    try {
      const res = await fetch(`/api/admin/cms/pages/${selectedPageId}/publish`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ expectedVersion: savedVer }),
      });
      const body = await res.json();
      if (!res.ok) {
        setError(body?.error?.message ?? "Failed to publish page.");
        setSaveStatus("failed");
        return;
      }
      setPublishedVersion(body.version ?? savedVer);
      setNotice(`Published /${body.slug} (v${body.version}) live!`);
      await loadPagesList(selectedPageId);
      setSaveStatus("published");
    } finally {
      setBusy(false);
    }
  }

  async function handleUnpublishPage() {
    if (!selectedPageId) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/cms/pages/${selectedPageId}/unpublish`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ expectedVersion: version }),
      });
      const body = await res.json();
      if (!res.ok) {
        setError(body?.error?.message ?? "Failed to unpublish page.");
        return;
      }
      setNotice(`Page /${draft.slug} unpublished.`);
      await loadPagesList(selectedPageId);
    } finally {
      setBusy(false);
    }
  }

  async function handleCreateNewPage(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const initialPage: CmsPageInput = {
        slug: newSlug.trim().toLowerCase(),
        title: newTitle.trim(),
        summary: "Managed via property25 Dynamic Page Builder.",
        seoTitle: `${newTitle.trim()} | property25`,
        seoDescription: `Learn more about ${newTitle.trim()} on property25.`,
        canonicalUrl: `/${newSlug.trim().toLowerCase()}`,
        noIndex: false,
        sections: [
          {
            key: "hero_main",
            type: "HERO",
            heading: newTitle.trim(),
            sortOrder: 0,
            isEnabled: true,
            assetId: null,
            payload: {
              eyebrow: "property25",
              heading: newTitle.trim(),
              description: "Structured real estate workflows and verified discovery.",
              buttonLabel: "Explore Listings",
              buttonHref: "/search?intent=buy",
            },
          },
        ],
      };

      const res = await fetch("/api/admin/cms/pages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(initialPage),
      });
      const body = await res.json();
      if (!res.ok) {
        setError(body?.error?.message ?? "Failed to create page.");
        return;
      }
      setShowCreateModal(false);
      setNewSlug("");
      setNewTitle("");
      setNotice(`Created page /${body.slug}.`);
      await loadPagesList(body.id);
    } finally {
      setBusy(false);
    }
  }

  async function handleRestoreRevision(revisionId: string) {
    if (!selectedPageId) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/admin/cms/pages/${selectedPageId}/revisions/${revisionId}/restore`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ expectedVersion: version }),
        }
      );
      if (res.ok) {
        setConfirmRestoreId(null);
        setHistoryDrawerOpen(false);
        setNotice("Revision restored into draft. Previous revision history was preserved.");
        await loadPageDetail(selectedPageId);
        setSaveStatus("saved");
      } else {
        const body = await res.json().catch(() => ({}));
        setError(body?.error?.message ?? "Could not restore revision.");
      }
    } finally {
      setBusy(false);
    }
  }

  async function handleSaveRedirect(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/cms/redirects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sourcePath: newRedirectSource.trim().toLowerCase(),
          destinationPath: newRedirectDest.trim(),
          statusCode: 308,
          isActive: true,
        }),
      });
      const body = await res.json();
      if (!res.ok) {
        setError(body?.error?.message ?? "Could not save redirect.");
        return;
      }
      setNewRedirectSource("");
      setNewRedirectDest("");
      setNotice("Saved URL redirect rule.");
      await loadRedirects();
    } finally {
      setBusy(false);
    }
  }

  const activeSection = draft.sections[selectedSectionIdx] ?? null;
  const effectiveSeoTitle = (draft.seoTitle?.trim() || draft.title || "property25 Page").slice(0, 70);
  const effectiveSeoDesc = (
    draft.seoDescription?.trim() ||
    draft.summary?.trim() ||
    "Add a concise meta description (120–160 characters) for search engine snippets."
  ).slice(0, 160);
  const seoTitleLen = (draft.seoTitle ?? "").trim().length;
  const seoDescLen = (draft.seoDescription ?? "").trim().length;

  return (
    <div className="space-y-6">
      {/* Unified UI-07 Studio Action Bar */}
      <CmsEditorialActionBar
        eyebrow="Enterprise CMS • Dynamic Page Builder"
        title="Website Pages & Visual Section Studio"
        subtitle="Assemble corporate pages, role landing pages, and legal disclosures from validated section blocks with live responsive preview and revision history."
        status={saveStatus}
        draftVersion={version}
        publishedVersion={publishedVersion}
        busy={busy}
        onSaveDraft={() => void handleSaveDraft()}
        onPublish={() => void handlePublishPage()}
        extraActions={
          <>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setShowCreateModal((prev) => !prev)}
              className="gap-1.5"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Create New Page</span>
            </Button>
            <Button
              type="button"
              variant={centerMode === "PREVIEW" ? "default" : "outline"}
              size="sm"
              onClick={() =>
                setCenterMode((m) => (m === "PREVIEW" ? "EDITOR" : "PREVIEW"))
              }
              className="gap-1.5"
            >
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{centerMode === "PREVIEW" ? "Back to Section Editor" : "Live Visual Preview"}</span>
            </Button>
            <Button
              type="button"
              variant={centerMode === "REDIRECTS" ? "default" : "outline"}
              size="sm"
              onClick={() =>
                setCenterMode((m) => (m === "REDIRECTS" ? "EDITOR" : "REDIRECTS"))
              }
              className="gap-1.5"
            >
              <ArrowRightLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>URL Redirects ({redirects.length})</span>
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setHistoryDrawerOpen(true)}
              className="gap-1.5"
            >
              <History className="h-3.5 w-3.5" aria-hidden="true" />
              <span>History ({revisions.length})</span>
            </Button>
          </>
        }
      />

      {notice ? (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-900"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
          <span>{notice}</span>
        </div>
      ) : null}
      {error ? (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-xs font-semibold text-destructive"
        >
          <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      ) : null}

      {/* Create New Page Drawer */}
      {showCreateModal ? (
        <form
          onSubmit={handleCreateNewPage}
          className="rounded-2xl border border-slate-blue-200 bg-ivory-50/80 p-5 shadow-subtle"
        >
          <h2 className="font-heading text-base font-bold text-slate-900">
            Create New Dynamic CMS Page
          </h2>
          <p className="text-xs text-slate-600">
            Reserved system paths (<code className="font-mono">admin, api, dashboard, search, login</code>) are automatically blocked.
          </p>
          <div className="mt-3 grid gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="new-page-title" className="block text-xs font-bold text-slate-700">
                Page Title *
              </label>
              <input
                id="new-page-title"
                type="text"
                required
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="e.g. RERA Compliance Guide"
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900"
              />
            </div>
            <div>
              <label htmlFor="new-page-slug" className="block text-xs font-bold text-slate-700">
                URL Slug *
              </label>
              <input
                id="new-page-slug"
                type="text"
                required
                value={newSlug}
                onChange={(e) => setNewSlug(e.target.value)}
                placeholder="e.g. rera-compliance"
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 font-mono text-xs text-slate-900"
              />
            </div>
            <div className="flex items-end gap-2">
              <button
                type="submit"
                disabled={busy}
                className="rounded-xl bg-burgundy-700 px-4 py-2 text-xs font-bold text-white shadow-subtle hover:bg-burgundy-800"
              >
                Create Draft Page
              </button>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700"
              >
                Cancel
              </button>
            </div>
          </div>
        </form>
      ) : null}

      {/* Mobile 3-View Mode Switcher (< lg) — Phase 44 Mobile CMS Page Builder */}
      <div
        role="tablist"
        aria-label="Mobile Page Builder Views"
        data-testid="mobile-page-builder-switcher"
        className="grid grid-cols-3 gap-1.5 rounded-xl border border-border bg-surface p-1.5 shadow-subtle lg:hidden"
      >
        {(
          [
            { id: "STRUCTURE", label: `Structure (${draft.sections.length})` },
            {
              id: "EDITOR",
              label: centerMode === "PREVIEW" ? "Visual Preview" : "Block Editor",
            },
            { id: "SETTINGS", label: "Page & SEO" },
          ] as const
        ).map((tab) => {
          const active = mobilePanel === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setMobilePanel(tab.id)}
              className={`min-h-[40px] rounded-lg px-2 py-2 text-xs font-semibold transition ${
                active
                  ? "bg-primary text-white shadow-subtle"
                  : "text-muted-foreground hover:bg-section hover:text-primary"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* 3-Panel Studio Layout (Mobile switches cleanly across 3 focused views; Desktop renders all 3 side-by-side) */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* LEFT PANEL: Page Selector + Section Stack + Add Section */}
        <div
          className={`space-y-5 lg:col-span-3 ${
            mobilePanel === "STRUCTURE" ? "block" : "hidden lg:block"
          }`}
        >
          {/* Page Selector */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <label
              htmlFor="studio-page-select"
              className="block text-xs font-bold uppercase tracking-wider text-slate-500"
            >
              Active Website Page ({pages.length})
            </label>
            <select
              id="studio-page-select"
              value={selectedPageId ?? ""}
              onChange={(e) => void loadPageDetail(e.target.value)}
              className="mt-2 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-900"
            >
              {pages.map((p) => (
                <option key={p.id} value={p.id}>
                  /{p.slug} — {p.title} ({p.status})
                </option>
              ))}
            </select>
            <div className="mt-3 flex items-center justify-between text-[11px] text-slate-500">
              <span>
                Status: <strong className="text-slate-800">{pageStatus}</strong>
              </span>
              <Link
                href={`/${draft.slug}?preview=1`}
                target="_blank"
                className="font-semibold text-burgundy-700 hover:underline"
              >
                Open Preview ↗
              </Link>
            </div>
          </div>

          {/* Section Stack List */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <h2 className="font-heading text-xs font-bold uppercase tracking-wider text-slate-500">
                Page Sections ({draft.sections.length})
              </h2>
            </div>
            <div className="mt-3 space-y-2">
              {draft.sections.map((sec, idx) => {
                const isSelected = idx === selectedSectionIdx;
                return (
                  <div
                    key={sec.key}
                    className={`rounded-xl border p-3 transition ${
                      isSelected
                        ? "border-burgundy-700 bg-burgundy-50/60"
                        : "border-p25-neutral-200 bg-ivory-50/50"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedSectionIdx(idx);
                          setCenterMode("EDITOR");
                          setMobilePanel("EDITOR");
                        }}
                        className="truncate text-left text-xs font-bold text-slate-900"
                      >
                        {idx + 1}. {sec.heading}
                      </button>
                      <span className="rounded bg-slate-200 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-700">
                        {sec.type}
                      </span>
                    </div>
                    <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px]">
                      <button
                        type="button"
                        onClick={() => handleMoveSection(idx, -1)}
                        disabled={idx === 0}
                        className="rounded border border-slate-300 bg-white px-1.5 py-0.5 text-slate-700 disabled:opacity-40"
                        title="Move Up"
                      >
                        ↑
                      </button>
                      <button
                        type="button"
                        onClick={() => handleMoveSection(idx, 1)}
                        disabled={idx === draft.sections.length - 1}
                        className="rounded border border-slate-300 bg-white px-1.5 py-0.5 text-slate-700 disabled:opacity-40"
                        title="Move Down"
                      >
                        ↓
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDuplicateSection(idx)}
                        className="rounded border border-slate-300 bg-white px-2 py-0.5 text-slate-700"
                      >
                        Duplicate
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggleSectionVisibility(idx)}
                        className={`rounded px-2 py-0.5 font-semibold ${
                          sec.isEnabled
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-slate-200 text-slate-600"
                        }`}
                      >
                        {sec.isEnabled ? "Visible" : "Hidden"}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteSection(idx)}
                        className="ml-auto text-rose-600 hover:underline"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Add Section Library */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <h2 className="font-heading text-xs font-bold uppercase tracking-wider text-slate-500">
              + Add Section to Page
            </h2>
            <div className="mt-2.5 grid grid-cols-1 gap-1.5">
              {SECTION_TEMPLATE_CATALOG.map((tmpl) => (
                <button
                  key={tmpl.type}
                  type="button"
                  onClick={() => handleAddSection(tmpl.type)}
                  className="flex items-center justify-between rounded-xl border border-p25-neutral-200 px-3 py-2 text-left text-xs font-semibold text-p25-neutral-800 hover:border-burgundy-700 hover:bg-burgundy-50/40"
                >
                  <span>{tmpl.label}</span>
                  <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-500">
                    {tmpl.category}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* CENTER PANEL: Visual Section Form Editor / Live Preview / Redirects */}
        <div
          className={`lg:col-span-6 ${
            mobilePanel === "EDITOR" ? "block" : "hidden lg:block"
          }`}
        >
          {centerMode === "PREVIEW" ? (
            <div className="space-y-4 rounded-2xl border border-border bg-section p-4 shadow-subtle">
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-primary px-4 py-2.5 text-xs text-primary-foreground">
                <div className="flex items-center gap-2">
                  <span className="font-semibold">
                    Live Draft Preview: <code className="font-mono text-blue-200">/{draft.slug}</code>
                  </span>
                  <span className="rounded-full bg-white/15 px-2 py-0.5 text-[10px] font-semibold">
                    {draft.sections.filter((s) => s.isEnabled).length} visible sections
                  </span>
                </div>

                <div className="flex items-center gap-1 rounded-lg bg-white/10 p-0.5" role="group" aria-label="Preview viewport size">
                  {(
                    [
                      { id: "desktop", label: "Desktop", icon: Monitor },
                      { id: "tablet", label: "Tablet", icon: Tablet },
                      { id: "mobile", label: "Mobile", icon: Smartphone },
                    ] as const
                  ).map((vp) => {
                    const VpIcon = vp.icon;
                    const active = previewViewport === vp.id;
                    return (
                      <button
                        key={vp.id}
                        type="button"
                        data-testid={`preview-viewport-${vp.id}`}
                        aria-pressed={active}
                        onClick={() => setPreviewViewport(vp.id)}
                        className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-semibold transition ${
                          active
                            ? "bg-white text-primary shadow-subtle"
                            : "text-white/80 hover:bg-white/10 hover:text-white"
                        }`}
                      >
                        <VpIcon className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{vp.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="overflow-x-auto pb-2">
                <div
                  data-testid="page-builder-preview-frame"
                  data-viewport={previewViewport}
                  className={`mx-auto overflow-hidden rounded-2xl border border-border bg-surface shadow-card transition-all duration-200 ${
                    previewViewport === "mobile"
                      ? "max-w-[390px]"
                      : previewViewport === "tablet"
                        ? "max-w-[768px]"
                        : "w-full"
                  }`}
                >
                  <div className="flex items-center justify-between border-b border-border bg-section/80 px-3.5 py-2 text-[11px] text-muted-foreground">
                    <span className="truncate font-mono">
                      https://property25.in/{draft.slug}
                    </span>
                    <Link
                      href={`/${draft.slug}?preview=1`}
                      target="_blank"
                      className="inline-flex shrink-0 items-center gap-1 font-semibold text-accent hover:underline"
                    >
                      <span>Open Tab</span>
                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </Link>
                  </div>
                  <div className="p-3 sm:p-4">
                    <CmsDynamicPageRenderer page={draft} />
                  </div>
                </div>
              </div>
            </div>
          ) : centerMode === "REDIRECTS" ? (
            <div className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div>
                <h2 className="font-heading text-lg font-bold text-slate-900">
                  Safe URL Redirects Manager
                </h2>
                <p className="text-xs text-slate-600">
                  Manage permanent (308) redirects when page slugs change. Self-redirects, loops, and reserved path overrides are automatically blocked.
                </p>
              </div>

              <form onSubmit={handleSaveRedirect} className="grid gap-3 sm:grid-cols-3">
                <input
                  type="text"
                  required
                  value={newRedirectSource}
                  onChange={(e) => setNewRedirectSource(e.target.value)}
                  placeholder="From path (e.g. /about-us)"
                  className="rounded-xl border border-slate-300 px-3 py-2 font-mono text-xs"
                />
                <input
                  type="text"
                  required
                  value={newRedirectDest}
                  onChange={(e) => setNewRedirectDest(e.target.value)}
                  placeholder="To path (e.g. /about)"
                  className="rounded-xl border border-slate-300 px-3 py-2 font-mono text-xs"
                />
                <button
                  type="submit"
                  disabled={busy}
                  className="rounded-xl bg-burgundy-700 px-4 py-2 text-xs font-bold text-white shadow-subtle hover:bg-burgundy-800"
                >
                  Save Redirect Rule
                </button>
              </form>

              <div className="divide-y divide-slate-200">
                {redirects.map((r) => (
                  <div key={r.id} className="flex items-center justify-between py-3 text-xs">
                    <div>
                      <span className="font-mono font-bold text-slate-900">{r.sourcePath}</span>
                      <span className="mx-2 text-slate-400">→</span>
                      <span className="font-mono font-bold text-burgundy-700">
                        {r.destinationPath}
                      </span>
                      <span className="ml-2 rounded bg-slate-100 px-1.5 py-0.5 text-[10px]">
                        HTTP {r.statusCode}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : activeSection ? (
            <div className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <div>
                  <span className="rounded bg-burgundy-50 px-2.5 py-1 font-mono text-xs font-bold text-burgundy-700">
                    {activeSection.type}
                  </span>
                  <h2 className="mt-1.5 font-heading text-lg font-bold text-slate-900">
                    Editing Section #{selectedSectionIdx + 1}: {activeSection.heading}
                  </h2>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="section-heading-input"
                    className="block text-xs font-bold text-slate-700"
                  >
                    Section Heading *
                  </label>
                  <input
                    id="section-heading-input"
                    type="text"
                    value={activeSection.heading ?? ""}
                    onChange={(e) => {
                      const copy = [...draft.sections];
                      copy[selectedSectionIdx] = {
                        ...activeSection,
                        heading: e.target.value,
                      } as CmsSectionInput;
                      updateSections(copy);
                    }}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900"
                  />
                </div>
                <div>
                  <label
                    htmlFor="section-key-input"
                    className="block text-xs font-bold text-slate-700"
                  >
                    Section Key *
                  </label>
                  <input
                    id="section-key-input"
                    type="text"
                    value={activeSection.key}
                    onChange={(e) => {
                      const copy = [...draft.sections];
                      copy[selectedSectionIdx] = {
                        ...activeSection,
                        key: e.target.value,
                      } as CmsSectionInput;
                      updateSections(copy);
                    }}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 font-mono text-xs text-slate-900"
                  />
                </div>
              </div>

              {/* Centralized Media Library Attachment Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
                <div>
                  <p className="text-xs font-bold text-slate-800">
                    Centralized Media Asset Attachment
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {activeSection.assetId ? (
                      <>
                        Linked <code className="font-mono font-semibold text-burgundy-700">{activeSection.assetId}</code> (reused across pages without duplicate upload)
                      </>
                    ) : (
                      "Select or upload an image/video from the Media Library to bind assetId & URL."
                    )}
                  </p>
                </div>
                <MediaPickerTriggerButton
                  label="Select / Upload Media Asset"
                  selectionMode={activeSection.type === "VIDEO_SECTION" ? "video" : "single-image"}
                  defaultPurpose="CMS_CONTENT_IMAGE"
                  onAssetSelected={(asset) => {
                    const copy = [...draft.sections];
                    const nextPayload: Record<string, unknown> = {
                      ...(activeSection.payload as Record<string, unknown>),
                    };
                    if (
                      activeSection.type === "HERO" ||
                      activeSection.type === "SPLIT_HERO" ||
                      activeSection.type === "TEXT_IMAGE"
                    ) {
                      nextPayload.imageUrl = asset.publicUrl;
                      nextPayload.imageAlt =
                        asset.altText || asset.displayName || activeSection.heading || "Section image";
                    } else if (activeSection.type === "IMAGE") {
                      nextPayload.url = asset.publicUrl;
                      nextPayload.alt =
                        asset.altText || asset.displayName || activeSection.heading || "Section image";
                    } else if (activeSection.type === "VIDEO_SECTION") {
                      if (asset.type === "VIDEO") {
                        nextPayload.videoUrl = asset.publicUrl;
                      } else {
                        nextPayload.posterImageUrl = asset.publicUrl;
                        nextPayload.posterAlt = asset.altText || asset.displayName || "Walkthrough cover";
                      }
                    } else if (activeSection.type === "IMAGE_GALLERY") {
                      const prevImages = Array.isArray(nextPayload.images)
                        ? [...(nextPayload.images as Array<Record<string, unknown>>)]
                        : [];
                      prevImages.push({
                        imageUrl: asset.publicUrl,
                        alt: asset.altText || asset.displayName || "Gallery image",
                        caption: asset.caption || asset.displayName || "",
                      });
                      nextPayload.images = prevImages;
                    }
                    copy[selectedSectionIdx] = {
                      ...activeSection,
                      assetId: asset.id,
                      payload: nextPayload,
                    } as CmsSectionInput;
                    updateSections(copy);
                  }}
                />
              </div>

              {/* Structured Payload JSON Editor with Schema Validation */}
              <div>
                <label
                  htmlFor="section-payload-editor"
                  className="block text-xs font-bold text-slate-700"
                >
                  Structured Section Payload (Schema-Validated for {activeSection.type})
                </label>
                <textarea
                  id="section-payload-editor"
                  rows={14}
                  value={JSON.stringify(activeSection.payload, null, 2)}
                  onChange={(e) => {
                    try {
                      const parsedPayload = JSON.parse(e.target.value);
                      const copy = [...draft.sections];
                      copy[selectedSectionIdx] = {
                        ...activeSection,
                        payload: parsedPayload,
                      } as CmsSectionInput;
                      updateSections(copy);
                      setError(null);
                    } catch {
                      // Allow intermediate typing
                    }
                  }}
                  className="mt-1.5 w-full rounded-xl border border-slate-300 bg-slate-950 p-4 font-mono text-xs leading-relaxed text-emerald-300"
                />
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center">
              <p className="font-heading text-base font-bold text-slate-900">
                No sections in this page yet
              </p>
              <p className="mt-1 text-xs text-slate-600">
                Choose any section template from the left panel to add it to this page.
              </p>
            </div>
          )}
        </div>

        {/* RIGHT PANEL: Page SEO & Metadata + Revision History */}
        <div
          className={`space-y-5 lg:col-span-3 ${
            mobilePanel === "SETTINGS" ? "block" : "hidden lg:block"
          }`}
        >
          <div className="space-y-4 rounded-2xl border border-border bg-surface p-5 shadow-subtle">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Page Metadata &amp; SEO
              </h2>
              <AdminStatusBadge status={pageStatus} />
            </div>

            <div>
              <label htmlFor="page-meta-title" className="block text-xs font-bold text-primary">
                Page Title
              </label>
              <input
                id="page-meta-title"
                type="text"
                value={draft.title}
                onChange={(e) => {
                  setDraft((p) => ({ ...p, title: e.target.value }));
                  setSaveStatus("unsaved");
                }}
                className="mt-1 w-full rounded-xl border border-border bg-surface px-3 py-2 text-xs text-foreground focus:border-accent focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="page-meta-slug" className="block text-xs font-bold text-primary">
                URL Slug
              </label>
              <input
                id="page-meta-slug"
                type="text"
                value={draft.slug}
                onChange={(e) => {
                  setDraft((p) => ({ ...p, slug: e.target.value }));
                  setSaveStatus("unsaved");
                }}
                className="mt-1 w-full rounded-xl border border-border bg-surface px-3 py-2 font-mono text-xs text-foreground focus:border-accent focus:outline-none"
              />
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label htmlFor="page-seo-title" className="block text-xs font-bold text-primary">
                  SEO Title
                </label>
                <span
                  className={`text-[10px] font-semibold ${
                    seoTitleLen === 0 || seoTitleLen > 65 ? "text-amber-700" : "text-emerald-700"
                  }`}
                >
                  {seoTitleLen}/70
                </span>
              </div>
              <input
                id="page-seo-title"
                type="text"
                maxLength={70}
                value={draft.seoTitle ?? ""}
                onChange={(e) => {
                  setDraft((p) => ({ ...p, seoTitle: e.target.value }));
                  setSaveStatus("unsaved");
                }}
                className="mt-1 w-full rounded-xl border border-border bg-surface px-3 py-2 text-xs text-foreground focus:border-accent focus:outline-none"
              />
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label htmlFor="page-seo-desc" className="block text-xs font-bold text-primary">
                  Meta Description
                </label>
                <span
                  className={`text-[10px] font-semibold ${
                    seoDescLen === 0 || seoDescLen > 155 ? "text-amber-700" : "text-emerald-700"
                  }`}
                >
                  {seoDescLen}/160
                </span>
              </div>
              <textarea
                id="page-seo-desc"
                rows={3}
                maxLength={160}
                value={draft.seoDescription ?? ""}
                onChange={(e) => {
                  setDraft((p) => ({ ...p, seoDescription: e.target.value }));
                  setSaveStatus("unsaved");
                }}
                className="mt-1 w-full rounded-xl border border-border bg-surface px-3 py-2 text-xs text-foreground focus:border-accent focus:outline-none"
              />
            </div>

            {/* Illustrative Search Engine Snippet Preview */}
            <div
              data-testid="page-seo-snippet-preview"
              className="rounded-xl border border-border bg-section p-3.5"
            >
              <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                <Search className="h-3 w-3 text-accent" aria-hidden="true" />
                <span>Illustrative Search Result Preview</span>
              </div>
              <p className="mt-2 truncate font-mono text-[11px] text-emerald-800">
                https://property25.in/{draft.slug}
              </p>
              <p className="mt-0.5 line-clamp-1 text-sm font-semibold text-blue-700">
                {effectiveSeoTitle}
              </p>
              <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-muted-foreground">
                {effectiveSeoDesc}
              </p>
              {seoTitleLen === 0 || seoDescLen === 0 ? (
                <p className="mt-2 flex items-center gap-1 text-[10px] font-medium text-amber-800">
                  <AlertTriangle className="h-3 w-3 shrink-0" aria-hidden="true" />
                  <span>Fill SEO title and meta description before publishing.</span>
                </p>
              ) : null}
            </div>

            <label className="flex items-center gap-2 text-xs font-semibold text-primary">
              <input
                type="checkbox"
                checked={Boolean(draft.noIndex)}
                onChange={(e) => {
                  setDraft((p) => ({ ...p, noIndex: e.target.checked }));
                  setSaveStatus("unsaved");
                }}
              />
              <span>NoIndex (Exclude from Search Engines)</span>
            </label>

            <div className="border-t border-border pt-3">
              <button
                type="button"
                disabled={busy}
                onClick={handleUnpublishPage}
                className="w-full rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-900 hover:bg-amber-100 disabled:opacity-50"
              >
                Unpublish Page
              </button>
            </div>
          </div>

          {/* Revision History Summary Card */}
          <div className="rounded-2xl border border-border bg-surface p-5 shadow-subtle">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Revision History ({revisions.length})
              </h2>
              <button
                type="button"
                onClick={() => setHistoryDrawerOpen(true)}
                className="text-[11px] font-semibold text-accent hover:underline"
              >
                Open Drawer
              </button>
            </div>
            <div className="mt-3 space-y-2">
              {revisions.length === 0 ? (
                <p className="text-xs text-muted-foreground">
                  Revisions appear automatically after saving or publishing drafts.
                </p>
              ) : (
                revisions.slice(0, 5).map((rev) => (
                  <div
                    key={rev.id}
                    className="flex items-center justify-between rounded-xl border border-border bg-section/60 p-2.5 text-xs"
                  >
                    <div className="min-w-0">
                      <span className="font-bold text-primary">v{rev.revisionNumber}</span>
                      <span className="ml-1.5 text-[11px] text-muted-foreground">{rev.event}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setConfirmRestoreId(rev.id);
                        setHistoryDrawerOpen(true);
                      }}
                      className="shrink-0 font-semibold text-accent hover:underline"
                    >
                      Restore
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Revision History Slide-Over Drawer */}
      <AdminSlideDrawer
        open={historyDrawerOpen}
        onClose={() => {
          setHistoryDrawerOpen(false);
          setConfirmRestoreId(null);
        }}
        title="Page Revision History"
        subtitle={`/${draft.slug} · Current draft v${version}${publishedVersion ? ` · Published v${publishedVersion}` : ""}`}
        badge={<AdminStatusBadge status={pageStatus} />}
        widthClassName="max-w-lg"
        testId="page-revisions-drawer"
      >
        <div className="space-y-4">
          <p className="rounded-xl border border-border bg-section p-3 text-xs leading-relaxed text-muted-foreground">
            Restoring a previous revision copies its content into a new draft version so you can review and publish safely without erasing revision history.
          </p>

          {revisions.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border p-8 text-center text-xs text-muted-foreground">
              No saved revisions recorded for this page yet.
            </div>
          ) : (
            <div className="space-y-2.5">
              {revisions.map((rev) => {
                const isConfirming = confirmRestoreId === rev.id;
                return (
                  <div
                    key={rev.id}
                    className="rounded-xl border border-border bg-surface p-3.5 shadow-subtle"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-display text-sm font-bold text-primary">
                            Version v{rev.revisionNumber}
                          </span>
                          <span className="rounded-md bg-section px-2 py-0.5 font-mono text-[10px] font-semibold text-muted-foreground">
                            {rev.event}
                          </span>
                        </div>
                        <p className="mt-1 text-[11px] text-muted-foreground" suppressHydrationWarning>
                          {new Date(rev.createdAt).toLocaleString("en-IN", {
                            timeZone: "Asia/Kolkata",
                          })}
                        </p>
                      </div>

                      {!isConfirming ? (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={busy}
                          onClick={() => setConfirmRestoreId(rev.id)}
                          className="h-8 gap-1.5 text-xs"
                        >
                          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Restore</span>
                        </Button>
                      ) : null}
                    </div>

                    {isConfirming ? (
                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-200 bg-amber-50 p-2.5 text-xs">
                        <span className="font-medium text-amber-900">
                          Restore v{rev.revisionNumber} into current draft?
                        </span>
                        <div className="flex items-center gap-1.5">
                          <Button
                            type="button"
                            size="sm"
                            variant="accent"
                            disabled={busy}
                            onClick={() => void handleRestoreRevision(rev.id)}
                            className="h-7 px-2.5 text-xs"
                          >
                            Confirm Restore
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => setConfirmRestoreId(null)}
                            className="h-7 px-2.5 text-xs"
                          >
                            Cancel
                          </Button>
                        </div>
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </AdminSlideDrawer>
    </div>
  );
}
