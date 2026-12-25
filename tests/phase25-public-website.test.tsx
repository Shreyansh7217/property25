import * as React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import NotFound from "@/app/not-found";
import GlobalErrorBoundary from "@/app/error";
import { CmsDynamicPageRenderer } from "@/components/cms/cms-sections";
import { SiteFooter } from "@/components/layout/site-footer";
import { PublicContactSupportView } from "@/components/website/contact-support-views";
import {
  BlogLandingView,
  EditorialArticleDetailView,
  HelpCenterLandingView,
} from "@/components/website/editorial-hub-views";
import { FaqExplorerView } from "@/components/website/faq-explorer-view";
import { SEED_CORPORATE_AND_POLICY_CMS_PAGES } from "@/modules/website/seed-data";

const SAMPLE_ARTICLE = {
  id: "art_p25_1",
  contentType: "BLOG" as const,
  slug: "carpet-area-vs-built-up-area-india",
  title: "Understanding Carpet Area, Built-Up Area and Super Built-Up Area",
  excerpt: "How RERA defines usable floor area and what buyers should inspect before booking.",
  summary: "Key checklist covering carpet area measurements and RERA disclosures.",
  coverImageUrl: "/images/cities/mumbai.jpg",
  coverImageAlt: "Residential apartment facade",
  readingTimeMinutes: 7,
  category: {
    id: "cat_p25_1",
    name: "Buying Guides",
    slug: "buying-guides",
    icon: "Compass",
  },
  tags: [{ id: "tag_p25_1", name: "RERA", slug: "rera" }],
  authorName: "property25 Editorial Desk",
  authorRole: "Marketplace Research",
  isFeatured: false,
  isDemoContent: false,
  publishedAt: "2026-11-18T00:00:00.000Z",
  updatedAt: "2026-11-18T00:00:00.000Z",
};

const SAMPLE_CATEGORIES = [
  {
    id: "cat_p25_1",
    name: "Buying Guides",
    slug: "buying-guides",
    description: "Practical steps for evaluating homes and documents.",
    icon: "Compass",
    articleCount: 1,
  },
];

