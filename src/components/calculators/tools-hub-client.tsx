import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Building2,
  Calculator,
  FileSpreadsheet,
  HelpCircle,
  Home,
  Landmark,
  Ruler,
  Scale,
  ShieldCheck,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { FAQAccordion } from "@/components/home/faq-accordion";
import {
  EditorialCTASection,
  EditorialPageHero,
} from "@/components/website/editorial-primitives";
import type { PublicEditorialArticleSummary } from "@/modules/website/service";

export interface ToolsHubCmsContent {
  heroTitle?: string;
  heroDescription?: string;
  guides?: readonly PublicEditorialArticleSummary[];
  faqs?: ReadonlyArray<{ id: string; question: string; answer: string }>;
}

const TOOL_GROUPS = [
  {
    id: "financial-tools",
    eyebrow: "Home Loans & Borrowing",
    title: "Financial & Mortgage Planning Tools",
    items: [
      {
        title: "Home Loan EMI & Prepayment Calculator",
        href: "/resources/emi-calculator",
        badge: "Featured",
        icon: Landmark,
        description:
          "Calculate monthly EMI, principal vs interest donut chart, expandable monthly amortization schedule, and one-time or recurring part-prepayment savings.",
        cta: "Open EMI Calculator",
      },
      {
        title: "Property Affordability & Budget Planner",
        href: "/resources/affordability-calculator",
        badge: "Budgeting",
        icon: Home,
        description:
          "Estimate an indicative property price range from household income, existing EMIs, down payment, and your own comfortable debt ratio.",
        cta: "Open Affordability Planner",
      },
      {
        title: "Down Payment & LTV Planner",
        href: "/resources/down-payment-calculator",
        badge: "Upfront Equity",
        icon: Wallet,
        description:
          "Model down payment by percentage or exact ₹ amount to see how upfront equity changes loan principal, LTV ratio, EMI, and total interest.",
        cta: "Open Down Payment Planner",
      },
      {
        title: "Home Loan Offer Comparison",
        href: "/resources/home-loan-comparison",
        badge: "2–4 Manual Offers",
        icon: Scale,
        description:
          "Compare manually entered quotes from multiple lenders across EMI, total interest, upfront fees, and hypothetical floating-rate sensitivity.",
        cta: "Compare Loan Offers",
      },
    ],
  },
  {
    id: "cost-tools",
    eyebrow: "Statutory & Closing Costs",
    title: "Purchase Cost & Stamp Duty Estimators",
    items: [
      {
        title: "Complete Property Buying Cost Breakdown",
        href: "/resources/buying-cost-calculator",
        badge: "Total Outlay",
        icon: FileSpreadsheet,
        description:
          "Plan full acquisition cost and upfront cash needed across agreement price, verified state duties, brokerage, GST, loan processing, and legal fees.",
        cta: "Estimate Buying Cost",
      },
      {
        title: "State-Wise Stamp Duty & Registration Estimator",
        href: "/resources/stamp-duty-calculator",
        badge: "Verified State Rules",
        icon: ShieldCheck,
        description:
          "Calculate stamp duty and separate registration fees strictly for jurisdictions with verified official government rules, citations, and valuation basis.",
        cta: "Open Stamp Duty Estimator",
      },
    ],
  },
  {
    id: "measurement-investment-tools",
    eyebrow: "Measurements & Cashflow",
    title: "Area Conversion & Rental Yield Tools",
    items: [
      {
        title: "Area Converter & Price-per-Area Calculator",
        href: "/resources/area-converter",
        badge: "RERA & Regional Units",
        icon: Ruler,
        description:
          "Convert Square Feet, Square Metres, Gaj, Acres, Hectares, Guntha, Ground, Cent, Marla, Kanal, Katha, Biswa, and state-specific Bigha—plus compare rates per sq.ft. by area type.",
        cta: "Open Area Converter",
      },
      {
        title: "Gross & Net Rental Yield Calculator",
        href: "/resources/rental-yield-calculator",
        badge: "Unlevered Cashflow",
        icon: TrendingUp,
        description:
          "Evaluate gross rental yield vs unlevered net yield after society maintenance, municipal property tax, vacancy months, and optional acquisition costs.",
        cta: "Open Rental Yield Calculator",
      },
    ],
  },
] as const;

