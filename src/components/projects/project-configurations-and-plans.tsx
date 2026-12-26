"use client";

import * as React from "react";
import Link from "next/link";
import * as Dialog from "@radix-ui/react-dialog";
import {
  ArrowRight,
  Building2,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Expand,
  Home,
  Layers,
  Maximize2,
  RotateCcw,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { startNavigationProgress } from "@/components/loading/navigation-progress";
import { formatAskingPriceDisplay } from "@/lib/compare/comparison-engine";
import { formatAreaSqft, formatIndianPrice } from "@/lib/utils/format";
import type {
  ProjectFloorPlanItemDto,
  ProjectTowerDto,
  ProjectUnitDto,
} from "@/modules/discovery/service";
import type { PropertySummary } from "@/types";
import type { PossessionStatusValue } from "@/validations/search";

interface ConfigurationDisplayRow {
  id: string;
  bhk: number | null;
  label: string;
  unitOrSource: string;
  carpetAreaSqft: number | null;
  builtUpAreaSqft: number | null;
  superBuiltUpAreaSqft: number | null;
  priceInr: number | null;
  priceLabel: string;
  availabilityLabel: string;
  availabilityVariant: "success" | "secondary" | "warning" | "outline";
  facing: string | null;
  floorLabel: string | null;
  floorPlanUrl: string | null;
  propertyHref: string | null;
}

const AVAILABILITY_META: Record<
  ProjectUnitDto["availabilityStatus"],
  { label: string; variant: "success" | "secondary" | "warning" | "outline" }
> = {
  AVAILABLE: { label: "Available", variant: "success" },
  BOOKED: { label: "Booked", variant: "warning" },
  SOLD: { label: "Sold", variant: "secondary" },
  HOLD: { label: "On Hold", variant: "outline" },
};

const POSSESSION_LABELS: Record<PossessionStatusValue, string> = {
  READY_TO_MOVE: "Ready to Move",
  UNDER_CONSTRUCTION: "Under Construction",
  NEW_LAUNCH: "New Launch",
};

function formatDateShort(iso: string | null): string | null {
  if (!iso) return null;
  try {
    return new Intl.DateTimeFormat("en-IN", {
      month: "short",
      year: "numeric",
    }).format(new Date(iso));
  } catch {
    return null;
  }
}

/**
 * Interactive Configurations, Pricing & Unit Matrix Section (Property25 Phase 21)
 * - Strictly displays real database Unit records and linked published Property listings.
 * - Zero-price / missing-price rows honestly display "Price on Request".
 * - Syncs selected configuration label + price with project enquiry & EMI calculator.
 */
export function ProjectConfigurationsSection({
  projectName,
  units,
  linkedProperties,
  onSelectConfigurationForEnquiry,
  onSelectConfigurationPrice,
}: {
  projectName: string;
  units: readonly ProjectUnitDto[];
  linkedProperties: readonly PropertySummary[];
  onSelectConfigurationForEnquiry?: (configLabel: string) => void;
  onSelectConfigurationPrice?: (priceInr: number | null) => void;
}) {
  const [selectedBhk, setSelectedBhk] = React.useState<string>("ALL");
  const [previewPlan, setPreviewPlan] = React.useState<{
    title: string;
    url: string;
    subtitle: string;
  } | null>(null);
  const [previewZoomed, setPreviewZoomed] = React.useState(false);

  const rows: ConfigurationDisplayRow[] = React.useMemo(() => {
    const mappedUnits: ConfigurationDisplayRow[] = units.map((u) => {
      const avail = AVAILABILITY_META[u.availabilityStatus] ?? {
        label: u.availabilityStatus,
        variant: "outline" as const,
      };
      return {
        id: `unit-${u.id}`,
        bhk: u.bhkConfig,
        label: u.bhkConfig ? `${u.bhkConfig} BHK Residence` : "Residential Unit",
        unitOrSource: u.towerName ? `${u.towerName} · Unit ${u.unitNumber}` : `Unit ${u.unitNumber}`,
        carpetAreaSqft: u.carpetAreaSqft,
        builtUpAreaSqft: u.builtUpAreaSqft,
        superBuiltUpAreaSqft: u.superBuiltUpAreaSqft,
        priceInr: u.basePrice && u.basePrice > 0 ? u.basePrice : null,
        priceLabel:
          u.basePrice && u.basePrice > 0
            ? formatIndianPrice(u.basePrice).compactFormatted
            : "Price on Request",
        availabilityLabel: avail.label,
        availabilityVariant: avail.variant,
        facing: u.facing ? u.facing.replaceAll("_", " ") : null,
        floorLabel: typeof u.floorNumber === "number" ? `Floor ${u.floorNumber}` : null,
        floorPlanUrl: u.floorPlanUrl,
        propertyHref: null,
      };
    });

    const mappedProperties: ConfigurationDisplayRow[] = linkedProperties.map((p) => {
      const typeLabel = p.propertyType.replaceAll("_", " ");
      return {
        id: `prop-${p.id}`,
        bhk: p.bedrooms ?? null,
        label: p.bedrooms ? `${p.bedrooms} BHK ${typeLabel}` : typeLabel,
        unitOrSource: p.referenceCode ? `Listing ${p.referenceCode}` : "Published Unit Listing",
        carpetAreaSqft: p.carpetAreaSqft ?? null,
        builtUpAreaSqft: p.builtUpAreaSqft ?? null,
        superBuiltUpAreaSqft: null,
        priceInr: p.price > 0 ? p.price : null,
        priceLabel:
          formatAskingPriceDisplay({ price: p.price, transactionType: p.transactionType }),
        availabilityLabel: "Published Listing",
        availabilityVariant: "success",
        facing: null,
        floorLabel: null,
        floorPlanUrl: null,
        propertyHref: `/property/${encodeURIComponent(p.slug)}`,
      };
    });

    return [...mappedUnits, ...mappedProperties];
  }, [units, linkedProperties]);

  const bhkTabs = React.useMemo(() => {
    const distinct = new Set<number>();
    for (const row of rows) {
      if (row.bhk && row.bhk > 0) distinct.add(row.bhk);
    }
    return Array.from(distinct).sort((a, b) => a - b);
  }, [rows]);

  const filteredRows = React.useMemo(() => {
    if (selectedBhk === "ALL") return rows;
    const target = Number(selectedBhk);
    return rows.filter((r) => r.bhk === target);
  }, [rows, selectedBhk]);

  if (rows.length === 0) {
    return (
      <section id="configurations" className="scroll-mt-32">
        <Card className="border-border bg-surface shadow-subtle">
          <CardHeader className="border-b border-border/70 pb-4">
            <CardTitle className="font-display text-lg font-bold tracking-tight text-foreground sm:text-xl">
              Unit Configurations &amp; Pricing
            </CardTitle>
          </CardHeader>
          <CardContent className="p-5 sm:p-6">
            <div className="flex flex-col justify-between gap-4 rounded-xl border border-border/80 bg-warm/50 p-5 sm:flex-row sm:items-center">
              <div className="space-y-1">
                <p className="text-sm font-semibold text-foreground">
                  Detailed unit schedule is available directly from the developer.
                </p>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  Request the latest carpet-area sheet and configuration price list for{" "}
                  {projectName}.
                </p>
              </div>
              {onSelectConfigurationForEnquiry ? (
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  onClick={() => onSelectConfigurationForEnquiry("Configuration & Price Sheet")}
                  className="shrink-0 rounded-[10px] font-semibold"
                >
                  Request Price Sheet
                </Button>
              ) : null}
            </div>
          </CardContent>
        </Card>
      </section>
    );
  }

  return (
    <section id="configurations" className="scroll-mt-32">
      <Card className="border-border bg-surface shadow-subtle">
        <CardHeader className="border-b border-border/70 pb-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <CardTitle className="font-display text-lg font-bold tracking-tight text-foreground sm:text-xl">
                Configurations, Areas &amp; Pricing
              </CardTitle>
              <p className="mt-1 text-xs text-muted-foreground">
                Verified unit inventory and published residences recorded for {projectName}.
              </p>
            </div>
            <Badge variant="secondary" className="text-xs font-semibold tabular-nums">
              {filteredRows.length} {filteredRows.length === 1 ? "Record" : "Records"}
            </Badge>
          </div>

          {bhkTabs.length > 1 ? (
            <div
              className="mt-3 flex flex-wrap items-center gap-1.5"
              role="tablist"
              aria-label="Filter configurations by BHK"
            >
              <button
                type="button"
                role="tab"
                aria-selected={selectedBhk === "ALL"}
                onClick={() => setSelectedBhk("ALL")}
                className={`rounded-[8px] border px-3 py-1.5 text-xs font-semibold transition-colors tabular-nums ${
                  selectedBhk === "ALL"
                    ? "border-primary bg-primary text-white"
                    : "border-border bg-surface text-foreground hover:border-slate-blue-400 hover:bg-warm/50"
                }`}
              >
                All ({rows.length})
              </button>
              {bhkTabs.map((b) => (
                <button
                  key={b}
                  type="button"
                  role="tab"
                  aria-selected={selectedBhk === String(b)}
                  onClick={() => setSelectedBhk(String(b))}
                  className={`rounded-[8px] border px-3 py-1.5 text-xs font-semibold transition-colors ${
                    selectedBhk === String(b)
                      ? "border-primary bg-primary text-white"
                      : "border-border bg-surface text-foreground hover:border-slate-blue-400 hover:bg-warm/50"
                  }`}
                >
                  {b} BHK
                </button>
              ))}
            </div>
          ) : null}
        </CardHeader>

        <CardContent className="p-5 sm:p-6">
          {/* Desktop Structured Table */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full min-w-[600px] text-left text-sm">
              <thead>
                <tr className="border-b border-border bg-warm/50 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  <th className="px-3 py-2.5">Configuration</th>
                  <th className="px-3 py-2.5">Area Breakdown</th>
                  <th className="px-3 py-2.5">Quoted Price</th>
                  <th className="px-3 py-2.5">Status</th>
                  <th className="px-3 py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/70">
                {filteredRows.map((row) => (
                  <tr key={row.id} className="transition-colors hover:bg-warm/30">
                    <td className="px-3 py-3.5 align-top">
                      <p className="font-semibold text-foreground">{row.label}</p>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {row.unitOrSource}
                        {row.floorLabel ? ` · ${row.floorLabel}` : ""}
                        {row.facing ? ` · ${row.facing} Facing` : ""}
                      </p>
                    </td>
                    <td className="px-3 py-3.5 align-top text-xs text-muted-foreground tabular-nums">
                      {row.carpetAreaSqft ? (
                        <p className="font-semibold text-foreground">
                          Carpet: {formatAreaSqft(row.carpetAreaSqft)}
                        </p>
                      ) : null}
                      {row.builtUpAreaSqft ? (
                        <p>Built-up: {formatAreaSqft(row.builtUpAreaSqft)}</p>
                      ) : null}
                      {!row.carpetAreaSqft && !row.builtUpAreaSqft && row.superBuiltUpAreaSqft ? (
                        <p className="font-semibold text-foreground">
                          Area: {formatAreaSqft(row.superBuiltUpAreaSqft)}
                        </p>
                      ) : null}
                      {!row.carpetAreaSqft &&
                      !row.builtUpAreaSqft &&
                      !row.superBuiltUpAreaSqft ? (
                        <span>Area on request</span>
                      ) : null}
                    </td>
                    <td className="px-3 py-3.5 align-top font-display text-base font-bold text-foreground tabular-nums">
                      {row.priceLabel}
                    </td>
                    <td className="px-3 py-3.5 align-top">
                      <Badge variant={row.availabilityVariant} className="text-xs">
                        {row.availabilityLabel}
                      </Badge>
                    </td>
                    <td className="px-3 py-3.5 text-right align-top">
                      <div className="inline-flex flex-wrap items-center justify-end gap-2">
                        {row.floorPlanUrl ? (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setPreviewZoomed(false);
                              setPreviewPlan({
                                title: `${row.label} — Floor Plan`,
                                subtitle: `${row.unitOrSource}${row.carpetAreaSqft ? ` · ${formatAreaSqft(row.carpetAreaSqft)}` : ""}`,
                                url: row.floorPlanUrl!,
                              });
                            }}
                            className="h-8 gap-1 rounded-[8px] border-border text-xs text-foreground"
                          >
                            <Expand className="h-3 w-3 text-slate-blue-700" aria-hidden="true" />
                            <span>Floor Plan</span>
                          </Button>
                        ) : null}
                        {row.propertyHref ? (
                          <Button
                            asChild
                            size="sm"
                            variant="outline"
                            className="h-8 gap-1 rounded-[8px] border-border text-xs text-foreground"
                          >
                            <Link
                              href={row.propertyHref}
                              onClick={() => startNavigationProgress()}
                            >
                              <span>View Unit</span>
                              <ArrowRight className="h-3 w-3" aria-hidden="true" />
                            </Link>
                          </Button>
                        ) : null}
                        {onSelectConfigurationForEnquiry ? (
                          <Button
                            type="button"
                            size="sm"
                            variant="primary"
                            onClick={() => {
                              onSelectConfigurationPrice?.(row.priceInr);
                              onSelectConfigurationForEnquiry(row.label);
                            }}
                            className="h-8 rounded-[8px] text-xs font-semibold"
                          >
                            Enquire
                          </Button>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile Stacked Configuration Cards */}
          <div className="space-y-3 md:hidden">
            {filteredRows.map((row) => (
              <div
                key={row.id}
                className="space-y-3 rounded-xl border border-border bg-warm/35 p-4"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-display text-base font-bold text-foreground">
                      {row.label}
                    </p>
                    <p className="text-xs text-muted-foreground">{row.unitOrSource}</p>
                  </div>
                  <Badge variant={row.availabilityVariant} className="text-xs">
                    {row.availabilityLabel}
                  </Badge>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs tabular-nums">
                  <div className="rounded-lg border border-border/70 bg-surface p-2.5">
                    <span className="block text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      Price
                    </span>
                    <span className="mt-0.5 block font-display text-sm font-bold text-foreground">
                      {row.priceLabel}
                    </span>
                  </div>
                  <div className="rounded-lg border border-border/70 bg-surface p-2.5">
                    <span className="block text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      Recorded Area
                    </span>
                    <span className="mt-0.5 block font-semibold text-foreground">
                      {row.carpetAreaSqft
                        ? formatAreaSqft(row.carpetAreaSqft)
                        : row.builtUpAreaSqft
                          ? formatAreaSqft(row.builtUpAreaSqft)
                          : "On request"}
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  {row.floorPlanUrl ? (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setPreviewZoomed(false);
                        setPreviewPlan({
                          title: `${row.label} — Floor Plan`,
                          subtitle: row.unitOrSource,
                          url: row.floorPlanUrl!,
                        });
                      }}
                      className="h-9 flex-1 gap-1 rounded-[8px] border-border bg-surface text-xs text-foreground"
                    >
                      <Expand className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
                      <span>Floor Plan</span>
                    </Button>
                  ) : null}
                  {row.propertyHref ? (
                    <Button
                      asChild
                      size="sm"
                      variant="outline"
                      className="h-9 flex-1 gap-1 rounded-[8px] border-border bg-surface text-xs text-foreground"
                    >
                      <Link
                        href={row.propertyHref}
                        onClick={() => startNavigationProgress()}
                      >
                        <span>View Unit</span>
                        <ArrowRight className="h-3 w-3" aria-hidden="true" />
                      </Link>
                    </Button>
                  ) : null}
                  {onSelectConfigurationForEnquiry ? (
                    <Button
                      type="button"
                      size="sm"
                      variant="primary"
                      onClick={() => {
                        onSelectConfigurationPrice?.(row.priceInr);
                        onSelectConfigurationForEnquiry(row.label);
                      }}
                      className="h-9 flex-1 rounded-[8px] text-xs font-semibold"
                    >
                      Enquire
                    </Button>
                  ) : null}
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Accessible Radix Unit Floor Plan Preview Dialog */}
      <Dialog.Root
        open={Boolean(previewPlan)}
        onOpenChange={(open) => {
          if (!open) {
            setPreviewPlan(null);
            setPreviewZoomed(false);
          }
        }}
      >
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-inverse/85 backdrop-blur-sm" />
          <Dialog.Content
            aria-label={previewPlan?.title ?? "Floor plan preview"}
            aria-describedby={undefined}
            className="fixed left-1/2 top-1/2 z-50 w-[calc(100%-2rem)] max-w-4xl -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-xl border border-border bg-surface shadow-modal focus:outline-none"
          >
            {previewPlan ? (
              <>
                <div className="flex items-center justify-between gap-3 border-b border-border px-5 py-3.5">
                  <div className="min-w-0">
                    <Dialog.Title className="truncate font-display text-base font-bold text-foreground">
                      {previewPlan.title}
                    </Dialog.Title>
                    <p className="truncate text-xs text-muted-foreground">
                      {previewPlan.subtitle}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setPreviewZoomed((z) => !z)}
                      aria-label={previewZoomed ? "Reset floor plan zoom" : "Zoom floor plan"}
                      className="inline-flex h-9 items-center gap-1.5 rounded-[8px] border border-border bg-surface px-3 text-xs font-semibold text-foreground hover:bg-warm/50"
                    >
                      {previewZoomed ? (
                        <>
                          <ZoomOut className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>100%</span>
                        </>
                      ) : (
                        <>
                          <ZoomIn className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Zoom</span>
                        </>
                      )}
                    </button>
                    <Dialog.Close asChild>
                      <button
                        type="button"
                        aria-label="Close floor plan preview"
                        className="inline-flex h-9 w-9 items-center justify-center rounded-[8px] border border-border bg-surface text-foreground hover:bg-section"
                      >
                        <X className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </Dialog.Close>
                  </div>
                </div>
                <div className="flex max-h-[75vh] items-center justify-center overflow-auto bg-warm/45 p-5">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={previewPlan.url}
                    alt={previewPlan.title}
                    onClick={() => setPreviewZoomed((z) => !z)}
                    className={`rounded-lg border border-border bg-surface object-contain transition-transform duration-300 ${
                      previewZoomed
                        ? "max-h-none scale-150 cursor-zoom-out"
                        : "max-h-[66vh] cursor-zoom-in"
                    }`}
                  />
                </div>
              </>
            ) : null}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </section>
  );
}

/**
 * Interactive Floor Plans Gallery Section with Radix Fullscreen Zoom & Prev/Next Viewer
 * Strictly renders ONLY real uploaded floor plan assets. Returns null if none exist.
 */
export function ProjectFloorPlansSection({
  projectName,
  floorPlans,
}: {
  projectName: string;
  floorPlans: readonly ProjectFloorPlanItemDto[];
}) {
  const [activeIndex, setActiveIndex] = React.useState<number | null>(null);
  const [zoomScale, setZoomScale] = React.useState<number>(1);

  const count = floorPlans.length;
  const activePlan =
    activeIndex !== null && activeIndex >= 0 && activeIndex < count
      ? floorPlans[activeIndex]!
      : null;

  const goPrev = React.useCallback(() => {
    if (count <= 1) return;
    setZoomScale(1);
    setActiveIndex((prev) =>
      prev === null ? 0 : prev === 0 ? count - 1 : prev - 1
    );
  }, [count]);

  const goNext = React.useCallback(() => {
    if (count <= 1) return;
    setZoomScale(1);
    setActiveIndex((prev) =>
      prev === null ? 0 : prev === count - 1 ? 0 : prev + 1
    );
  }, [count]);

  React.useEffect(() => {
    if (activeIndex === null) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        goPrev();
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        goNext();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [activeIndex, goPrev, goNext]);

  if (count === 0) return null;

  return (
    <section id="floor-plans" className="scroll-mt-32">
      <Card className="border-border bg-surface shadow-subtle">
        <CardHeader className="border-b border-border/70 pb-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle className="font-display text-lg font-bold tracking-tight text-foreground sm:text-xl">
                Floor Plans &amp; Master Layouts
              </CardTitle>
              <p className="mt-1 text-xs text-muted-foreground">
                Published architectural plans uploaded for {projectName}. Click any layout to inspect fullscreen.
              </p>
            </div>
            <Badge variant="outline" className="text-xs font-semibold tabular-nums">
              {count} {count === 1 ? "Plan" : "Plans"}
            </Badge>
          </div>
        </CardHeader>

        <CardContent className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-2 sm:p-6">
          {floorPlans.map((plan, idx) => (
            <button
              key={plan.id}
              type="button"
              onClick={() => {
                setZoomScale(1);
                setActiveIndex(idx);
              }}
              className="group flex flex-col overflow-hidden rounded-xl border border-border bg-surface text-left transition-all hover:border-border-strong hover:shadow-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <div className="relative aspect-[4/3] w-full overflow-hidden border-b border-border bg-warm/45">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={plan.imageUrl}
                  alt={plan.label}
                  className="h-full w-full object-contain p-3 transition-transform duration-300 group-hover:scale-[1.03]"
                />
                <span className="absolute right-2.5 top-2.5 inline-flex items-center gap-1 rounded-[8px] border border-border bg-surface/95 px-2.5 py-1 text-xs font-semibold text-foreground shadow-subtle">
                  <Maximize2 className="h-3 w-3 text-slate-blue-700" aria-hidden="true" />
                  <span>Inspect</span>
                </span>
              </div>
              <div className="space-y-1.5 p-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-display text-sm font-bold text-foreground">
                    {plan.label}
                  </p>
                  {plan.priceLabel ? (
                    <span className="font-display text-xs font-bold text-primary tabular-nums">
                      {plan.priceLabel}
                    </span>
                  ) : null}
                </div>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground tabular-nums">
                  {plan.bhkLabel ? (
                    <span className="inline-flex items-center gap-1 font-medium text-foreground">
                      <Home className="h-3 w-3 text-slate-blue-700" aria-hidden="true" />
                      {plan.bhkLabel}
                    </span>
                  ) : null}
                  {plan.areaLabel ? <span>{plan.areaLabel}</span> : null}
                </div>
                {plan.sourceNote ? (
                  <p className="text-xs text-muted-foreground">{plan.sourceNote}</p>
                ) : null}
              </div>
            </button>
          ))}
        </CardContent>
      </Card>

      {/* Accessible Radix Fullscreen Floor Plan Viewer with Zoom & Cycling */}
      <Dialog.Root
        open={Boolean(activePlan)}
        onOpenChange={(open) => {
          if (!open) {
            setActiveIndex(null);
            setZoomScale(1);
          }
        }}
      >
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-inverse/85 backdrop-blur-sm" />
          <Dialog.Content
            aria-label={activePlan?.label ?? "Floor plan viewer"}
            aria-labelledby={undefined}
            aria-describedby={undefined}
            className="fixed left-1/2 top-1/2 z-50 flex max-h-[90dvh] w-[calc(100%-2rem)] max-w-4xl -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-xl border border-border bg-surface shadow-modal focus:outline-none"
          >
            {activePlan && activeIndex !== null ? (
              <>
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-3.5">
                  <div className="min-w-0">
                    <Dialog.Title className="truncate font-display text-base font-bold text-foreground">
                      {activePlan.label}
                    </Dialog.Title>
                    <p className="text-xs text-muted-foreground tabular-nums">
                      Plan {activeIndex + 1} of {count}
                      {activePlan.areaLabel ? ` · ${activePlan.areaLabel}` : ""}
                      {activePlan.priceLabel ? ` · ${activePlan.priceLabel}` : ""}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setZoomScale((s) => Math.max(1, Number((s - 0.5).toFixed(1))))}
                      disabled={zoomScale <= 1}
                      aria-label="Zoom out floor plan"
                      className="inline-flex h-9 w-9 items-center justify-center rounded-[8px] border border-border bg-surface text-foreground transition hover:bg-warm/50 disabled:opacity-40"
                    >
                      <ZoomOut className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setZoomScale((s) => Math.min(2, Number((s + 0.5).toFixed(1))))}
                      disabled={zoomScale >= 2}
                      aria-label="Zoom in floor plan"
                      className="inline-flex h-9 w-9 items-center justify-center rounded-[8px] border border-border bg-surface text-foreground transition hover:bg-warm/50 disabled:opacity-40"
                    >
                      <ZoomIn className="h-4 w-4" aria-hidden="true" />
                    </button>
                    {zoomScale > 1 ? (
                      <button
                        type="button"
                        onClick={() => setZoomScale(1)}
                        aria-label="Reset floor plan zoom"
                        className="inline-flex h-9 items-center gap-1 rounded-[8px] border border-border bg-surface px-2.5 text-xs font-semibold text-foreground hover:bg-warm/50"
                      >
                        <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Reset</span>
                      </button>
                    ) : null}
                    <Dialog.Close asChild>
                      <button
                        type="button"
                        aria-label="Close floor plan viewer"
                        className="inline-flex h-9 w-9 items-center justify-center rounded-[8px] border border-border bg-surface text-foreground hover:bg-section"
                      >
                        <X className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </Dialog.Close>
                  </div>
                </div>

                <div className="relative flex flex-1 items-center justify-center overflow-auto bg-warm/45 p-5">
                  {count > 1 ? (
                    <button
                      type="button"
                      onClick={goPrev}
                      aria-label="Previous floor plan"
                      className="absolute left-3 top-1/2 z-10 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-border bg-surface/95 text-foreground shadow-card hover:bg-surface"
                    >
                      <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                    </button>
                  ) : null}

                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={activePlan.imageUrl}
                    alt={activePlan.label}
                    style={{ transform: `scale(${zoomScale})` }}
                    className="max-h-[68vh] rounded-lg border border-border bg-surface object-contain transition-transform duration-200"
                  />

                  {count > 1 ? (
                    <button
                      type="button"
                      onClick={goNext}
                      aria-label="Next floor plan"
                      className="absolute right-3 top-1/2 z-10 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-border bg-surface/95 text-foreground shadow-card hover:bg-surface"
                    >
                      <ChevronRight className="h-5 w-5" aria-hidden="true" />
                    </button>
                  ) : null}
                </div>
              </>
            ) : null}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </section>
  );
}

/**
 * Towers & Blocks Overview Section (Property25 Phase 21)
 * Displays structured Tower records when populated, or honest scale summary when only counts exist.
 */
export function ProjectTowersSection({
  projectName,
  towers,
  totalTowers,
  totalUnits,
  totalAreaAcres,
}: {
  projectName: string;
  towers: readonly ProjectTowerDto[];
  totalTowers?: number | null;
  totalUnits?: number | null;
  totalAreaAcres?: number | null;
}) {
  if (towers.length === 0 && !totalTowers && !totalUnits && !totalAreaAcres) {
    return null;
  }

  return (
    <section id="towers" className="scroll-mt-32">
      <Card className="border-border bg-surface shadow-subtle">
        <CardHeader className="border-b border-border/70 pb-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle className="font-display text-lg font-bold tracking-tight text-foreground sm:text-xl">
                Towers, Blocks &amp; Development Scale
              </CardTitle>
              <p className="mt-1 text-xs text-muted-foreground">
                Documented structural breakdown of {projectName}.
              </p>
            </div>
            {totalTowers ? (
              <Badge variant="outline" className="text-xs font-semibold tabular-nums">
                {totalTowers} {totalTowers === 1 ? "Tower" : "Towers"}
              </Badge>
            ) : null}
          </div>
        </CardHeader>

        <CardContent className="space-y-4 p-5 sm:p-6">
          {towers.length > 0 ? (
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              {towers.map((tower) => {
                const possLabel = formatDateShort(tower.possessionDate);
                return (
                  <div
                    key={tower.id}
                    className="space-y-2.5 rounded-xl border border-border bg-warm/40 p-4"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border bg-surface text-slate-blue-700">
                          <Building2 className="h-4 w-4" aria-hidden="true" />
                        </div>
                        <p className="font-display text-sm font-bold text-foreground">
                          {tower.name}
                        </p>
                      </div>
                      <Badge variant="outline" className="bg-surface text-xs font-semibold">
                        {POSSESSION_LABELS[tower.possessionStatus]}
                      </Badge>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground tabular-nums">
                      {tower.totalFloors ? (
                        <span className="inline-flex items-center gap-1 font-medium text-foreground">
                          <Layers className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
                          {tower.totalFloors} Floors
                        </span>
                      ) : null}
                      {tower.totalUnits ? (
                        <span>{tower.totalUnits.toLocaleString("en-IN")} Total Units</span>
                      ) : null}
                      {tower.availableUnitCount > 0 ? (
                        <span className="font-semibold text-primary">
                          {tower.availableUnitCount} Recorded Available
                        </span>
                      ) : null}
                      {possLabel ? (
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
                          Est. {possLabel}
                        </span>
                      ) : null}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 tabular-nums">
              {totalTowers ? (
                <div className="rounded-xl border border-border bg-warm/45 p-4">
                  <span className="block text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Planned Towers
                  </span>
                  <span className="mt-1 block font-display text-lg font-bold text-foreground">
                    {totalTowers} {totalTowers === 1 ? "Tower" : "Towers"}
                  </span>
                </div>
              ) : null}
              {totalUnits ? (
                <div className="rounded-xl border border-border bg-warm/45 p-4">
                  <span className="block text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Total Residences
                  </span>
                  <span className="mt-1 block font-display text-lg font-bold text-foreground">
                    {totalUnits.toLocaleString("en-IN")} Units
                  </span>
                </div>
              ) : null}
              {totalAreaAcres ? (
                <div className="rounded-xl border border-border bg-warm/45 p-4">
                  <span className="block text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Land Parcel
                  </span>
                  <span className="mt-1 block font-display text-lg font-bold text-foreground">
                    {totalAreaAcres} Acres
                  </span>
                </div>
              ) : null}
            </div>
          )}

          {towers.length === 0 ? (
            <p className="text-xs text-muted-foreground">
              Individual tower floor-plate schedules will display here once published by the developer.
            </p>
          ) : null}
        </CardContent>
      </Card>
    </section>
  );
}
