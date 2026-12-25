import Link from "next/link";
import {
  ArrowUpRight,
  Calculator,
  Download,
  FileText,
  IndianRupee,
  Maximize2,
  Ruler,
  Scale,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PropertyEMICalculator } from "@/components/property/detail/property-emi-calculator";
import { buildAreaBreakdown } from "@/lib/property/detail-helpers";
import {
  findDynamicFieldDisplayValue,
  isRecurringLeaseOrRentListing,
  resolveAssetPresentationProfile,
} from "@/lib/marketplace/category-capabilities";
import { formatAreaSqft, formatIndianPrice, formatPricePerSqft } from "@/lib/utils/format";
import type { PropertyDetailDto } from "@/types/property-detail";
import type { PropertyDetailConfigPayload } from "@/validations/property-detail";

export interface PropertyPriceAreaBreakdownProps {
  property: PropertyDetailDto;
  config: PropertyDetailConfigPayload;
}

/**
 * Unified Financial Information, Area Basis Accuracy, Inline EMI Calculator & Contextual Tools.
 * - Clearly separates One-Time Asking Price, Monthly Charges, and Refundable Deposits.
 * - Labels every derived price-per-area metric with its exact Area Basis (`Carpet basis`, etc.).
 * - Renders inline `PropertyEMICalculator` strictly for purchase/sale properties with price > 0.
 * - Integrates only category-relevant existing Property25 tools (never fabricating rates or returns).
 */
