"use client";

import { useMemo, useState } from "react";
import { HelpCircle, Search, X } from "lucide-react";
import {
  ContentEmptyState,
  EditorialCTASection,
  EditorialFaqAccordion,
  EditorialPageHero,
} from "@/components/website/editorial-primitives";

export interface PublicFaqCategoryItem {
  id: string;
  slug: string;
  name: string;
  description: string;
}

export interface PublicFaqEntry {
  id: string;
  categoryId: string;
  categorySlug: string;
  categoryName: string;
  question: string;
  answer: string;
  isFeatured: boolean;
  pageScopes: string[];
}

export function FaqExplorerView({
  categories,
  items,
  initialCategorySlug = "ALL",
}: {
  categories: PublicFaqCategoryItem[];
  items: PublicFaqEntry[];
  initialCategorySlug?: string;
}) {
  const [selectedCategory, setSelectedCategory] = useState<string>(initialCategorySlug);
  const [searchQuery, setSearchQuery] = useState("");

  const categoryCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const item of items) {
      counts.set(item.categorySlug, (counts.get(item.categorySlug) ?? 0) + 1);
    }
    return counts;
  }, [items]);

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      if (selectedCategory !== "ALL" && item.categorySlug !== selectedCategory) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        return (
          item.question.toLowerCase().includes(q) ||
          item.answer.toLowerCase().includes(q) ||
          item.categoryName.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [items, selectedCategory, searchQuery]);

  const activeCategoryMeta = categories.find((c) => c.slug === selectedCategory);

  const resetFilters = () => {
    setSelectedCategory("ALL");
    setSearchQuery("");
  };

  return (
    <div className="min-h-[65vh] bg-section pb-16">
      <EditorialPageHero
        breadcrumbs={[{ label: "Frequently Asked Questions" }]}
        badge="Platform FAQ Directory"
        badgeIcon={<HelpCircle className="h-3.5 w-3.5 text-accent" aria-hidden="true" />}
        title="Frequently Asked Questions"
        description="Clear answers on property discovery, listing submission requests, calculators, enquiries, and platform policies."
        align="center"
        containerWidth="reading"
      >
        <div className="relative mx-auto max-w-xl">
          <label htmlFor="faq-search-input" className="sr-only">
            Search FAQs
          </label>
          <Search
            className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <input
            id="faq-search-input"
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search questions, topics, or keywords..."
            className="h-12 w-full rounded-xl border border-border bg-surface pl-11 pr-10 text-sm text-primary shadow-subtle placeholder:text-muted-foreground transition-colors focus:border-accent focus:outline-none focus:ring-2 focus:ring-ring/20"
          />
          {searchQuery ? (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              aria-label="Clear FAQ search"
              className="absolute right-3 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-surface-muted hover:text-primary"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          ) : null}
        </div>
      </EditorialPageHero>

      <div className="mx-auto max-w-5xl space-y-8 px-4 pt-8 sm:px-6 lg:px-8">
        {/* Category Filter Tabs */}
        <div
          role="tablist"
          aria-label="FAQ categories"
          className="flex flex-wrap items-center gap-2"
        >
          <button
            type="button"
            role="tab"
            aria-selected={selectedCategory === "ALL"}
            onClick={() => setSelectedCategory("ALL")}
            className={`rounded-full px-4 py-2 text-xs font-semibold transition-colors ${
              selectedCategory === "ALL"
                ? "bg-primary text-white shadow-subtle"
                : "border border-border bg-surface text-muted-foreground hover:border-accent/40 hover:text-primary"
            }`}
          >
            All Topics ({items.length})
          </button>
          {categories.map((cat) => {
            const count = categoryCounts.get(cat.slug) ?? 0;
            const isActive = selectedCategory === cat.slug;
            return (
              <button
                key={cat.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setSelectedCategory(cat.slug)}
                className={`rounded-full px-4 py-2 text-xs font-semibold transition-colors ${
                  isActive
                    ? "bg-primary text-white shadow-subtle"
                    : "border border-border bg-surface text-muted-foreground hover:border-accent/40 hover:text-primary"
                }`}
              >
                {cat.name} ({count})
              </button>
            );
          })}
        </div>

        {activeCategoryMeta?.description ? (
          <div className="rounded-2xl border border-border bg-surface px-5 py-4 text-sm text-muted-foreground shadow-subtle">
            <strong className="font-display font-semibold text-primary">
              {activeCategoryMeta.name}:
            </strong>{" "}
            {activeCategoryMeta.description}
          </div>
        ) : null}

        {/* Results Meta */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-medium text-muted-foreground">
          <span>
            Showing <strong className="text-primary">{filteredItems.length}</strong>{" "}
            {filteredItems.length === 1 ? "question" : "questions"}
            {searchQuery.trim() ? ` matching "${searchQuery.trim()}"` : ""}
          </span>
          {(selectedCategory !== "ALL" || searchQuery.trim()) ? (
            <button
              type="button"
              onClick={resetFilters}
              className="font-semibold text-accent hover:underline"
            >
              Reset filters
            </button>
          ) : null}
        </div>

        {/* FAQ Accordion List */}
        {filteredItems.length === 0 ? (
          <ContentEmptyState
            title="No matching questions found"
            description="Try a shorter keyword or reset your selected topic to browse all published property25 FAQs."
            onReset={resetFilters}
            resetLabel="Show All FAQs"
            actionLabel="Contact Support"
            actionHref="/contact"
          />
        ) : (
          <EditorialFaqAccordion
            items={filteredItems.map((item) => ({
              id: item.id,
              question: item.question,
              answer: item.answer,
              category: item.categoryName,
              featured: item.isFeatured,
            }))}
          />
        )}

        {/* Still Have Questions CTA */}
        <EditorialCTASection
          eyebrow="Need Further Assistance?"
          title="Still have a question about property25?"
          description="Explore our step-by-step Help Center guides or submit a direct inquiry to our Support & Moderation Desk."
          primaryAction={{ label: "Contact Support Desk", href: "/contact" }}
          secondaryAction={{ label: "Browse Help Center", href: "/help" }}
          variant="navy"
        />
      </div>
    </div>
  );
}
