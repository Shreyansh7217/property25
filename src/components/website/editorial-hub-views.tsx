"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  ArrowRight,
  BookOpen,
  Briefcase,
  Calculator,
  ChevronLeft,
  ChevronRight,
  Clock,
  Compass,
  FileCheck2,
  Info,
  LifeBuoy,
  LockKeyhole,
  Newspaper,
  Search,
  ShieldCheck,
  ThumbsDown,
  ThumbsUp,
  X,
} from "lucide-react";
import type {
  PublicEditorialArticleDetail,
  PublicEditorialArticleSummary,
} from "@/modules/website/service";
import {
  EditorialBlocksRenderer,
  extractArticleTableOfContents,
} from "@/components/website/editorial-blocks-renderer";
import {
  ArticleTableOfContents,
  ContentEmptyState,
  EditorialCTASection,
  EditorialFaqAccordion,
  EditorialPageHero,
  type BreadcrumbItem,
} from "@/components/website/editorial-primitives";
import { MarketplaceImage } from "@/components/shared/marketplace-media";
import { usePublicReadOnly } from "@/components/shared/public-read-only-context";

const ARTICLES_PER_PAGE = 9;

export interface EditorialCategorySummary {
  id: string;
  name: string;
  slug: string;
  description: string;
  icon: string | null;
  articleCount: number;
}

