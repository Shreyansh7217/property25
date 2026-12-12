"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowRight,
  Building2,
  Calendar,
  Download,
  Expand,
  Layers,
  LockKeyhole,
  MessageSquare,
  Ruler,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { PropertyStatusBadge } from "@/components/property/property-status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { usePublicReadOnly } from "@/components/shared/public-read-only-context";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatAreaSqft, formatIndianPrice } from "@/lib/utils/format";
import type {
  ProjectFloorPlanItemDto,
  ProjectTowerDto,
  ProjectUnitDto,
} from "@/modules/discovery/service";
import type { PropertySummary } from "@/types";

interface NormalizedConfigRow {
  id: string;
  bhkKey: number | null;
  configurationLabel: string;
  areaBasis: string;
  areaLabel: string;
  priceLabel: string;
  availabilityLabel: string;
  availabilityTone: "success" | "warning" | "outline";
  towerOrRefLabel: string | null;
  floorPlanUrl: string | null;
  propertyHref: string | null;
  sourceKind: "UNIT" | "LISTING";
}

function formatMonthYear(iso: string | null | undefined): string | null {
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
 * Responsive Project Configurations & Pricing Section (UI-12 Phases 15 & 20)
 * - Cleanly distinguishes recorded developer Units and active linked Property listings.
 * - Never fabricates availability or pricing: displays "Price on Request" when price <= 0.
 * - Desktop structured table + Mobile compact stacked configuration cards.
 */
export function ProjectConfigurationsSection({
  projectName,
  units,
  linkedProperties,
  onSelectConfigurationForEnquiry,
}: {
  projectName: string;
  units: readonly ProjectUnitDto[];
  linkedProperties: readonly PropertySummary[];
  onSelectConfigurationForEnquiry?: (configLabel: string) => void;
}) {
  const publicReadOnly = usePublicReadOnly();
  const rows: NormalizedConfigRow[] = React.useMemo(() => {
    const unitRows: NormalizedConfigRow[] = units.map((u) => {
      const areaParts: string[] = [];
      if (u.carpetAreaSqft > 0) {
        areaParts.push(`${formatAreaSqft(u.carpetAreaSqft)} Carpet`);
      }
      if (u.superBuiltUpAreaSqft && u.superBuiltUpAreaSqft > 0) {
        areaParts.push(`${formatAreaSqft(u.superBuiltUpAreaSqft)} Super Built-up`);
      } else if (u.builtUpAreaSqft && u.builtUpAreaSqft > 0) {
        areaParts.push(`${formatAreaSqft(u.builtUpAreaSqft)} Built-up`);
      }

      const statusMap: Record<
        ProjectUnitDto["availabilityStatus"],
        { label: string; tone: "success" | "warning" | "outline" }
      > = {
        AVAILABLE: { label: "Available", tone: "success" },
        HOLD: { label: "On Hold", tone: "warning" },
        BOOKED: { label: "Booked", tone: "outline" },
        SOLD: { label: "Sold", tone: "outline" },
      };

      return {
        id: `unit-${u.id}`,
        bhkKey: u.bhkConfig,
        configurationLabel: u.bhkConfig
          ? `${u.bhkConfig} BHK Residence`
          : `Unit ${u.unitNumber}`,
        areaBasis: u.carpetAreaSqft > 0 ? "Carpet Area" : "Recorded Area",
        areaLabel: areaParts.length > 0 ? areaParts.join(" · ") : "Area on request",
        priceLabel:
          u.basePrice > 0
            ? formatIndianPrice(u.basePrice).compactFormatted
            : "Price on Request",
        availabilityLabel: statusMap[u.availabilityStatus].label,
        availabilityTone: statusMap[u.availabilityStatus].tone,
        towerOrRefLabel: u.towerName
          ? `Tower ${u.towerName} · Unit ${u.unitNumber}`
          : `Unit ${u.unitNumber}`,
        floorPlanUrl: u.floorPlanUrl,
        propertyHref: null,
        sourceKind: "UNIT",
      };
    });

    const propRows: NormalizedConfigRow[] = linkedProperties.map((prop) => {
      const configLabel = prop.bedrooms
        ? `${prop.bedrooms} BHK ${prop.propertyType.replaceAll("_", " ")}`
        : prop.propertyType.replaceAll("_", " ");
      const areaBasis = prop.carpetAreaSqft
        ? "Carpet Area"
        : prop.plotAreaSqft
          ? "Plot Area"
          : prop.builtUpAreaSqft
            ? "Built-up Area"
            : prop.superBuiltUpAreaSqft
              ? "Super Built-up"
              : "Recorded Area";
      const areaSqft =
        prop.carpetAreaSqft ??
        prop.plotAreaSqft ??
        prop.builtUpAreaSqft ??
        prop.superBuiltUpAreaSqft;

      return {
        id: `prop-${prop.id}`,
        bhkKey: prop.bedrooms ?? null,
        configurationLabel: configLabel,
        areaBasis,
        areaLabel: areaSqft ? `${formatAreaSqft(areaSqft)} (${areaBasis})` : "Area on request",
        priceLabel:
          prop.price > 0
            ? formatIndianPrice(prop.price).compactFormatted
            : "Price on Request",
        availabilityLabel: prop.status === "ACTIVE" ? "Active Listing" : prop.status,
        availabilityTone: prop.status === "ACTIVE" ? "success" : "outline",
        towerOrRefLabel: prop.referenceCode ? `Ref ${prop.referenceCode}` : null,
        floorPlanUrl: null,
        propertyHref: `/property/${encodeURIComponent(prop.slug)}`,
        sourceKind: "LISTING",
      };
    });

    return [...unitRows, ...propRows];
  }, [units, linkedProperties]);

  const bhkFilters = React.useMemo(() => {
    const unique = Array.from(
      new Set(
        rows
          .map((r) => r.bhkKey)
          .filter((b): b is number => typeof b === "number" && b > 0)
      )
    ).sort((a, b) => a - b);
    return unique;
  }, [rows]);

  const [selectedBhk, setSelectedBhk] = React.useState<number | "ALL">("ALL");
  const [previewPlanUrl, setPreviewPlanUrl] = React.useState<{
    url: string;
    label: string;
  } | null>(null);

  if (rows.length === 0) return null;

  const visibleRows =
    selectedBhk === "ALL"
      ? rows
      : rows.filter((r) => r.bhkKey === selectedBhk);

  return (
    <section id="configurations" className="scroll-mt-32">
      <Card className="border-border bg-surface shadow-subtle">
        <CardHeader className="border-b border-border/70 pb-4">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <CardTitle className="font-display text-lg font-bold tracking-tight text-foreground sm:text-xl">
                Configurations &amp; Transparent Pricing
              </CardTitle>
              <p className="mt-1 text-xs text-muted-foreground">
                Verified configurations and active published units in {projectName}.
                Prices reflect base quoted figures excluding statutory taxes unless noted.
              </p>
            </div>
            <Badge variant="secondary" className="w-fit text-xs font-semibold">
              {rows.length} {rows.length === 1 ? "Configuration" : "Configurations"}
            </Badge>
          </div>

          {bhkFilters.length > 1 ? (
            <div
              className="mt-3 flex flex-wrap items-center gap-2"
              role="tablist"
              aria-label="Filter configurations by BHK"
            >
              <button
                type="button"
                role="tab"
                aria-selected={selectedBhk === "ALL"}
                onClick={() => setSelectedBhk("ALL")}
                className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                  selectedBhk === "ALL"
                    ? "border-primary bg-primary text-white"
                    : "border-border bg-section text-primary hover:border-slate-300"
                }`}
              >
                All ({rows.length})
              </button>
              {bhkFilters.map((bhk) => (
                <button
                  key={bhk}
                  type="button"
                  role="tab"
                  aria-selected={selectedBhk === bhk}
                  onClick={() => setSelectedBhk(bhk)}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                    selectedBhk === bhk
                      ? "border-primary bg-primary text-white"
                      : "border-border bg-section text-primary hover:border-slate-300"
                  }`}
                >
                  {bhk} BHK
                </button>
              ))}
            </div>
          ) : null}
        </CardHeader>

        <CardContent className="p-0 sm:p-6">
          {/* Desktop / Tablet Table */}
          <div className="hidden overflow-x-auto sm:block">
            <table className="w-full min-w-[540px] text-left text-sm">
              <thead>
                <tr className="border-b border-border text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  <th className="pb-3 pr-4">Configuration</th>
                  <th className="pb-3 pr-4">Area Disclosure</th>
                  <th className="pb-3 pr-4">Quoted Price</th>
                  <th className="pb-3 pr-4">Status</th>
                  <th className="pb-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/70">
                {visibleRows.map((row) => (
                  <tr key={row.id} className="transition-colors hover:bg-section/50">
                    <td className="py-3.5 pr-4">
                      <p className="font-semibold text-primary">
                        {row.configurationLabel}
                      </p>
                      {row.towerOrRefLabel ? (
                        <p className="mt-0.5 text-[11px] text-muted-foreground">
                          {row.towerOrRefLabel}
                        </p>
                      ) : null}
                    </td>
                    <td className="py-3.5 pr-4 text-xs text-slate-700">
                      {row.areaLabel}
                    </td>
                    <td className="py-3.5 pr-4 font-display text-sm font-bold text-primary">
                      {row.priceLabel}
                    </td>
                    <td className="py-3.5 pr-4">
                      <Badge variant={row.availabilityTone} className="text-[11px]">
                        {row.availabilityLabel}
                      </Badge>
                    </td>
                    <td className="py-3.5 text-right">
                      <div className="inline-flex items-center justify-end gap-2">
                        {row.floorPlanUrl ? (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() =>
                              setPreviewPlanUrl({
                                url: row.floorPlanUrl!,
                                label: row.configurationLabel,
                              })
                            }
                            className="h-8 text-xs"
                          >
                            Floor Plan
                          </Button>
                        ) : null}
                        {row.propertyHref ? (
                          <Button
                            asChild
                            size="sm"
                            variant="outline"
                            className="h-8 gap-1 text-xs"
                          >
                            <Link href={row.propertyHref}>
                              <span>View Unit</span>
                              <ArrowRight className="h-3 w-3" aria-hidden="true" />
                            </Link>
                          </Button>
                        ) : null}
                        {publicReadOnly ? (
                          <Button type="button" size="sm" variant="outline" disabled className="h-8 gap-1 text-xs">
                            <LockKeyhole className="h-3 w-3" aria-hidden="true" />
                            <span>Locked</span>
                          </Button>
                        ) : onSelectConfigurationForEnquiry ? (
                          <Button
                            type="button"
                            size="sm"
                            variant="accent"
                            onClick={() =>
                              onSelectConfigurationForEnquiry(row.configurationLabel)
                            }
                            className="h-8 gap-1 text-xs"
                          >
                            <MessageSquare className="h-3 w-3" aria-hidden="true" />
                            <span>Enquire</span>
                          </Button>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile Compact Cards */}
          <div className="divide-y divide-border/80 sm:hidden">
            {visibleRows.map((row) => (
              <div key={row.id} className="space-y-3 p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-display text-sm font-bold text-primary">
                      {row.configurationLabel}
                    </p>
                    {row.towerOrRefLabel ? (
                      <p className="text-[11px] text-muted-foreground">
                        {row.towerOrRefLabel}
                      </p>
                    ) : null}
                  </div>
                  <Badge variant={row.availabilityTone} className="shrink-0 text-[10px]">
                    {row.availabilityLabel}
                  </Badge>
                </div>

                <div className="grid grid-cols-2 gap-2 rounded-xl border border-border/70 bg-section/60 p-3 text-xs">
                  <div>
                    <span className="block text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                      {row.areaBasis}
                    </span>
                    <span className="mt-0.5 block font-medium text-primary">
                      {row.areaLabel}
                    </span>
                  </div>
                  <div>
                    <span className="block text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                      Quoted Price
                    </span>
                    <span className="mt-0.5 block font-display text-sm font-bold text-primary">
                      {row.priceLabel}
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {row.propertyHref ? (
                    <Button
                      asChild
                      size="sm"
                      variant="outline"
                      className="min-h-[40px] flex-1 text-xs"
                    >
                      <Link href={row.propertyHref}>View Unit Details</Link>
                    </Button>
                  ) : null}
                  {publicReadOnly ? (
                    <Button type="button" size="sm" variant="outline" disabled className="min-h-[40px] flex-1 gap-1 text-xs">
                      <LockKeyhole className="h-3.5 w-3.5" aria-hidden="true" /> Locked
                    </Button>
                  ) : onSelectConfigurationForEnquiry ? (
                    <Button
                      type="button"
                      size="sm"
                      variant="accent"
                      onClick={() =>
                        onSelectConfigurationForEnquiry(row.configurationLabel)
                      }
                      className="min-h-[40px] flex-1 text-xs font-semibold"
                    >
                      Request Price Breakup
                    </Button>
                  ) : null}
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Quick Unit Floor Plan Modal */}
      {previewPlanUrl ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Floor plan for ${previewPlanUrl.label}`}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setPreviewPlanUrl(null);
          }}
        >
          <div className="w-full max-w-3xl overflow-hidden rounded-2xl border border-border bg-surface shadow-modal">
            <div className="flex items-center justify-between border-b border-border px-5 py-3.5">
              <p className="font-display text-sm font-bold text-primary">
                Floor Plan — {previewPlanUrl.label}
              </p>
              <button
                type="button"
                onClick={() => setPreviewPlanUrl(null)}
                aria-label="Close floor plan preview"
                className="rounded-lg border border-border p-1.5 text-primary hover:bg-section"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <div className="flex max-h-[75vh] items-center justify-center overflow-auto bg-section p-4">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={previewPlanUrl.url}
                alt={`Floor plan for ${previewPlanUrl.label}`}
                className="max-h-[65vh] max-w-full rounded-lg object-contain"
              />
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}

/**
 * Interactive Floor Plans Viewer (UI-12 Phase 17)
 * Renders strictly when genuine floor plan assets exist; cleanly returns null when none are recorded.
 */
export function ProjectFloorPlansSection({
  projectName,
  floorPlans,
}: {
  projectName: string;
  floorPlans: readonly ProjectFloorPlanItemDto[];
}) {
  const [selectedId, setSelectedId] = React.useState(floorPlans[0]?.id ?? "");
  const [zoomed, setZoomed] = React.useState(false);
  const [modalOpen, setModalOpen] = React.useState(false);

  if (floorPlans.length === 0) return null;

  const active =
    floorPlans.find((fp) => fp.id === selectedId) ?? floorPlans[0]!;

  return (
    <section id="floor-plans" className="scroll-mt-32">
      <Card className="border-border bg-surface shadow-subtle">
        <CardHeader className="border-b border-border/70 pb-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle className="font-display text-lg font-bold tracking-tight text-foreground sm:text-xl">
                Floor Plans &amp; Unit Layouts
              </CardTitle>
              <p className="mt-1 text-xs text-muted-foreground">
                Submitted floor plan layouts for {projectName}. Verify final
                carpet dimensions against sanctioned RERA drawings.
              </p>
            </div>
            <Badge variant="outline" className="text-xs font-medium">
              {floorPlans.length} {floorPlans.length === 1 ? "Plan" : "Plans"}
            </Badge>
          </div>

          {floorPlans.length > 1 ? (
            <div
              className="mt-3 flex flex-wrap gap-2"
              role="tablist"
              aria-label="Select floor plan"
            >
              {floorPlans.map((plan) => (
                <button
                  key={plan.id}
                  type="button"
                  role="tab"
                  aria-selected={active.id === plan.id}
                  onClick={() => {
                    setSelectedId(plan.id);
                    setZoomed(false);
                  }}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                    active.id === plan.id
                      ? "border-primary bg-primary text-white"
                      : "border-border bg-section text-primary hover:border-slate-300"
                  }`}
                >
                  {plan.bhkLabel}
                </button>
              ))}
            </div>
          ) : null}
        </CardHeader>

        <CardContent className="grid grid-cols-1 gap-6 p-5 sm:p-6 lg:grid-cols-12">
          <div className="relative overflow-hidden rounded-xl border border-border bg-section p-3 lg:col-span-8">
            <div className="flex aspect-[16/10] items-center justify-center overflow-auto">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={active.imageUrl}
                alt={`${active.label} floor plan`}
                className={`max-h-full max-w-full rounded-lg object-contain transition-transform duration-300 ${
                  zoomed ? "scale-150 cursor-zoom-out" : "cursor-zoom-in"
                }`}
                onClick={() => setZoomed((z) => !z)}
              />
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-3">
              <span className="text-[11px] text-muted-foreground">
                {active.sourceNote}
              </span>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => setZoomed((z) => !z)}
                  className="h-8 gap-1 text-xs"
                >
                  {zoomed ? (
                    <ZoomOut className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <ZoomIn className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  <span>{zoomed ? "Reset" : "Zoom"}</span>
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => setModalOpen(true)}
                  className="h-8 gap-1 text-xs"
                >
                  <Expand className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Fullscreen</span>
                </Button>
              </div>
            </div>
          </div>

          <div className="flex flex-col justify-between gap-4 rounded-xl border border-border/80 bg-section/60 p-4 lg:col-span-4">
            <div className="space-y-3">
              <Badge variant="secondary" className="text-xs font-semibold">
                {active.bhkLabel}
              </Badge>
              <h3 className="font-display text-base font-bold text-foreground">
                {active.label}
              </h3>
              {active.areaLabel ? (
                <div className="flex items-center gap-2 text-xs text-slate-700">
                  <Ruler className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                  <span>{active.areaLabel}</span>
                </div>
              ) : null}
              {active.priceLabel ? (
                <div>
                  <span className="block text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                    Quoted Base Price
                  </span>
                  <span className="font-display text-lg font-bold text-primary">
                    {active.priceLabel}
                  </span>
                </div>
              ) : null}
            </div>

            <div className="space-y-2 border-t border-border/70 pt-3">
              <Button asChild size="sm" variant="outline" className="w-full gap-1.5 text-xs">
                <a href={active.imageUrl} target="_blank" rel="noopener noreferrer">
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Open High-Res Plan</span>
                </a>
              </Button>
              {active.unitHref ? (
                <Button asChild size="sm" variant="accent" className="w-full gap-1.5 text-xs">
                  <Link href={active.unitHref}>
                    <span>Inspect Unit Listing</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </Button>
              ) : null}
            </div>
          </div>
        </CardContent>
      </Card>

      {modalOpen ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Fullscreen floor plan ${active.label}`}
          className="fixed inset-0 z-50 flex flex-col bg-slate-950/95 p-4 text-white backdrop-blur-sm"
        >
          <div className="flex items-center justify-between border-b border-white/10 pb-3">
            <p className="font-display text-sm font-bold">{active.label}</p>
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              aria-label="Close fullscreen floor plan"
              className="rounded-lg border border-white/20 p-1.5 text-white hover:bg-white/10"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
          <div className="flex flex-1 items-center justify-center overflow-auto py-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={active.imageUrl}
              alt={`${active.label} fullscreen floor plan`}
              className="max-h-[82vh] max-w-[94vw] rounded-lg object-contain"
            />
          </div>
        </div>
      ) : null}
    </section>
  );
}

/**
 * Towers & Blocks Presentation (UI-12 Phase 16)
 * - Displays real Tower records when populated.
 * - Falls back cleanly to a factual summary of recorded totalTowers/totalUnits without fabricating tower rows.
 */
export function ProjectTowersSection({
  projectName,
  towers,
  totalTowers,
  totalUnits,
}: {
  projectName: string;
  towers: readonly ProjectTowerDto[];
  totalTowers?: number | null;
  totalUnits?: number | null;
}) {
  if (towers.length === 0 && !totalTowers && !totalUnits) {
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
                Structural layout recorded for {projectName}.
              </p>
            </div>
            {totalTowers ? (
              <Badge variant="outline" className="text-xs font-semibold">
                {totalTowers} {totalTowers === 1 ? "Tower" : "Towers"}
              </Badge>
            ) : null}
          </div>
        </CardHeader>

        <CardContent className="p-5 sm:p-6">
          {towers.length > 0 ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {towers.map((tower) => {
                const possession = formatMonthYear(tower.possessionDate);
                return (
                  <div
                    key={tower.id}
                    className="flex flex-col justify-between gap-3 rounded-xl border border-border bg-section/60 p-4"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border bg-surface text-accent">
                          <Building2 className="h-4 w-4" aria-hidden="true" />
                        </div>
                        <div>
                          <h3 className="font-display text-sm font-bold text-foreground">
                            {tower.name}
                          </h3>
                          <p className="text-xs text-muted-foreground">
                            {tower.totalFloors}{" "}
                            {tower.totalFloors === 1 ? "Floor" : "Floors"}
                          </p>
                        </div>
                      </div>
                      <PropertyStatusBadge possessionStatus={tower.possessionStatus} />
                    </div>

                    <dl className="grid grid-cols-2 gap-2 border-t border-border/70 pt-3 text-xs">
                      {tower.totalUnits ? (
                        <div>
                          <dt className="text-muted-foreground">Total Units</dt>
                          <dd className="font-semibold text-primary">
                            {tower.totalUnits.toLocaleString("en-IN")}
                          </dd>
                        </div>
                      ) : null}
                      {tower.availableUnitCount > 0 ? (
                        <div>
                          <dt className="text-muted-foreground">Available Units</dt>
                          <dd className="font-semibold text-emerald-700">
                            {tower.availableUnitCount}
                          </dd>
                        </div>
                      ) : null}
                      {possession ? (
                        <div className="col-span-2 flex items-center gap-1.5 text-muted-foreground">
                          <Calendar className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                          <span>Estimated Possession: {possession}</span>
                        </div>
                      ) : null}
                    </dl>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="flex flex-col gap-4 rounded-xl border border-border/80 bg-section/60 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-wrap items-center gap-5">
                {totalTowers ? (
                  <div className="flex items-center gap-2.5">
                    <Building2 className="h-5 w-5 text-accent" aria-hidden="true" />
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                        Planned Towers / Blocks
                      </p>
                      <p className="font-display text-base font-bold text-primary">
                        {totalTowers} {totalTowers === 1 ? "Tower" : "Towers"}
                      </p>
                    </div>
                  </div>
                ) : null}
                {totalUnits ? (
                  <div className="flex items-center gap-2.5">
                    <Layers className="h-5 w-5 text-accent" aria-hidden="true" />
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                        Total Residences
                      </p>
                      <p className="font-display text-base font-bold text-primary">
                        {totalUnits.toLocaleString("en-IN")} Units
                      </p>
                    </div>
                  </div>
                ) : null}
              </div>
              <p className="max-w-sm text-xs leading-relaxed text-muted-foreground">
                Individual tower floor-plate schedules will display here once
                published by the developer.
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </section>
  );
}
