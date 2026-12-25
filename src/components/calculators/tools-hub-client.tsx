import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Building2,
  Calculator,
  ChevronRight,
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
    title: "Financial Planning Tools",
    colsClass: "md:grid-cols-2 lg:grid-cols-4",
    items: [
      {
        title: "Home Loan EMI Calculator",
        href: "/resources/emi-calculator",
        badge: "EMI & Prepayment",
        icon: Landmark,
        description:
          "Estimate monthly reducing-balance payments, principal vs interest breakdown, amortization schedules, and prepayment savings.",
        cta: "Open EMI Calculator",
      },
      {
        title: "Affordability Calculator",
        href: "/resources/affordability-calculator",
        badge: "Budget Planning",
        icon: Home,
        description:
          "Estimate an indicative property budget from monthly income, existing debt EMIs, down payment, and your comfort ratio.",
        cta: "Open Affordability Planner",
      },
      {
        title: "Down Payment Planner",
        href: "/resources/down-payment-calculator",
        badge: "Upfront Equity",
        icon: Wallet,
        description:
          "Model upfront equity by percentage or exact ₹ amount to inspect loan principal, LTV ratio, and monthly EMI trade-offs.",
        cta: "Plan Down Payment",
      },
      {
        title: "Home Loan Comparison",
        href: "/resources/home-loan-comparison",
        badge: "2–4 Offers",
        icon: Scale,
        description:
          "Compare manually entered lender offers side by side across EMI, lifetime interest, upfront fees, and +1% rate sensitivity.",
        cta: "Compare Offers",
      },
    ],
  },
  {
    id: "measurement-investment-tools",
    eyebrow: "Measurements & Cashflow",
    title: "Property Measurement & Rental Yield Tools",
    colsClass: "md:grid-cols-2",
    items: [
      {
        title: "Land Area Converter & Price-per-Area",
        href: "/resources/area-converter",
        badge: "Standard & Regional Units",
        icon: Ruler,
        description:
          "Convert Square Feet, Square Metres, Gaj (Sq. Yards), Acres, Hectares, Guntha, Ground, Cent, Marla, Kanal, Katha, Biswa, and state-explicit Bigha — plus compute price per sq.ft. by area basis.",
        cta: "Open Land Area Converter",
      },
      {
        title: "Gross & Net Rental Yield Calculator",
        href: "/resources/rental-yield-calculator",
        badge: "Unlevered Cashflow",
        icon: TrendingUp,
        description:
          "Evaluate gross rental yield vs unlevered net operating yield after society maintenance, municipal property tax, vacancy allowance, and optional acquisition costs.",
        cta: "Open Rental Yield Calculator",
      },
    ],
  },
  {
    id: "cost-tools",
    eyebrow: "Statutory & Closing Costs",
    title: "Stamp Duty & Acquisition Cost Estimators",
    colsClass: "md:grid-cols-2",
    items: [
      {
        title: "State Stamp Duty & Registration Estimator",
        href: "/resources/stamp-duty-calculator",
        badge: "Verified State Rules",
        icon: ShieldCheck,
        description:
          "Estimate stamp duty and separate registration fees strictly for Indian states with verified government rules, official portal citations, and valuation basis.",
        cta: "Open Stamp Duty Estimator",
      },
      {
        title: "Complete Property Buying Cost Breakdown",
        href: "/resources/buying-cost-calculator",
        badge: "Total Outlay",
        icon: FileSpreadsheet,
        description:
          "Estimate total acquisition cost and upfront liquid cash across agreement price, verified statutory duties, brokerage, GST, processing, and legal charges.",
        cta: "Estimate Buying Cost",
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
    "Explore practical tools to estimate monthly home loan EMIs, check indicative affordability, evaluate rental yields, and convert Indian land measurement units.";
  const faqs = cms?.faqs && cms.faqs.length > 0 ? cms.faqs : DEFAULT_HUB_FAQS;
  const guides = cms?.guides ?? [];

  return (
    <div className="min-h-[65vh] bg-section pb-16">
      {/* Compact Architectural Introduction Header */}
      <header className="border-b border-border/80 bg-warm/50">
        <div className="mx-auto max-w-[1280px] space-y-5 px-4 py-7 sm:px-6 sm:py-9 lg:px-8">
          <nav
            aria-label="Breadcrumb"
            className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground"
          >
            <Link href="/" className="transition-colors hover:text-primary">
              Home
            </Link>
            <ChevronRight className="h-3.5 w-3.5 text-border-strong" aria-hidden="true" />
            <span className="font-semibold text-foreground">
              Property Tools &amp; Calculators
            </span>
          </nav>

          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div className="max-w-2xl space-y-2.5">
              <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-slate-blue-700">
                <Calculator className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Property Financial &amp; Measurement Utilities</span>
              </p>
              <h1 className="font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
                {heroTitle}
              </h1>
              <p className="text-sm leading-relaxed text-muted-foreground sm:text-[15px]">
                {heroDescription}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <Link
                href="/resources/emi-calculator"
                className="inline-flex h-11 items-center gap-2 rounded-[10px] bg-primary px-5 text-sm font-semibold text-white shadow-subtle transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <Landmark className="h-4 w-4" aria-hidden="true" />
                <span>Open EMI Calculator</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="/resources/area-converter"
                className="inline-flex h-11 items-center gap-2 rounded-[10px] border border-border bg-surface px-4 text-sm font-semibold text-foreground transition-colors hover:border-border-strong hover:bg-warm/60 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <Ruler className="h-4 w-4 text-slate-blue-700" aria-hidden="true" />
                <span>Land Area Converter</span>
              </Link>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-border/70 pt-4 text-xs text-muted-foreground">
            <span className="font-semibold text-foreground">8 Deterministic Utilities</span>
            <span aria-hidden="true" className="text-border-strong">
              ·
            </span>
            <span>Instant local calculation — zero login or phone number required</span>
            <span aria-hidden="true" className="text-border-strong">
              ·
            </span>
            <span>Personal income and financial figures stay strictly in your browser</span>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-[1280px] space-y-12 px-4 pt-8 sm:px-6 lg:px-8">
        {/* Categorized Real Tool Discovery Cards */}
        {TOOL_GROUPS.map((group) => (
          <section key={group.id} aria-labelledby={group.id} className="space-y-5">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-slate-blue-700">
                {group.eyebrow}
              </p>
              <h2
                id={group.id}
                className="mt-1 font-display text-2xl font-bold tracking-tight text-foreground"
              >
                {group.title}
              </h2>
            </div>

            <div className={`grid grid-cols-1 gap-5 ${group.colsClass}`}>
              {group.items.map((tool) => {
                const Icon = tool.icon;
                return (
                  <Link
                    key={tool.href}
                    href={tool.href}
                    className="group flex flex-col justify-between rounded-2xl border border-border bg-surface p-6 shadow-subtle transition-all duration-200 hover:-translate-y-0.5 hover:border-border-strong hover:shadow-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-3">
                        <span className="inline-flex h-12 w-12 items-center justify-center rounded-xl border border-border bg-warm/65 text-slate-blue-700 transition-colors group-hover:border-primary/30 group-hover:text-primary">
                          <Icon className="h-5 w-5" aria-hidden="true" />
                        </span>
                        <span className="rounded-md border border-border bg-section px-2.5 py-1 text-[11px] font-semibold text-muted-foreground">
                          {tool.badge}
                        </span>
                      </div>
                      <h3 className="mt-4 font-display text-lg font-bold tracking-tight text-foreground transition-colors group-hover:text-primary">
                        {tool.title}
                      </h3>
                      <p className="mt-2 text-[13.5px] leading-relaxed text-muted-foreground">
                        {tool.description}
                      </p>
                    </div>
                    <div className="mt-5 flex items-center gap-1.5 border-t border-border/80 pt-4 text-xs font-semibold text-primary">
                      <span>{tool.cta}</span>
                      <ArrowRight
                        className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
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
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-slate-blue-700">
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
              className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
            >
              <span>View All Guides</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          {guides.length > 0 ? (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
              {guides.map((guide) => (
                <Link
                  key={guide.id}
                  href={`/guides/${encodeURIComponent(guide.slug)}`}
                  className="group flex flex-col justify-between rounded-2xl border border-border bg-surface p-5 shadow-subtle transition hover:border-border-strong hover:shadow-card"
                >
                  <div>
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-blue-700">
                      <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{guide.category?.name ?? "Buying Guide"}</span>
                    </span>
                    <h3 className="mt-2.5 font-display text-base font-bold text-foreground group-hover:text-primary">
                      {guide.title}
                    </h3>
                    <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                      {guide.excerpt}
                    </p>
                  </div>
                  <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-primary">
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
                    className="group flex flex-col justify-between rounded-2xl border border-border bg-surface p-5 shadow-subtle transition hover:border-border-strong hover:shadow-card"
                  >
                    <div>
                      <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-border bg-warm/60 text-slate-blue-700">
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <h3 className="mt-3 font-display text-base font-bold text-foreground group-hover:text-primary">
                        {item.title}
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                        {item.desc}
                      </p>
                    </div>
                    <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-primary">
                      <span>Explore</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                  </Link>
                );
              })}
            </div>
          )}
        </section>

        {/* Frequently Asked Questions */}
        <section aria-labelledby="hub-faqs-heading" className="space-y-4">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-slate-blue-700">
              Transparency &amp; Methodology
            </p>
            <h2
              id="hub-faqs-heading"
              className="mt-1 font-display text-xl font-bold text-foreground sm:text-2xl"
            >
              Frequently Asked Questions
            </h2>
          </div>
          <FAQAccordion items={faqs} />
        </section>

        {/* Restrained Property Discovery Strip (Warm Ivory Surface — No Clunky Dark Slab) */}
        <section
          aria-labelledby="tools-discovery-cta-heading"
          className="rounded-2xl border border-border bg-warm/65 p-6 shadow-subtle sm:p-8"
        >
          <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
            <div className="max-w-2xl space-y-1.5">
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-slate-blue-700">
                From Financial Planning to Discovery
              </p>
              <h2
                id="tools-discovery-cta-heading"
                className="font-display text-2xl font-bold tracking-tight text-foreground"
              >
                Ready to browse properties matching your budget?
              </h2>
              <p className="text-sm text-muted-foreground">
                Explore live residential homes, commercial offices, warehouses, and plotted land across supported Indian cities.
              </p>
            </div>
            <div className="flex shrink-0 flex-wrap items-center gap-3">
              <Link
                href="/properties"
                className="inline-flex h-11 items-center gap-2 rounded-[10px] bg-primary px-5 text-sm font-semibold text-white shadow-subtle transition-colors hover:bg-primary/90"
              >
                <span>Search Properties</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="/categories"
                className="inline-flex h-11 items-center gap-2 rounded-[10px] border border-border bg-surface px-4 text-sm font-semibold text-foreground transition-colors hover:border-border-strong hover:bg-warm/50 hover:text-primary"
              >
                <span>Browse Categories</span>
              </Link>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