function formatEditorialDate(isoDate: string): string {
  try {
    return new Intl.DateTimeFormat("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    }).format(new Date(isoDate));
  } catch {
    return isoDate.slice(0, 10);
  }
}

function getHelpCategoryIcon(slug: string) {
  if (slug.includes("account") || slug.includes("security")) return ShieldCheck;
  if (slug.includes("search") || slug.includes("shortlist")) return Search;
  if (slug.includes("post") || slug.includes("moderation")) return FileCheck2;
  if (slug.includes("broker") || slug.includes("crm")) return Briefcase;
  if (slug.includes("enquir") || slug.includes("support") || slug.includes("visit")) return LifeBuoy;
  return Compass;
}

function getArticleHref(article: PublicEditorialArticleSummary): string {
  if (article.contentType === "GUIDE") return `/guides/${article.slug}`;
  if (article.contentType === "HELP") return `/help/${article.slug}`;
  return `/blog/${article.slug}`;
}

function PaginationBar({
  currentPage,
  totalPages,
  onPageChange,
}: {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}) {
  if (totalPages <= 1) return null;

  return (
    <nav
      aria-label="Pagination"
      className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border bg-surface px-5 py-3.5 shadow-subtle"
    >
      <p className="text-xs font-medium text-muted-foreground">
        Page <strong className="text-foreground">{currentPage}</strong> of{" "}
        <strong className="text-foreground">{totalPages}</strong>
      </p>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => onPageChange(Math.max(1, currentPage - 1))}
          disabled={currentPage <= 1}
          className="inline-flex items-center gap-1 rounded-xl border border-border bg-surface px-3 py-1.5 text-xs font-semibold text-foreground transition-colors hover:bg-surface-muted disabled:cursor-not-allowed disabled:opacity-40"
        >
          <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Previous</span>
        </button>

        {Array.from({ length: totalPages }).map((_, idx) => {
          const page = idx + 1;
          const isActive = page === currentPage;
          return (
            <button
              key={page}
              type="button"
              aria-current={isActive ? "page" : undefined}
              onClick={() => onPageChange(page)}
              className={`h-8 min-w-8 rounded-xl px-2.5 text-xs font-semibold transition-colors ${
                isActive
                  ? "bg-primary text-white"
                  : "border border-border bg-surface text-muted-foreground hover:bg-surface-muted hover:text-foreground"
              }`}
            >
              {page}
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => onPageChange(Math.min(totalPages, currentPage + 1))}
          disabled={currentPage >= totalPages}
          className="inline-flex items-center gap-1 rounded-xl border border-border bg-surface px-3 py-1.5 text-xs font-semibold text-foreground transition-colors hover:bg-surface-muted disabled:cursor-not-allowed disabled:opacity-40"
        >
          <span>Next</span>
          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
    </nav>
  );
}

export function BlogLandingView({
  articles,
  categories,
  activeCategorySlug,
  activeTagSlug,
  initialQuery = "",
  heading = "property25 Real Estate Journal & Market Insights",
  subheading = "Practical guidance on Indian homebuying, rental workflows, RERA verification, home loan planning, and commercial real estate.",
}: {
  articles: PublicEditorialArticleSummary[];
  categories: EditorialCategorySummary[];
  activeCategorySlug?: string;
  activeTagSlug?: string;
  initialQuery?: string;
  heading?: string;
  subheading?: string;
}) {
  const [searchQuery, setSearchQuery] = useState(initialQuery);
  const [selectedCategory, setSelectedCategory] = useState<string>(activeCategorySlug ?? "ALL");
  const [currentPage, setCurrentPage] = useState(1);

  const filteredArticles = useMemo(() => {
    return articles.filter((item) => {
      if (selectedCategory !== "ALL" && item.category.slug !== selectedCategory) {
        return false;
      }
      if (activeTagSlug && !item.tags.some((t) => t.slug === activeTagSlug)) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        return (
          item.title.toLowerCase().includes(q) ||
          item.excerpt.toLowerCase().includes(q) ||
          item.category.name.toLowerCase().includes(q) ||
          item.tags.some((t) => t.name.toLowerCase().includes(q))
        );
      }
      return true;
    });
  }, [articles, selectedCategory, activeTagSlug, searchQuery]);

  const featuredArticle = useMemo(() => {
    if (searchQuery.trim() || currentPage > 1) return null;
    return filteredArticles.find((a) => a.isFeatured) ?? filteredArticles[0] ?? null;
  }, [filteredArticles, searchQuery, currentPage]);

  const remainingArticles = useMemo(() => {
    if (!featuredArticle) return filteredArticles;
    return filteredArticles.filter((a) => a.id !== featuredArticle.id);
  }, [filteredArticles, featuredArticle]);

  const totalPages = Math.max(1, Math.ceil(remainingArticles.length / ARTICLES_PER_PAGE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedGridArticles = useMemo(() => {
    const start = (safePage - 1) * ARTICLES_PER_PAGE;
    return remainingArticles.slice(start, start + ARTICLES_PER_PAGE);
  }, [remainingArticles, safePage]);

  const uniqueTags = useMemo(() => {
    const map = new Map<string, { name: string; slug: string }>();
    for (const art of articles) {
      for (const tag of art.tags) {
        if (!map.has(tag.slug)) {
          map.set(tag.slug, { name: tag.name, slug: tag.slug });
        }
      }
    }
    return Array.from(map.values());
  }, [articles]);

  const breadcrumbs: BreadcrumbItem[] = activeCategorySlug
    ? [
        { label: "Blog", href: "/blog" },
        {
          label:
            categories.find((c) => c.slug === activeCategorySlug)?.name ?? activeCategorySlug,
        },
      ]
    : activeTagSlug
      ? [{ label: "Blog", href: "/blog" }, { label: `#${activeTagSlug}` }]
      : [{ label: "Real Estate Blog" }];

  const handleReset = () => {
    setSearchQuery("");
    setSelectedCategory("ALL");
    setCurrentPage(1);
  };

  return (
    <div className="min-h-[65vh] bg-section pb-16">
      <EditorialPageHero
        breadcrumbs={breadcrumbs}
        badge="Real Estate Journal"
        badgeIcon={<Newspaper className="h-3.5 w-3.5 text-primary" aria-hidden="true" />}
        title={heading}
        description={subheading}
        actions={
          <div className="relative w-full sm:w-80">
            <label htmlFor="blog-search-input" className="sr-only">
              Search real estate articles
            </label>
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <input
              id="blog-search-input"
              type="search"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Search articles, topics, or RERA..."
              className="h-11 w-full rounded-xl border border-border bg-surface pl-10 pr-9 text-sm text-foreground placeholder:text-muted-foreground transition-colors focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring/20"
            />
            {searchQuery ? (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setCurrentPage(1);
                }}
                aria-label="Clear article search"
                className="absolute right-2.5 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-lg text-muted-foreground hover:bg-surface-muted hover:text-foreground"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            ) : null}
          </div>
        }
      />

      <div className="mx-auto max-w-[1280px] space-y-8 px-4 pt-8 sm:px-6 lg:px-8">
        {/* Category Filter Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setSelectedCategory("ALL");
                setCurrentPage(1);
              }}
              className={`rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${
                selectedCategory === "ALL"
                  ? "bg-primary text-white shadow-subtle"
                  : "border border-border bg-surface text-foreground hover:border-primary/40 hover:text-primary"
              }`}
            >
              All Topics ({articles.length})
            </button>
            {categories.map((cat) => (
              <button
                key={cat.slug}
                type="button"
                onClick={() => {
                  setSelectedCategory(cat.slug);
                  setCurrentPage(1);
                }}
                className={`rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${
                  selectedCategory === cat.slug
                    ? "bg-primary text-white shadow-subtle"
                    : "border border-border bg-surface text-foreground hover:border-primary/40 hover:text-primary"
                }`}
              >
                {cat.name} ({cat.articleCount})
              </button>
            ))}
          </div>

          <span className="text-xs font-medium text-muted-foreground">
            {filteredArticles.length}{" "}
            {filteredArticles.length === 1 ? "article" : "articles"}
          </span>
        </div>

        {/* Featured Editorial Spotlight */}
        {featuredArticle ? (
          <article className="overflow-hidden rounded-2xl border border-border bg-surface shadow-subtle transition-shadow hover:shadow-card">
            <div className="grid lg:grid-cols-12">
              <div className="relative aspect-[16/10] bg-surface-muted lg:col-span-6 lg:aspect-auto lg:min-h-[340px]">
                {featuredArticle.coverImageUrl ? (
                  <MarketplaceImage
                    src={featuredArticle.coverImageUrl}
                    alt={featuredArticle.coverImageAlt ?? featuredArticle.title}
                    aspectClassName="h-full"
                    sizes="(max-width: 1024px) 100vw, 640px"
                    priority
                    hoverZoom={false}
                  />
                ) : (
                  <div className="flex h-full min-h-[240px] items-center justify-center bg-section text-muted-foreground">
                    <Newspaper className="h-10 w-10" aria-hidden="true" />
                  </div>
                )}
                <span className="absolute left-4 top-4 rounded-md bg-surface/95 px-3 py-1 text-xs font-bold uppercase tracking-wider text-foreground shadow-subtle">
                  {featuredArticle.isFeatured ? "Featured Insight" : "Latest Insight"}
                </span>
              </div>
              <div className="flex flex-col justify-between p-6 sm:p-8 lg:col-span-6 lg:p-10">
                <div>
                  <div className="flex flex-wrap items-center gap-2.5 text-xs">
                    <Link
                      href={`/blog/category/${featuredArticle.category.slug}`}
                      className="rounded-md bg-primary-subtle px-2.5 py-1 font-semibold text-primary hover:bg-primary/15"
                    >
                      {featuredArticle.category.name}
                    </Link>
                    <span className="inline-flex items-center gap-1 text-muted-foreground">
                      <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                      {featuredArticle.readingTimeMinutes} min read
                    </span>
                    <span aria-hidden="true" className="text-border-strong">•</span>
                    <span className="text-muted-foreground">
                      {formatEditorialDate(featuredArticle.publishedAt)}
                    </span>
                  </div>
                  <h2 className="mt-4 font-display text-2xl font-extrabold leading-snug tracking-tight text-foreground sm:text-3xl">
                    <Link
                      href={getArticleHref(featuredArticle)}
                      className="transition-colors hover:text-primary"
                    >
                      {featuredArticle.title}
                    </Link>
                  </h2>
                  <p className="mt-3 text-sm leading-relaxed text-ink-slate sm:text-base">
                    {featuredArticle.excerpt}
                  </p>
                </div>

                <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-border pt-5">
                  <div className="text-xs text-muted-foreground">
                    <span className="font-semibold text-foreground">
                      {featuredArticle.authorName ?? "property25 Editorial"}
                    </span>
                    {featuredArticle.authorRole ? ` • ${featuredArticle.authorRole}` : ""}
                  </div>
                  <Link
                    href={getArticleHref(featuredArticle)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2.5 text-xs font-semibold text-white shadow-subtle transition-colors hover:bg-primary-hover"
                  >
                    <span>Read Full Article</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </div>
          </article>
        ) : null}

        {/* Article Cards Grid */}
        {paginatedGridArticles.length > 0 ? (
          <>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {paginatedGridArticles.map((article) => (
                <article
                  key={article.id}
                  className="group flex flex-col justify-between overflow-hidden rounded-2xl border border-border bg-surface shadow-subtle transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-card"
                >
                  <div>
                    <div className="relative aspect-[16/10] bg-surface-muted">
                      {article.coverImageUrl ? (
                        <MarketplaceImage
                          src={article.coverImageUrl}
                          alt={article.coverImageAlt ?? article.title}
                          aspectClassName="h-full"
                          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 400px"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center bg-section text-muted-foreground">
                          <Newspaper className="h-8 w-8" aria-hidden="true" />
                        </div>
                      )}
                      <Link
                        href={`/blog/category/${article.category.slug}`}
                        className="absolute left-3 top-3 rounded-md bg-surface/95 px-2.5 py-1 text-xs font-semibold text-foreground shadow-subtle"
                      >
                        {article.category.name}
                      </Link>
                    </div>
                    <div className="p-5 sm:p-6">
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <span>{article.readingTimeMinutes} min read</span>
                        <span>•</span>
                        <span>{formatEditorialDate(article.publishedAt)}</span>
                      </div>
                      <h3 className="mt-2 font-display text-lg font-bold leading-snug text-foreground">
                        <Link
                          href={getArticleHref(article)}
                          className="transition-colors hover:text-primary"
                        >
                          {article.title}
                        </Link>
                      </h3>
                      <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-muted-foreground">
                        {article.excerpt}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center justify-between border-t border-border/80 bg-warm/40 px-5 py-3.5 text-xs sm:px-6">
                    <span className="truncate font-medium text-muted-foreground">
                      {article.authorName ?? "Editorial Desk"}
                    </span>
                    <Link
                      href={getArticleHref(article)}
                      className="inline-flex shrink-0 items-center gap-1 font-semibold text-primary hover:underline"
                    >
                      <span>Read Article</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                </article>
              ))}
            </div>

            <PaginationBar
              currentPage={safePage}
              totalPages={totalPages}
              onPageChange={setCurrentPage}
            />
          </>
        ) : !featuredArticle ? (
          <ContentEmptyState
            title="No articles matched your filter criteria"
            description="Try clearing your search term or switching back to All Topics to browse our published property insights."
            onReset={handleReset}
            resetLabel="Reset Filters"
            actionLabel="Browse Property Guides"
            actionHref="/guides"
          />
        ) : null}

        {/* Popular Topic Tags */}
        {uniqueTags.length > 0 ? (
          <section className="rounded-2xl border border-border bg-surface p-6 shadow-subtle">
            <h2 className="font-display text-xs font-bold uppercase tracking-[0.14em] text-muted-foreground">
              Browse by Topic Tag
            </h2>
            <div className="mt-3.5 flex flex-wrap gap-2">
              {uniqueTags.map((tag) => (
                <Link
                  key={tag.slug}
                  href={`/blog/tag/${tag.slug}`}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                    activeTagSlug === tag.slug
                      ? "bg-primary text-white"
                      : "border border-border bg-section text-muted-foreground hover:border-accent/40 hover:text-primary"
                  }`}
                >
                  #{tag.name}
                </Link>
              ))}
            </div>
          </section>
        ) : null}
      </div>
    </div>
  );
}

export function GuidesLandingView({
  guides,
  categories,
}: {
  guides: PublicEditorialArticleSummary[];
  categories: EditorialCategorySummary[];
}) {
  const [selectedCategory, setSelectedCategory] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);

  const filteredGuides = useMemo(() => {
    return guides.filter((g) => {
      if (selectedCategory !== "ALL" && g.category.slug !== selectedCategory) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        return (
          g.title.toLowerCase().includes(q) ||
          g.excerpt.toLowerCase().includes(q) ||
          g.category.name.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [guides, selectedCategory, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(filteredGuides.length / ARTICLES_PER_PAGE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedGuides = useMemo(() => {
    const start = (safePage - 1) * ARTICLES_PER_PAGE;
    return filteredGuides.slice(start, start + ARTICLES_PER_PAGE);
  }, [filteredGuides, safePage]);

  const handleReset = () => {
    setSelectedCategory("ALL");
    setSearchQuery("");
    setCurrentPage(1);
  };

  return (
    <div className="min-h-[65vh] bg-section pb-16">
      <EditorialPageHero
        breadcrumbs={[{ label: "Property Guides" }]}
        badge="Step-by-Step Playbooks"
        badgeIcon={<BookOpen className="h-3.5 w-3.5 text-accent" aria-hidden="true" />}
        title="Property Buying, Renting, Selling & NRI Guides"
        description="Structured checklists and practical transaction playbooks for Indian homebuyers, tenants, property owners, and investors."
        actions={
          <div className="relative w-full sm:w-80">
            <label htmlFor="guides-search-input" className="sr-only">
              Search guides
            </label>
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <input
              id="guides-search-input"
              type="search"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Search playbooks & checklists..."
              className="h-11 w-full rounded-xl border border-border bg-surface pl-10 pr-9 text-sm text-foreground placeholder:text-muted-foreground transition-colors focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring/20"
            />
            {searchQuery ? (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setCurrentPage(1);
                }}
                aria-label="Clear guides search"
                className="absolute right-2.5 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-lg text-muted-foreground hover:bg-surface-muted hover:text-foreground"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            ) : null}
          </div>
        }
      />

      <div className="mx-auto max-w-[1280px] space-y-8 px-4 pt-8 sm:px-6 lg:px-8">
        {/* Category Filters */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setSelectedCategory("ALL");
                setCurrentPage(1);
              }}
              className={`rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${
                selectedCategory === "ALL"
                  ? "bg-primary text-white shadow-subtle"
                  : "border border-border bg-surface text-foreground hover:border-primary/40 hover:text-primary"
              }`}
            >
              All Guides ({guides.length})
            </button>
            {categories.map((cat) => (
              <button
                key={cat.slug}
                type="button"
                onClick={() => {
                  setSelectedCategory(cat.slug);
                  setCurrentPage(1);
                }}
                className={`rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${
                  selectedCategory === cat.slug
                    ? "bg-primary text-white shadow-subtle"
                    : "border border-border bg-surface text-foreground hover:border-primary/40 hover:text-primary"
                }`}
              >
                {cat.name} ({cat.articleCount})
              </button>
            ))}
          </div>
          <span className="text-xs font-medium text-muted-foreground">
            {filteredGuides.length} {filteredGuides.length === 1 ? "playbook" : "playbooks"}
          </span>
        </div>

        {/* Guides Grid */}
        {paginatedGuides.length === 0 ? (
          <ContentEmptyState
            title="No property guides matched your search"
            description="Try a different topic or reset filters to explore all property25 buying, renting, and legal checklists."
            onReset={handleReset}
            resetLabel="Show All Guides"
          />
        ) : (
          <>
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {paginatedGuides.map((guide, index) => (
                <article
                  key={guide.id}
                  className="group flex flex-col justify-between overflow-hidden rounded-2xl border border-border bg-surface shadow-subtle transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-card"
                >
                  <div>
                    <div className="relative aspect-[16/10] bg-surface-muted">
                      {guide.coverImageUrl ? (
                        <MarketplaceImage
                          src={guide.coverImageUrl}
                          alt={guide.coverImageAlt ?? guide.title}
                          aspectClassName="h-full"
                          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 400px"
                          priority={index === 0}
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center bg-section text-muted-foreground">
                          <BookOpen className="h-8 w-8" aria-hidden="true" />
                        </div>
                      )}
                      <span className="absolute left-3 top-3 rounded-full bg-surface/95 px-3 py-1 text-xs font-semibold text-primary shadow-subtle">
                        {guide.category.name}
                      </span>
                    </div>
                    <div className="p-6">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-blue-700">
                        <Clock className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                        <span>{guide.readingTimeMinutes} min step-by-step playbook</span>
                      </span>
                      <h2 className="mt-2 font-display text-xl font-bold leading-snug text-foreground">
                        <Link
                          href={`/guides/${guide.slug}`}
                          className="transition-colors hover:text-primary"
                        >
                          {guide.title}
                        </Link>
                      </h2>
                      <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-muted-foreground">
                        {guide.excerpt}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center justify-between border-t border-border/80 bg-section/40 px-6 py-4 text-xs">
                    <span className="text-muted-foreground">
                      Updated {formatEditorialDate(guide.updatedAt)}
                    </span>
                    <Link
                      href={`/guides/${guide.slug}`}
                      className="inline-flex items-center gap-1 font-semibold text-primary hover:underline"
                    >
                      <span>Open Playbook</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                </article>
              ))}
            </div>

            <PaginationBar
              currentPage={safePage}
              totalPages={totalPages}
              onPageChange={setCurrentPage}
            />
          </>
        )}

        <EditorialCTASection
          eyebrow="Plan With Numbers"
          title="Pair these guides with our Indian property calculators"
          description="Estimate home loan EMI, check property budget eligibility, convert regional land units, or analyze rental yields."
          primaryAction={{ label: "Open Property Calculators", href: "/resources" }}
          secondaryAction={{ label: "Browse Active Listings", href: "/properties" }}
          variant="navy"
        />
      </div>
    </div>
  );
}

export function HelpCenterLandingView({
  articles,
  categories,
  faqs,
  initialQuery = "",
}: {
  articles: PublicEditorialArticleSummary[];
  categories: EditorialCategorySummary[];
  faqs: Array<{ id: string; question: string; answer: string; categoryName: string }>;
  initialQuery?: string;
}) {
  const [searchQuery, setSearchQuery] = useState(initialQuery);
  const [selectedCategory, setSelectedCategory] = useState<string>("ALL");

  const filteredArticles = useMemo(() => {
    return articles.filter((a) => {
      if (selectedCategory !== "ALL" && a.category.slug !== selectedCategory) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        return (
          a.title.toLowerCase().includes(q) ||
          a.excerpt.toLowerCase().includes(q) ||
          a.category.name.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [articles, selectedCategory, searchQuery]);

  const handleReset = () => {
    setSearchQuery("");
    setSelectedCategory("ALL");
  };

  return (
    <div className="min-h-[65vh] bg-section pb-16">
      <EditorialPageHero
        breadcrumbs={[{ label: "Help Center" }]}
        badge="Help & Knowledge Center"
        badgeIcon={<LifeBuoy className="h-3.5 w-3.5 text-primary" aria-hidden="true" />}
        title="How can we help you navigate property25 today?"
        description="Search step-by-step documentation on property discovery, listing requests, moderation standards, or submit a support inquiry."
        align="center"
        containerWidth="reading"
      >
        <div className="relative mx-auto max-w-xl">
          <label htmlFor="help-search-input" className="sr-only">
            Search Help Center
          </label>
          <Search
            className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <input
            id="help-search-input"
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search help articles (e.g., list property, enquiry, moderation)..."
            className="h-12 w-full rounded-xl border border-border bg-surface pl-11 pr-10 text-sm text-foreground shadow-subtle placeholder:text-muted-foreground transition-colors focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring/20"
          />
          {searchQuery ? (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              aria-label="Clear Help Center search"
              className="absolute right-3 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-lg text-muted-foreground hover:bg-surface-muted hover:text-foreground"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          ) : null}
        </div>
      </EditorialPageHero>

      <div className="mx-auto max-w-[1280px] space-y-10 px-4 pt-8 sm:px-6 lg:px-8">
        {/* Help Categories Grid */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-xl font-extrabold text-foreground">
                Browse Help Categories
              </h2>
              <p className="text-xs text-muted-foreground">
                Select a topic to narrow down step-by-step help documentation.
              </p>
            </div>
            {selectedCategory !== "ALL" ? (
              <button
                type="button"
                onClick={() => setSelectedCategory("ALL")}
                className="text-xs font-semibold text-primary hover:underline"
              >
                Show All Categories
              </button>
            ) : null}
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {categories.map((cat) => {
              const isSelected = selectedCategory === cat.slug;
              const CatIcon = getHelpCategoryIcon(cat.slug);
              return (
                <button
                  key={cat.slug}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => setSelectedCategory(isSelected ? "ALL" : cat.slug)}
                  className={`flex flex-col justify-between rounded-2xl border p-5 text-left transition-all ${
                    isSelected
                      ? "border-primary bg-primary-subtle/50 ring-1 ring-primary shadow-subtle"
                      : "border-border bg-surface hover:border-primary/40 hover:shadow-subtle"
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`flex h-9 w-9 items-center justify-center rounded-xl ${
                          isSelected
                            ? "bg-primary text-white"
                            : "bg-warm text-slate-blue-700"
                        }`}
                      >
                        <CatIcon className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <span className="rounded-md bg-warm px-2.5 py-1 text-xs font-semibold text-slate-blue-700">
                        {isSelected
                          ? "Active Filter"
                          : `${cat.articleCount} ${cat.articleCount === 1 ? "article" : "articles"}`}
                      </span>
                    </div>
                    <h3 className="mt-3.5 font-display text-base font-bold text-foreground">
                      {cat.name}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                      {cat.description}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Help Articles List */}
        <section className="space-y-4">
          <h2 className="font-display text-xl font-extrabold text-foreground">
            {selectedCategory === "ALL" ? "Help Articles & Workflows" : "Filtered Help Articles"} (
            {filteredArticles.length})
          </h2>
          {filteredArticles.length === 0 ? (
            <ContentEmptyState
              title="No help articles matched your query"
              description="Clear your search filter to view all help documentation or open a support ticket with our desk."
              onReset={handleReset}
              resetLabel="Show All Help Articles"
              actionLabel="Open Support Ticket"
              actionHref="/support"
            />
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {filteredArticles.map((art) => (
                <Link
                  key={art.id}
                  href={`/help/${art.slug}`}
                  className="group flex flex-col justify-between rounded-2xl border border-border bg-surface p-5 shadow-subtle transition-all hover:border-primary/40 hover:shadow-card"
                >
                  <div>
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <span className="font-semibold text-primary">{art.category.name}</span>
                      <span>•</span>
                      <span>{art.readingTimeMinutes} min read</span>
                    </div>
                    <h3 className="mt-2 font-display text-base font-bold text-foreground group-hover:text-primary">
                      {art.title}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">{art.excerpt}</p>
                  </div>
                  <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-primary">
                    <span>Read Help Guide</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                </Link>
              ))}
            </div>
          )}
        </section>

        {/* Common FAQs Preview using accessible EditorialFaqAccordion */}
        {faqs.length > 0 ? (
          <section className="space-y-5">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-primary">
                  Quick Answers
                </p>
                <h2 className="mt-1 font-display text-2xl font-extrabold text-foreground">
                  Frequently Asked Questions
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Common platform questions across buyers, owners, and listing moderation.
                </p>
              </div>
              <Link
                href="/faq"
                className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-surface px-4 py-2 text-xs font-semibold text-foreground transition-colors hover:border-primary/40 hover:text-primary"
              >
                <span>Explore Full FAQ Directory</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
            <div className="max-w-4xl">
              <EditorialFaqAccordion
                items={faqs.slice(0, 6).map((faq) => ({
                  id: faq.id,
                  question: faq.question,
                  answer: faq.answer,
                  category: faq.categoryName,
                }))}
              />
            </div>
          </section>
        ) : null}

        {/* Support Escalation CTA */}
        <EditorialCTASection
          eyebrow="Support & Trust Desk"
          title="Still need assistance or need to report a listing?"
          description="Submit a structured request to our Support & Moderation Desk with a unique reference code for follow-up."
          primaryAction={{ label: "Open Support Ticket", href: "/support" }}
          secondaryAction={{ label: "Report a Listing", href: "/report-listing" }}
          variant="navy"
        />
      </div>
    </div>
  );
}

export function EditorialArticleDetailView({
  article,
}: {
  article: PublicEditorialArticleDetail;
}) {
  const publicReadOnly = usePublicReadOnly();
  const toc = useMemo(
    () => extractArticleTableOfContents(article.structuredBlocks),
    [article.structuredBlocks]
  );

  const [feedbackState, setFeedbackState] = useState<{
    submitted: boolean;
    helpfulCount: number;
    notHelpfulCount: number;
  }>({
    submitted: false,
    helpfulCount: article.helpfulCount,
    notHelpfulCount: article.notHelpfulCount,
  });

  async function handleHelpfulVote(helpful: boolean) {
    if (publicReadOnly || feedbackState.submitted) return;
    setFeedbackState((prev) => ({
      submitted: true,
      helpfulCount: helpful ? prev.helpfulCount + 1 : prev.helpfulCount,
      notHelpfulCount: !helpful ? prev.notHelpfulCount + 1 : prev.notHelpfulCount,
    }));
    try {
      await fetch("/api/website/help-feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug: article.slug, helpful }),
      });
    } catch {
      // Optimistic count already updated
    }
  }

  const sectionLabel =
    article.contentType === "GUIDE"
      ? { label: "Property Guides", href: "/guides" }
      : article.contentType === "HELP"
        ? { label: "Help Center", href: "/help" }
        : { label: "Real Estate Blog", href: "/blog" };

  const tocItems = toc.map((entry) => ({
    id: entry.id,
    label: entry.text,
  }));

  return (
    <div className="min-h-[65vh] bg-section pb-16">
      {article.isPreview ? (
        <div className="border-b border-amber-300 bg-amber-50 py-2.5 text-xs font-semibold text-amber-950">
          <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
            Preview Mode: This editorial entry is currently in{" "}
            <strong>{article.status}</strong> status (v{article.version}) and is visible only to authorized CMS editors.
          </div>
        </div>
      ) : null}

      <EditorialPageHero
        breadcrumbs={[
          { label: sectionLabel.label, href: sectionLabel.href },
          { label: article.title },
        ]}
        badge={article.category.name}
        title={article.title}
        description={article.excerpt}
        containerWidth="default"
        meta={
          <>
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{article.readingTimeMinutes} min read</span>
            </span>
            <span aria-hidden="true" className="text-border-strong">•</span>
            <span>Published {formatEditorialDate(article.publishedAt)}</span>
            <span aria-hidden="true" className="text-border-strong">•</span>
            <span>
              By{" "}
              <strong className="font-semibold text-foreground">
                {article.authorName ?? "property25 Editorial Desk"}
              </strong>
              {article.authorRole ? ` (${article.authorRole})` : ""}
            </span>
            <span aria-hidden="true" className="text-border-strong">•</span>
            <span>Last reviewed {formatEditorialDate(article.updatedAt)}</span>
            {article.isDemoContent ? (
              <span className="rounded-md bg-surface-muted px-2.5 py-0.5 text-xs font-medium text-muted-foreground">
                Editorial Reference
              </span>
            ) : null}
          </>
        }
      />

      <div className="mx-auto max-w-[1280px] space-y-8 px-4 pt-8 sm:px-6 lg:px-8">
        {/* Cover Image */}
        {article.coverImageUrl ? (
          <div className="overflow-hidden rounded-2xl border border-border bg-surface shadow-subtle">
            <MarketplaceImage
              src={article.coverImageUrl}
              alt={article.coverImageAlt ?? article.title}
              aspectClassName="aspect-[16/9] max-h-[460px]"
              sizes="(max-width: 1280px) 100vw, 1216px"
              priority
              hoverZoom={false}
            />
          </div>
        ) : null}

        {/* Mobile TOC */}
        {tocItems.length > 0 ? (
          <div className="lg:hidden">
            <ArticleTableOfContents items={tocItems} title="On This Page" />
          </div>
        ) : null}

        {/* Main Content + Sticky Sidebar */}
        <div className="grid items-start gap-8 lg:grid-cols-12">
          <article className="space-y-8 rounded-2xl border border-border bg-surface p-6 shadow-subtle sm:p-8 lg:col-span-8 lg:p-10">
            {article.summary ? (
              <div className="rounded-2xl border border-border border-l-4 border-l-primary bg-warm/65 p-5">
                <p className="text-xs font-bold uppercase tracking-[0.14em] text-primary">
                  Key Takeaways
                </p>
                <p className="mt-1.5 text-sm font-medium leading-relaxed text-foreground">
                  {article.summary}
                </p>
              </div>
            ) : null}

            <EditorialBlocksRenderer blocks={article.structuredBlocks} />

            {/* Educational Disclaimer for Guides */}
            {article.contentType === "GUIDE" ? (
              <div className="flex items-start gap-3 rounded-2xl border border-border bg-warm/50 p-4 text-xs leading-relaxed text-ink-slate">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                <p>
                  <strong className="text-foreground">General Information Notice:</strong> Property regulations, RERA registrations, stamp duty rates, and tax provisions vary by Indian state and municipality. Consult a qualified legal or tax professional before executing property agreements.
                </p>
              </div>
            ) : null}

            {/* Tags */}
            {article.tags.length > 0 ? (
              <div className="flex flex-wrap items-center gap-2 border-t border-border pt-6">
                <span className="text-xs font-semibold text-muted-foreground">Topics:</span>
                {article.tags.map((tag) => (
                  <Link
                    key={tag.id}
                    href={`/blog/tag/${tag.slug}`}
                    className="rounded-lg border border-border bg-warm/55 px-3 py-1 text-xs font-semibold text-foreground transition-colors hover:border-primary/40 hover:text-primary"
                  >
                    #{tag.name}
                  </Link>
                ))}
              </div>
            ) : null}

            {/* Database-Backed Helpful Feedback Widget */}
            <div className="rounded-2xl border border-border bg-warm/45 p-5">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h3 className="font-display text-sm font-bold text-foreground">
                    Was this guide helpful?
                  </h3>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {feedbackState.helpfulCount} readers found this article useful.
                  </p>
                </div>
                {publicReadOnly ? (
                  <span className="inline-flex items-center gap-2 rounded-xl border border-border bg-surface px-3.5 py-2 text-xs font-semibold text-muted-foreground">
                    <LockKeyhole className="size-3.5" aria-hidden="true" /> Feedback locked during launch
                  </span>
                ) : feedbackState.submitted ? (
                  <span className="rounded-xl bg-emerald-100 px-3.5 py-2 text-xs font-semibold text-emerald-800">
                    Thank you for your feedback!
                  </span>
                ) : (
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleHelpfulVote(true)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-surface px-4 py-2 text-xs font-semibold text-foreground transition-colors hover:border-emerald-500 hover:text-emerald-700"
                    >
                      <ThumbsUp className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Yes, Helpful ({feedbackState.helpfulCount})</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleHelpfulVote(false)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-surface px-4 py-2 text-xs font-semibold text-muted-foreground transition-colors hover:border-rose-400 hover:text-rose-700"
                    >
                      <ThumbsDown className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Needs Improvement ({feedbackState.notHelpfulCount})</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          </article>

          {/* Sticky Sidebar: Desktop TOC + Calculators + Marketplace Actions */}
          <aside className="space-y-5 lg:sticky lg:top-24 lg:col-span-4">
            {tocItems.length > 0 ? (
              <div className="hidden lg:block">
                <ArticleTableOfContents items={tocItems} title="On This Page" />
              </div>
            ) : null}

            <div className="rounded-2xl border border-border bg-surface p-6 shadow-subtle">
              <div className="flex items-center gap-2">
                <Calculator className="h-4 w-4 text-primary" aria-hidden="true" />
                <h2 className="font-display text-base font-bold text-foreground">
                  Property Planning Tools
                </h2>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                Run transparent calculations while evaluating residential or commercial properties.
              </p>
              <div className="mt-4 space-y-2 text-xs font-semibold">
                {[
                  { href: "/resources/emi-calculator", label: "Home Loan EMI Calculator" },
                  {
                    href: "/resources/affordability-calculator",
                    label: "Budget & Affordability Planner",
                  },
                  { href: "/resources/area-converter", label: "Indian Land Area Converter" },
                  {
                    href: "/resources/rental-yield-calculator",
                    label: "Gross & Net Rental Yield",
                  },
                ].map((tool) => (
                  <Link
                    key={tool.href}
                    href={tool.href}
                    className="flex items-center justify-between rounded-xl border border-border bg-warm/45 px-3.5 py-2.5 text-foreground transition-colors hover:border-primary/40 hover:bg-surface hover:text-primary"
                  >
                    <span>{tool.label}</span>
                    <ArrowRight className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
                  </Link>
                ))}
              </div>
            </div>

            <div className="p25-inverse rounded-2xl border border-inverse bg-inverse p-6 text-inverse-foreground shadow-card">
              <div className="flex items-center gap-2 text-warm">
                <Compass className="h-4 w-4" aria-hidden="true" />
                <span className="text-xs font-bold uppercase tracking-[0.14em]">
                  property25
                </span>
              </div>
              <h3 className="mt-2 font-display text-lg font-extrabold text-white">
                Explore Active Listings Across India
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-inverse-foreground/85">
                Compare residential homes, commercial properties, and plots or submit a property listing request.
              </p>
              <div className="mt-4 flex flex-col gap-2.5">
                <Link
                  href="/search?intent=buy"
                  className="rounded-xl bg-primary px-4 py-2.5 text-center text-xs font-semibold text-white shadow-subtle transition-colors hover:bg-primary-hover"
                >
                  Search Properties
                </Link>
                <Link
                  href="/post-property"
                  className="rounded-xl border border-white/25 bg-white/10 px-4 py-2.5 text-center text-xs font-semibold text-white transition-colors hover:bg-white/20"
                >
                  List Your Property
                </Link>
              </div>
            </div>
          </aside>
        </div>

        {/* Related Reading */}
        {article.relatedArticles.length > 0 ? (
          <section className="space-y-4 pt-2">
            <h2 className="font-display text-2xl font-extrabold tracking-tight text-foreground">
              Related Reading
            </h2>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {article.relatedArticles.map((rel) => (
                <Link
                  key={rel.id}
                  href={getArticleHref(rel)}
                  className="group flex flex-col justify-between rounded-2xl border border-border bg-surface p-5 shadow-subtle transition-all hover:border-primary/40 hover:shadow-card"
                >
                  <div>
                    <span className="text-xs font-semibold text-primary">
                      {rel.category.name} • {rel.readingTimeMinutes} min read
                    </span>
                    <h3 className="mt-2 font-display text-base font-bold leading-snug text-foreground group-hover:text-primary">
                      {rel.title}
                    </h3>
                    <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                      {rel.excerpt}
                    </p>
                  </div>
                  <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-primary">
                    <span>Read More</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                </Link>
              ))}
            </div>
          </section>
        ) : null}
      </div>
    </div>
  );
}
