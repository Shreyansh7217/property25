"use client";

import * as React from "react";
import Image from "next/image";
import {
  CheckCircle2,
  Expand,
  ExternalLink,
  FileText,
  Layers,
  SlidersHorizontal,
} from "lucide-react";
import { PropertySpecifications } from "@/components/property/property-specifications";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils/cn";
import type { PropertyDetailDto, PropertyDetailMediaItem } from "@/types/property-detail";
import type { PropertyDetailConfigPayload } from "@/validations/property-detail";

export interface PropertySpecificationsSectionProps {
  property: PropertyDetailDto;
  config: PropertyDetailConfigPayload;
}

export function PropertySpecificationsSection({
  property,
  config,
}: PropertySpecificationsSectionProps) {
  return (
    <Card id="specifications" className="scroll-mt-24 border-border bg-surface shadow-subtle">
      <CardHeader className="border-b border-border/70 pb-4">
        <CardTitle className="flex items-center gap-2 font-display text-lg font-bold tracking-tight text-foreground sm:text-xl">
          <SlidersHorizontal className="h-5 w-5 text-accent" aria-hidden="true" />
          <span>{config.headings.specificationsHeading}</span>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6 pt-5">
        {/* Core Structured Category-Aware Spec Grid */}
        <PropertySpecifications
          transactionType={property.transactionType}
          category={property.category}
          propertyType={property.propertyType}
          bedrooms={property.bedrooms}
          bathrooms={property.bathrooms}
          carpetAreaSqft={property.carpetAreaSqft}
          builtUpAreaSqft={property.builtUpAreaSqft}
          superBuiltUpAreaSqft={property.superBuiltUpAreaSqft}
          plotAreaSqft={property.plotAreaSqft}
          furnishingStatus={property.furnishingStatus}
          floorNumber={property.floorNumber}
          totalFloors={property.totalFloors}
          facing={property.facing}
          propertyAgeYears={property.propertyAgeYears}
          coveredParkingCount={property.coveredParkingCount}
          openParkingCount={property.openParkingCount}
          publicSpecs={property.publicSpecs}
          className="border-t-0 pt-0 text-[13px]"
        />

        {/* Grouped Dynamic Attributes */}
        {property.dynamicAttributeSections.length > 0 ? (
          <div className="space-y-4">
            {property.dynamicAttributeSections.map((group) => (
              <div
                key={group.sectionName}
                className="rounded-xl border border-border/80 bg-section/70 p-4"
              >
                <h3 className="mb-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  {group.sectionName}
                </h3>
                <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {group.fields.map((field) => (
                    <div
                      key={field.key}
                      className="rounded-lg border border-border/70 bg-surface px-3.5 py-2.5"
                    >
                      <dt className="text-[11px] font-medium text-muted-foreground">
                        {field.label}
                      </dt>
                      <dd className="mt-0.5 text-sm font-semibold text-primary">
                        {field.displayValue}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>
            ))}
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}

export interface PropertyAmenitiesSectionProps {
  property: PropertyDetailDto;
  config: PropertyDetailConfigPayload;
}

export function PropertyAmenitiesSection({
  property,
  config,
}: PropertyAmenitiesSectionProps) {
  const [showAll, setShowAll] = React.useState(false);

  if (property.amenities.length === 0) {
    return null;
  }

  const visibleAmenities = showAll
    ? property.amenities
    : property.amenities.slice(0, 12);

  return (
    <Card id="amenities" className="scroll-mt-24 border-border bg-surface shadow-subtle">
      <CardHeader className="border-b border-border/70 pb-4">
        <div className="flex items-center justify-between gap-2">
          <CardTitle className="font-display text-lg font-bold tracking-tight text-foreground sm:text-xl">
            {config.headings.amenitiesHeading}
          </CardTitle>
          <Badge variant="secondary" className="text-xs font-semibold">
            {property.amenities.length} Included
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4 pt-5">
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {visibleAmenities.map((amenity) => (
            <div
              key={amenity.id}
              className="flex items-center gap-3 rounded-xl border border-border/80 bg-section/60 px-3.5 py-2.5"
            >
              <CheckCircle2 className="h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-primary">
                  {amenity.name}
                </p>
                {amenity.category ? (
                  <p className="text-[11px] text-muted-foreground">{amenity.category}</p>
                ) : null}
              </div>
            </div>
          ))}
        </div>

        {property.amenities.length > 12 ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setShowAll((prev) => !prev)}
          >
            {showAll
              ? "Show Fewer Amenities"
              : `Show All ${property.amenities.length} Amenities`}
          </Button>
        ) : null}
      </CardContent>
    </Card>
  );
}

export interface PropertyFloorPlansSectionProps {
  property: PropertyDetailDto;
  config: PropertyDetailConfigPayload;
}

export function PropertyFloorPlansSection({
  property,
  config,
}: PropertyFloorPlansSectionProps) {
  const floorPlans = property.categorizedMedia.floorPlans;
  const [selectedPlanIndex, setSelectedPlanIndex] = React.useState(0);
  const [enlargedPlan, setEnlargedPlan] = React.useState<PropertyDetailMediaItem | null>(null);

  if (floorPlans.length === 0) {
    return null;
  }

  const activePlan = floorPlans[Math.min(selectedPlanIndex, floorPlans.length - 1)];
  const activeIsPdf = activePlan ? /\.pdf(\?|$)/i.test(activePlan.url) : false;

  return (
    <>
      <Card id="floor-plans" className="scroll-mt-24 border-border bg-surface shadow-subtle">
        <CardHeader className="border-b border-border/70 pb-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle className="flex items-center gap-2 font-display text-lg font-bold tracking-tight text-foreground sm:text-xl">
              <Layers className="h-5 w-5 text-accent" aria-hidden="true" />
              <span>{config.headings.floorPlansHeading}</span>
            </CardTitle>
            <Badge variant="secondary" className="text-xs font-semibold">
              {floorPlans.length} {floorPlans.length === 1 ? "Layout" : "Layouts"}
            </Badge>
          </div>
        </CardHeader>

        <CardContent className="space-y-4 pt-5">
          {/* Interactive Selector Tabs when multiple floor plans exist */}
          {floorPlans.length > 1 ? (
            <div
              role="tablist"
              aria-label="Floor plan selector"
              className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-1"
            >
              {floorPlans.map((plan, index) => {
                const isSelected = index === selectedPlanIndex;
                return (
                  <button
                    key={plan.id}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => setSelectedPlanIndex(index)}
                    className={cn(
                      "shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors",
                      isSelected
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border bg-section text-foreground hover:bg-surface-muted"
                    )}
                  >
                    {plan.floorPlanTitle || `Plan ${index + 1}`}
                    {plan.floorPlanAreaSqft
                      ? ` · ${plan.floorPlanAreaSqft.toLocaleString("en-IN")} sq.ft.`
                      : ""}
                  </button>
                );
              })}
            </div>
          ) : null}

          {activePlan ? (
            <div className="overflow-hidden rounded-xl border border-border bg-section/60">
              {!activeIsPdf ? (
                <button
                  type="button"
                  onClick={() => setEnlargedPlan(activePlan)}
                  aria-label={`Zoom floor plan ${activePlan.floorPlanTitle || selectedPlanIndex + 1}`}
                  className="group relative block aspect-[16/10] w-full bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <Image
                    unoptimized
                    src={activePlan.url}
                    alt={
                      activePlan.altText ||
                      activePlan.floorPlanTitle ||
                      `Floor plan ${selectedPlanIndex + 1}`
                    }
                    fill
                    sizes="(max-width: 768px) 100vw, 60vw"
                    className="object-contain p-4 transition-transform duration-300 group-hover:scale-[1.01]"
                  />
                  <span className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-full border border-border bg-surface/95 px-3 py-1.5 text-xs font-semibold text-primary shadow-subtle">
                    <Expand className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                    <span>Enlarge Plan</span>
                  </span>
                </button>
              ) : (
                <div className="flex aspect-[16/9] flex-col items-center justify-center gap-2.5 bg-surface p-6 text-center">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-accent-subtle text-accent">
                    <FileText className="h-6 w-6" aria-hidden="true" />
                  </div>
                  <p className="text-sm font-semibold text-primary">
                    Architectural PDF Layout Available
                  </p>
                  <p className="max-w-sm text-xs text-muted-foreground">
                    Open the uploaded floor plan PDF in a new tab for high-resolution measurement
                    inspection.
                  </p>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border bg-surface px-4 py-3.5">
                <div>
                  <p className="text-sm font-semibold text-primary">
                    {activePlan.floorPlanTitle ||
                      activePlan.caption ||
                      `Layout Plan ${selectedPlanIndex + 1}`}
                  </p>
                  {activePlan.floorPlanAreaSqft ? (
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      Measured Area: {activePlan.floorPlanAreaSqft.toLocaleString("en-IN")} sq.ft.
                    </p>
                  ) : null}
                </div>
                <div className="flex items-center gap-2">
                  {!activeIsPdf ? (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => setEnlargedPlan(activePlan)}
                      className="gap-1.5"
                    >
                      <Expand className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Preview</span>
                    </Button>
                  ) : null}
                  <Button asChild size="sm" variant="outline" className="gap-1.5">
                    <a href={activePlan.url} target="_blank" rel="noopener noreferrer">
                      <span>Open File</span>
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  </Button>
                </div>
              </div>
            </div>
          ) : null}
        </CardContent>
      </Card>

      {/* Floor Plan Enlarged Lightbox */}
      <Dialog
        open={enlargedPlan !== null}
        onOpenChange={(open) => {
          if (!open) setEnlargedPlan(null);
        }}
      >
        <DialogContent className="max-w-4xl bg-surface p-4 sm:p-6">
          <DialogTitle className="font-display text-base font-bold text-foreground">
            {enlargedPlan?.floorPlanTitle || enlargedPlan?.caption || "Floor Plan Preview"}
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            {enlargedPlan?.floorPlanAreaSqft
              ? `Measured Area: ${enlargedPlan.floorPlanAreaSqft.toLocaleString("en-IN")} sq.ft.`
              : "Uploaded architectural floor plan layout."}
          </DialogDescription>
          {enlargedPlan ? (
            <div className="relative aspect-[16/10] w-full overflow-hidden rounded-xl border border-border bg-section">
              <Image
                    unoptimized
                src={enlargedPlan.url}
                alt={enlargedPlan.altText || enlargedPlan.floorPlanTitle || "Floor plan"}
                fill
                sizes="90vw"
                className="object-contain p-3"
              />
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </>
  );
}
