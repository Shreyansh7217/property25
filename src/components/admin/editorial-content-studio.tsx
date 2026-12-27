"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  Plus,
  Search,
  X,
} from "lucide-react";
import { AdminStatusBadge } from "@/components/admin/admin-primitives";
import { CmsStatusPill, type CmsSaveStatus } from "@/components/admin/cms-save-bar";
import { MediaPickerTriggerButton } from "@/components/media/global-media-picker";
import { EditorialBlocksRenderer } from "@/components/website/editorial-blocks-renderer";
import { Button } from "@/components/ui/button";
import type {
  EditorialBlockInput,
  EditorialContentTypeValue,
  EditorialStatusValue,
} from "@/validations/website-content";

const CURATED_COVER_IMAGES = [
  { label: "Mumbai Coastal Skyline", url: "/images/cities/mumbai.jpg" },
  { label: "Bengaluru Boulevard", url: "/images/cities/bengaluru.jpg" },
  { label: "Gurugram Cyber Hub", url: "/images/cities/gurugram.jpg" },
  { label: "Hyderabad Golden Hour", url: "/images/cities/hyderabad.jpg" },
  { label: "Pune Residential Avenue", url: "/images/cities/pune.jpg" },
  { label: "Noida Expressway", url: "/images/cities/noida.jpg" },
  { label: "Luxury Apartments", url: "/images/categories/residential-apartments.jpg" },
  { label: "Villas & Row Houses", url: "/images/categories/independent-villas.jpg" },
  { label: "Commercial Grade-A Offices", url: "/images/categories/commercial-offices.jpg" },
  { label: "Plots & Land", url: "/images/categories/land-plots.jpg" },
];

interface AdminArticleListItem {
  id: string;
  contentType: EditorialContentTypeValue;
  slug: string;
  title: string;
  excerpt: string;
  status: EditorialStatusValue;
  isFeatured: boolean;
  isDemoContent: boolean;
  readingTimeMinutes: number;
  categoryId: string;
  categoryName: string;
  categorySlug: string;
  coverImageUrl: string | null;
  version: number;
  publishedAt: string | null;
  updatedAt: string;
}

interface AdminCategoryItem {
  id: string;
  contentType: EditorialContentTypeValue;
  name: string;
  slug: string;
  description: string | null;
  displayOrder: number;
  isVisible: boolean;
}

interface AdminTagItem {
  id: string;
  name: string;
  slug: string;
}

