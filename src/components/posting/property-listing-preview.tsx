"use client";

import * as React from "react";
import Image from "next/image";
import {
  Bath,
  BedDouble,
  Camera,
  CheckCircle2,
  Circle,
  Compass,
  Eye,
  Home,
  ImageOff,
  Lock,
  MapPin,
  Maximize2,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { resolveListingKind } from "@/lib/property/card-specs";
import { cn } from "@/lib/utils/cn";
import { formatIndianPrice } from "@/lib/utils/format";
import type { PropertyMediaInputItem } from "@/validations/property-posting";
import type {
  PropertyCategoryValue,
  PropertyTypeValue,
  TransactionTypeValue,
} from "@/validations/search";

export interface PropertyListingPreviewData {
  purpose: "BUY" | "RENT" | "LEASE";
  transactionType: TransactionTypeValue;
  category: PropertyCategoryValue;
  propertyType: PropertyTypeValue;
  categoryName?: string;
  subtypeName?: string;
  cityName?: string;
  localityName?: string;
  societyName?: string;
  pincode?: string;
  title: string;
  price: number;
  priceFrequency: "ONE_TIME" | "MONTHLY" | "YEARLY";
  isPriceNegotiable: boolean;
  computedRateLabel?: string | null;
  possessionStatus: string;
  reraNo?: string;
  bedrooms?: string;
  bathrooms?: string;
  carpetAreaSqft?: string;
  builtUpAreaSqft?: string;
  superBuiltUpAreaSqft?: string;
  plotAreaSqft?: string;
  floorNumber?: string;
  totalFloors?: string;
  furnishingStatus?: string;
  facing?: string;
  amenitiesCount: number;
  media: PropertyMediaInputItem[];
  advertiserDisplayName: string;
  hasPrivateAddress: boolean;
  hasDescription: boolean;
}

export interface PropertyListingPreviewProps {
  data: PropertyListingPreviewData;
  onJumpToStep?: (stepIndex: number) => void;
  compact?: boolean;
  className?: string;
}

function formatEnumLabel(value: string): string {
  return value
    .toLowerCase()
    .split("_")
    .map((word) => (word ? word.charAt(0).toUpperCase() + word.slice(1) : ""))
    .join(" ");
}

function resolveCoverPhoto(media: PropertyMediaInputItem[]): PropertyMediaInputItem | null {
  const photos = media.filter(
    (m) => m.mediaType === "IMAGE" || m.mediaType === "SITE_PLAN"
  );
  if (photos.length === 0) return null;
  return photos.find((m) => m.isPrimary) ?? photos[0] ?? null;
}

function resolveAutoTitle(data: PropertyListingPreviewData, isResidential: boolean): string {
  if (data.title.trim()) return data.title.trim();
  const bhkPrefix =
    isResidential && data.bedrooms && Number(data.bedrooms) > 0
      ? `${data.bedrooms} BHK `
      : isResidential && data.bedrooms === "0"
        ? "1 RK / Studio "
        : "";
  const typeLabel = data.subtypeName || data.categoryName || "Property";
  const loc = [data.localityName, data.cityName].filter(Boolean).join(", ");
  return loc ? `${bhkPrefix}${typeLabel} in ${loc}` : `${bhkPrefix}${typeLabel} Draft`;
}

export function PropertyListingPreview({
  data,
  onJumpToStep,
  compact = false,
  className,
}: PropertyListingPreviewProps) {
  const { isPlot, isCommercial, isResidential } = resolveListingKind({
    transactionType: data.transactionType,
    category: data.category,
    propertyType: data.propertyType,
  });

  const cover = resolveCoverPhoto(data.media);
  const photoCount = data.media.filter(
    (m) => m.mediaType === "IMAGE" || m.mediaType === "SITE_PLAN"
  ).length;

  const displayTitle = resolveAutoTitle(data, isResidential);
  const publicLocation = [
    data.societyName?.trim(),
    data.localityName?.trim(),
    data.cityName?.trim(),
  ]
    .filter(Boolean)
    .join(", ");

  const formattedPrice =
    data.price > 0
      ? `${formatIndianPrice(data.price).compactFormatted.replace(/^₹/, "₹ ")}${
          data.priceFrequency === "MONTHLY"
            ? " / mo"
            : data.priceFrequency === "YEARLY"
              ? " / yr"
              : ""
        }`
      : "Price pending";

  const plotSqftNum = Number(data.plotAreaSqft);
  const plotAcres =
    isPlot && Number.isFinite(plotSqftNum) && plotSqftNum >= 4356
      ? (plotSqftNum / 43560).toFixed(2)
      : null;

  const primaryArea = isPlot
    ? data.plotAreaSqft
      ? `${Number(data.plotAreaSqft).toLocaleString("en-IN")} sq.ft. Plot${plotAcres ? ` (${plotAcres} ac)` : ""}`
      : null
    : data.carpetAreaSqft
      ? `${Number(data.carpetAreaSqft).toLocaleString("en-IN")} sq.ft. Carpet`
      : data.superBuiltUpAreaSqft
        ? `${Number(data.superBuiltUpAreaSqft).toLocaleString("en-IN")} sq.ft. SBA`
        : data.builtUpAreaSqft
          ? `${Number(data.builtUpAreaSqft).toLocaleString("en-IN")} sq.ft. Built-up`
          : null;

  const purposeLabel =
    data.purpose === "BUY" ? "For Sale" : data.purpose === "RENT" ? "For Rent" : "For Lease";

  return (
    <div
      data-testid="live-listing-preview-card"
      className={cn(
        "overflow-hidden rounded-2xl border border-border bg-surface shadow-card",
        className
      )}
    >
      {/* Preview Frame Banner */}
      <div className="flex items-center justify-between gap-2 border-b border-border bg-warm/80 px-4 py-2.5">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.12em] text-primary">
          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Listing Preview — Draft</span>
        </span>
        <span className="text-[10px] font-medium text-muted-foreground">
          Live Marketplace Card
        </span>
      </div>

      {/* Media Cover Frame */}
      <div className="relative aspect-[16/10] w-full bg-surface-muted">
        {cover ? (
          <Image
            src={cover.url}
            alt={cover.altText || displayTitle}
            fill
            unoptimized
            sizes="(max-width: 1024px) 100vw, 320px"
            className="object-cover"
          />
        ) : (
          <div className="flex h-full flex-col items-center justify-center gap-2 bg-warm/50 px-4 text-center">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-border bg-surface text-slate-blue-700">
              <ImageOff className="h-5 w-5" aria-hidden="true" />
            </div>
            <p className="text-xs font-semibold text-foreground">No cover photo yet</p>
            {onJumpToStep ? (
              <button
                type="button"
                onClick={() => onJumpToStep(6)}
                className="text-[11px] font-semibold text-primary underline-offset-4 hover:underline"
              >
                Upload photos in Step 7 →
              </button>
            ) : (
              <p className="text-[11px] text-muted-foreground">
                Upload photographs in the Media step
              </p>
            )}
          </div>
        )}

        <div className="absolute inset-x-2.5 top-2.5 flex flex-wrap items-center justify-between gap-1.5">
          <span className="rounded-md bg-primary px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.08em] text-white">
            {purposeLabel}
          </span>
          {photoCount > 0 ? (
            <span className="inline-flex items-center gap-1 rounded-md bg-foreground/80 px-2 py-0.5 text-[10px] font-semibold text-white">
              <Camera className="h-3 w-3" aria-hidden="true" />
              <span>{photoCount}</span>
            </span>
          ) : null}
        </div>
      </div>

      {/* Card Body */}
      <div className={cn("space-y-3", compact ? "p-3.5" : "p-4")}>
        {/* Price & Rate */}
        <div className="space-y-0.5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <p
              data-testid="live-preview-price"
              className="font-display text-xl font-extrabold tracking-tight text-foreground tabular-nums"
            >
              {formattedPrice}
            </p>
            {data.isPriceNegotiable && data.price > 0 ? (
              <span className="rounded bg-warm px-1.5 py-0.5 text-[10px] font-semibold text-slate-blue-700">
                Negotiable
              </span>
            ) : null}
          </div>
          {data.computedRateLabel ? (
            <p className="text-[11px] font-medium text-muted-foreground tabular-nums">
              {data.computedRateLabel}
            </p>
          ) : null}
        </div>

        {/* Title & Category */}
        <div className="space-y-1">
          <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-blue-700">
            {[data.categoryName, data.subtypeName].filter(Boolean).join(" · ") ||
              "Select Category & Subtype"}
          </p>
          <h3
            data-testid="live-preview-title"
            className="line-clamp-2 font-display text-sm font-bold leading-snug text-foreground"
          >
            {displayTitle}
          </h3>
          <p className="flex items-start gap-1.5 text-xs text-muted-foreground">
            <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
            <span className="line-clamp-1">
              {publicLocation
                ? `${publicLocation}${data.pincode ? ` · ${data.pincode}` : ""}`
                : "City & locality will appear here"}
            </span>
          </p>
        </div>

        {/* Category-Adapted Key Specs */}
        <div className="flex flex-wrap gap-1.5 border-t border-border/80 pt-2.5 text-[11px] font-medium text-ink-slate">
          {isResidential && data.bedrooms !== "" && data.bedrooms !== undefined ? (
            <span className="inline-flex items-center gap-1 rounded-md bg-warm/80 px-2 py-1">
              <BedDouble className="h-3 w-3 text-slate-blue-700" aria-hidden="true" />
              <span>{data.bedrooms === "0" ? "1 RK" : `${data.bedrooms} BHK`}</span>
            </span>
          ) : null}

          {(isResidential || isCommercial) && data.bathrooms ? (
            <span className="inline-flex items-center gap-1 rounded-md bg-warm/80 px-2 py-1">
              <Bath className="h-3 w-3 text-slate-blue-700" aria-hidden="true" />
              <span>
                {data.bathrooms} {isCommercial ? "Washrooms" : "Bath"}
              </span>
            </span>
          ) : null}

          {primaryArea ? (
            <span className="inline-flex items-center gap-1 rounded-md bg-warm/80 px-2 py-1">
              <Maximize2 className="h-3 w-3 text-slate-blue-700" aria-hidden="true" />
              <span>{primaryArea}</span>
            </span>
          ) : null}

          {!isPlot && data.furnishingStatus ? (
            <span className="inline-flex items-center gap-1 rounded-md bg-warm/80 px-2 py-1">
              <Home className="h-3 w-3 text-slate-blue-700" aria-hidden="true" />
              <span>{formatEnumLabel(data.furnishingStatus)}</span>
            </span>
          ) : null}

          {data.facing ? (
            <span className="inline-flex items-center gap-1 rounded-md bg-warm/80 px-2 py-1">
              <Compass className="h-3 w-3 text-slate-blue-700" aria-hidden="true" />
              <span>{formatEnumLabel(data.facing)}</span>
            </span>
          ) : null}

          {data.possessionStatus ? (
            <span className="rounded-md bg-surface-muted px-2 py-1 text-muted-foreground">
              {formatEnumLabel(data.possessionStatus)}
            </span>
          ) : null}
        </div>

        {/* Footer Metadata */}
        <div className="flex items-center justify-between gap-2 border-t border-border/80 pt-2.5 text-[11px] text-muted-foreground">
          <span className="truncate font-medium text-foreground">
            By {data.advertiserDisplayName || "Verified Seller"}
          </span>
          <span className="shrink-0">
            {data.amenitiesCount} {data.amenitiesCount === 1 ? "amenity" : "amenities"}
          </span>
        </div>

        {data.reraNo?.trim() ? (
          <div className="flex items-center gap-1.5 rounded-lg border border-border bg-surface-muted/40 px-2.5 py-1.5 text-[11px] text-ink-slate">
            <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
            <span className="truncate font-mono">RERA: {data.reraNo.trim()}</span>
          </div>
        ) : null}

        <p className="flex items-center gap-1.5 text-[10px] leading-relaxed text-muted-foreground">
          <Lock className="h-3 w-3 shrink-0 text-slate-blue-700" aria-hidden="true" />
          <span>Enquiry actions stay disabled until approved &amp; published.</span>
        </p>
      </div>
    </div>
  );
}

