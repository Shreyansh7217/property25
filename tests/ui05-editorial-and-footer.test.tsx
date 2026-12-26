import * as React from "react";
import { describe, expect, it, vi, beforeEach } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { CmsDynamicPageRenderer } from "@/components/cms/cms-sections";
import { PublicContactSupportView } from "@/components/website/contact-support-views";
import {
  BlogLandingView,
  EditorialArticleDetailView,
} from "@/components/website/editorial-hub-views";
import { FaqExplorerView } from "@/components/website/faq-explorer-view";
import {
  AreaConverterView,
  EmiCalculatorView,
  RentalYieldCalculatorView,
} from "@/components/website/property-calculators-views";
import { SiteFooter } from "@/components/layout/site-footer";
import type { CmsPageInput } from "@/validations/cms";
import type {
  PublicEditorialArticleDetail,
  PublicEditorialArticleSummary,
} from "@/modules/website/service";

function makeArticle(index: number): PublicEditorialArticleSummary {
  return {
    id: `art-${index}`,
    slug: `indian-property-insight-${index}`,
    contentType: "BLOG",
    title: `Indian Property Market Insight #${index}`,
    excerpt: `Practical guidance on RERA disclosures and home buying step ${index}.`,
    summary: null,
    coverImageUrl: null,
    coverImageAlt: null,
    authorName: "property25 Editorial",
    authorRole: "Research Desk",
    readingTimeMinutes: 5,
    isFeatured: index === 1,
    isDemoContent: false,
    publishedAt: "2026-01-15T10:00:00.000Z",
    updatedAt: "2026-01-20T10:00:00.000Z",
    category: {
      id: "cat-buying",
      name: index % 2 === 0 ? "RERA & Legal" : "Buying Guides",
      slug: index % 2 === 0 ? "rera-legal" : "buying-guides",
      icon: null,
    },
    tags: [{ id: "tag-rera", name: "RERA", slug: "rera" }],
  };
}