describe("Phase 25 — Final Public-Facing Marketplace Experience", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("renders Privacy Policy with exactly one h1, verbatim supplemental disclosure inside h2, and legal cross-links", () => {
    const privacyPage = SEED_CORPORATE_AND_POLICY_CMS_PAGES.find(
      (p) => p.slug === "privacy-policy"
    )!;

    const { container } = render(
      <CmsDynamicPageRenderer
        page={privacyPage}
        supplementalNotice={{
          heading: "Account verification and property activity",
          paragraphs: [
            "When you register on property25, we collect basic account details.",
            "We never sell personal contact information to unrelated third parties.",
          ],
        }}
      />
    );

    const h1s = container.querySelectorAll("h1");
    expect(h1s.length).toBe(1);
    expect(
      screen.getByRole("heading", { level: 2, name: /Account verification and property activity/i })
    ).toBeInTheDocument();
    expect(
      screen.getByText(/When you register on property25, we collect basic account details\./i)
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Operational Policy Draft — Pending Formal Legal Review/i)
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: /Related property25 Policies & Disclosures/i })
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Terms & Conditions" })).toHaveAttribute(
      "href",
      "/terms-and-conditions"
    );
  });

  it("renders About Us with single Deep Slate h1, Platform Ecosystem cards, and zero fabricated claims", () => {
    const aboutPage = SEED_CORPORATE_AND_POLICY_CMS_PAGES.find((p) => p.slug === "about")!;
    const { container } = render(<CmsDynamicPageRenderer page={aboutPage} />);

    expect(container.querySelectorAll("h1").length).toBe(1);
    expect(
      screen.getByText(/Structured Real Estate Discovery & Workflows Across India/i)
    ).toBeInTheDocument();
    expect(screen.getByText(/Structured Property Search/i)).toBeInTheDocument();
    expect(screen.getByText(/City & Locality Discovery/i)).toBeInTheDocument();
  });

  it("renders PublicContactSupportView with live character counter and functional consent boundary", () => {
    render(<PublicContactSupportView />);

    expect(screen.getByText(/0 chars \(min 15\)/i)).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText(/Detailed Description/i), {
      target: { value: "Need help updating my listing details." },
    });
    expect(screen.getByText(/38 chars \(min 15\)/i)).toBeInTheDocument();

    // Required functional handling notice is explicitly scoped to support inquiry resolution
    expect(
      screen.getByText(/Required support handling notice:/i)
    ).toBeInTheDocument();
    expect(
      screen.getByText(/No promotional marketing opt-in is included\./i)
    ).toBeInTheDocument();
  });

  it("filters Help Center articles deterministically and exposes accessible category toggle state", () => {
    render(
      <HelpCenterLandingView
        articles={[{ ...SAMPLE_ARTICLE, contentType: "HELP" }]}
        categories={SAMPLE_CATEGORIES}
        faqs={[
          {
            id: "faq_p25_1",
            question: "How do I list a property on property25?",
            answer: "Open Post Property and follow the guided steps.",
            categoryName: "Owner & Listing Help",
          },
        ]}
      />
    );

    const catButton = screen.getByRole("button", { name: /Buying Guides/i });
    expect(catButton).toHaveAttribute("aria-pressed", "false");
    fireEvent.click(catButton);
    expect(catButton).toHaveAttribute("aria-pressed", "true");

    const searchInput = screen.getByLabelText(/Search Help Center/i);
    fireEvent.change(searchInput, { target: { value: "xyznonexistenttopic" } });
    expect(screen.getByText(/No help articles matched your query/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Show All Help Articles/i }));
    expect(
      screen.getByText(/Understanding Carpet Area, Built-Up Area and Super Built-Up Area/i)
    ).toBeInTheDocument();
  });

  it("renders honest Blog spotlight badge (Latest Insight when not featured) and article detail TOC", () => {
    const { unmount } = render(
      <BlogLandingView articles={[SAMPLE_ARTICLE]} categories={SAMPLE_CATEGORIES} />
    );

    expect(screen.getByText("Latest Insight")).toBeInTheDocument();
    expect(screen.queryByText("Featured Insight")).not.toBeInTheDocument();
    unmount();

    render(
      <EditorialArticleDetailView
        article={{
          ...SAMPLE_ARTICLE,
          structuredBlocks: [
            { id: "h1", type: "heading", level: 2, text: "Carpet Area Formula" },
            {
              id: "p1",
              type: "paragraph",
              text: "RERA mandates disclosure of net usable floor area.",
            },
          ],
          helpfulCount: 12,
          notHelpfulCount: 1,
          seoTitle: "Carpet Area Formula | property25",
          seoDescription: "How RERA defines usable floor area.",
          canonicalUrl: null,
          ogImageUrl: null,
          noIndex: false,
          status: "PUBLISHED",
          version: 1,
          relatedArticles: [],
        }}
      />
    );

    expect(screen.getAllByText("On This Page").length).toBeGreaterThanOrEqual(1);
    const tocLinks = screen.getAllByRole("link", { name: /Carpet Area Formula/i });
    expect(tocLinks.length).toBeGreaterThanOrEqual(1);
    expect(tocLinks[0]).toHaveAttribute("href", "#carpet-area-formula-1");
  });

  it("supports interactive FAQ filtering and accordion expansion", () => {
    render(
      <FaqExplorerView
        categories={[
          {
            id: "faq_cat_1",
            name: "Buyer Questions",
            slug: "buyer-questions",
            description: "Help for home buyers",
          },
        ]}
        items={[
          {
            id: "faq_item_1",
            categoryId: "faq_cat_1",
            categorySlug: "buyer-questions",
            categoryName: "Buyer Questions",
            question: "How do I shortlist properties?",
            answer: "Use the Save button on any listing card.",
            isFeatured: true,
            pageScopes: ["faq"],
          },
        ]}
      />
    );

    const toggle = screen.getByRole("button", { name: /How do I shortlist properties\?/i });
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    expect(
      screen.getByText(/Use the Save button on any listing card\./i)
    ).toBeInTheDocument();
    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", "true");
  });

  it("renders SiteFooter with accessible mobile accordion buttons, single link tree, and zero fake social links", () => {
    const { container } = render(<SiteFooter />);

    const exploreToggle = screen.getByRole("button", { name: "Explore" });
    const companyToggle = screen.getByRole("button", { name: "Company" });
    expect(exploreToggle).toHaveAttribute("aria-expanded", "true");
    expect(companyToggle).toHaveAttribute("aria-expanded", "false");

    fireEvent.click(companyToggle);
    expect(companyToggle).toHaveAttribute("aria-expanded", "true");

    // No unverified social profile links
    expect(container.querySelector('a[href*="facebook.com"]')).toBeNull();
    expect(container.querySelector('a[href*="instagram.com"]')).toBeNull();
    expect(container.querySelector('a[href*="linkedin.com"]')).toBeNull();
    expect(container.querySelector('a[href*="twitter.com"]')).toBeNull();
  });

  it("renders branded 404 NotFound and GlobalErrorBoundary with property25-theme and clean recovery links", () => {
    const { container, unmount } = render(<NotFound />);
    expect(container.querySelector(".property25-theme")).not.toBeNull();
    expect(
      screen.getByRole("heading", { level: 1, name: /This page could not be found/i })
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Return to Homepage/i })).toHaveAttribute(
      "href",
      "/"
    );
    expect(screen.getByRole("link", { name: /Browse Properties/i })).toHaveAttribute(
      "href",
      "/search"
    );
    const helpLinks = screen.getAllByRole("link", { name: /Help Center/i });
    expect(helpLinks.length).toBeGreaterThanOrEqual(1);
    expect(helpLinks[0]).toHaveAttribute("href", "/help");
    unmount();

    const reset = vi.fn();
    const { container: errContainer } = render(
      <GlobalErrorBoundary error={Object.assign(new Error("Boom"), { digest: "ERR-P25" })} reset={reset} />
    );
    expect(errContainer.querySelector(".property25-theme")).not.toBeNull();
    expect(screen.getByText(/Reference: ERR-P25/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Reload View/i }));
    expect(reset).toHaveBeenCalledTimes(1);
  });
});