export function PropertyPriceAreaBreakdown({
  property,
  config,
}: PropertyPriceAreaBreakdownProps) {
  const isRental = isRecurringLeaseOrRentListing({
    transactionType: property.transactionType,
    listingPurposeCode: property.listingPurposeCode,
  });
  const isLease = property.listingPurposeCode?.toUpperCase() === "LEASE";
  const assetProfile = resolveAssetPresentationProfile({
    transactionType: property.transactionType,
    category: property.category,
    propertyType: property.propertyType,
    propertyTypeSlug: property.propertyTypeSlug,
    categorySlug: property.categorySlug,
  });
  const isPlot = assetProfile.isPlot;
  const leaseLockIn = findDynamicFieldDisplayValue(property.dynamicAttributeSections, [
    "lock_in_period_months",
  ]);
  const leaseTerms = findDynamicFieldDisplayValue(property.dynamicAttributeSections, [
    "lease_terms",
  ]);
  const formattedPrice = formatIndianPrice(property.price);
  const perSqftLabel = formatPricePerSqft(property.pricePerSqft);
  const areaRows = buildAreaBreakdown({
    price: property.price,
    pricePerSqft: property.pricePerSqft,
    transactionType: property.transactionType,
    carpetAreaSqft: property.carpetAreaSqft,
    builtUpAreaSqft: property.builtUpAreaSqft,
    superBuiltUpAreaSqft: property.superBuiltUpAreaSqft,
    plotAreaSqft: property.plotAreaSqft,
  });

  const primaryAreaBasis = areaRows[0]?.basisLabel ?? null;
  const primaryBrochure = property.categorizedMedia.brochures[0];

  // Build verified prefill query parameters (strictly public listing fields — zero private data)
  const baseRefParams = new URLSearchParams();
  if (property.referenceCode) baseRefParams.set("ref", property.referenceCode);
  if (property.slug) baseRefParams.set("slug", property.slug);
  if (property.title) baseRefParams.set("title", property.title.slice(0, 120));

  const emiParams = new URLSearchParams(baseRefParams);
  if (!isRental && property.price > 0) emiParams.set("price", String(Math.round(property.price)));
  const emiHref = `/resources/emi-calculator?${emiParams.toString()}`;

  const buyingCostParams = new URLSearchParams(baseRefParams);
  if (!isRental && property.price > 0) {
    buyingCostParams.set("price", String(Math.round(property.price)));
  }
  if (property.location.state) buyingCostParams.set("state", property.location.state);
  const buyingCostHref = `/resources/buying-cost-calculator?${buyingCostParams.toString()}`;

  const downPaymentParams = new URLSearchParams(baseRefParams);
  if (!isRental && property.price > 0) {
    downPaymentParams.set("price", String(Math.round(property.price)));
  }
  const downPaymentHref = `/resources/down-payment-calculator?${downPaymentParams.toString()}`;

  const yieldParams = new URLSearchParams(baseRefParams);
  if (isRental && property.price > 0) yieldParams.set("rent", String(Math.round(property.price)));
  if (property.maintenanceMonthly && property.maintenanceMonthly > 0) {
    yieldParams.set("maintenance", String(Math.round(property.maintenanceMonthly)));
  }
  const rentalYieldHref = `/resources/rental-yield-calculator?${yieldParams.toString()}`;

  const areaParams = new URLSearchParams(baseRefParams);
  if (property.carpetAreaSqft && property.carpetAreaSqft > 0) {
    areaParams.set("area", String(property.carpetAreaSqft));
    areaParams.set("areaType", "CARPET");
  } else if (property.plotAreaSqft && property.plotAreaSqft > 0) {
    areaParams.set("area", String(property.plotAreaSqft));
    areaParams.set("areaType", "PLOT");
  } else if (property.builtUpAreaSqft && property.builtUpAreaSqft > 0) {
    areaParams.set("area", String(property.builtUpAreaSqft));
    areaParams.set("areaType", "BUILT_UP");
  } else if (property.superBuiltUpAreaSqft && property.superBuiltUpAreaSqft > 0) {
    areaParams.set("area", String(property.superBuiltUpAreaSqft));
    areaParams.set("areaType", "SUPER_BUILT_UP");
  }
  if (!isRental && property.price > 0) {
    areaParams.set("price", String(Math.round(property.price)));
  }
  const areaConverterHref = `/resources/area-converter?${areaParams.toString()}`;

  const showInlineEmi = !isRental && property.price > 0;

  return (
    <section
      id="pricing"
      aria-labelledby="pricing-heading"
      data-testid="property-financial-details"
      className="scroll-mt-32 space-y-5 border-t border-border pt-7"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2
          id="pricing-heading"
          className="font-display text-xl font-bold tracking-[-0.018em] text-foreground sm:text-[23px]"
        >
          {config.headings.priceBreakdownHeading}
        </h2>
        <span className="text-xs font-medium text-muted-foreground">
          {isLease
            ? "Monthly Lease & Deposit Terms"
            : isRental
              ? "Monthly Rental & Deposit Terms"
              : isPlot
                ? "Plot Asking Price & Exact Conversions"
                : "Asking Price & Area Basis"}
        </span>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {/* Financial Charges & Terms */}
        <div className="space-y-3 rounded-xl border border-border/85 bg-surface p-5">
          <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.08em] text-slate-blue-700">
            <IndianRupee className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              {isLease && assetProfile.isCommercial
                ? "Disclosed Commercial Lease Terms"
                : isLease && isPlot
                  ? "Disclosed Land Lease Terms"
                  : isRental
                    ? "Disclosed Rental Terms"
                    : "Disclosed Price Summary"}
            </span>
          </div>

          <div className="flex flex-wrap items-baseline gap-2">
            <span className="font-display text-2xl font-extrabold tracking-tight text-foreground tabular-nums">
              {property.price > 0 ? formattedPrice.compactFormatted : "Price on Request"}
            </span>
            {isRental && property.price > 0 ? (
              <span className="text-xs font-semibold text-slate-blue-700">/ month</span>
            ) : null}
            {property.isPriceNegotiable && property.price > 0 ? (
              <Badge variant="warm" className="text-[11px] text-slate-blue-700">
                Negotiable
              </Badge>
            ) : null}
          </div>

          <dl className="divide-y divide-border/75 text-xs tabular-nums sm:text-sm">
            {property.price > 0 ? (
              <div className="flex items-center justify-between gap-2 py-2.5">
                <dt className="text-slate-blue-700">
                  {isLease
                    ? "Monthly Lease Tariff (Recurring)"
                    : isRental
                      ? "Monthly Rent (Recurring)"
                      : "Asking Price (One-time)"}
                </dt>
                <dd className="font-semibold text-foreground">
                  {formattedPrice.fullFormatted}
                  {isRental ? " / mo" : ""}
                </dd>
              </div>
            ) : null}

            {property.price > 0 && perSqftLabel ? (
              <div className="flex items-center justify-between gap-2 py-2.5">
                <dt className="text-slate-blue-700">
                  {isRental ? "Monthly Rate per Sq.Ft." : "Rate per Sq.Ft."}
                  {primaryAreaBasis ? (
                    <span className="ml-1 text-[11px] font-normal text-muted-foreground">
                      ({primaryAreaBasis})
                    </span>
                  ) : null}
                </dt>
                <dd className="font-semibold text-foreground">
                  {isRental ? `${perSqftLabel} / mo` : perSqftLabel}
                </dd>
              </div>
            ) : null}

            {property.securityDeposit && property.securityDeposit > 0 ? (
              <div className="flex items-center justify-between gap-2 py-2.5">
                <dt className="text-slate-blue-700">Security Deposit (Refundable)</dt>
                <dd className="font-semibold text-foreground">
                  {formatIndianPrice(property.securityDeposit).fullFormatted}
                </dd>
              </div>
            ) : null}

            {property.maintenanceMonthly && property.maintenanceMonthly > 0 ? (
              <div className="flex items-center justify-between gap-2 py-2.5">
                <dt className="text-slate-blue-700">Maintenance (Monthly)</dt>
                <dd className="font-semibold text-foreground">
                  {formatIndianPrice(property.maintenanceMonthly).fullFormatted} / mo
                </dd>
              </div>
            ) : null}

            {isRental && leaseLockIn ? (
              <div className="flex items-center justify-between gap-2 py-2.5">
                <dt className="text-slate-blue-700">Lock-in Period</dt>
                <dd className="font-semibold text-foreground">{leaseLockIn}</dd>
              </div>
            ) : null}

            {isRental && leaseTerms ? (
              <div className="flex flex-col gap-1 py-2.5 sm:flex-row sm:items-baseline sm:justify-between">
                <dt className="shrink-0 text-slate-blue-700">Lease Terms</dt>
                <dd className="text-left font-medium text-foreground sm:text-right">
                  {leaseTerms}
                </dd>
              </div>
            ) : null}
          </dl>
        </div>

        {/* Multi-Unit Area Accuracy & Basis Comparison */}
        <div
          data-testid="property-area-display"
          className="space-y-3 rounded-xl border border-border/85 bg-surface p-5"
        >
          <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.08em] text-slate-blue-700">
            <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Area Measurements &amp; Exact Conversions</span>
          </div>

          {areaRows.length > 0 ? (
            <dl className="divide-y divide-border/75 tabular-nums">
              {areaRows.map((row) => (
                <div key={row.key} className="py-2.5 first:pt-1 last:pb-0">
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-xs font-semibold text-slate-blue-700">
                      {row.label}
                    </dt>
                    <dd className="text-sm font-bold text-foreground">
                      {formatAreaSqft(row.sqft)}
                    </dd>
                  </div>
                  <div className="mt-1 flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
                    <span>
                      {row.sqYd.toLocaleString("en-IN")} sq.yd. · {row.sqMeter} sq.m.
                      {row.acres ? ` · ${row.acres} acres` : ""}
                    </span>
                    {row.rateLabel ? (
                      <span className="font-medium text-slate-blue-700">
                        {row.rateLabel} · {row.basisLabel}
                      </span>
                    ) : null}
                  </div>
                </div>
              ))}
            </dl>
          ) : (
            <p className="text-xs leading-relaxed text-muted-foreground">
              Specific carpet, built-up, or plot area figures were not provided for this
              listing. Refer to detailed specifications below.
            </p>
          )}
        </div>
      </div>

      {/* Inline Interactive EMI Calculator for Purchase Listings */}
      {showInlineEmi ? (
        <PropertyEMICalculator
          propertyPrice={property.price}
          fullCalculatorHref={emiHref}
        />
      ) : null}

      {/* Contextual Existing Property Tools & Transparent Exclusions */}
      <div
        data-testid="property-tools-section"
        className="flex flex-col justify-between gap-3 rounded-xl border border-border/80 bg-warm/45 p-4 sm:flex-row sm:items-center"
      >
        <p className="max-w-md text-xs leading-relaxed text-muted-foreground">
          Quoted amounts reflect advertiser disclosures. Stamp duty, registration charges, GST,
          and applicable brokerage are separate unless explicitly specified.
        </p>
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {isRental ? (
            <Button
              asChild
              variant="outline"
              size="sm"
              className="gap-1.5 border-border bg-surface text-xs text-foreground hover:border-border-strong hover:bg-warm/60"
            >
              <Link href={rentalYieldHref}>
                <Calculator className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
                <span>Rental Yield Calculator</span>
                <ArrowUpRight className="h-3 w-3 text-muted-foreground" aria-hidden="true" />
              </Link>
            </Button>
          ) : null}

          {!isRental && !showInlineEmi ? (
            <Button
              asChild
              variant="outline"
              size="sm"
              className="gap-1.5 border-border bg-surface text-xs text-foreground hover:border-border-strong hover:bg-warm/60"
            >
              <Link href={emiHref}>
                <Calculator className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
                <span>EMI Calculator</span>
                <ArrowUpRight className="h-3 w-3 text-muted-foreground" aria-hidden="true" />
              </Link>
            </Button>
          ) : null}

          {!isRental ? (
            <>
              <Button
                asChild
                variant="outline"
                size="sm"
                className="gap-1.5 border-border bg-surface text-xs text-foreground hover:border-border-strong hover:bg-warm/60"
              >
                <Link href={buyingCostHref}>
                  <span>Buying Cost</span>
                  <ArrowUpRight className="h-3 w-3 text-muted-foreground" aria-hidden="true" />
                </Link>
              </Button>
              {!isPlot ? (
                <Button
                  asChild
                  variant="outline"
                  size="sm"
                  className="gap-1.5 border-border bg-surface text-xs text-foreground hover:border-border-strong hover:bg-warm/60"
                >
                  <Link href={downPaymentHref}>
                    <span>Down Payment</span>
                  </Link>
                </Button>
              ) : null}
            </>
          ) : null}

          <Button
            asChild
            variant="outline"
            size="sm"
            className="gap-1.5 border-border bg-surface text-xs text-foreground hover:border-border-strong hover:bg-warm/60"
          >
            <Link href={areaConverterHref}>
              <Ruler className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
              <span>Area Converter</span>
            </Link>
          </Button>

          {!property.isDemoPreview && property.slug ? (
            <Button
              asChild
              variant="ghost"
              size="sm"
              className="gap-1.5 text-xs font-semibold text-slate-blue-700 hover:bg-warm/60 hover:text-primary"
            >
              <Link href={`/compare?add=${encodeURIComponent(property.slug)}`}>
                <Scale className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Compare</span>
              </Link>
            </Button>
          ) : null}
        </div>
      </div>

      {/* Verified Brochures when uploaded */}
      {primaryBrochure ? (
        <div className="flex flex-col justify-between gap-3 rounded-xl border border-primary/20 bg-primary-subtle/35 p-4 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-border bg-surface text-primary">
              <FileText className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <p className="text-sm font-semibold text-foreground">
                Official Property Brochure &amp; Fact Sheet
              </p>
              <p className="text-xs text-muted-foreground">
                {primaryBrochure.caption ||
                  "Uploaded prospectus & layout sheet for this listing."}
              </p>
            </div>
          </div>
          <Button
            asChild
            size="sm"
            className="shrink-0 gap-1.5 bg-primary text-primary-foreground hover:bg-primary-hover"
          >
            <a
              href={primaryBrochure.url}
              target="_blank"
              rel="noopener noreferrer"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              <span>{config.labels.brochureCtaLabel}</span>
            </a>
          </Button>
        </div>
      ) : null}
    </section>
  );
}
