"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  Building2,
  Calculator,
  Check,
  Copy,
  FileSpreadsheet,
  Home,
  Info,
  Landmark,
  Printer,
  RotateCcw,
  Ruler,
  Scale,
  Share2,
  ShieldCheck,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { EditorialPageHero } from "@/components/website/editorial-primitives";
import { formatIndianCompactInr } from "@/lib/calculators/financial-formatters";

export interface PropertyPrefillContext {
  priceInr?: number | null;
  monthlyRentInr?: number | null;
  maintenanceMonthlyInr?: number | null;
  areaValue?: number | null;
  areaType?: "CARPET" | "BUILT_UP" | "SUPER_BUILT_UP" | "PLOT" | null;
  stateCode?: string | null;
  propertyTitle?: string | null;
  propertySlug?: string | null;
  propertyRef?: string | null;
}

export const ALL_PROPERTY_TOOLS = [
  {
    href: "/resources/emi-calculator",
    label: "EMI & Prepayment",
    fullTitle: "Home Loan EMI & Prepayment Calculator",
    shortDesc: "Monthly EMI, amortization schedule, and prepayment savings.",
    category: "FINANCIAL",
    icon: Landmark,
  },
  {
    href: "/resources/affordability-calculator",
    label: "Affordability",
    fullTitle: "Property Affordability Planner",
    shortDesc: "Indicative property budget from income, EMIs, and down payment.",
    category: "FINANCIAL",
    icon: Home,
  },
  {
    href: "/resources/down-payment-calculator",
    label: "Down Payment",
    fullTitle: "Down Payment Planner",
    shortDesc: "Plan upfront contribution, loan principal, LTV, and EMI trade-offs.",
    category: "FINANCIAL",
    icon: Wallet,
  },
  {
    href: "/resources/buying-cost-calculator",
    label: "Buying Cost",
    fullTitle: "Complete Property Buying Cost Breakdown",
    shortDesc: "Total acquisition cost including verified duties, brokerage, and fees.",
    category: "COSTS",
    icon: FileSpreadsheet,
  },
  {
    href: "/resources/stamp-duty-calculator",
    label: "Stamp Duty",
    fullTitle: "State Stamp Duty & Registration Estimator",
    shortDesc: "Verified state rules with official source citations and valuation rules.",
    category: "COSTS",
    icon: ShieldCheck,
  },
  {
    href: "/resources/area-converter",
    label: "Area & Price/Sq.Ft.",
    fullTitle: "Area Converter & Price-per-Area Tool",
    shortDesc: "Exact unit conversions, regional Indian units, and comparable rates.",
    category: "MEASUREMENT",
    icon: Ruler,
  },
  {
    href: "/resources/rental-yield-calculator",
    label: "Rental Yield",
    fullTitle: "Gross & Net Rental Yield Calculator",
    shortDesc: "Unlevered gross vs net rental yield with vacancy and operating costs.",
    category: "INVESTMENT",
    icon: TrendingUp,
  },
  {
    href: "/resources/home-loan-comparison",
    label: "Compare Loans",
    fullTitle: "Home Loan Offer Comparison",
    shortDesc: "Compare 2–4 manually entered offers side by side with fee trade-offs.",
    category: "FINANCIAL",
    icon: Scale,
  },
] as const;

