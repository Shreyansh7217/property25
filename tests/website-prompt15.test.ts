import { describe, expect, it } from "vitest";
import {
  AREA_UNITS_CATALOG,
  calculatePropertyAffordability,
  calculatePropertyEmi,
  calculateRentalYield,
  convertPropertyArea,
} from "@/lib/calculators/property-calculators";
import { hasPermission } from "@/lib/auth/rbac";
import {
  SEED_CMS_REDIRECTS,
  SEED_CORPORATE_AND_POLICY_CMS_PAGES,
  SEED_EDITORIAL_ARTICLES,
  SEED_FAQ_CATEGORIES,
  SEED_FAQ_ITEMS,
} from "@/modules/website/seed-data";
import { cmsPageInputSchema, RESERVED_CMS_PAGE_SLUGS } from "@/validations/cms";
import {
  cmsRedirectInputSchema,
  editorialArticleInputSchema,
  isSafeInternalOrHttpsUrl,
  sanitizeEditorialText,
  supportTicketCreateSchema,
} from "@/validations/website-content";

describe("Prompt 15 — Website Platform, Page Builder, Calculators, Editorial & Support", () => {
  describe("Test A — Dynamic CMS Page Builder & Seeded Corporate/Role/Legal Pages", () => {
    it("validates all 13 seeded corporate, role-landing, and legal CMS pages against cmsPageInputSchema", () => {
      expect(SEED_CORPORATE_AND_POLICY_CMS_PAGES.length).toBeGreaterThanOrEqual(13);

      const expectedSlugs = [
        "about",
        "how-it-works",
        "careers",
        "for-buyers",
        "for-owners",
        "for-brokers",
        "for-builders",
        "privacy-policy",
        "terms-and-conditions",
        "cookie-policy",
        "disclaimer",
        "listing-policy",
        "grievance-redressal",
      ];

      for (const expectedSlug of expectedSlugs) {
        const found = SEED_CORPORATE_AND_POLICY_CMS_PAGES.find((p) => p.slug === expectedSlug);
        expect(found, `Missing seeded CMS page for /${expectedSlug}`).toBeDefined();
        const parsed = cmsPageInputSchema.safeParse(found);
        expect(parsed.success, `Validation failed for /${expectedSlug}`).toBe(true);
      }
    });

    it("ensures all legal policy pages explicitly carry DRAFT_REQUIRES_LEGAL_REVIEW status", () => {
      const legalSlugs = [
        "privacy-policy",
        "terms-and-conditions",
        "cookie-policy",
        "disclaimer",
        "listing-policy",
        "grievance-redressal",
      ];

      for (const slug of legalSlugs) {
        const page = SEED_CORPORATE_AND_POLICY_CMS_PAGES.find((p) => p.slug === slug)!;
        const legalSection = page.sections.find((s) => s.type === "LEGAL_DOCUMENT");
        expect(legalSection).toBeDefined();
        if (legalSection && legalSection.type === "LEGAL_DOCUMENT") {
          expect(legalSection.payload.reviewStatus).toBe("DRAFT_REQUIRES_LEGAL_REVIEW");
          expect(legalSection.payload.clauses.length).toBeGreaterThanOrEqual(2);
        }
      }
    });

    it("blocks reserved system paths from being used as custom CMS page slugs", () => {
      expect(RESERVED_CMS_PAGE_SLUGS.includes("admin")).toBe(true);
      expect(RESERVED_CMS_PAGE_SLUGS.includes("api")).toBe(true);
      expect(RESERVED_CMS_PAGE_SLUGS.includes("dashboard")).toBe(true);
      expect(RESERVED_CMS_PAGE_SLUGS.includes("search")).toBe(true);
      expect(RESERVED_CMS_PAGE_SLUGS.includes("login")).toBe(true);

      const blockedAttempt = cmsPageInputSchema.safeParse({
        slug: "admin",
        title: "Illegal Admin Override",
        sections: [],
      });
      expect(blockedAttempt.success).toBe(false);
    });
  });

  describe("Test B — Support Ticket Validation & RBAC Separation", () => {
    it("validates public support ticket creation and strips unsafe HTML tags", () => {
      const valid = supportTicketCreateSchema.parse({
        name: "Rohan Kulkarni",
        email: "rohan.kulkarni@example.com",
        phone: "9876543210",
        category: "REPORT_LISTING",
        subject: "Suspicious duplicate listing <script>alert(1)</script> in Whitefield",
        message:
          "This listing appears to use photos from another project and quotes an inaccurate price.",
        reportedPropertyRef: "3-bhk-emerald-crest-whitefield-bengaluru",
        consentAccepted: true,
      });

      expect(valid.subject).not.toContain("<script>");
      expect(valid.category).toBe("REPORT_LISTING");
    });

    it("rejects support ticket submission when consentAccepted is false", () => {
      const invalid = supportTicketCreateSchema.safeParse({
        name: "Rohan Kulkarni",
        email: "rohan@example.com",
        category: "GENERAL_ENQUIRY",
        subject: "General platform question",
        message: "I would like to know more about posting a residential apartment.",
        consentAccepted: false,
      });
      expect(invalid.success).toBe(false);
    });

    it("enforces strict RBAC separation between CMS management and Support Ticket access", () => {
      expect(
        hasPermission(
          { isAuthenticated: true, userId: "u1", roles: ["SUPER_ADMIN"], organizations: [] },
          "support:access_tickets"
        )
      ).toBe(true);
      expect(
        hasPermission(
          { isAuthenticated: true, userId: "u2", roles: ["ADMIN"], organizations: [] },
          "support:access_tickets"
        )
      ).toBe(true);
      expect(
        hasPermission(
          { isAuthenticated: true, userId: "u3", roles: ["SUPPORT_STAFF"], organizations: [] },
          "support:access_tickets"
        )
      ).toBe(true);

      // Moderator and public marketplace roles must NOT have support ticket admin access
      expect(
        hasPermission(
          { isAuthenticated: true, userId: "u4", roles: ["MODERATOR"], organizations: [] },
          "support:access_tickets"
        )
      ).toBe(false);
      expect(
        hasPermission(
          {
            isAuthenticated: true,
            userId: "u6",
            roles: ["BUYER", "OWNER", "BROKER"],
            organizations: [],
          },
          "support:access_tickets"
        )
      ).toBe(false);
    });
  });

  describe("Test C & D — Editorial Blog, Guides, Help Center & Shared FAQs", () => {
    it("verifies seeded Blog (8), Guides (6), and Help Center (12) articles have structured blocks", () => {
      const blogs = SEED_EDITORIAL_ARTICLES.filter((a) => a.contentType === "BLOG");
      const guides = SEED_EDITORIAL_ARTICLES.filter((a) => a.contentType === "GUIDE");
      const helpDocs = SEED_EDITORIAL_ARTICLES.filter((a) => a.contentType === "HELP");

      expect(blogs.length).toBe(8);
      expect(guides.length).toBe(6);
      expect(helpDocs.length).toBe(12);

      for (const art of SEED_EDITORIAL_ARTICLES) {
        expect(art.structuredBlocks.length).toBeGreaterThanOrEqual(1);
        const parsed = editorialArticleInputSchema.safeParse({
          contentType: art.contentType,
          slug: art.slug,
          title: art.title,
          excerpt: art.excerpt,
          summary: art.summary,
          structuredBlocks: art.structuredBlocks,
          coverImageUrl: art.coverImageUrl,
          coverImageAlt: art.coverImageAlt,
          readingTimeMinutes: art.readingTimeMinutes,
          categoryId: "ckx1234567890abcdefghijkl",
          tagIds: [],
          status: "PUBLISHED",
          isFeatured: art.isFeatured,
          isDemoContent: art.isDemoContent,
        });
        expect(parsed.success, `Editorial seed failed schema for ${art.slug}`).toBe(true);
      }
    });

    it("verifies seeded FAQ categories and items cover all 9 marketplace domains", () => {
      expect(SEED_FAQ_CATEGORIES.length).toBe(9);
      expect(SEED_FAQ_ITEMS.length).toBeGreaterThanOrEqual(20);
    });
  });

  describe("Test E — Property Calculators (Genuine Mathematical Formulas)", () => {
    it("calculates standard reducing-balance Home Loan EMI and yearly schedule accurately", () => {
      const res = calculatePropertyEmi({
        loanPrincipalInr: 75_00_000,
        annualInterestRatePct: 8.5,
        tenureYears: 20,
      });

      // Standard formula: P=75,00,000, r=0.085/12, n=240 => EMI ≈ 65,087
      expect(res.monthlyEmiInr).toBe(65087);
      expect(res.totalMonths).toBe(240);
      expect(res.totalInterestInr).toBeGreaterThan(80_00_000);
      expect(res.yearlySchedule.length).toBe(20);
      expect(res.yearlySchedule[19]?.closingBalanceInr).toBe(0);
    });

    it("handles zero-interest EMI edge case cleanly without division by zero", () => {
      const res = calculatePropertyEmi({
        loanPrincipalInr: 12_00_000,
        annualInterestRatePct: 0,
        tenureYears: 10,
      });

      expect(res.monthlyEmiInr).toBe(10000);
      expect(res.totalInterestInr).toBe(0);
      expect(res.totalRepaymentInr).toBe(12_00_000);
      expect(res.principalSharePct).toBe(100);
      expect(res.interestSharePct).toBe(0);
    });

    it("calculates FOIR-based property affordability and eligible loan principal", () => {
      const res = calculatePropertyAffordability({
        monthlyIncomeInr: 2_00_000,
        existingMonthlyEmiInr: 15_000,
        downPaymentInr: 25_00_000,
        annualInterestRatePct: 8.5,
        tenureYears: 20,
        maxFoirPct: 45,
      });

      // Max obligation = 45% of 2,00,000 = 90,000; minus 15,000 existing = 75,000/mo available EMI
      expect(res.maxRecommendedMonthlyEmiInr).toBe(75000);
      expect(res.eligibleLoanPrincipalInr).toBeGreaterThan(85_00_000);
      expect(res.estimatedMaxPropertyBudgetInr).toBe(
        res.eligibleLoanPrincipalInr + 25_00_000
      );
    });

    it("converts pan-India and state-explicit regional land units accurately", () => {
      expect(AREA_UNITS_CATALOG.length).toBe(12);

      // 1 Acre = 43,560 sq.ft = 40 Guntha = 100 Cent
      const acreToGuntha = convertPropertyArea({
        amount: 1,
        fromUnit: "ACRE",
        toUnit: "GUNTHA",
      });
      expect(acreToGuntha.convertedValue).toBe(40);
      expect(acreToGuntha.equivalentSqft).toBe(43560);

      // Regional Bigha distinction: UP/NCR Pucca Bigha (27,225 sq.ft) vs West Bengal Bigha (14,400 sq.ft)
      const upBigha = convertPropertyArea({
        amount: 1,
        fromUnit: "BIGHA_UP_NCR_PUCCA",
        toUnit: "SQFT",
      });
      const wbBigha = convertPropertyArea({
        amount: 1,
        fromUnit: "BIGHA_WEST_BENGAL",
        toUnit: "SQFT",
      });
      expect(upBigha.convertedValue).toBe(27225);
      expect(wbBigha.convertedValue).toBe(14400);
      expect(upBigha.convertedValue).not.toBe(wbBigha.convertedValue);
    });

    it("calculates gross vs net rental yield with vacancy and annual expenses", () => {
      const res = calculateRentalYield({
        propertyPurchasePriceInr: 1_00_00_000,
        monthlyRentInr: 40_000,
        annualExpensesInr: 60_000,
        vacancyMonthsPerYear: 1,
      });

      // Gross annual rent = 4,80,000 (4.8% of 1 Cr)
      // Effective rent (11 months) = 4,40,000; minus 60,000 expenses = 3,80,000 net (3.8% of 1 Cr)
      expect(res.grossAnnualRentInr).toBe(480000);
      expect(res.grossYieldPct).toBe(4.8);
      expect(res.netAnnualRentInr).toBe(380000);
      expect(res.netYieldPct).toBe(3.8);
    });
  });

  describe("Test F & G — Redirect Loop Protection & Content XSS Sanitization", () => {
    it("prevents self-redirects and reserved path overrides in cmsRedirectInputSchema", () => {
      const selfRedirect = cmsRedirectInputSchema.safeParse({
        sourcePath: "/about",
        destinationPath: "/about",
        statusCode: 308,
      });
      expect(selfRedirect.success).toBe(false);

      const adminOverride = cmsRedirectInputSchema.safeParse({
        sourcePath: "/admin/users",
        destinationPath: "/about",
        statusCode: 308,
      });
      expect(adminOverride.success).toBe(false);

      for (const seedRed of SEED_CMS_REDIRECTS) {
        const parsed = cmsRedirectInputSchema.safeParse(seedRed);
        expect(parsed.success).toBe(true);
      }
    });

    it("strips script/iframe/event-handler payloads and blocks javascript: URLs", () => {
      const dirty =
        'Welcome <script>evil()</script><iframe src="https://evil.test"></iframe><img onerror="alert(1)" src="x" /> to BhumiSetu';
      const cleaned = sanitizeEditorialText(dirty);
      expect(cleaned).not.toContain("<script");
      expect(cleaned).not.toContain("<iframe");
      expect(cleaned).not.toContain("onerror=");
      expect(cleaned).toContain("Welcome");
      expect(cleaned).toContain("to BhumiSetu");

      expect(isSafeInternalOrHttpsUrl("/search?intent=buy")).toBe(true);
      expect(isSafeInternalOrHttpsUrl("https://rera.karnataka.gov.in")).toBe(true);
      expect(isSafeInternalOrHttpsUrl("javascript:alert(1)")).toBe(false);
      expect(isSafeInternalOrHttpsUrl("data:text/html,<script>alert(1)</script>")).toBe(false);
    });
  });
});
