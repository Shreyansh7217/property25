import * as React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { CmsDynamicPageRenderer } from "@/components/cms/cms-sections";
import { AdminSupportTicketsConsole } from "@/components/admin/admin-support-tickets-console";
import { EditorialContentStudio } from "@/components/admin/editorial-content-studio";
import { PageBuilderStudio } from "@/components/admin/page-builder-studio";
import {
  PublicContactSupportView,
  UserSupportTicketsView,
} from "@/components/website/contact-support-views";
import {
  BlogLandingView,
  EditorialArticleDetailView,
  GuidesLandingView,
  HelpCenterLandingView,
} from "@/components/website/editorial-hub-views";
import { FaqExplorerView } from "@/components/website/faq-explorer-view";
import {
  AffordabilityCalculatorView,
  AreaConverterView,
  EmiCalculatorView,
  RentalYieldCalculatorView,
} from "@/components/website/property-calculators-views";
import { SEED_CORPORATE_AND_POLICY_CMS_PAGES } from "@/modules/website/seed-data";

describe("Prompt 15 — Website Platform UI Components", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("renders /about and /privacy-policy via CmsDynamicPageRenderer with legal review disclosure", () => {
    const aboutPage = SEED_CORPORATE_AND_POLICY_CMS_PAGES.find((p) => p.slug === "about")!;
    const { unmount } = render(<CmsDynamicPageRenderer page={aboutPage} />);
    expect(
      screen.getByText(/Structured Real Estate Discovery & Workflows Across India/i)
    ).toBeInTheDocument();
    unmount();

    const privacyPage = SEED_CORPORATE_AND_POLICY_CMS_PAGES.find(
      (p) => p.slug === "privacy-policy"
    )!;
    render(<CmsDynamicPageRenderer page={privacyPage} />);
    expect(
      screen.getByText(/Operational Policy Draft — Pending Formal Legal Review/i)
    ).toBeInTheDocument();
  });

  it("submits a support ticket in PublicContactSupportView and displays the reference code", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          data: {
            id: "ticket_1",
            reference: "BHM-SUP-20261118-A1B2C3",
            status: "OPEN",
            priority: "HIGH",
            createdAt: "2026-11-18T00:00:00.000Z",
          },
        }),
        { status: 201 }
      )
    );

    render(<PublicContactSupportView initialCategory="REPORT_LISTING" />);

    fireEvent.change(screen.getByLabelText(/Full Name/i), {
      target: { value: "Priya Nair" },
    });
    fireEvent.change(screen.getByLabelText(/Email Address/i), {
      target: { value: "priya.nair@example.com" },
    });
    fireEvent.change(screen.getByLabelText(/Reported Property Slug/i), {
      target: { value: "3-bhk-emerald-crest-whitefield-bengaluru" },
    });
    fireEvent.change(screen.getByLabelText(/Subject/i), {
      target: { value: "Duplicate listing report" },
    });
    fireEvent.change(screen.getByLabelText(/Detailed Description/i), {
      target: {
        value: "This listing appears twice with different contact numbers in Whitefield.",
      },
    });

    fireEvent.click(screen.getByRole("button", { name: /Submit Support Ticket/i }));

    await waitFor(() => {
      expect(
        screen.getAllByText(/BHM-SUP-20261118-A1B2C3/i).length
      ).toBeGreaterThanOrEqual(1);
    });
  });

  it("renders UserSupportTicketsView and posts a customer reply", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          data: {
            id: "rep_2",
            authorName: "Priya Nair",
            authorRoleLabel: "Customer",
            message: "Thank you, sharing the screenshot details.",
            createdAt: "2026-11-18T01:00:00.000Z",
          },
        }),
        { status: 201 }
      )
    );

    render(
      <UserSupportTicketsView
        initialTickets={[
          {
            id: "ticket_1",
            reference: "BHM-SUP-20261118-A1B2C3",
            category: "TECHNICAL_SUPPORT",
            subject: "Unable to upload floor plan image",
            message: "Getting an error while uploading PNG floor plan.",
            reportedPropertyRef: null,
            status: "WAITING_FOR_CUSTOMER",
            priority: "HIGH",
            createdAt: "2026-11-18T00:00:00.000Z",
            updatedAt: "2026-11-18T00:00:00.000Z",
            resolvedAt: null,
            replies: [],
          },
        ]}
      />
    );

    expect(
      screen.getAllByText("Unable to upload floor plan image").length
    ).toBeGreaterThanOrEqual(1);
    fireEvent.change(screen.getByLabelText(/Add a Reply to Support/i), {
      target: { value: "Thank you, sharing the screenshot details." },
    });
    fireEvent.click(screen.getByRole("button", { name: /Post Reply/i }));

    await waitFor(() => {
      expect(
        screen.getByText("Thank you, sharing the screenshot details.")
      ).toBeInTheDocument();
    });
  });

  it("updates EMI, Affordability, Area Converter, and Rental Yield calculators interactively", () => {
    const { unmount: unmountEmi } = render(<EmiCalculatorView />);
    expect(screen.getByTestId("emi-monthly-value")).toHaveTextContent("₹65,087");
    fireEvent.change(screen.getByLabelText(/Loan Principal Amount/i), {
      target: { value: "5000000" },
    });
    expect(screen.getByTestId("emi-monthly-value")).toHaveTextContent("₹43,391");
    unmountEmi();

    const { unmount: unmountAff } = render(<AffordabilityCalculatorView />);
    expect(screen.getByTestId("affordability-max-budget")).toBeInTheDocument();
    unmountAff();

    const { unmount: unmountArea } = render(<AreaConverterView />);
    expect(screen.getByTestId("area-converted-value")).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText(/From Unit/i), {
      target: { value: "BIGHA_UP_NCR_PUCCA" },
    });
    expect(screen.getByText(/Regional Land Unit Notice/i)).toBeInTheDocument();
    unmountArea();

    const { unmount: unmountYield } = render(<RentalYieldCalculatorView />);
    expect(screen.getByTestId("rental-gross-yield")).toHaveTextContent("4.2%");
    unmountYield();
  });

  it("renders BlogLandingView, GuidesLandingView, HelpCenterLandingView, EditorialArticleDetailView, and FaqExplorerView", () => {
    const sampleArticle = {
      id: "art_1",
      contentType: "BLOG" as const,
      slug: "rera-carpet-area-explained",
      title: "RERA Carpet Area vs Built-Up Area Explained",
      excerpt: "Understand how RERA defines carpet area across Indian states.",
      summary: "Executive summary of RERA carpet area rules.",
      coverImageUrl: "/images/cities/mumbai.jpg",
      coverImageAlt: "Mumbai skyline",
      readingTimeMinutes: 6,
      category: {
        id: "cat_1",
        name: "Buying Guides",
        slug: "buying-guides",
        icon: "Home",
      },
      tags: [{ id: "tag_1", name: "RERA", slug: "rera" }],
      authorName: "BhumiSetu Editorial Desk",
      authorRole: "Legal Research",
      isFeatured: true,
      isDemoContent: true,
      publishedAt: "2026-11-18T00:00:00.000Z",
      updatedAt: "2026-11-18T00:00:00.000Z",
    };

    const categories = [
      {
        id: "cat_1",
        name: "Buying Guides",
        slug: "buying-guides",
        description: "Guides for property buyers",
        icon: "Home",
        articleCount: 1,
      },
    ];

    const { unmount: u1 } = render(
      <BlogLandingView articles={[sampleArticle]} categories={categories} />
    );
    expect(
      screen.getByText("RERA Carpet Area vs Built-Up Area Explained")
    ).toBeInTheDocument();
    u1();

    const { unmount: u2 } = render(
      <GuidesLandingView
        guides={[{ ...sampleArticle, contentType: "GUIDE" }]}
        categories={categories}
      />
    );
    expect(
      screen.getByText("RERA Carpet Area vs Built-Up Area Explained")
    ).toBeInTheDocument();
    u2();

    const { unmount: u3 } = render(
      <HelpCenterLandingView
        articles={[{ ...sampleArticle, contentType: "HELP" }]}
        categories={categories}
        faqs={[
          {
            id: "faq_1",
            question: "How do I post a property?",
            answer: "Sign in and click Post Property.",
            categoryName: "Owner Questions",
          },
        ]}
      />
    );
    expect(screen.getByText("How do I post a property?")).toBeInTheDocument();
    u3();

    const { unmount: u4 } = render(
      <EditorialArticleDetailView
        article={{
          ...sampleArticle,
          structuredBlocks: [
            { id: "b1", type: "heading", level: 2, text: "What is RERA Carpet Area?" },
            {
              id: "b2",
              type: "paragraph",
              text: "RERA carpet area is the net usable floor area of an apartment.",
            },
          ],
          helpfulCount: 14,
          notHelpfulCount: 1,
          seoTitle: "RERA Carpet Area | BhumiSetu",
          seoDescription: "Understand RERA carpet area.",
          canonicalUrl: null,
          ogImageUrl: null,
          noIndex: false,
          status: "PUBLISHED",
          version: 1,
          relatedArticles: [],
        }}
      />
    );
    expect(screen.getAllByText("What is RERA Carpet Area?").length).toBeGreaterThanOrEqual(1);
    u4();

    const { unmount: u5 } = render(
      <FaqExplorerView
        categories={[
          {
            id: "fcat_1",
            slug: "general",
            name: "General Platform",
            description: "General questions",
          },
        ]}
        items={[
          {
            id: "faq_1",
            categoryId: "fcat_1",
            categorySlug: "general",
            categoryName: "General Platform",
            question: "Is BhumiSetu free for property seekers?",
            answer: "Yes, searching and shortlisting properties is free.",
            isFeatured: true,
            pageScopes: ["faq"],
          },
        ]}
      />
    );
    expect(
      screen.getByText("Is BhumiSetu free for property seekers?")
    ).toBeInTheDocument();
    u5();
  });

  it("renders PageBuilderStudio, EditorialContentStudio, and AdminSupportTicketsConsole", () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ items: [], data: { items: [], categories: [], tags: [] } }), {
        status: 200,
      })
    );

    const { unmount: u1 } = render(<PageBuilderStudio />);
    expect(screen.getByText(/Website Pages & Visual Section Studio/i)).toBeInTheDocument();
    u1();

    const { unmount: u2 } = render(<EditorialContentStudio />);
    expect(
      screen.getByText(/Blog, Property Guides, Help Center & Shared FAQs/i)
    ).toBeInTheDocument();
    u2();

    const { unmount: u3 } = render(
      <AdminSupportTicketsConsole
        initialTickets={[
          {
            id: "t1",
            reference: "BHM-SUP-20261118-999999",
            userId: null,
            name: "Vikram Singh",
            email: "vikram@example.com",
            phone: "+919876543210",
            category: "REPORT_LISTING",
            subject: "Incorrect locality pin on listing",
            message: "The listing is in Powai, not Andheri.",
            reportedPropertyRef: "powai-lakeview-2bhk",
            status: "OPEN",
            priority: "HIGH",
            assignedAdminName: null,
            createdAt: "2026-11-18T00:00:00.000Z",
            updatedAt: "2026-11-18T00:00:00.000Z",
            resolvedAt: null,
            replies: [
              {
                id: "r1",
                authorName: "Support Admin",
                authorRoleLabel: "Internal Note",
                message: "Checked coordinates with moderation team.",
                visibility: "INTERNAL_ADMIN_NOTE",
                createdAt: "2026-11-18T01:00:00.000Z",
              },
            ],
          },
        ]}
      />
    );
    expect(screen.getByText(/Internal Note \(Admin Only\)/i)).toBeInTheDocument();
    u3();
  });
});
