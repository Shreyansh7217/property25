"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  Building2,
  Calculator,
  Check,
  ChevronRight,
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
import { Slider } from "@/components/ui/slider";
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
    href: "/resources/rental-yield-calculator",
    label: "Rental Yield",
    fullTitle: "Gross & Net Rental Yield Calculator",
    shortDesc: "Unlevered gross vs net rental yield with vacancy and operating costs.",
    category: "INVESTMENT",
    icon: TrendingUp,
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
      className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5 print:hidden sm:flex-wrap"
    >
      <Link
        href="/resources"
        className="shrink-0 rounded-[10px] border border-border bg-surface px-3 py-1.5 text-xs font-semibold text-muted-foreground transition-colors hover:border-border-strong hover:bg-warm/50 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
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
            className={`shrink-0 rounded-[10px] px-3 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
              isActive
                ? "bg-primary text-white shadow-subtle"
                : "border border-border bg-surface text-foreground/80 hover:border-border-strong hover:bg-warm/50 hover:text-primary"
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
  if (
    !prefill ||
    (!prefill.propertyTitle &&
      !prefill.propertyRef &&
      !prefill.priceInr &&
      !prefill.areaValue &&
      !prefill.monthlyRentInr)
  ) {
    return null;
  }

  return (
    <div className="flex flex-col justify-between gap-3 rounded-xl border border-slate-blue-200 bg-surface p-4 shadow-subtle sm:flex-row sm:items-center print:hidden">
      <div className="flex items-start gap-3">
        <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border bg-warm/60 text-slate-blue-700">
          <Building2 className="h-4 w-4" aria-hidden="true" />
        </span>
        <div className="text-xs leading-relaxed text-foreground">
          <p className="font-semibold text-foreground">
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
            className="inline-flex h-9 items-center gap-1 rounded-[10px] border border-border bg-surface px-3 text-xs font-semibold text-foreground transition-colors hover:border-border-strong hover:bg-warm/50 hover:text-primary"
          >
            <span>Back to Listing</span>
            <ArrowRight className="h-3 w-3" aria-hidden="true" />
          </Link>
        ) : null}
        {onClear ? (
          <button
            type="button"
            onClick={onClear}
            className="inline-flex h-9 items-center rounded-[10px] border border-border bg-section px-3 text-xs font-semibold text-muted-foreground transition-colors hover:text-foreground"
          >
            Reset
          </button>
        ) : null}
      </div>
    </div>
  );
}

/**
 * Architectural Primary Financial Result Banner (Property25 Phase 23)
 * - Uses warm Ivory Creme surface with crisp border and Burgundy Prime (#6B0F29) hero figure.
 * - Never renders heavy dark-mode slabs inside white calculator cards.
 */
export function CalculatorResultHero({
  eyebrow,
  value,
  valueTestId,
  subtitle,
  badge,
  rightSlot,
}: {
  eyebrow: string;
  value: React.ReactNode;
  valueTestId?: string;
  subtitle?: React.ReactNode;
  badge?: string;
  rightSlot?: React.ReactNode;
}) {
  return (
    <div className="rounded-xl border border-border bg-warm/65 p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-slate-blue-700">
          {eyebrow}
        </p>
        {rightSlot ? (
          <div className="shrink-0">{rightSlot}</div>
        ) : badge ? (
          <span className="shrink-0 rounded-md border border-border bg-surface px-2.5 py-0.5 text-[11px] font-semibold text-slate-blue-700">
            {badge}
          </span>
        ) : null}
      </div>
      <p
        data-testid={valueTestId}
        className="mt-2 font-display text-3xl font-extrabold tracking-tight text-primary tabular-nums sm:text-[42px] sm:leading-[1.1]"
      >
        {value}
      </p>
      {subtitle ? (
        <p className="mt-2 text-xs leading-relaxed text-muted-foreground sm:text-[13px]">
          {subtitle}
        </p>
      ) : null}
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
  workspaceLayout = "balanced",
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
  workspaceLayout?: "balanced" | "input-wide" | "result-wide";
  children?: React.ReactNode;
}) {
  const inputCols =
    workspaceLayout === "input-wide"
      ? "lg:col-span-7"
      : workspaceLayout === "result-wide"
        ? "lg:col-span-5"
        : "lg:col-span-6";
  const resultCols =
    workspaceLayout === "input-wide"
      ? "lg:col-span-5"
      : workspaceLayout === "result-wide"
        ? "lg:col-span-7"
        : "lg:col-span-6";

  return (
    <div className="min-h-[65vh] bg-section pb-16 print:bg-white print:pb-4">
      {/* Compact Full-Width Architectural Calculator Header (Zero Crushed Narrow Columns) */}
      <header className="border-b border-border/80 bg-warm/45 print:hidden">
        <div className="mx-auto max-w-[1280px] space-y-4 px-4 py-6 sm:px-6 sm:py-7 lg:px-8">
          <nav
            aria-label="Breadcrumb"
            className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground"
          >
            <Link href="/" className="transition-colors hover:text-primary">
              Home
            </Link>
            <ChevronRight className="h-3.5 w-3.5 text-border-strong" aria-hidden="true" />
            <Link href="/resources" className="transition-colors hover:text-primary">
              Property Tools
            </Link>
            <ChevronRight className="h-3.5 w-3.5 text-border-strong" aria-hidden="true" />
            <span className="font-semibold text-foreground">{breadcrumbLabel}</span>
          </nav>

          <div className="space-y-2">
            <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-slate-blue-700">
              {badgeIcon ?? (
                <Calculator className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
              )}
              <span>{badge}</span>
            </p>
            <h1 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl lg:text-[34px] lg:leading-[1.15]">
              {title}
            </h1>
            <p className="max-w-3xl text-sm leading-relaxed text-muted-foreground">
              {description}
            </p>
          </div>

          <div className="pt-1">
            <CalculatorNavPills activeHref={activeHref} />
          </div>
        </div>
      </header>

      {/* Print-only clean header */}
      <div className="hidden border-b border-border pb-4 print:block">
        <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
          property25 — Financial Estimate Summary
        </p>
        <p className="mt-1 font-display text-2xl font-bold text-foreground">{title}</p>
        <p className="mt-1 text-xs text-muted-foreground">
          Illustrative calculation generated locally. Verify final terms with your lender or statutory authority.
        </p>
      </div>

      <div className="mx-auto max-w-[1280px] space-y-7 px-4 pt-6 sm:px-6 sm:pt-7 lg:px-8">
        <PropertyPrefillBanner prefill={prefill} onClear={onClearPrefill} />

        {/* Two-Column Desktop / Stacked Mobile Calculator Workspace */}
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12 lg:gap-7">
          <div className={`min-w-0 ${inputCols}`}>{inputsSlot}</div>
          <div className={`min-w-0 ${resultCols}`}>{resultsSlot}</div>
        </div>

        {children}

        <ToolRelatedLinks currentHref={activeHref} />
      </div>
    </div>
  );
}

export interface NumericFieldPreset {
  label: string;
  value: string;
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
  presets?: readonly NumericFieldPreset[];
}

/**
 * Accessible controlled numeric input synchronized with Property25 Radix Slider.
 * - Preserves raw user text during editing (never mutates empty strings into 0 or defaults).
 * - Uses Deep Slate (#1E2936) numeric input typography with tabular-nums and Burgundy Prime active track.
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
  presets,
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
    <div className="space-y-2">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <label
          htmlFor={id}
          className="text-[13px] font-semibold text-foreground"
        >
          {label}
        </label>
        <span
          className="font-display text-sm font-bold text-slate-blue-700 tabular-nums"
          aria-live="off"
        >
          {badgeText}
        </span>
      </div>

      <div className="relative flex items-center">
        {prefix ? (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute left-3.5 text-sm font-bold text-muted-foreground"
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
          className={`h-12 w-full rounded-[10px] border bg-surface text-base font-bold text-foreground tabular-nums transition-colors focus:outline-none focus:ring-2 ${
            prefix ? "pl-8" : "pl-3.5"
          } ${suffix ? "pr-16" : "pr-3.5"} ${
            error
              ? "border-destructive focus:border-destructive focus:ring-destructive/15"
              : "border-border hover:border-border-strong focus:border-primary focus:ring-primary/15"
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

      {presets && presets.length > 0 ? (
        <div className="flex flex-wrap items-center gap-1.5 print:hidden">
          {presets.map((preset) => {
            const isSelected = rawValue.replace(/,/g, "").trim() === preset.value;
            return (
              <button
                key={preset.label}
                type="button"
                onClick={() => onRawChange(preset.value)}
                className={`rounded-md border px-2.5 py-1 text-[11px] font-semibold tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                  isSelected
                    ? "border-primary/40 bg-primary/10 text-primary"
                    : "border-border bg-surface text-muted-foreground hover:border-border-strong hover:text-foreground"
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>
      ) : null}

      {error ? (
        <p
          id={errorId}
          role="alert"
          className="flex items-center gap-1.5 text-xs font-medium text-destructive"
        >
          <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </p>
      ) : helperText ? (
        <p id={helpId} className="text-[11.5px] leading-relaxed text-muted-foreground">
          {helperText}
        </p>
      ) : null}

      {showSlider ? (
        <div className="pt-0.5 print:hidden">
          <Slider
            min={sliderMin}
            max={sliderMax}
            step={sliderStep}
            value={[clampedSliderVal]}
            onValueChange={(vals) => {
              if (typeof vals[0] === "number") {
                onRawChange(String(vals[0]));
              }
            }}
            thumbLabels={[sliderAriaLabel ?? `${label} Slider`]}
            thumbValueTexts={[badgeText]}
          />
          <div className="-mt-1 flex justify-between text-[11px] font-medium text-muted-foreground tabular-nums">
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
      className="inline-flex h-9 items-center gap-1.5 rounded-[10px] border border-border bg-surface px-3 text-xs font-semibold text-foreground transition-colors hover:border-border-strong hover:bg-warm/50 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring print:hidden"
    >
      <RotateCcw className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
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
          className="inline-flex h-9 items-center gap-1.5 rounded-[10px] border border-border bg-surface px-3 text-xs font-semibold text-foreground transition-colors hover:border-border-strong hover:bg-warm/50 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {copiedSummary ? (
            <Check className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
          ) : (
            <Copy className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
          )}
          <span>{copiedSummary ? "Summary Copied" : "Copy Summary"}</span>
        </button>

        {allowShareLink && shareUrl ? (
          <button
            type="button"
            onClick={handleCopyLink}
            className="inline-flex h-9 items-center gap-1.5 rounded-[10px] border border-border bg-surface px-3 text-xs font-semibold text-foreground transition-colors hover:border-border-strong hover:bg-warm/50 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {copiedLink ? (
              <Check className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
            ) : (
              <Share2 className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
            )}
            <span>{copiedLink ? "Link Copied" : "Copy Share Link"}</span>
          </button>
        ) : null}

        <button
          type="button"
          onClick={handlePrint}
          className="inline-flex h-9 items-center gap-1.5 rounded-[10px] border border-border bg-surface px-3 text-xs font-semibold text-foreground transition-colors hover:border-border-strong hover:bg-warm/50 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Printer className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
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
          ? "border-amber-200/90 bg-amber-50/60 text-amber-950"
          : "border-border bg-warm/45 text-muted-foreground"
      }`}
    >
      <Info
        className={`mt-0.5 h-4 w-4 shrink-0 ${
          tone === "amber" ? "text-amber-800" : "text-slate-blue-700"
        }`}
        aria-hidden="true"
      />
      <div className="space-y-1">
        <p
          className={`font-semibold ${
            tone === "amber" ? "text-amber-950" : "text-foreground"
          }`}
        >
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
      className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-destructive/30 bg-destructive/5 p-6"
    >
      <div className="flex items-start gap-3">
        <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-destructive" aria-hidden="true" />
        <div className="space-y-1.5">
          <h3 className="font-display text-base font-bold text-foreground">{title}</h3>
          <ul className="list-disc space-y-1 pl-4 text-xs text-foreground/90">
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
          className="inline-flex items-center gap-1.5 rounded-[10px] border border-border bg-surface px-3.5 py-2 text-xs font-semibold text-foreground transition-colors hover:border-primary hover:text-primary"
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
      className="rounded-2xl border border-border bg-surface p-6 shadow-subtle sm:p-7"
    >
      <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-slate-blue-700">
        Calculation Methodology
      </p>
      <h2
        id="how-this-works-heading"
        className="mt-1 font-display text-xl font-bold tracking-tight text-foreground"
      >
        {heading}
      </h2>
      <div className="mt-5 grid gap-4 md:grid-cols-3">
        {items.map((item) => (
          <div
            key={item.title}
            className="rounded-xl border border-border/80 bg-warm/35 p-4"
          >
            <h3 className="font-display text-sm font-bold text-foreground">
              {item.title}
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
              {item.body}
            </p>
          </div>
        ))}
      </div>
      <p className="mt-5 border-t border-border pt-4 text-xs leading-relaxed text-muted-foreground">
        <strong className="font-semibold text-foreground">Educational Disclaimer:</strong>{" "}
        {limitationNote}
      </p>
    </section>
  );
}

export function ToolRelatedLinks({ currentHref }: { currentHref: string }) {
  const related = ALL_PROPERTY_TOOLS.filter((t) => t.href !== currentHref).slice(0, 4);
  return (
    <section className="space-y-4 print:hidden" aria-label="Related Property Tools">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-display text-lg font-bold text-foreground">
          Continue Planning with Related Tools
        </h2>
        <Link
          href="/resources"
          className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
        >
          <span>View All Tools</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {related.map((tool) => {
          const Icon = tool.icon;
          return (
            <Link
              key={tool.href}
              href={tool.href}
              className="group flex flex-col justify-between rounded-xl border border-border bg-surface p-5 shadow-subtle transition-all duration-200 hover:-translate-y-0.5 hover:border-border-strong hover:shadow-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <div>
                <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-border bg-warm/60 text-slate-blue-700 transition-colors group-hover:border-primary/30 group-hover:text-primary">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <h3 className="mt-3.5 font-display text-sm font-bold text-foreground transition-colors group-hover:text-primary">
                  {tool.fullTitle}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                  {tool.shortDesc}
                </p>
              </div>
              <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-primary">
                <span>Open Tool</span>
                <ArrowRight
                  className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}

/**
 * Layout-matched loading skeleton for Property Tools & Calculators (Prompt 23 Section 45)
 */
export function CalculatorSkeleton() {
  return (
    <div className="min-h-[65vh] bg-section pb-16" aria-busy="true" aria-label="Loading calculator">
      <div className="border-b border-border/80 bg-warm/45">
        <div className="mx-auto max-w-[1280px] space-y-4 px-4 py-6 sm:px-6 sm:py-7 lg:px-8">
          <div className="h-3.5 w-48 animate-pulse rounded bg-border/60" />
          <div className="space-y-2">
            <div className="h-3.5 w-36 animate-pulse rounded bg-border/60" />
            <div className="h-9 w-full max-w-xl animate-pulse rounded-lg bg-border/70" />
            <div className="h-4 w-full max-w-2xl animate-pulse rounded bg-border/50" />
          </div>
          <div className="flex flex-wrap gap-2 pt-1">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-8 w-24 animate-pulse rounded-[10px] bg-border/60" />
            ))}
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-[1280px] px-4 pt-6 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:gap-7">
          <div className="space-y-6 rounded-2xl border border-border bg-surface p-6 lg:col-span-6">
            <div className="h-6 w-40 animate-pulse rounded bg-border/60" />
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="space-y-2.5">
                <div className="h-4 w-44 animate-pulse rounded bg-border/60" />
                <div className="h-12 w-full animate-pulse rounded-[10px] bg-border/50" />
                <div className="h-2 w-full animate-pulse rounded-full bg-border/60" />
              </div>
            ))}
          </div>
          <div className="space-y-6 rounded-2xl border border-border bg-surface p-6 lg:col-span-6">
            <div className="h-28 w-full animate-pulse rounded-xl bg-warm/80" />
            <div className="grid grid-cols-3 gap-3">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="h-20 animate-pulse rounded-xl bg-border/40" />
              ))}
            </div>
            <div className="h-48 w-full animate-pulse rounded-xl bg-border/40" />
          </div>
        </div>
      </div>
    </div>
  );
}