const DEFAULT_HUB_FAQS = [
  {
    id: "tool-faq-1",
    question: "Do I need an account or phone number to use property25 calculators?",
    answer:
      "No. Every financial calculator and area converter runs anonymously in your browser with zero login or lead form required, and personal income or debt figures are never uploaded to our servers.",
  },
  {
    id: "tool-faq-2",
    question: "Why are official stamp duty rules enabled only for select Indian states?",
    answer:
      "Indian stamp duty, local cesses, women's concessions, and registration fee caps vary significantly by state gazette notification. We enable official calculations strictly for jurisdictions whose rules we have verified against State Registration Department portals, while offering manual-rate entry for states pending verification.",
  },
  {
    id: "tool-faq-3",
    question: "Are EMI and affordability outputs guaranteed bank approvals?",
    answer:
      "No. Outputs are transparent mathematical estimates designed for personal planning. Actual loan sanction depends on credit bureau score, income documentation, collateral valuation, and lender policy.",
  },
];

export function ToolsHubClient({ cms }: { cms?: ToolsHubCmsContent }) {
  const heroTitle = cms?.heroTitle || "Make Smarter Property Decisions.";
  const heroDescription =
    cms?.heroDescription ||
    "Explore home loan estimates, property acquisition costs, exact area conversions, and transparent financial planning tools built for Indian real estate.";
  const faqs = cms?.faqs && cms.faqs.length > 0 ? cms.faqs : DEFAULT_HUB_FAQS;
  const guides = cms?.guides ?? [];

  return (
    <div className="min-h-[65vh] bg-section pb-16">
      <EditorialPageHero
        breadcrumbs={[{ label: "Property Tools & Calculators" }]}
        badge="Property Financial Tools"
        badgeIcon={<Calculator className="h-3.5 w-3.5 text-accent" aria-hidden="true" />}
        title={heroTitle}
        description={heroDescription}
      />

      <div className="mx-auto max-w-[1440px] space-y-12 px-4 pt-8 sm:px-6 lg:px-8">
        {/* Featured Calculator Spotlight */}
        <section
          aria-labelledby="featured-tool-heading"
          className="overflow-hidden rounded-2xl border border-border p25-inverse bg-inverse p-6 text-inverse-foreground shadow-card sm:p-8"
        >
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
            <div className="max-w-2xl space-y-2.5">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-inverse-foreground/90">
                <Landmark className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Featured Calculator</span>
              </span>
              <h2
                id="featured-tool-heading"
                className="font-display text-2xl font-bold tracking-tight text-white sm:text-3xl"
              >
                Home Loan EMI, Amortization &amp; Prepayment Simulator
              </h2>
              <p className="text-sm leading-relaxed text-slate-300">
                Calculate reducing-balance EMIs in years or months, inspect expandable monthly repayment schedules, and simulate how lump-sum or recurring prepayments cut lifetime interest.
              </p>
            </div>
            <div className="flex shrink-0 flex-wrap items-center gap-3">
              <Link
                href="/resources/emi-calculator"
                className="inline-flex items-center gap-2 rounded-xl bg-accent px-5 py-3 text-sm font-semibold text-white shadow-subtle transition hover:bg-accent/90"
              >
                <span>Open EMI Calculator</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="/resources/buying-cost-calculator"
                className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/20"
              >
                <span>Buying Cost Breakdown</span>
              </Link>
            </div>
          </div>
        </section>

        {/* Categorized Real Tool Cards */}
        {TOOL_GROUPS.map((group) => (
          <section key={group.id} aria-labelledby={group.id} className="space-y-5">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-accent">
                {group.eyebrow}
              </p>
              <h2
                id={group.id}
                className="mt-1 font-display text-2xl font-bold tracking-tight text-foreground"
              >
                {group.title}
              </h2>
            </div>

            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              {group.items.map((tool) => {
                const Icon = tool.icon;
                return (
                  <Link
                    key={tool.href}
                    href={tool.href}
                    className="group flex flex-col justify-between rounded-2xl border border-border bg-surface p-6 shadow-subtle transition-all duration-200 hover:-translate-y-0.5 hover:border-accent/40 hover:shadow-card"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-3">
                        <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-accent-subtle text-accent">
                          <Icon className="h-5 w-5" aria-hidden="true" />
                        </span>
                        <span className="rounded-full border border-border bg-section px-3 py-1 text-[11px] font-semibold text-muted-foreground">
                          {tool.badge}
                        </span>
                      </div>
                      <h3 className="mt-4 font-display text-lg font-bold text-foreground transition-colors group-hover:text-accent sm:text-xl">
                        {tool.title}
                      </h3>
                      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                        {tool.description}
                      </p>
                    </div>
                    <div className="mt-5 flex items-center gap-1.5 border-t border-border pt-4 text-sm font-semibold text-accent">
                      <span>{tool.cta}</span>
                      <ArrowRight
                        className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
                        aria-hidden="true"
                      />
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>
        ))}

        {/* Published Guides from CMS (when present) + Knowledge Shortcuts */}
        <section aria-labelledby="hub-guides-heading" className="space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-accent">
                Published Guides &amp; Resources
              </p>
              <h2
                id="hub-guides-heading"
                className="mt-1 font-display text-xl font-bold text-foreground sm:text-2xl"
              >
                Editorial Checklists &amp; Platform Knowledge
              </h2>
            </div>
            <Link
              href="/guides"
              className="text-xs font-semibold text-accent hover:underline"
            >
              View All Guides →
            </Link>
          </div>

          {guides.length > 0 ? (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
              {guides.map((guide) => (
                <Link
                  key={guide.id}
                  href={`/guides/${encodeURIComponent(guide.slug)}`}
                  className="group flex flex-col justify-between rounded-2xl border border-border bg-surface p-5 shadow-subtle transition hover:border-accent/40"
                >
                  <div>
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-accent">
                      <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{guide.category?.name ?? "Buying Guide"}</span>
                    </span>
                    <h3 className="mt-2.5 font-display text-base font-bold text-foreground group-hover:text-accent">
                      {guide.title}
                    </h3>
                    <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                      {guide.excerpt}
                    </p>
                  </div>
                  <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-accent">
                    <span>Read Guide</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                </Link>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
              {[
                {
                  title: "Real Estate Blog & Insights",
                  desc: "Practical guidance on RERA carpet area, homebuying checklists, and market terms.",
                  href: "/blog",
                  icon: BookOpen,
                },
                {
                  title: "Step-by-Step Buyer Guides",
                  desc: "Structured legal verification, inspection, and handover checklists.",
                  href: "/guides",
                  icon: Building2,
                },
                {
                  title: "Help Center & FAQs",
                  desc: "Platform usage answers, listing guidance, and verification policies.",
                  href: "/help",
                  icon: HelpCircle,
                },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className="group flex flex-col justify-between rounded-2xl border border-border bg-surface p-5 shadow-subtle transition hover:border-accent/40"
                  >
                    <div>
                      <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-section text-primary">
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <h3 className="mt-3 font-display text-base font-bold text-foreground group-hover:text-accent">
                        {item.title}
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                        {item.desc}
                      </p>
                    </div>
                    <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-accent">
                      <span>Explore</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                  </Link>
                );
              })}
            </div>
          )}
        </section>

        {/* FAQs */}
        <section aria-labelledby="hub-faq-heading" className="space-y-4">
          <h2
            id="hub-faq-heading"
            className="font-display text-xl font-bold text-foreground"
          >
            Frequently Asked Questions
          </h2>
          <FAQAccordion
            items={faqs.map((f) => ({
              id: f.id,
              question: f.question,
              answer: f.answer,
            }))}
          />
        </section>

        {/* Property Discovery Bridge */}
        <EditorialCTASection
          eyebrow="From Financial Clarity to Property Discovery"
          title="Ready to shortlist verified properties matching your budget?"
          description="Explore live residential apartments, villas, plots, and commercial workspaces across India on property25."
          primaryAction={{ label: "Search Properties", href: "/search" }}
          secondaryAction={{ label: "Explore Localities", href: "/cities" }}
          variant="navy"
        />
      </div>
    </div>
  );
}