describe("UI-05 Corporate, Editorial, Calculator & Footer Experience", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("renders LEGAL_DOCUMENT with sticky/collapsible Clause Table of Contents and draft notice", () => {
    const legalPage: CmsPageInput = {
      slug: "privacy-policy",
      title: "Privacy Policy",
      summary: "How property25 handles personal data.",
      noIndex: false,
      sections: [
        {
          key: "legal-body",
          type: "LEGAL_DOCUMENT",
          heading: "Privacy Policy Clauses",
          sortOrder: 0,
          isEnabled: true,
          payload: {
            documentVersion: "1.2",
            effectiveDate: "2026-01-01",
            lastUpdatedDate: "2026-02-01",
            reviewStatus: "DRAFT_REQUIRES_LEGAL_REVIEW",
            reviewNotice: "Subject to periodic counsel review.",
            clauses: [
              {
                id: "scope",
                title: "1. Scope of Data Collection",
                body: "We collect only inquiry details voluntarily submitted by users.",
              },
              {
                id: "retention",
                title: "2. Data Retention & Deletion",
                body: "Users may request inquiry deletion through the support desk.",
              },
            ],
          },
        },
      ],
    };

    render(<CmsDynamicPageRenderer page={legalPage} />);

    expect(
      screen.getByText(/Operational Policy Draft — Pending Formal Legal Review/i)
    ).toBeInTheDocument();
    expect(screen.getByText(/Version: 1.2/i)).toBeInTheDocument();
    expect(screen.getByRole("navigation", { name: "Policy Sections" })).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /1\. Scope of Data Collection/i })
    ).toHaveAttribute("href", "#clause-scope");
    expect(document.getElementById("clause-retention")).toBeInTheDocument();
  });

  it("renders /about with platform capabilities strip and accessible CMS FAQ accordion", () => {
    const aboutPage: CmsPageInput = {
      slug: "about",
      title: "About property25",
      summary: "Indian real estate discovery.",
      noIndex: false,
      sections: [
        {
          key: "hero",
          type: "SPLIT_HERO",
          sortOrder: 0,
          isEnabled: true,
          payload: {
            eyebrow: "About property25",
            heading: "Transparent Real Estate Discovery Across India",
            description: "Structured property specifications and verified listings.",
            imageUrl: "/images/hero-architecture.jpg",
            imageAlt: "Modern architecture",
            imagePosition: "right",
          },
        },
        {
          key: "about-faq",
          type: "FAQ",
          heading: "Platform Questions",
          sortOrder: 1,
          isEnabled: true,
          payload: {
            items: [
              {
                question: "How are property listings reviewed?",
                answer: "Every submission passes through moderation checks.",
              },
              {
                question: "Are calculators free to use?",
                answer: "Yes, all planning tools are open to every visitor.",
              },
            ],
          },
        },
      ],
    };

    render(<CmsDynamicPageRenderer page={aboutPage} />);

    expect(
      screen.getByText("Built for Transparent Property Discovery")
    ).toBeInTheDocument();

    const secondFaqButton = screen.getByRole("button", {
      name: /Are calculators free to use\?/i,
    });
    expect(secondFaqButton).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(secondFaqButton);
    expect(secondFaqButton).toHaveAttribute("aria-expanded", "true");
    expect(
      screen.getByText(/Yes, all planning tools are open to every visitor\./i)
    ).toBeVisible();
  });

  it("hides locked dashboard support links in public launch mode and renders ContactInfoCard only when verified contact props are supplied", () => {
    const { rerender } = render(
      <PublicContactSupportView
        publicLaunchMode={true}
        heading="Let's Find the Right Way Forward."
      />
    );

    expect(screen.queryByRole("link", { name: /Sign In to Track Tickets/i })).not.toBeInTheDocument();
    expect(screen.queryByText(/Dashboard → Support/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Direct Support Channels/i)).not.toBeInTheDocument();

    rerender(
      <PublicContactSupportView
        publicLaunchMode={true}
        contactEmail="desk@landspacefinder.in"
        contactPhone="+91 80400 12345"
        heading="Let's Find the Right Way Forward."
      />
    );

    expect(screen.getByText(/Direct Support Channels/i)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /desk@landspacefinder\.in/i })).toHaveAttribute(
      "href",
      "mailto:desk@landspacefinder.in"
    );
    expect(screen.getByRole("link", { name: /\+91 80400 12345/i })).toHaveAttribute(
      "href",
      "tel:+918040012345"
    );
  });

  it("paginates BlogLandingView articles cleanly and resets empty search filters", () => {
    const articles = Array.from({ length: 12 }, (_, idx) => makeArticle(idx + 1));
    const categories = [
      {
        id: "cat-buying",
        name: "Buying Guides",
        slug: "buying-guides",
        description: "Guides",
        icon: null,
        articleCount: 6,
      },
      {
        id: "cat-rera",
        name: "RERA & Legal",
        slug: "rera-legal",
        description: "Legal",
        icon: null,
        articleCount: 6,
      },
    ];

    render(<BlogLandingView articles={articles} categories={categories} />);

    // Featured article + 9 grid items on Page 1 -> 2 remaining items on Page 2
    expect(screen.getByText(/Featured Insight/i)).toBeInTheDocument();
    expect(screen.getByRole("navigation", { name: "Pagination" })).toBeInTheDocument();
    expect(screen.getByText(/Indian Property Market Insight #10/i)).toBeInTheDocument();
    expect(screen.queryByText(/Indian Property Market Insight #12/i)).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Next/i }));
    expect(screen.getByText(/Indian Property Market Insight #12/i)).toBeInTheDocument();

    // Empty search -> Reset Filters restores content
    const searchInput = screen.getByLabelText(/Search real estate articles/i);
    fireEvent.change(searchInput, { target: { value: "zzzz-no-match-xyz" } });
    expect(screen.getByText(/No articles matched your filter criteria/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Reset Filters/i }));
    expect(screen.getByText(/^Indian Property Market Insight #1$/i)).toBeInTheDocument();
  });

  it("renders guide article detail with TOC, legal disclaimer, List Your Property CTA, and real feedback POST", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ ok: true }),
    });
    vi.stubGlobal("fetch", fetchMock);

    const guide: PublicEditorialArticleDetail = {
      ...makeArticle(1),
      contentType: "GUIDE",
      summary: "Check RERA registration and title chain before paying booking amounts.",
      seoTitle: null,
      seoDescription: null,
      canonicalUrl: null,
      ogImageUrl: null,
      noIndex: false,
      status: "PUBLISHED",
      version: 1,
      isPreview: false,
      helpfulCount: 14,
      notHelpfulCount: 1,
      structuredBlocks: [
        {
          id: "h1",
          type: "heading",
          level: 2,
          text: "Verify RERA Registration",
          anchorId: "verify-rera",
        },
        {
          id: "p1",
          type: "paragraph",
          text: "Confirm the official state RERA registration ID before reserving any apartment.",
        },
      ],
      relatedArticles: [],
    };

    render(<EditorialArticleDetailView article={guide} />);

    expect(screen.getByText(/General Information Notice/i)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "List Your Property" })).toHaveAttribute(
      "href",
      "/post-property"
    );
    expect(screen.queryByText(/Post Property Free/i)).not.toBeInTheDocument();

    const helpfulBtn = screen.getByRole("button", { name: /Yes, Helpful \(14\)/i });
    fireEvent.click(helpfulBtn);

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/website/help-feedback",
        expect.objectContaining({ method: "POST" })
      );
    });
    expect(screen.getByText(/Thank you for your feedback!/i)).toBeInTheDocument();
  });

  it("supports accessible FAQ accordion expansion and search filtering in FaqExplorerView", () => {
    render(
      <FaqExplorerView
        categories={[
          { id: "c1", slug: "buying", name: "Buying", description: "Home buying FAQs" },
          { id: "c2", slug: "listing", name: "Listing", description: "Listing request FAQs" },
        ]}
        items={[
          {
            id: "f1",
            categoryId: "c1",
            categorySlug: "buying",
            categoryName: "Buying",
            question: "How do I filter by RERA registered listings?",
            answer: "Use the RERA filter chip inside the search sidebar.",
            isFeatured: true,
            pageScopes: ["faq"],
          },
          {
            id: "f2",
            categoryId: "c2",
            categorySlug: "listing",
            categoryName: "Listing",
            question: "How do I submit a property listing request?",
            answer: "Fill out the List Your Property form for review.",
            isFeatured: false,
            pageScopes: ["faq"],
          },
        ]}
      />
    );

    const secondQ = screen.getByRole("button", {
      name: /How do I submit a property listing request\?/i,
    });
    expect(secondQ).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(secondQ);
    expect(secondQ).toHaveAttribute("aria-expanded", "true");

    fireEvent.click(screen.getByRole("tab", { name: /Buying \(1\)/i }));
    expect(
      screen.queryByRole("button", { name: /How do I submit a property listing request\?/i })
    ).not.toBeInTheDocument();
  });

  it("supports Reset Defaults across calculators and Copy Result on AreaConverterView", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText },
      configurable: true,
    });

    const { unmount } = render(<EmiCalculatorView />);
    const principalInput = screen.getByLabelText(/Loan Principal Amount/i);
    fireEvent.change(principalInput, { target: { value: "5000000" } });
    expect(screen.getByTestId("emi-monthly-value")).toHaveTextContent("₹43,391");

    fireEvent.click(screen.getByRole("button", { name: /Reset Defaults/i }));
    expect(screen.getByTestId("emi-monthly-value")).toHaveTextContent("₹65,087");
    unmount();

    const { unmount: unmountArea } = render(<AreaConverterView />);
    fireEvent.click(screen.getByRole("button", { name: /Copy Result/i }));
    await waitFor(() => {
      expect(writeText).toHaveBeenCalledTimes(1);
      expect(screen.getByText(/Copied/i)).toBeInTheDocument();
    });
    unmountArea();

    render(<RentalYieldCalculatorView />);
    const rentInput = screen.getByLabelText(/Expected Monthly Rent/i);
    fireEvent.change(rentInput, { target: { value: "84000" } });
    expect(screen.getByTestId("rental-gross-yield")).toHaveTextContent("8.4%");
    fireEvent.click(screen.getByRole("button", { name: /Reset Defaults/i }));
    expect(screen.getByTestId("rental-gross-yield")).toHaveTextContent("4.2%");
  });

  it("renders the deep-navy SiteFooter with all 5 headings, legal links, and public-launch filtering", () => {
    const { container } = render(<SiteFooter publicLaunchMode={true} />);
    const footerEl = container.querySelector("footer");
    expect(footerEl).toHaveClass("bg-inverse");

    for (const heading of ["Explore", "Owners and partners", "Tools and guides", "Company", "Help"]) {
      expect(screen.getByRole("heading", { name: heading })).toBeInTheDocument();
    }

    // No locked dashboard routes leak in public launch mode
    expect(container.querySelector('a[href^="/dashboard"]')).toBeNull();
    expect(container.querySelector('a[href="/register"]')).toBeNull();
    // Bottom quick legal links exist
    expect(container.querySelector('a[href="/privacy-policy"]')).not.toBeNull();
    expect(container.querySelector('a[href="/terms-and-conditions"]')).not.toBeNull();
    expect(container.querySelector('a[href="/disclaimer"]')).not.toBeNull();
  });
});
