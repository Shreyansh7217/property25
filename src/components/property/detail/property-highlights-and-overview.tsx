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
import type { PropertyDetailDto, PropertyHighlightItem } from "@/types/property-detail";
import type { PropertyDetailConfigPayload } from "@/validations/property-detail";

const HIGHLIGHT_ICONS: Record<
  PropertyHighlightItem["iconKey"],
  React.ComponentType<{ className?: string; strokeWidth?: number }>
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

/**
 * Category-aware Property Overview strip on Warm Ivory Creme (#F8F4EA).
 * Balances quick-scan architectural hierarchy: consistent 20px Slate Blue line icons,
 * crisp 15–16px Deep Slate values, and non-truncating supporting labels across 320px–1920px.
 */
export function PropertyHighlightsGrid({
  highlights,
  heading,
}: PropertyHighlightsGridProps) {
  if (highlights.length === 0) return null;

  return (
    <section
      aria-labelledby="highlights-heading"
      data-testid="property-highlights-overview"
      className="rounded-xl border border-border/85 bg-warm/55 px-4 py-4 sm:px-5 sm:py-5"
    >
      <div className="mb-4 flex items-center justify-between gap-2 border-b border-border/70 pb-2.5">
        <h2
          id="highlights-heading"
          className="text-[11px] font-bold uppercase tracking-[0.09em] text-slate-blue-700"
        >
          {heading}
        </h2>
        <span className="text-[11px] font-medium text-muted-foreground">
          Essential Facts
        </span>
      </div>

      <dl className="grid grid-cols-2 gap-x-4 gap-y-4 sm:grid-cols-3 sm:gap-x-6 lg:grid-cols-4">
        {highlights.map((item) => {
          const Icon = HIGHLIGHT_ICONS[item.iconKey] ?? ShieldCheck;
          return (
            <div
              key={item.key}
              className="flex min-w-0 items-start gap-2.5"
            >
              <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border/70 bg-surface text-slate-blue-700">
                <Icon className="h-[18px] w-[18px]" strokeWidth={1.75} aria-hidden="true" />
              </span>
              <div className="min-w-0 flex-1">
                <dd className="text-[14px] font-bold leading-snug text-foreground tabular-nums sm:text-[15px]">
                  {item.value}
                </dd>
                <dt className="mt-0.5 text-[11.5px] font-medium leading-tight text-slate-blue-700">
                  {item.label}
                </dt>
              </div>
            </div>
          );
        })}
      </dl>
    </section>
  );
}

export interface PropertyOverviewSectionProps {
  property: PropertyDetailDto;
  config: PropertyDetailConfigPayload;
}

/**
 * Editorial "About This Property" description section with comfortable measure (68ch),
 * readable line-height, safe plain-text paragraph rendering, and smooth non-jumping
 * Read more / Show less expansion for lengthy descriptions.
 */
export function PropertyOverviewSection({
  property,
  config,
}: PropertyOverviewSectionProps) {
  const [expanded, setExpanded] = React.useState(false);
  const text = property.description?.trim() ?? "";
  const isLong = text.length > 420;
  const displayedText =
    isLong && !expanded ? `${text.slice(0, 420).trimEnd()}...` : text;
  const paragraphs = displayedText
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  return (
    <section
      id="overview"
      aria-labelledby="overview-heading"
      data-testid="property-description-section"
      className="scroll-mt-32 space-y-4 pt-1"
    >
      <h2
        id="overview-heading"
        className="font-display text-xl font-bold tracking-[-0.018em] text-foreground sm:text-[23px]"
      >
        {config.headings.overviewHeading}
      </h2>

      {paragraphs.length > 0 ? (
        <div className="space-y-3">
          <div className="max-w-[68ch] space-y-3 text-sm leading-[1.76] text-ink-slate sm:text-[15px]">
            {paragraphs.map((paragraph, idx) => (
              <p key={idx} className="whitespace-pre-line">
                {paragraph}
              </p>
            ))}
          </div>
          {isLong ? (
            <button
              type="button"
              aria-expanded={expanded}
              onClick={() => setExpanded((prev) => !prev)}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-md text-xs font-semibold text-primary transition-colors duration-fast hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none"
            >
              <span>{expanded ? "Show less" : "Read more"}</span>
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
    </section>
  );
}