export function EditorialContentStudio({
  initialMode = "ARTICLES",
  initialArticleId = null,
  startInCreateMode = false,
}: {
  initialMode?: "ARTICLES" | "CATEGORIES" | "TAGS" | "FAQS";
  initialArticleId?: string | null;
  startInCreateMode?: boolean;
}) {
  const [activeTab, setActiveTab] = useState<"ARTICLES" | "CATEGORIES" | "TAGS" | "FAQS">(
    initialMode
  );
  const [articles, setArticles] = useState<AdminArticleListItem[]>([]);
  const [categories, setCategories] = useState<AdminCategoryItem[]>([]);
  const [tags, setTags] = useState<AdminTagItem[]>([]);
  const [typeFilter, setTypeFilter] = useState<string>("ALL");
  const [articleSearch, setArticleSearch] = useState<string>("");
  const [saveStatus, setSaveStatus] = useState<CmsSaveStatus>("idle");

  const [selectedArticleId, setSelectedArticleId] = useState<string | null>(initialArticleId);
  const [isCreatingNew, setIsCreatingNew] = useState<boolean>(startInCreateMode);
  const [expectedVersion, setExpectedVersion] = useState<number>(1);

  // Article form state
  const [contentType, setContentType] = useState<EditorialContentTypeValue>("BLOG");
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [excerpt, setExcerpt] = useState("");
  const [summary, setSummary] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [selectedTagIds, setSelectedTagIds] = useState<string[]>([]);
  const [coverImageUrl, setCoverImageUrl] = useState("/images/cities/mumbai.jpg");
  const [coverImageAlt, setCoverImageAlt] = useState("Editorial cover illustration");
  const [coverAssetId, setCoverAssetId] = useState<string | null>(null);
  const [readingTimeMinutes, setReadingTimeMinutes] = useState(5);
  const [authorName, setAuthorName] = useState("property25 Editorial Desk");
  const [authorRole, setAuthorRole] = useState("Market Research & Legal Guide Team");
  const [status, setStatus] = useState<EditorialStatusValue>("DRAFT");
  const [isFeatured, setIsFeatured] = useState(false);
  const [seoTitle, setSeoTitle] = useState("");
  const [seoDescription, setSeoDescription] = useState("");
  const [structuredBlocks, setStructuredBlocks] = useState<EditorialBlockInput[]>([
    { id: "blk_init_1", type: "heading", level: 2, text: "Key Overview" },
    {
      id: "blk_init_2",
      type: "paragraph",
      text: "Provide clear, accurate guidance tailored for Indian property seekers and owners.",
    },
  ]);

  // Category & Tag quick forms
  const [catName, setCatName] = useState("");
  const [catSlug, setCatSlug] = useState("");
  const [catType, setCatType] = useState<EditorialContentTypeValue>("BLOG");
  const [catDesc, setCatDesc] = useState("");

  const [tagName, setTagName] = useState("");
  const [tagSlug, setTagSlug] = useState("");

  // FAQ state
  const [faqCategories, setFaqCategories] = useState<
    Array<{ id: string; slug: string; name: string }>
  >([]);
  const [faqItems, setFaqItems] = useState<
    Array<{
      id: string;
      categoryId: string;
      categoryName: string;
      question: string;
      answer: string;
      isPublished: boolean;
    }>
  >([]);
  const [newFaqCatId, setNewFaqCatId] = useState("");
  const [newFaqQuestion, setNewFaqQuestion] = useState("");
  const [newFaqAnswer, setNewFaqAnswer] = useState("");

  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadArticleDetail = useCallback(async (id: string) => {
    const res = await fetch(`/api/admin/content/articles/${id}`, { cache: "no-store" });
    const body = await res.json();
    if (!res.ok || !body?.data) return;
    const art = body.data;
    setSelectedArticleId(art.id);
    setIsCreatingNew(false);
    setExpectedVersion(art.version ?? 1);
    setContentType(art.contentType);
    setTitle(art.title);
    setSlug(art.slug);
    setExcerpt(art.excerpt);
    setSummary(art.summary ?? "");
    setCategoryId(art.categoryId);
    setSelectedTagIds(art.tagIds ?? []);
    setCoverImageUrl(art.coverImageUrl ?? "/images/cities/mumbai.jpg");
    setCoverImageAlt(art.coverImageAlt ?? art.title);
    setCoverAssetId(art.coverAssetId ?? null);
    setReadingTimeMinutes(art.readingTimeMinutes ?? 5);
    setAuthorName(art.authorName ?? "property25 Editorial Desk");
    setAuthorRole(art.authorRole ?? "Editorial Team");
    setStatus(art.status);
    setIsFeatured(Boolean(art.isFeatured));
    setSeoTitle(art.seoTitle ?? "");
    setSeoDescription(art.seoDescription ?? "");
    setStructuredBlocks(art.structuredBlocks ?? []);
    setSaveStatus("idle");
  }, []);

  const loadEditorialData = useCallback(
    async (preferId?: string | null) => {
      try {
        const res = await fetch("/api/admin/content/articles?pageSize=50", { cache: "no-store" });
        const body = await res.json();
        if (!res.ok || !body?.data) return;
        const { items, categories: cats, tags: tgs } = body.data;
        setArticles(items ?? []);
        setCategories(cats ?? []);
        setTags(tgs ?? []);
        if (!categoryId && cats?.[0]?.id) {
          setCategoryId(cats[0].id);
        }

        if (!startInCreateMode) {
          const target = preferId ?? selectedArticleId ?? items?.[0]?.id ?? null;
          if (target) {
            await loadArticleDetail(target);
          }
        }
      } catch {
        // Ignore in offline tests
      }
    },
    [categoryId, loadArticleDetail, selectedArticleId, startInCreateMode]
  );

  const loadFaqsData = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/content/faqs", { cache: "no-store" });
      const body = await res.json();
      if (res.ok && body?.data) {
        setFaqCategories(body.data.categories ?? []);
        setFaqItems(body.data.items ?? []);
        if (!newFaqCatId && body.data.categories?.[0]?.id) {
          setNewFaqCatId(body.data.categories[0].id);
        }
      }
    } catch {
      // Ignore
    }
  }, [newFaqCatId]);

  useEffect(() => {
    void loadEditorialData(initialArticleId);
    void loadFaqsData();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  function startNewArticleDraft(type: EditorialContentTypeValue = "BLOG") {
    setIsCreatingNew(true);
    setSelectedArticleId(null);
    setContentType(type);
    setTitle("");
    setSlug("");
    setExcerpt("");
    setSummary("");
    const matchingCat = categories.find((c) => c.contentType === type);
    if (matchingCat) setCategoryId(matchingCat.id);
    setSelectedTagIds([]);
    setCoverAssetId(null);
    setStatus("DRAFT");
    setIsFeatured(false);
    setStructuredBlocks([
      { id: "blk_new_1", type: "heading", level: 2, text: "Introduction" },
      {
        id: "blk_new_2",
        type: "paragraph",
        text: "Write structured, practical real estate guidance here.",
      },
    ]);
  }

  async function handleSaveArticle(targetStatus: EditorialStatusValue) {
    setBusy(true);
    setSaveStatus(targetStatus === "PUBLISHED" ? "publishing" : "saving");
    setError(null);
    setNotice(null);

    try {
      const payload = {
        contentType,
        slug: slug.trim().toLowerCase(),
        title: title.trim(),
        excerpt: excerpt.trim(),
        summary: summary.trim() || null,
        structuredBlocks,
        coverImageUrl: coverImageUrl.trim() || null,
        coverImageAlt: coverImageAlt.trim() || null,
        coverAssetId,
        readingTimeMinutes: Number(readingTimeMinutes) || 5,
        categoryId,
        tagIds: selectedTagIds,
        authorName,
        authorRole,
        status: targetStatus,
        isFeatured,
        isDemoContent: false,
        seoTitle: seoTitle.trim() || null,
        seoDescription: seoDescription.trim() || null,
        noIndex: false,
        ...(selectedArticleId && !isCreatingNew ? { expectedVersion } : {}),
      };

      const url =
        selectedArticleId && !isCreatingNew
          ? `/api/admin/content/articles/${selectedArticleId}`
          : "/api/admin/content/articles";
      const method = selectedArticleId && !isCreatingNew ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const body = await res.json();
      if (!res.ok) {
        setError(body?.error?.message ?? "Failed to save editorial article.");
        setSaveStatus("failed");
        return;
      }

      setStatus(targetStatus);
      setNotice(
        `Article "${title}" saved as ${targetStatus} (v${body.data.version}).`
      );
      await loadEditorialData(body.data.id);
      setSaveStatus(targetStatus === "PUBLISHED" ? "published" : "saved");
    } catch {
      setError("Network error while saving article.");
      setSaveStatus("failed");
    } finally {
      setBusy(false);
    }
  }

  async function handleSaveCategory(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/content/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contentType: catType,
          name: catName.trim(),
          slug: catSlug.trim().toLowerCase(),
          description: catDesc.trim() || null,
          displayOrder: categories.length + 1,
          isVisible: true,
        }),
      });
      const body = await res.json();
      if (!res.ok) {
        setError(body?.error?.message ?? "Failed to save category.");
        return;
      }
      setCatName("");
      setCatSlug("");
      setCatDesc("");
      setNotice("Saved editorial category.");
      await loadEditorialData();
    } finally {
      setBusy(false);
    }
  }

  async function handleSaveTag(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/content/tags", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: tagName.trim(),
          slug: tagSlug.trim().toLowerCase(),
        }),
      });
      const body = await res.json();
      if (!res.ok) {
        setError(body?.error?.message ?? "Failed to save tag.");
        return;
      }
      setTagName("");
      setTagSlug("");
      setNotice("Saved editorial tag.");
      await loadEditorialData();
    } finally {
      setBusy(false);
    }
  }

  async function handleCreateFaq(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/content/faqs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: "item",
          categoryId: newFaqCatId,
          question: newFaqQuestion.trim(),
          answer: newFaqAnswer.trim(),
          displayOrder: faqItems.length + 1,
          isPublished: true,
          isFeatured: false,
          pageScopes: ["faq", "help"],
        }),
      });
      const body = await res.json();
      if (!res.ok) {
        setError(body?.error?.message ?? "Failed to create FAQ.");
        return;
      }
      setNewFaqQuestion("");
      setNewFaqAnswer("");
      setNotice("Published new FAQ entry.");
      await loadFaqsData();
    } finally {
      setBusy(false);
    }
  }

  const filteredArticles = articles.filter((a) => {
    if (typeFilter !== "ALL" && a.contentType !== typeFilter) return false;
    const q = articleSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      a.title.toLowerCase().includes(q) ||
      a.slug.toLowerCase().includes(q) ||
      a.categoryName.toLowerCase().includes(q)
    );
  });
  const matchingCategories = categories.filter((c) => c.contentType === contentType);
  const articlePreviewPrefix =
    contentType === "GUIDE" ? "/guides/" : contentType === "HELP" ? "/help/" : "/blog/";

  return (
    <div className="space-y-6">
      {/* Header & Mode Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border bg-surface p-5 shadow-subtle">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-accent">
            Editorial Content Platform &amp; Knowledge CMS
          </span>
          <h2 className="mt-1 font-display text-2xl font-bold text-primary">
            Blog, Property Guides, Help Center &amp; Shared FAQs
          </h2>
          <p className="text-xs text-muted-foreground">
            Create and publish structured articles, step-by-step buyer/owner/broker playbooks, Help Center docs, categories, tags, and FAQs.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {(["ARTICLES", "CATEGORIES", "TAGS", "FAQS"] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveTab(tab)}
              className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                activeTab === tab
                  ? "bg-primary text-primary-foreground shadow-subtle"
                  : "border border-border bg-surface text-muted-foreground hover:bg-surface-muted hover:text-foreground"
              }`}
            >
              {tab === "ARTICLES"
                ? `Articles (${articles.length})`
                : tab === "CATEGORIES"
                  ? `Categories (${categories.length})`
                  : tab === "TAGS"
                    ? `Tags (${tags.length})`
                    : `FAQs (${faqItems.length})`}
            </button>
          ))}
        </div>
      </div>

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

      {activeTab === "ARTICLES" ? (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Article List Sidebar */}
          <div className="min-w-0 space-y-3.5 rounded-xl border border-border bg-surface p-4 shadow-subtle lg:col-span-4">
            <div className="flex items-center justify-between gap-2">
              <Button
                type="button"
                variant="accent"
                size="sm"
                onClick={() => {
                  startNewArticleDraft("BLOG");
                  setSaveStatus("unsaved");
                }}
                className="gap-1.5 text-xs"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>New Article / Guide</span>
              </Button>
              <select
                aria-label="Filter by Content Type"
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                className="h-9 rounded-lg border border-border bg-surface px-2.5 text-xs font-semibold text-foreground outline-none focus:border-accent"
              >
                <option value="ALL">All Types</option>
                <option value="BLOG">Blog</option>
                <option value="GUIDE">Guides</option>
                <option value="HELP">Help Center</option>
              </select>
            </div>

            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <input
                type="search"
                aria-label="Search editorial articles"
                value={articleSearch}
                onChange={(e) => setArticleSearch(e.target.value)}
                placeholder="Search articles, guides, slugs..."
                className="h-9 w-full rounded-lg border border-border bg-section/60 pl-8 pr-8 text-xs text-foreground outline-none focus:border-accent focus:bg-surface"
              />
              {articleSearch ? (
                <button
                  type="button"
                  aria-label="Clear article search"
                  onClick={() => setArticleSearch("")}
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-muted-foreground hover:text-foreground"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              ) : null}
            </div>

            <div className="max-h-[660px] space-y-2 overflow-y-auto pr-1">
              {filteredArticles.length === 0 ? (
                <div className="rounded-xl border border-dashed border-border bg-section/40 p-6 text-center text-xs text-muted-foreground">
                  No articles match your filter.
                </div>
              ) : (
                filteredArticles.map((art) => {
                  const isSelected = !isCreatingNew && selectedArticleId === art.id;
                  return (
                    <button
                      key={art.id}
                      type="button"
                      onClick={() => void loadArticleDetail(art.id)}
                      className={`w-full rounded-xl border p-3 text-left transition ${
                        isSelected
                          ? "border-accent bg-accent-subtle/40"
                          : "border-border bg-surface hover:bg-section/60"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-[10px] font-bold uppercase">
                        <span className="truncate text-accent">
                          {art.contentType} • {art.categoryName}
                        </span>
                        <AdminStatusBadge status={art.status} className="text-[10px]" />
                      </div>
                      <p className="mt-1.5 font-display text-xs font-bold text-primary">
                        {art.title}
                      </p>
                      <p className="mt-0.5 truncate font-mono text-[11px] text-muted-foreground">
                        /{art.slug}
                      </p>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Article Editor */}
          <div className="min-w-0 space-y-6 rounded-xl border border-border bg-surface p-6 shadow-subtle lg:col-span-8">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="truncate font-display text-lg font-bold text-primary">
                    {isCreatingNew ? "Create New Editorial Entry" : `Editing: ${title}`}
                  </h2>
                  <CmsStatusPill
                    status={saveStatus}
                    draftVersion={expectedVersion}
                    publishedVersion={status === "PUBLISHED" ? expectedVersion : null}
                  />
                </div>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Status: <strong className="text-foreground">{status}</strong> • Version v{expectedVersion}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={busy}
                  onClick={() => void handleSaveArticle("DRAFT")}
                >
                  Save as Draft
                </Button>
                <Button
                  type="button"
                  variant="accent"
                  size="sm"
                  disabled={busy}
                  onClick={() => void handleSaveArticle("PUBLISHED")}
                >
                  Publish Live
                </Button>
                {!isCreatingNew ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={busy}
                    onClick={() => void handleSaveArticle("ARCHIVED")}
                    className="border-destructive/30 text-destructive hover:bg-destructive/10"
                  >
                    Archive
                  </Button>
                ) : null}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label htmlFor="art-type" className="block text-xs font-bold text-slate-700">
                  Content Type
                </label>
                <select
                  id="art-type"
                  value={contentType}
                  onChange={(e) => {
                    const nextType = e.target.value as EditorialContentTypeValue;
                    setContentType(nextType);
                    const firstCat = categories.find((c) => c.contentType === nextType);
                    if (firstCat) setCategoryId(firstCat.id);
                  }}
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-900"
                >
                  <option value="BLOG">Blog Article (/blog)</option>
                  <option value="GUIDE">Property Guide (/guides)</option>
                  <option value="HELP">Help Center Doc (/help)</option>
                </select>
              </div>

              <div>
                <label htmlFor="art-cat" className="block text-xs font-bold text-slate-700">
                  Category *
                </label>
                <select
                  id="art-cat"
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-900"
                >
                  {matchingCategories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="art-read-time" className="block text-xs font-bold text-slate-700">
                  Reading Time (mins)
                </label>
                <input
                  id="art-read-time"
                  type="number"
                  min={1}
                  max={60}
                  value={readingTimeMinutes}
                  onChange={(e) => setReadingTimeMinutes(Number(e.target.value))}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-900"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="art-title" className="block text-xs font-bold text-slate-700">
                  Title *
                </label>
                <input
                  id="art-title"
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Article or Guide Title"
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900"
                />
              </div>
              <div>
                <label htmlFor="art-slug" className="block text-xs font-bold text-slate-700">
                  URL Slug *
                </label>
                <input
                  id="art-slug"
                  type="text"
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  placeholder="rera-verification-checklist"
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 font-mono text-xs text-slate-900"
                />
              </div>
            </div>

            <div>
              <label htmlFor="art-excerpt" className="block text-xs font-bold text-slate-700">
                Excerpt / Card Summary *
              </label>
              <textarea
                id="art-excerpt"
                rows={2}
                value={excerpt}
                onChange={(e) => setExcerpt(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-900"
              />
            </div>

            {/* Cover Image Selector */}
            <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/60 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="text-xs font-bold text-slate-800">
                    Article Cover Media Asset
                  </span>
                  {coverAssetId ? (
                    <span className="ml-2 rounded bg-emerald-100 px-2 py-0.5 font-mono text-[10px] font-semibold text-emerald-800">
                      Linked Asset ID: {coverAssetId}
                    </span>
                  ) : null}
                </div>
                <MediaPickerTriggerButton
                  label="Browse / Upload in Media Library"
                  defaultPurpose={contentType === "GUIDE" ? "GUIDE_IMAGE" : "BLOG_COVER"}
                  onAssetSelected={(asset) => {
                    setCoverImageUrl(asset.publicUrl);
                    setCoverAssetId(asset.id);
                    setCoverImageAlt(asset.altText || title || asset.displayName || "Editorial cover");
                  }}
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="art-cover-preset" className="block text-xs font-bold text-slate-700">
                    Choose Curated Media Asset
                  </label>
                  <select
                    id="art-cover-preset"
                    value={coverImageUrl}
                    onChange={(e) => {
                      setCoverImageUrl(e.target.value);
                      setCoverAssetId(null);
                    }}
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900"
                  >
                    {CURATED_COVER_IMAGES.map((img) => (
                      <option key={img.url} value={img.url}>
                        {img.label} ({img.url})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="art-cover-url" className="block text-xs font-bold text-slate-700">
                    Cover Image Path or HTTPS URL
                  </label>
                  <input
                    id="art-cover-url"
                    type="text"
                    value={coverImageUrl}
                    onChange={(e) => setCoverImageUrl(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 font-mono text-xs text-slate-900"
                  />
                </div>
              </div>
            </div>

            {/* Structured Blocks Editor + Live Preview */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label
                  htmlFor="art-blocks-json"
                  className="block text-xs font-bold text-slate-700"
                >
                  Structured Editorial Blocks (Heading, Paragraph, Callout, Checklist, Table, Image, CTA)
                </label>
                <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                  <MediaPickerTriggerButton
                    label="+ Image Block from Media Library"
                    defaultPurpose="CMS_CONTENT_IMAGE"
                    onAssetSelected={(asset) => {
                      setStructuredBlocks((b) => [
                        ...b,
                        {
                          id: `blk_${Date.now()}_img`,
                          type: "image",
                          url: asset.publicUrl,
                          alt: asset.altText || asset.displayName || "Editorial illustration",
                          caption: asset.caption || undefined,
                        },
                      ]);
                    }}
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setStructuredBlocks((b) => [
                        ...b,
                        {
                          id: `blk_${Date.now()}_h`,
                          type: "heading",
                          level: 2,
                          text: "New Section Heading",
                        },
                      ])
                    }
                    className="rounded border border-slate-300 px-2 py-1 font-semibold text-slate-700"
                  >
                    + Heading
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setStructuredBlocks((b) => [
                        ...b,
                        {
                          id: `blk_${Date.now()}_p`,
                          type: "paragraph",
                          text: "Additional paragraph content.",
                        },
                      ])
                    }
                    className="rounded border border-slate-300 px-2 py-1 font-semibold text-slate-700"
                  >
                    + Paragraph
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setStructuredBlocks((b) => [
                        ...b,
                        {
                          id: `blk_${Date.now()}_c`,
                          type: "checklist",
                          title: "Verification Checklist",
                          items: ["First verification item", "Second verification item"],
                        },
                      ])
                    }
                    className="rounded border border-slate-300 px-2 py-1 font-semibold text-slate-700"
                  >
                    + Checklist
                  </button>
                </div>
              </div>
              <textarea
                id="art-blocks-json"
                rows={10}
                value={JSON.stringify(structuredBlocks, null, 2)}
                onChange={(e) => {
                  try {
                    const parsed = JSON.parse(e.target.value);
                    if (Array.isArray(parsed)) setStructuredBlocks(parsed);
                  } catch {
                    // Allow typing
                  }
                }}
                className="w-full rounded-xl border border-slate-300 bg-slate-950 p-4 font-mono text-xs text-emerald-300"
              />
            </div>

            {/* SEO Metadata & Illustrative Snippet Preview */}
            <div className="space-y-3 rounded-xl border border-border bg-section/60 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-display text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  Article SEO Metadata &amp; Search Snippet
                </h3>
                <span className="text-[11px] text-muted-foreground">
                  Illustrative preview · Title {seoTitle.trim().length}/70 · Desc{" "}
                  {seoDescription.trim().length}/160
                </span>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="art-seo-title" className="block text-xs font-bold text-primary">
                    SEO Title
                  </label>
                  <input
                    id="art-seo-title"
                    type="text"
                    maxLength={70}
                    value={seoTitle}
                    onChange={(e) => {
                      setSeoTitle(e.target.value);
                      setSaveStatus("unsaved");
                    }}
                    placeholder={title || "SEO title for search results"}
                    className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-xs text-foreground outline-none focus:border-accent"
                  />
                </div>
                <div>
                  <label htmlFor="art-seo-desc" className="block text-xs font-bold text-primary">
                    Meta Description
                  </label>
                  <input
                    id="art-seo-desc"
                    type="text"
                    maxLength={160}
                    value={seoDescription}
                    onChange={(e) => {
                      setSeoDescription(e.target.value);
                      setSaveStatus("unsaved");
                    }}
                    placeholder={excerpt || "Concise summary for search engines"}
                    className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-xs text-foreground outline-none focus:border-accent"
                  />
                </div>
              </div>
              <div className="rounded-lg border border-border bg-surface p-3">
                <p className="truncate font-mono text-[11px] text-emerald-800">
                  https://property25.in{articlePreviewPrefix}
                  {slug || "article-slug"}
                </p>
                <p className="mt-0.5 line-clamp-1 text-sm font-semibold text-blue-700">
                  {seoTitle.trim() || title || "Untitled Article | property25"}
                </p>
                <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">
                  {seoDescription.trim() ||
                    excerpt ||
                    "Add a clear meta description summarizing the article takeaway."}
                </p>
              </div>
            </div>

            {/* Live Article Preview */}
            <div className="rounded-xl border border-border bg-section p-5">
              <div className="mb-3 flex items-center justify-between text-xs font-bold uppercase tracking-wider text-muted-foreground">
                <span>Live Structured Article Preview</span>
                {slug ? (
                  <Link
                    href={`${articlePreviewPrefix}${slug}?preview=1`}
                    target="_blank"
                    className="inline-flex items-center gap-1 text-accent hover:underline"
                  >
                    <span>Open Public Preview</span>
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </Link>
                ) : null}
              </div>
              <EditorialBlocksRenderer blocks={structuredBlocks} />
            </div>
          </div>
        </div>
      ) : activeTab === "CATEGORIES" ? (
        <div className="grid gap-6 lg:grid-cols-12">
          <form
            onSubmit={handleSaveCategory}
            className="min-w-0 space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-5"
          >
            <h2 className="font-heading text-lg font-bold text-slate-900">
              Create or Update Category
            </h2>
            <div>
              <label htmlFor="editorial-content-studio-content-type" className="block text-xs font-bold text-slate-700">Content Type</label>
              <select id="editorial-content-studio-content-type"
                value={catType}
                onChange={(e) => setCatType(e.target.value as EditorialContentTypeValue)}
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs"
              >
                <option value="BLOG">Blog</option>
                <option value="GUIDE">Guide</option>
                <option value="HELP">Help Center</option>
              </select>
            </div>
            <div>
              <label htmlFor="editorial-content-studio-category-name" className="block text-xs font-bold text-slate-700">Category Name *</label>
              <input id="editorial-content-studio-category-name"
                type="text"
                required
                value={catName}
                onChange={(e) => setCatName(e.target.value)}
                placeholder="Buying Guides"
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label htmlFor="editorial-content-studio-category-slug" className="block text-xs font-bold text-slate-700">Category Slug *</label>
              <input id="editorial-content-studio-category-slug"
                type="text"
                required
                value={catSlug}
                onChange={(e) => setCatSlug(e.target.value)}
                placeholder="buying-guides"
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 font-mono text-xs"
              />
            </div>
            <div>
              <label htmlFor="editorial-content-studio-description" className="block text-xs font-bold text-slate-700">Description</label>
              <textarea id="editorial-content-studio-description"
                rows={2}
                value={catDesc}
                onChange={(e) => setCatDesc(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
              />
            </div>
            <button
              type="submit"
              disabled={busy}
              className="rounded-xl bg-burgundy-700 px-4 py-2 text-xs font-bold text-white shadow-subtle hover:bg-burgundy-800"
            >
              Save Category
            </button>
          </form>

          <div className="min-w-0 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-7">
            <h2 className="font-heading text-lg font-bold text-slate-900">
              Active Content Categories ({categories.length})
            </h2>
            <div className="mt-4 divide-y divide-slate-100">
              {categories.map((c) => (
                <div key={c.id} className="flex items-center justify-between py-3 text-xs">
                  <div>
                    <span className="rounded bg-burgundy-50 px-2 py-0.5 font-bold text-burgundy-700">
                      {c.contentType}
                    </span>
                    <span className="ml-2 font-bold text-slate-900">{c.name}</span>
                    <span className="ml-2 font-mono text-slate-500">({c.slug})</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : activeTab === "TAGS" ? (
        <div className="grid gap-6 lg:grid-cols-12">
          <form
            onSubmit={handleSaveTag}
            className="min-w-0 space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-5"
          >
            <h2 className="font-heading text-lg font-bold text-slate-900">Create or Update Tag</h2>
            <div>
              <label htmlFor="editorial-content-studio-tag-name" className="block text-xs font-bold text-slate-700">Tag Name *</label>
              <input id="editorial-content-studio-tag-name"
                type="text"
                required
                value={tagName}
                onChange={(e) => setTagName(e.target.value)}
                placeholder="RERA Compliance"
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label htmlFor="editorial-content-studio-tag-slug" className="block text-xs font-bold text-slate-700">Tag Slug *</label>
              <input id="editorial-content-studio-tag-slug"
                type="text"
                required
                value={tagSlug}
                onChange={(e) => setTagSlug(e.target.value)}
                placeholder="rera-compliance"
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 font-mono text-xs"
              />
            </div>
            <button
              type="submit"
              disabled={busy}
              className="rounded-xl bg-burgundy-700 px-4 py-2 text-xs font-bold text-white shadow-subtle hover:bg-burgundy-800"
            >
              Save Tag
            </button>
          </form>

          <div className="min-w-0 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-7">
            <h2 className="font-heading text-lg font-bold text-slate-900">
              Topic Tags ({tags.length})
            </h2>
            <div className="mt-4 flex flex-wrap gap-2">
              {tags.map((t) => (
                <span
                  key={t.id}
                  className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-800"
                >
                  #{t.name} <code className="text-[10px] text-slate-500">({t.slug})</code>
                </span>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          <form
            onSubmit={handleCreateFaq}
            className="min-w-0 space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-5"
          >
            <h2 className="font-heading text-lg font-bold text-slate-900">
              Publish New Shared FAQ Entry
            </h2>
            <div>
              <label htmlFor="editorial-content-studio-faq-category" className="block text-xs font-bold text-slate-700">FAQ Category</label>
              <select id="editorial-content-studio-faq-category"
                value={newFaqCatId}
                onChange={(e) => setNewFaqCatId(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs"
              >
                {faqCategories.map((fc) => (
                  <option key={fc.id} value={fc.id}>
                    {fc.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="editorial-content-studio-question" className="block text-xs font-bold text-slate-700">Question *</label>
              <input id="editorial-content-studio-question"
                type="text"
                required
                value={newFaqQuestion}
                onChange={(e) => setNewFaqQuestion(e.target.value)}
                placeholder="How does property25 verify broker memberships?"
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label htmlFor="editorial-content-studio-answer" className="block text-xs font-bold text-slate-700">Answer *</label>
              <textarea id="editorial-content-studio-answer"
                rows={4}
                required
                value={newFaqAnswer}
                onChange={(e) => setNewFaqAnswer(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
              />
            </div>
            <button
              type="submit"
              disabled={busy}
              className="rounded-xl bg-burgundy-700 px-4 py-2 text-xs font-bold text-white shadow-subtle hover:bg-burgundy-800"
            >
              Publish FAQ Entry
            </button>
          </form>

          <div className="min-w-0 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-7">
            <h2 className="font-heading text-lg font-bold text-slate-900">
              Shared FAQ Directory ({faqItems.length})
            </h2>
            <div className="mt-4 max-h-[540px] space-y-3 overflow-y-auto">
              {faqItems.map((f) => (
                <div key={f.id} className="rounded-xl border border-slate-200 p-4 text-xs">
                  <span className="rounded bg-slate-100 px-2 py-0.5 font-semibold text-slate-700">
                    {f.categoryName}
                  </span>
                  <p className="mt-1.5 font-bold text-slate-900">{f.question}</p>
                  <p className="mt-1 text-slate-600">{f.answer}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
