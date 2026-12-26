"use client";

import * as React from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowUpRight,
  Building2,
  Check,
  GitCompareArrows,
  Scale,
  Trash2,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  resolveCardClassificationLabel,
  resolveCardSpecifications,
} from "@/lib/property/card-specs";
import { formatAreaSqft, formatIndianPrice, formatPricePerSqft } from "@/lib/utils/format";
import type { PropertySummary } from "@/types";
import { cn } from "@/lib/utils/cn";
import { resolveRateBasisLabel } from "@/lib/property/rate-basis";

export const MAX_COMPARE_PROPERTIES = 4;

export interface ComparePropertyActionProps {
  property: PropertySummary;
  isCompared: boolean;
  disabled?: boolean;
  onToggle: (property: PropertySummary) => void;
  className?: string;
}

/**
 * Compact, accessible Compare toggle button for Property Cards.
 * Works anonymously in the browser session without requiring or unlocking Buyer Dashboard.
 */
export function ComparePropertyAction({
  property,
  isCompared,
  disabled = false,
  onToggle,
  className,
}: ComparePropertyActionProps) {
  return (
    <button
      type="button"
      disabled={disabled && !isCompared}
      aria-pressed={isCompared}
      aria-label={
        isCompared
          ? `Remove ${property.title} from comparison`
          : `Add ${property.title} to comparison`
      }
      title={
        disabled && !isCompared
          ? `Up to ${MAX_COMPARE_PROPERTIES} properties can be compared at once`
          : isCompared
            ? "Added to comparison"
            : "Compare property"
      }
      onClick={(event) => {
        event.preventDefault();
        event.stopPropagation();
        onToggle(property);
      }}
      className={cn(
        "inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50",
        isCompared
          ? "border-primary bg-primary text-primary-foreground shadow-subtle"
          : "border-border bg-surface text-foreground hover:border-slate-blue-400 hover:bg-secondary-subtle hover:text-foreground",
        className
      )}
    >
      {isCompared ? (
        <Check className="h-3 w-3 shrink-0" aria-hidden="true" />
      ) : (
        <GitCompareArrows className="h-3 w-3 shrink-0" aria-hidden="true" />
      )}
      <span className="hidden sm:inline">{isCompared ? "Comparing" : "Compare"}</span>
    </button>
  );
}

function formatPrimaryAreaWithBasis(property: PropertySummary): string {
  if (property.plotAreaSqft && property.plotAreaSqft > 0) {
    return `${formatAreaSqft(property.plotAreaSqft)} (Plot)`;
  }
  if (property.carpetAreaSqft && property.carpetAreaSqft > 0) {
    return `${formatAreaSqft(property.carpetAreaSqft)} (Carpet)`;
  }
  if (property.builtUpAreaSqft && property.builtUpAreaSqft > 0) {
    return `${formatAreaSqft(property.builtUpAreaSqft)} (Built-up)`;
  }
  if (property.superBuiltUpAreaSqft && property.superBuiltUpAreaSqft > 0) {
    return `${formatAreaSqft(property.superBuiltUpAreaSqft)} (Super Built-up)`;
  }
  return "—";
}

function formatEnumDisplay(val: string | null | undefined): string {
  if (!val) return "—";
  return val
    .toLowerCase()
    .split("_")
    .filter(Boolean)
    .map((p) => p.charAt(0).toUpperCase() + p.slice(1))
    .join(" ");
}

export interface CompareTrayProps {
  items: readonly PropertySummary[];
  onRemove: (propertyId: string) => void;
  onClear: () => void;
}

/**
 * Sticky bottom Comparison Tray + Side-by-Side Comparison Modal.
 * Compares strictly genuine published PropertySummary fields without unlocking Buyer Dashboard.
 */