export interface ListingCompletenessIndicatorProps {
  data: PropertyListingPreviewData;
  requireCoverImage: boolean;
  onJumpToStep: (stepIndex: number) => void;
}

export function ListingCompletenessIndicator({
  data,
  requireCoverImage,
  onJumpToStep,
}: ListingCompletenessIndicatorProps) {
  const photoCount = data.media.filter(
    (m) => m.mediaType === "IMAGE" || m.mediaType === "SITE_PLAN"
  ).length;

  const checks = [
    {
      label: "Category & subtype",
      done: Boolean(data.categoryName && data.subtypeName),
      stepIndex: 1,
    },
    {
      label: "Location & private address",
      done: Boolean(data.cityName && data.localityName && data.hasPrivateAddress),
      stepIndex: 2,
    },
    {
      label: "Asking price / rent",
      done: data.price > 0,
      stepIndex: 4,
    },
    {
      label: requireCoverImage ? "Cover photo uploaded" : "Property photos (optional)",
      done: photoCount > 0,
      stepIndex: 6,
    },
    {
      label: "Headline & description",
      done: data.title.trim().length >= 10 && data.hasDescription,
      stepIndex: 7,
    },
  ];

  const completedCount = checks.filter((c) => c.done).length;
  const pct = Math.round((completedCount / checks.length) * 100);

  return (
    <div
      data-testid="listing-completeness-checklist"
      className="rounded-2xl border border-border bg-surface p-4 shadow-subtle"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-foreground">
          <Sparkles className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
          <span>Submission Readiness</span>
        </span>
        <span className="font-mono text-xs font-semibold text-primary tabular-nums">
          {completedCount}/{checks.length}
        </span>
      </div>

      <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-surface-muted">
        <div
          className="h-full rounded-full bg-primary transition-all duration-300"
          style={{ width: `${pct}%` }}
        />
      </div>

      <ul className="mt-3 space-y-1.5">
        {checks.map((item) => (
          <li key={item.label}>
            <button
              type="button"
              onClick={() => onJumpToStep(item.stepIndex)}
              className="flex w-full items-center justify-between gap-2 rounded-md px-1.5 py-1 text-left text-xs transition-colors hover:bg-warm/60"
            >
              <span className="flex items-center gap-2 min-w-0">
                {item.done ? (
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-700" aria-hidden="true" />
                ) : (
                  <Circle className="h-3.5 w-3.5 shrink-0 text-border-strong" aria-hidden="true" />
                )}
                <span
                  className={cn(
                    "truncate",
                    item.done ? "text-foreground" : "text-muted-foreground"
                  )}
                >
                  {item.label}
                </span>
              </span>
              {!item.done ? (
                <span className="shrink-0 text-[10px] font-semibold text-primary">
                  Add
                </span>
              ) : null}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

/**
 * Mobile / Tablet Dialog Trigger for inspecting the live PropertyListingPreview
 */
export function MobileListingPreviewDialog({
  data,
  onJumpToStep,
}: {
  data: PropertyListingPreviewData;
  onJumpToStep?: (stepIndex: number) => void;
}) {
  const [open, setOpen] = React.useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="gap-1.5 xl:hidden"
        >
          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Preview</span>
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-md p-4 sm:p-5">
        <DialogHeader className="pb-1">
          <DialogTitle className="font-display text-base font-bold text-foreground">
            Live Property Listing Preview
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            Updates live as you edit specifications, pricing, and photos.
          </DialogDescription>
        </DialogHeader>
        <PropertyListingPreview
          data={data}
          compact
          onJumpToStep={(idx) => {
            setOpen(false);
            onJumpToStep?.(idx);
          }}
        />
      </DialogContent>
    </Dialog>
  );
}
