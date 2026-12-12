import Link from "next/link";
import {
  ArrowUpRight,
  Calculator,
  Download,
  FileText,
  IndianRupee,
  Maximize2,
  Ruler,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { buildAreaBreakdown } from "@/lib/property/detail-helpers";
import { formatAreaSqft, formatIndianPrice, formatPricePerSqft } from "@/lib/utils/format";
import type { PropertyDetailDto } from "@/types/property-detail";
import type { PropertyDetailConfigPayload } from "@/validations/property-detail";

export interface PropertyPriceAreaBreakdownProps {
  property: PropertyDetailDto;
  config: PropertyDetailConfigPayload;
}

export function PropertyPriceAreaBreakdown({
  property,
  config,
}: PropertyPriceAreaBreakdownProps) {
  const isRental =
    property.transactionType === "RENT" || property.transactionType === "PG";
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

  return (
    <Card id="pricing" className="scroll-mt-24 border-border bg-surface shadow-subtle">
      <CardHeader className="border-b border-border/70 pb-4">
        <CardTitle className="font-display text-lg font-bold tracking-tight text-foreground sm:text-xl">
          {config.headings.priceBreakdownHeading}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-5 pt-5">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {/* Pricing Matrix */}
          <div className="space-y-3 rounded-xl border border-border/80 bg-section/70 p-4 sm:p-5">
            <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              <IndianRupee className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
              <span>{isRental ? "Disclosed Rental Terms" : "Disclosed Price Summary"}</span>
            </div>

            <div className="flex flex-wrap items-baseline gap-2">
              <span className="font-display text-2xl font-bold tracking-tight text-primary">
                {formattedPrice.compactFormatted}
              </span>
              {isRental ? (
                <span className="text-xs font-medium text-muted-foreground">/ month</span>
              ) : null}
              {property.isPriceNegotiable ? (
                <Badge variant="outline" className="bg-surface text-[11px]">
                  Negotiable
                </Badge>
              ) : null}
            </div>

            <dl className="divide-y divide-border/70 text-xs sm:text-sm">
              <div className="flex items-center justify-between gap-2 py-2.5">
                <dt className="text-muted-foreground">Exact INR Amount</dt>
                <dd className="font-semibold text-primary">
                  {formattedPrice.fullFormatted}
                  {isRental ? " / mo" : ""}
                </dd>
              </div>

              {!isRental && perSqftLabel ? (
                <div className="flex items-center justify-between gap-2 py-2.5">
                  <dt className="text-muted-foreground">Rate per Sq.Ft.</dt>
                  <dd className="font-semibold text-primary">{perSqftLabel}</dd>
                </div>
              ) : null}

              {property.securityDeposit ? (
                <div className="flex items-center justify-between gap-2 py-2.5">
                  <dt className="text-muted-foreground">Security Deposit</dt>
                  <dd className="font-semibold text-primary">
                    {formatIndianPrice(property.securityDeposit).fullFormatted}
                  </dd>
                </div>
              ) : null}

              {property.maintenanceMonthly ? (
                <div className="flex items-center justify-between gap-2 py-2.5">
                  <dt className="text-muted-foreground">Monthly Maintenance</dt>
                  <dd className="font-semibold text-primary">
                    {formatIndianPrice(property.maintenanceMonthly).fullFormatted} / mo
                  </dd>
                </div>
              ) : null}
            </dl>
          </div>

          {/* Multi-Unit Area Comparison */}
          <div className="space-y-3 rounded-xl border border-border/80 bg-section/70 p-4 sm:p-5">
            <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              <Maximize2 className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
              <span>Area Measurements &amp; Unit Conversions</span>
            </div>

            {areaRows.length > 0 ? (
              <div className="space-y-2.5">
                {areaRows.map((row) => (
                  <div
                    key={row.key}
                    className="rounded-lg border border-border/80 bg-surface p-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-muted-foreground">
                        {row.label}
                      </span>
                      <span className="text-sm font-bold text-primary">
                        {formatAreaSqft(row.sqft)}
                      </span>
                    </div>
                    <div className="mt-1 flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
                      <span>
                        {row.sqYd.toLocaleString("en-IN")} sq.yd. · {row.sqMeter} sq.m.
                      </span>
                      {row.rateLabel ? (
                        <span className="font-medium text-foreground/80">{row.rateLabel}</span>
                      ) : null}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs leading-relaxed text-muted-foreground">
                Specific carpet or plot area measurements were not submitted for this format. Refer
                to detailed specifications below.
              </p>
            )}
          </div>
        </div>

        {/* Helpful Financial Planning Links & Transparent Exclusion Note */}
        <div className="flex flex-col justify-between gap-3 rounded-xl border border-border/80 bg-section/50 p-4 sm:flex-row sm:items-center">
          <p className="text-xs leading-relaxed text-muted-foreground">
            Quoted amounts reflect advertiser disclosures. Stamp duty, registration charges, GST,
            and applicable brokerage are separate unless explicitly specified.
          </p>
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <Button asChild variant="outline" size="sm" className="gap-1.5 bg-surface text-xs">
              <Link href={isRental ? rentalYieldHref : emiHref}>
                <Calculator className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                <span>{isRental ? "Rental Yield Calculator" : "EMI Calculator"}</span>
                <ArrowUpRight className="h-3 w-3 text-muted-foreground" aria-hidden="true" />
              </Link>
            </Button>
            {!isRental ? (
              <>
                <Button asChild variant="outline" size="sm" className="gap-1.5 bg-surface text-xs">
                  <Link href={buyingCostHref}>
                    <span>Buying Cost</span>
                    <ArrowUpRight className="h-3 w-3 text-muted-foreground" aria-hidden="true" />
                  </Link>
                </Button>
                <Button asChild variant="outline" size="sm" className="gap-1.5 bg-surface text-xs">
                  <Link href={downPaymentHref}>
                    <span>Down Payment</span>
                  </Link>
                </Button>
              </>
            ) : null}
            <Button asChild variant="outline" size="sm" className="gap-1.5 bg-surface text-xs">
              <Link href={areaConverterHref}>
                <Ruler className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                <span>Area Converter</span>
              </Link>
            </Button>
          </div>
        </div>

        {/* Verified Brochures when uploaded */}
        {primaryBrochure ? (
          <div className="flex flex-col justify-between gap-3 rounded-xl border border-accent/25 bg-accent-subtle/40 p-4 sm:flex-row sm:items-center">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-surface text-accent shadow-subtle">
                <FileText className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <p className="text-sm font-semibold text-primary">
                  Official Property Brochure &amp; Fact Sheet
                </p>
                <p className="text-xs text-muted-foreground">
                  {primaryBrochure.caption ||
                    "Uploaded prospectus & layout sheet for this listing."}
                </p>
              </div>
            </div>
            <Button asChild size="sm" variant="accent" className="shrink-0 gap-1.5">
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
      </CardContent>
    </Card>
  );
}
