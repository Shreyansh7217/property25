"use client";

import * as React from "react";
import {
  Bath,
  BedDouble,
  Building2,
  Car,
  ChevronDown,
  ChevronUp,
  Clock,
  Compass,
  LandPlot,
  Layers,
  Maximize2,
  ShieldCheck,
  Sofa,
  Users,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { PropertyDetailDto, PropertyHighlightItem } from "@/types/property-detail";
import type { PropertyDetailConfigPayload } from "@/validations/property-detail";

const HIGHLIGHT_ICONS: Record<
  PropertyHighlightItem["iconKey"],
  React.ComponentType<{ className?: string }>
> = {
  bed: BedDouble,
  bath: Bath,
  area: Maximize2,
  floor: Layers,
  furnishing: Sofa,
  facing: Compass,
  parking: Car,
  age: Clock,
  possession: Clock,
  shield: ShieldCheck,
  plot: LandPlot,
  office: Building2,
  pg: Users,
};

export interface PropertyHighlightsGridProps {
  highlights: readonly PropertyHighlightItem[];
  heading: string;
}

export function PropertyHighlightsGrid({
  highlights,
  heading,
}: PropertyHighlightsGridProps) {
  if (highlights.length === 0) return null;

  return (
    <section
      aria-labelledby="highlights-heading"
      className="rounded-2xl border border-border bg-surface p-5 shadow-subtle sm:p-6"
    >
      <div className="mb-4 flex items-center justify-between gap-2">
        <h2
          id="highlights-heading"
          className="font-display text-lg font-bold tracking-tight text-foreground sm:text-xl"
        >
          {heading}
        </h2>
        <span className="text-xs font-medium text-muted-foreground">Key Facts</span>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {highlights.map((item) => {
          const Icon = HIGHLIGHT_ICONS[item.iconKey] ?? ShieldCheck;
          return (
            <div
              key={item.key}
              className="flex items-start gap-3 rounded-xl border border-border/80 bg-section/70 p-3.5 transition-colors hover:border-border"
            >
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border/60 bg-surface text-accent shadow-subtle">
                <Icon className="h-4 w-4" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                  {item.label}
                </p>
                <p
                  className="mt-0.5 truncate text-sm font-semibold text-primary"
                  title={item.value}
                >
                  {item.value}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

export interface PropertyOverviewSectionProps {
  property: PropertyDetailDto;
  config: PropertyDetailConfigPayload;
}

export function PropertyOverviewSection({
  property,
  config,
}: PropertyOverviewSectionProps) {
  const [expanded, setExpanded] = React.useState(false);
  const text = property.description?.trim() ?? "";
  const isLong = text.length > 420;

  return (
    <Card id="overview" className="scroll-mt-24 border-border bg-surface shadow-subtle">
      <CardHeader className="border-b border-border/70 pb-4">
        <CardTitle className="font-display text-lg font-bold tracking-tight text-foreground sm:text-xl">
          {config.headings.overviewHeading}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-5 pt-5">
        {text ? (
          <div className="space-y-3">
            <p className="max-w-[68ch] whitespace-pre-line text-sm leading-[1.7] text-slate-700 sm:text-[15px]">
              {isLong && !expanded ? `${text.slice(0, 420).trimEnd()}...` : text}
            </p>
            {isLong ? (
              <button
                type="button"
                aria-expanded={expanded}
                onClick={() => setExpanded((prev) => !prev)}
                className="inline-flex items-center gap-1 rounded-md text-xs font-semibold text-accent transition hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <span>{expanded ? "Show less" : "Read full description"}</span>
                {expanded ? (
                  <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                )}
              </button>
            ) : null}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">
            Detailed property description has not been provided by the advertiser yet.
          </p>
        )}

        <dl className="grid grid-cols-2 gap-3 rounded-xl border border-border/80 bg-section/70 p-4 text-xs sm:grid-cols-4">
          <div>
            <dt className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
              Reference ID
            </dt>
            <dd className="mt-1 font-mono font-semibold text-primary">
              {property.referenceCode}
            </dd>
          </div>
          <div>
            <dt className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
              Asset Category
            </dt>
            <dd className="mt-1 font-semibold text-primary">
              {property.categoryName ||
                (property.category
                  ? property.category.replaceAll("_", " ")
                  : "Real Estate")}
            </dd>
          </div>
          <div>
            <dt className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
              Listing Purpose
            </dt>
            <dd className="mt-1 font-semibold text-primary">
              {property.listingPurposeCode || property.transactionType}
            </dd>
          </div>
          <div>
            <dt className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
              Listing Review
            </dt>
            <dd className="mt-1 font-semibold text-primary">
              {property.isVerified ? config.labels.verifiedBadgeText : "Advertiser Submitted"}
            </dd>
          </div>
        </dl>
      </CardContent>
    </Card>
  );
}