export function CalculatorNavPills({ activeHref }: { activeHref: string }) {
  return (
    <nav
      aria-label="Property Calculators"
      className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-1 print:hidden sm:flex-wrap"
    >
      <Link
        href="/resources"
        className="shrink-0 rounded-full border border-border bg-surface px-3.5 py-1.5 text-xs font-semibold text-muted-foreground transition-colors hover:border-accent/40 hover:text-primary"
      >
        All Tools
      </Link>
      {ALL_PROPERTY_TOOLS.map((tab) => {
        const isActive = tab.href === activeHref;
        return (
          <Link
            key={tab.href}
            href={tab.href}
            aria-current={isActive ? "page" : undefined}
            className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
              isActive
                ? "bg-primary text-white shadow-subtle"
                : "border border-border bg-surface text-muted-foreground hover:border-accent/40 hover:text-primary"
            }`}
          >
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}

export function PropertyPrefillBanner({
  prefill,
  onClear,
}: {
  prefill?: PropertyPrefillContext | null;
  onClear?: () => void;
}) {
  if (!prefill || (!prefill.propertyTitle && !prefill.propertyRef && !prefill.priceInr && !prefill.areaValue && !prefill.monthlyRentInr)) {
    return null;
  }

  return (
    <div className="flex flex-col justify-between gap-3 rounded-2xl border border-accent/30 bg-accent-subtle/60 p-4 sm:flex-row sm:items-center print:hidden">
      <div className="flex items-start gap-3">
        <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-surface text-accent shadow-subtle">
          <Building2 className="h-4 w-4" aria-hidden="true" />
        </span>
        <div className="text-xs leading-relaxed text-primary">
          <p className="font-semibold">
            Pre-filled from published listing
            {prefill.propertyTitle ? `: ${prefill.propertyTitle}` : ""}
            {prefill.propertyRef ? ` (${prefill.propertyRef})` : ""}
          </p>
          <p className="mt-0.5 text-muted-foreground">
            Disclosed listing figures are loaded as starting inputs. Loan rates, tenures, and extra costs below remain your editable assumptions—advertiser asking prices are not bank-approved valuations.
          </p>
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        {prefill.propertySlug ? (
          <Link
            href={`/property/${encodeURIComponent(prefill.propertySlug)}`}
            className="inline-flex items-center gap-1 rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-semibold text-primary transition-colors hover:border-accent hover:text-accent"
          >
            <span>Back to Listing</span>
            <ArrowRight className="h-3 w-3" aria-hidden="true" />
          </Link>
        ) : null}
        {onClear ? (
          <button
            type="button"
            onClick={onClear}
            className="rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-semibold text-muted-foreground transition-colors hover:text-primary"
          >
            Reset
          </button>
        ) : null}
      </div>
    </div>
  );
}

export function CalculatorShell({
  activeHref,
  badge,
  badgeIcon,
  breadcrumbLabel,
  title,
  description,
  prefill,
  onClearPrefill,
  inputsSlot,
  resultsSlot,
  children,
}: {
  activeHref: string;
  badge: string;
  badgeIcon?: React.ReactNode;
  breadcrumbLabel: string;
  title: string;
  description: string;
  prefill?: PropertyPrefillContext | null;
  onClearPrefill?: () => void;
  inputsSlot: React.ReactNode;
  resultsSlot: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <div className="min-h-[65vh] bg-section pb-16 print:bg-white print:pb-4">
      <div className="print:hidden">
        <EditorialPageHero
          breadcrumbs={[
            { label: "Property Tools", href: "/resources" },
            { label: breadcrumbLabel },
          ]}
          badge={badge}
          badgeIcon={
            badgeIcon ?? <Calculator className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
          }
          title={title}
          description={description}
          actions={<CalculatorNavPills activeHref={activeHref} />}
        />
      </div>

      {/* Print-only clean header */}
      <div className="hidden border-b border-border pb-4 print:block">
        <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
          property25 — Financial Estimate Summary
        </p>
        <h1 className="mt-1 font-display text-2xl font-bold text-foreground">{title}</h1>
        <p className="mt-1 text-xs text-muted-foreground">
          Illustrative calculation generated locally. Verify final terms with your lender or statutory authority.
        </p>
      </div>

      <div className="mx-auto max-w-[1440px] space-y-8 px-4 pt-6 sm:px-6 sm:pt-8 lg:px-8">
        <PropertyPrefillBanner prefill={prefill} onClear={onClearPrefill} />

        {/* Standard Two-Column Desktop / Stacked Mobile Layout */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:gap-8">
          <div className="min-w-0 lg:col-span-5">{inputsSlot}</div>
          <div className="min-w-0 lg:col-span-7">{resultsSlot}</div>
        </div>

        {children}

        <ToolRelatedLinks currentHref={activeHref} />
      </div>
    </div>
  );
}

export interface NumericFieldWithSliderProps {
  id: string;
  label: string;
  rawValue: string;
  onRawChange: (nextRaw: string) => void;
  numericValue: number | null;
  sliderMin: number;
  sliderMax: number;
  sliderStep: number;
  sliderMinLabel: string;
  sliderMaxLabel: string;
  prefix?: string;
  suffix?: string;
  compactDisplayMode?: "INR_COMPACT" | "PERCENT" | "PLAIN";
  helperText?: string;
  error?: string | null;
  showSlider?: boolean;
  sliderAriaLabel?: string;
}

/**
 * Accessible controlled numeric input synchronized with an optional slider.
 * Preserves raw user text during editing (never mutates empty strings into 0 or defaults).
 */
export function NumericFieldWithSlider({
  id,
  label,
  rawValue,
  onRawChange,
  numericValue,
  sliderMin,
  sliderMax,
  sliderStep,
  sliderMinLabel,
  sliderMaxLabel,
  prefix,
  suffix,
  compactDisplayMode = "PLAIN",
  helperText,
  error,
  showSlider = true,
  sliderAriaLabel,
}: NumericFieldWithSliderProps) {
  const errorId = `${id}-error`;
  const helpId = `${id}-help`;

  const badgeText =
    numericValue !== null && Number.isFinite(numericValue)
      ? compactDisplayMode === "INR_COMPACT"
        ? formatIndianCompactInr(numericValue)
        : compactDisplayMode === "PERCENT"
          ? `${numericValue}%`
          : `${numericValue.toLocaleString("en-IN")}${suffix ? ` ${suffix}` : ""}`
      : "—";

  const clampedSliderVal =
    numericValue !== null && Number.isFinite(numericValue)
      ? Math.min(sliderMax, Math.max(sliderMin, numericValue))
      : sliderMin;

  return (
    <div className="space-y-1.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label
          htmlFor={id}
          className="text-xs font-semibold uppercase tracking-wider text-primary"
        >
          {label}
        </label>
        <span className="font-display text-sm font-bold text-accent" aria-live="polite">
          {badgeText}
        </span>
      </div>

      <div className="relative flex items-center">
        {prefix ? (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute left-3.5 text-sm font-semibold text-muted-foreground"
          >
            {prefix}
          </span>
        ) : null}
        <input
          id={id}
          type="text"
          inputMode="decimal"
          value={rawValue}
          onChange={(e) => onRawChange(e.target.value)}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? errorId : helperText ? helpId : undefined}
          className={`h-11 w-full rounded-xl border bg-surface text-sm font-semibold text-primary transition-colors focus:outline-none focus:ring-2 ${
            prefix ? "pl-8" : "pl-3.5"
          } ${suffix ? "pr-16" : "pr-3.5"} ${
            error
              ? "border-red-500 focus:border-red-500 focus:ring-red-200"
              : "border-border focus:border-accent focus:ring-ring/20"
          }`}
        />
        {suffix ? (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute right-3.5 text-xs font-semibold text-muted-foreground"
          >
            {suffix}
          </span>
        ) : null}
      </div>

      {error ? (
        <p
          id={errorId}
          role="alert"
          className="flex items-center gap-1.5 text-xs font-medium text-red-600"
        >
          <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </p>
      ) : helperText ? (
        <p id={helpId} className="text-[11px] leading-relaxed text-muted-foreground">
          {helperText}
        </p>
      ) : null}

      {showSlider ? (
        <div className="pt-1 print:hidden">
          <input
            aria-label={sliderAriaLabel ?? `${label} Slider`}
            type="range"
            min={sliderMin}
            max={sliderMax}
            step={sliderStep}
            value={clampedSliderVal}
            onChange={(e) => onRawChange(e.target.value)}
            className="h-2 w-full cursor-pointer accent-accent"
          />
          <div className="mt-1 flex justify-between text-[11px] text-muted-foreground">
            <span>{sliderMinLabel}</span>
            <span>{sliderMaxLabel}</span>
          </div>
        </div>
      ) : null}
    </div>
  );
}

export function CalculatorResetButton({
  onReset,
  label = "Reset Defaults",
}: {
  onReset: () => void;
  label?: string;
}) {
  return (
    <button
      type="button"
      onClick={onReset}
      className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-border bg-section px-3 text-xs font-semibold text-muted-foreground transition-colors hover:border-accent/40 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring print:hidden"
    >
      <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
      <span>{label}</span>
    </button>
  );
}

export function CalculatorActionBar({
  summaryText,
  shareUrl,
  sharePrivacyNote,
  allowShareLink = true,
}: {
  summaryText: string;
  shareUrl?: string | null;
  sharePrivacyNote?: string;
  allowShareLink?: boolean;
}) {
  const [copiedSummary, setCopiedSummary] = React.useState(false);
  const [copiedLink, setCopiedLink] = React.useState(false);

  const handleCopySummary = async () => {
    try {
      await navigator.clipboard.writeText(summaryText);
      setCopiedSummary(true);
      setTimeout(() => setCopiedSummary(false), 2200);
    } catch {
      // Clipboard blocked in restricted browser contexts
    }
  };

  const handleCopyLink = async () => {
    if (!shareUrl) return;
    try {
      const absolute =
        typeof window !== "undefined" && shareUrl.startsWith("/")
          ? `${window.location.origin}${shareUrl}`
          : shareUrl;
      await navigator.clipboard.writeText(absolute);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2200);
    } catch {
      // Clipboard blocked
    }
  };

  const handlePrint = () => {
    if (typeof window !== "undefined" && typeof window.print === "function") {
      window.print();
    }
  };

  return (
    <div className="space-y-2 border-t border-border pt-4 print:hidden">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={handleCopySummary}
          className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-border bg-surface px-3 text-xs font-semibold text-primary transition-colors hover:border-accent/40 hover:text-accent"
        >
          {copiedSummary ? (
            <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
          ) : (
            <Copy className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          <span>{copiedSummary ? "Summary Copied" : "Copy Summary"}</span>
        </button>

        {allowShareLink && shareUrl ? (
          <button
            type="button"
            onClick={handleCopyLink}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-border bg-surface px-3 text-xs font-semibold text-primary transition-colors hover:border-accent/40 hover:text-accent"
          >
            {copiedLink ? (
              <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
            ) : (
              <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>{copiedLink ? "Link Copied" : "Copy Share Link"}</span>
          </button>
        ) : null}

        <button
          type="button"
          onClick={handlePrint}
          className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-border bg-surface px-3 text-xs font-semibold text-primary transition-colors hover:border-accent/40 hover:text-accent"
        >
          <Printer className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Print</span>
        </button>
      </div>
      {sharePrivacyNote ? (
        <p className="text-[11px] text-muted-foreground">{sharePrivacyNote}</p>
      ) : null}
    </div>
  );
}

export function AssumptionDisclosure({
  title = "Methodology & Key Assumptions",
  tone = "neutral",
  children,
}: {
  title?: string;
  tone?: "neutral" | "amber";
  children: React.ReactNode;
}) {
  return (
    <div
      className={`flex items-start gap-3 rounded-xl border p-4 text-xs leading-relaxed ${
        tone === "amber"
          ? "border-amber-200 bg-amber-50/80 text-amber-950"
          : "border-border bg-section text-muted-foreground"
      }`}
    >
      <Info
        className={`mt-0.5 h-4 w-4 shrink-0 ${
          tone === "amber" ? "text-amber-700" : "text-accent"
        }`}
        aria-hidden="true"
      />
      <div className="space-y-1">
        <p className={`font-semibold ${tone === "amber" ? "text-amber-950" : "text-primary"}`}>
          {title}
        </p>
        <div>{children}</div>
      </div>
    </div>
  );
}

export function CalculationErrorState({
  title = "Fix highlighted inputs to view calculation",
  messages,
  onReset,
}: {
  title?: string;
  messages: readonly string[];
  onReset?: () => void;
}) {
  return (
    <div
      role="alert"
      className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-red-200 bg-red-50/70 p-6"
    >
      <div className="flex items-start gap-3">
        <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" aria-hidden="true" />
        <div className="space-y-1.5">
          <h3 className="font-display text-base font-bold text-red-900">{title}</h3>
          <ul className="list-disc space-y-1 pl-4 text-xs text-red-800">
            {messages.map((m, idx) => (
              <li key={idx}>{m}</li>
            ))}
          </ul>
        </div>
      </div>
      {onReset ? (
        <button
          type="button"
          onClick={onReset}
          className="inline-flex items-center gap-1.5 rounded-xl border border-red-300 bg-white px-3.5 py-2 text-xs font-semibold text-red-900 hover:bg-red-50"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Restore Valid Defaults</span>
        </button>
      ) : null}
    </div>
  );
}

export function HowThisWorksSection({
  heading = "How This Calculator Works",
  items,
  limitationNote,
}: {
  heading?: string;
  items: readonly { title: string; body: string }[];
  limitationNote: string;
}) {
  return (
    <section
      aria-labelledby="how-this-works-heading"
      className="rounded-2xl border border-border bg-surface p-6 shadow-subtle sm:p-8"
    >
      <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-accent">
        Educational Guide
      </p>
      <h2
        id="how-this-works-heading"
        className="mt-1 font-display text-xl font-bold tracking-tight text-foreground"
      >
        {heading}
      </h2>
      <div className="mt-5 grid gap-5 md:grid-cols-3">
        {items.map((item) => (
          <div
            key={item.title}
            className="rounded-xl border border-border/80 bg-section/60 p-4"
          >
            <h3 className="font-display text-sm font-bold text-foreground">{item.title}</h3>
            <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
              {item.body}
            </p>
          </div>
        ))}
      </div>
      <p className="mt-5 border-t border-border pt-4 text-xs leading-relaxed text-muted-foreground">
        <strong className="text-primary">Educational Disclaimer:</strong> {limitationNote}
      </p>
    </section>
  );
}

export function ToolRelatedLinks({ currentHref }: { currentHref: string }) {
  const related = ALL_PROPERTY_TOOLS.filter((t) => t.href !== currentHref).slice(0, 4);
  return (
    <section className="space-y-4 print:hidden" aria-label="Related Property Tools">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-display text-lg font-bold text-foreground">
          Continue Planning with Related Tools
        </h2>
        <Link
          href="/resources"
          className="text-xs font-semibold text-accent hover:underline"
        >
          View All Tools →
        </Link>
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {related.map((tool) => {
          const Icon = tool.icon;
          return (
            <Link
              key={tool.href}
              href={tool.href}
              className="group flex flex-col justify-between rounded-xl border border-border bg-surface p-4 shadow-subtle transition-all hover:border-accent/40 hover:shadow-card"
            >
              <div>
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-accent-subtle text-accent">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
                <h3 className="mt-3 font-display text-sm font-bold text-foreground group-hover:text-accent">
                  {tool.fullTitle}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                  {tool.shortDesc}
                </p>
              </div>
              <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-accent">
                <span>Open Tool</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