export function CompareTray({ items, onRemove, onClear }: CompareTrayProps) {
  const [open, setOpen] = React.useState(false);

  if (items.length === 0) return null;

  return (
    <>
      <aside
        aria-label="Property comparison tray"
        className="fixed inset-x-3 bottom-3 z-40 mx-auto max-w-[1160px] rounded-2xl border p25-inverse border-inverse bg-inverse px-4 py-3 text-inverse-foreground shadow-modal sm:inset-x-6 sm:bottom-4"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <div className="flex items-center gap-2 pr-1">
              <Scale className="h-4 w-4 shrink-0 text-inverse-foreground" aria-hidden="true" />
              <span className="font-display text-xs font-bold sm:text-sm">
                Compare ({items.length}/{MAX_COMPARE_PROPERTIES})
              </span>
            </div>

            <div className="no-scrollbar flex min-w-0 items-center gap-1.5 overflow-x-auto">
              {items.map((prop) => (
                <span
                  key={prop.id}
                  className="inline-flex max-w-[190px] items-center gap-1.5 rounded-full border border-white/15 bg-white/10 py-1 pl-2.5 pr-1.5 text-xs font-medium text-white"
                >
                  <span className="truncate">{prop.title}</span>
                  <button
                    type="button"
                    onClick={() => onRemove(prop.id)}
                    aria-label={`Remove ${prop.title} from compare tray`}
                    className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-slate-300 hover:bg-white/20 hover:text-white"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
            </div>
          </div>

          <div className="flex shrink-0 items-center justify-end gap-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={onClear}
              className="h-8 gap-1 px-2.5 text-xs text-slate-200 hover:bg-white/10 hover:text-white"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Clear</span>
            </Button>
            {items.length >= 2 ? (
              <Button
                asChild
                variant="outline"
                size="sm"
                className="h-8 gap-1 border-white/25 bg-white/10 px-3 text-xs font-semibold text-white hover:bg-white/20 hover:text-white"
              >
                <Link
                  href={`/compare?ids=${items
                    .map((p) => encodeURIComponent(p.slug || p.id))
                    .join(",")}`}
                >
                  <span>Full Compare</span>
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </Button>
            ) : null}
            <Button
              type="button"
              variant="accent"
              size="sm"
              disabled={items.length < 2}
              onClick={() => setOpen(true)}
              className="h-8 gap-1.5 px-3.5 text-xs font-semibold"
            >
              <GitCompareArrows className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                {items.length < 2
                  ? "Select 1 more to compare"
                  : `Compare ${items.length} Properties`}
              </span>
            </Button>
          </div>
        </div>
      </aside>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[88dvh] max-w-5xl overflow-y-auto">
          <DialogHeader>
            <div className="flex flex-wrap items-center justify-between gap-2 pr-6">
              <DialogTitle className="flex items-center gap-2 font-display text-lg font-bold text-foreground">
                <Scale className="h-5 w-5 text-primary" aria-hidden="true" />
                <span>Side-by-Side Property Comparison</span>
                <Badge variant="secondary" className="text-xs">
                  {items.length} Selected
                </Badge>
              </DialogTitle>
              {items.length >= 2 ? (
                <Button asChild size="sm" variant="primary" className="h-9 gap-1 text-xs font-semibold">
                  <Link
                    href={`/compare?ids=${items
                      .map((p) => encodeURIComponent(p.slug || p.id))
                      .join(",")}`}
                    onClick={() => setOpen(false)}
                  >
                    <span>Open Full Comparison Workspace</span>
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </Button>
              ) : null}
            </div>
            <DialogDescription className="text-xs">
              Comparing genuine published listing records side by side. Open the full comparison workspace for area unit conversion, amenities matrix, differences mode, and shareable links.
            </DialogDescription>
          </DialogHeader>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-border">
                  <th className="w-36 py-3 pr-3 align-top text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    Specification
                  </th>
                  {items.map((prop) => {
                    const cover = prop.media[0];
                    return (
                      <th
                        key={prop.id}
                        className="min-w-[180px] px-3 py-3 align-top"
                      >
                        <div className="space-y-2">
                          <div className="relative aspect-[16/10] w-full overflow-hidden rounded-lg bg-section">
                            {cover ? (
                              <Image
                                src={cover.url}
                                alt={cover.altText || prop.title}
                                fill
                                sizes="220px"
                                className="object-cover"
                              />
                            ) : (
                              <div className="flex h-full w-full items-center justify-center text-muted-foreground">
                                <Building2 className="h-6 w-6 opacity-40" />
                              </div>
                            )}
                            <button
                              type="button"
                              onClick={() => onRemove(prop.id)}
                              aria-label={`Remove ${prop.title}`}
                              className="absolute right-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-surface/95 text-foreground shadow-subtle hover:bg-surface hover:text-destructive"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </div>
                          <Link
                            href={`/property/${prop.slug}`}
                            onClick={() => setOpen(false)}
                            className="line-clamp-2 font-display text-sm font-bold text-foreground hover:text-primary hover:underline"
                          >
                            {prop.title}
                          </Link>
                        </div>
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody className="divide-y divide-border/70">
                <tr className="bg-warm/65">
                  <td className="py-2.5 pl-2 pr-3 font-semibold text-slate-blue-700">
                    Price
                  </td>
                  {items.map((prop) => {
                    const isRent =
                      prop.transactionType === "RENT" ||
                      prop.transactionType === "PG";
                    return (
                      <td key={prop.id} className="px-3 py-2.5 font-display text-sm font-extrabold text-primary tabular-nums">
                        {formatIndianPrice(prop.price).compactFormatted}
                        {isRent && prop.price > 0 ? " / mo" : ""}
                      </td>
                    );
                  })}
                </tr>
                <tr>
                  <td className="py-2.5 pl-2 pr-3 font-semibold text-slate-blue-700">
                    Price / sq.ft.
                  </td>
                  {items.map((prop) => (
                    <td key={prop.id} className="px-3 py-2.5 font-medium text-foreground tabular-nums">
                      {formatPricePerSqft(prop.pricePerSqft) ?? "—"}
                      {resolveRateBasisLabel(prop) ? (
                        <span className="block text-xs font-normal text-muted-foreground">
                          {resolveRateBasisLabel(prop)}
                        </span>
                      ) : null}
                    </td>
                  ))}
                </tr>
                <tr className="bg-surface-muted/45">
                  <td className="py-2.5 pl-2 pr-3 font-semibold text-slate-blue-700">
                    Property Type
                  </td>
                  {items.map((prop) => {
                    const { purposeLabel, typeLabel } =
                      resolveCardClassificationLabel(prop);
                    return (
                      <td key={prop.id} className="px-3 py-2.5 font-medium text-foreground">
                        {purposeLabel} · {typeLabel}
                      </td>
                    );
                  })}
                </tr>
                <tr>
                  <td className="py-2.5 pl-2 pr-3 font-semibold text-slate-blue-700">
                    Location
                  </td>
                  {items.map((prop) => (
                    <td key={prop.id} className="px-3 py-2.5 text-foreground">
                      {prop.location.locality}, {prop.location.city}
                    </td>
                  ))}
                </tr>
                <tr className="bg-surface-muted/45">
                  <td className="py-2.5 pl-2 pr-3 font-semibold text-slate-blue-700">
                    Area &amp; Basis
                  </td>
                  {items.map((prop) => (
                    <td key={prop.id} className="px-3 py-2.5 font-medium text-foreground tabular-nums">
                      {formatPrimaryAreaWithBasis(prop)}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-2.5 pl-2 pr-3 font-semibold text-slate-blue-700">
                    Configuration
                  </td>
                  {items.map((prop) => (
                    <td key={prop.id} className="px-3 py-2.5 text-foreground">
                      {prop.bedrooms != null
                        ? `${prop.bedrooms} BHK${prop.bathrooms ? ` · ${prop.bathrooms} Bath` : ""}`
                        : resolveCardSpecifications(prop)[0]?.value ?? "—"}
                    </td>
                  ))}
                </tr>
                <tr className="bg-surface-muted/45">
                  <td className="py-2.5 pl-2 pr-3 font-semibold text-slate-blue-700">
                    Furnishing
                  </td>
                  {items.map((prop) => (
                    <td key={prop.id} className="px-3 py-2.5 text-foreground">
                      {formatEnumDisplay(prop.furnishingStatus)}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-2.5 pl-2 pr-3 font-semibold text-slate-blue-700">
                    Possession / Status
                  </td>
                  {items.map((prop) => (
                    <td key={prop.id} className="px-3 py-2.5 text-foreground">
                      {formatEnumDisplay(prop.possessionStatus)}
                    </td>
                  ))}
                </tr>
                <tr className="bg-surface-muted/45">
                  <td className="py-2.5 pl-2 pr-3 font-semibold text-slate-blue-700">
                    Parking
                  </td>
                  {items.map((prop) => {
                    const total =
                      (prop.coveredParkingCount ?? 0) +
                      (prop.openParkingCount ?? 0);
                    return (
                      <td key={prop.id} className="px-3 py-2.5 text-foreground">
                        {total > 0 ? `${total} Parking` : "—"}
                      </td>
                    );
                  })}
                </tr>
                <tr>
                  <td className="py-2.5 pl-2 pr-3 font-semibold text-slate-blue-700">
                    Amenities
                  </td>
                  {items.map((prop) => (
                    <td key={prop.id} className="px-3 py-2.5 text-muted-foreground">
                      {prop.amenities && prop.amenities.length > 0
                        ? prop.amenities
                            .slice(0, 5)
                            .map((a) => a.name)
                            .join(", ")
                        : "—"}
                    </td>
                  ))}
                </tr>
                <tr className="bg-surface-muted/45">
                  <td className="py-2.5 pl-2 pr-3 font-semibold text-slate-blue-700">
                    Advertiser
                  </td>
                  {items.map((prop) => (
                    <td key={prop.id} className="px-3 py-2.5 text-foreground">
                      {prop.listerName} ({formatEnumDisplay(prop.listerType)})
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-3 pr-3" />
                  {items.map((prop) => (
                    <td key={prop.id} className="px-3 py-3">
                      <Button asChild size="sm" variant="primary" className="h-9 w-full gap-1 text-xs font-semibold">
                        <Link
                          href={`/property/${prop.slug}`}
                          onClick={() => setOpen(false)}
                        >
                          <span>View Property</span>
                          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </Link>
                      </Button>
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
