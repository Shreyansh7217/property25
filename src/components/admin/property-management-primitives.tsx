"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import {
  AlertTriangle,
  Building2,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  FileWarning,
  Flag,
  FolderTree,
  ImageIcon,
  Layers,
  Lock,
  MapPin,
  Maximize2,
  ShieldCheck,
  Star,
  X,
  XCircle,
  Play,
} from "lucide-react";
import { AdminFamilyStatusBadge } from "@/components/admin/admin-enterprise-primitives";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { showActiveTab } from "@/components/admin/show-active-tab";
import { cn } from "@/lib/utils/cn";
import { formatAreaSqft, formatIndianPrice } from "@/lib/utils/format";
import { formatCodeWords } from "@/lib/property/listing-words";
import { needsOriginalPhoto } from "@/lib/media/media-utils";

export type PropertySubnavSection =
  | "all"
  | "pending"
  | "featured"
  | "projects"
  | "locations"
  | "catalog";

const PROPERTY_SUBNAV_ITEMS: Array<{
  id: PropertySubnavSection;
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: "all", label: "All Properties", href: "/admin/properties", icon: Building2 },
  { id: "pending", label: "Pending Approvals", href: "/admin/properties/pending", icon: Clock },
  { id: "featured", label: "Featured", href: "/admin/properties?featured=true", icon: Star },
  { id: "projects", label: "Projects", href: "/admin/projects", icon: Layers },
  { id: "locations", label: "Locations", href: "/admin/locations", icon: MapPin },
  { id: "catalog", label: "Categories & Fields", href: "/admin/properties/categories", icon: FolderTree },
];

export function AdminPropertySubnav({
  active,
  pendingBadgeCount,
}: {
  active?: PropertySubnavSection;
  pendingBadgeCount?: number;
}) {
  return (
    <nav
      ref={showActiveTab}
      aria-label="Property and location operations navigation"
      className="flex items-center justify-between gap-2 overflow-x-auto sm:flex-wrap sm:overflow-visible rounded-xl border border-p25-neutral-200 bg-surface px-2.5 py-2 shadow-subtle"
    >
      <div className="flex items-center gap-1 sm:flex-wrap">
        {PROPERTY_SUBNAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isCurrent = item.id === active;
          return (
            <Link
              key={item.id}
              href={item.href}
              aria-current={isCurrent ? "page" : undefined}
              className={cn(
                "inline-flex shrink-0 h-8 items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                isCurrent
                  ? "bg-burgundy-700 text-white shadow-subtle"
                  : "text-slate-blue-700 hover:bg-ivory-100 hover:text-p25-neutral-900"
              )}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{item.label}</span>
              {item.id === "pending" && typeof pendingBadgeCount === "number" && pendingBadgeCount > 0 ? (
                <span
                  className={cn(
                    "ml-0.5 rounded-full px-1.5 py-0.25 text-[10px] font-bold tabular-nums",
                    isCurrent
                      ? "bg-white/20 text-white"
                      : "bg-amber-100 text-amber-900"
                  )}
                >
                  {pendingBadgeCount}
                </span>
              ) : null}
            </Link>
          );
        })}
      </div>

      <Link
        href="/admin/support/tickets?category=REPORT_LISTING"
        className="inline-flex shrink-0 h-8 items-center gap-1.5 whitespace-nowrap rounded-lg border border-p25-neutral-200 bg-ivory-50 px-2.5 text-[11.5px] font-semibold text-slate-blue-700 transition-colors hover:border-burgundy-300 hover:text-burgundy-700"
        title="Listings reported by users"
      >
        <Flag className="h-3.5 w-3.5 text-burgundy-700" aria-hidden="true" />
        <span>Listing Report Tickets</span>
      </Link>
    </nav>
  );
}

/**
 * Formats Indian real estate pricing honestly.
 * Never renders ₹0 for missing or unconfigured prices.
 */
export function formatSafeIndianPrice(price: number | null | undefined): string {
  if (typeof price !== "number" || !Number.isFinite(price) || price <= 0) {
    return "Price not set";
  }
  return formatIndianPrice(price).compactFormatted;
}

/**
 * Formats a concise human submission/review age from a real ISO timestamp.
 * Never invents SLA deadlines or turnaround guarantees.
 */
export function formatRelativeAge(iso: string | null | undefined): string {
  if (!iso) return "—";
  const parsed = new Date(iso).getTime();
  if (!Number.isFinite(parsed)) return "—";
  const diffMs = Math.max(0, Date.now() - parsed);
  const diffMins = Math.floor(diffMs / 60_000);
  if (diffMins < 60) return `${Math.max(1, diffMins)}m ago`;
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 30) return `${diffDays}d ago`;
  const diffMonths = Math.floor(diffDays / 30);
  return `${diffMonths}mo ago`;
}

export function formatAdminShortDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  try {
    return new Intl.DateTimeFormat("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    }).format(new Date(iso));
  } catch {
    return String(iso).slice(0, 10);
  }
}

export function PropertyThumbnail({
  src,
  alt,
  mediaCount,
  size = "sm",
  className,
}: {
  src?: string | null;
  alt: string;
  mediaCount?: number;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const [failed, setFailed] = React.useState(false);

  React.useEffect(() => {
    setFailed(false);
  }, [src]);

  const dims =
    size === "lg"
      ? "h-20 w-32 rounded-xl"
      : size === "md"
        ? "h-14 w-24 rounded-lg"
        : "h-11 w-16 rounded-lg";

  const hasValidImage = Boolean(src && src.trim() && !failed);

  return (
    <div
      className={cn(
        "relative shrink-0 overflow-hidden border border-p25-neutral-200 bg-ivory-100",
        dims,
        className
      )}
    >
      {hasValidImage ? (
        <Image
          src={src!}
          alt={alt}
          width={128}
          height={80}
          unoptimized={needsOriginalPhoto(src)}
          loading="lazy"
          onError={() => setFailed(true)}
          className="h-full w-full object-cover"
        />
      ) : (
        <div
          className="flex h-full w-full flex-col items-center justify-center gap-0.5 text-slate-blue-600"
          aria-label="No listing photograph uploaded"
        >
          <Building2 className="h-4 w-4 opacity-70" aria-hidden="true" />
        </div>
      )}
      {typeof mediaCount === "number" && mediaCount > 0 ? (
        <span className="absolute bottom-1 right-1 rounded bg-p25-neutral-900/80 px-1 py-0.5 text-[9.5px] font-bold leading-none text-white tabular-nums">
          {mediaCount}
        </span>
      ) : null}
    </div>
  );
}

export function PropertyIdentityCell({
  title,
  referenceCode,
  locality,
  city,
  projectName,
  primaryImageUrl,
  mediaCount,
  isVerified,
  isFeatured,
  href,
}: {
  title: string;
  referenceCode: string;
  locality: string;
  city: string;
  projectName?: string | null;
  primaryImageUrl?: string | null;
  mediaCount?: number;
  isVerified?: boolean;
  isFeatured?: boolean;
  href?: string;
}) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <PropertyThumbnail
        src={primaryImageUrl}
        alt={title}
        mediaCount={mediaCount}
        size="sm"
      />
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          {href ? (
            <Link
              href={href}
              className="truncate text-xs font-semibold text-p25-neutral-900 transition-colors hover:text-burgundy-700"
            >
              {title}
            </Link>
          ) : (
            <p className="truncate text-xs font-semibold text-p25-neutral-900">{title}</p>
          )}
          {isVerified ? (
            <ShieldCheck
              className="h-3.5 w-3.5 shrink-0 text-emerald-600"
              aria-label="Platform verified listing"
            />
          ) : null}
          {isFeatured ? (
            <Star
              className="h-3.5 w-3.5 shrink-0 fill-amber-500 text-amber-500"
              aria-label="Editorial featured listing"
            />
          ) : null}
        </div>
        <p className="mt-0.5 truncate text-[11.5px] text-slate-blue-700">
          {[locality, city].filter(Boolean).join(", ") || "Location incomplete"}
          {projectName ? ` · ${projectName}` : ""}
        </p>
        <p className="mt-0.5 font-mono text-[10.5px] text-slate-blue-600">{referenceCode}</p>
      </div>
    </div>
  );
}

export interface PropertyCompletenessInput {
  title?: string | null;
  description?: string | null;
  price?: number | null;
  city?: string | null;
  locality?: string | null;
  carpetAreaSqft?: number | null;
  builtUpAreaSqft?: number | null;
  superBuiltUpAreaSqft?: number | null;
  plotAreaSqft?: number | null;
  bedrooms?: number | null;
  mediaCount?: number;
  reraRegistrationNo?: string | null;
}

export interface PropertyCompletenessItem {
  id: string;
  label: string;
  required: boolean;
  passed: boolean;
  detail: string;
}

export function computePropertyCompleteness(input: PropertyCompletenessInput): {
  score: number;
  requiredPassed: number;
  requiredTotal: number;
  items: PropertyCompletenessItem[];
} {
  const titleLen = (input.title ?? "").trim().length;
  const descLen = (input.description ?? "").trim().length;
  const hasPrice = typeof input.price === "number" && Number.isFinite(input.price) && input.price > 0;
  const hasLocation = Boolean(input.city?.trim() && input.locality?.trim());
  const hasAreaOrConfig = Boolean(
    (input.carpetAreaSqft && input.carpetAreaSqft > 0) ||
      (input.builtUpAreaSqft && input.builtUpAreaSqft > 0) ||
      (input.superBuiltUpAreaSqft && input.superBuiltUpAreaSqft > 0) ||
      (input.plotAreaSqft && input.plotAreaSqft > 0) ||
      (typeof input.bedrooms === "number" && input.bedrooms > 0)
  );
  const mediaCount = input.mediaCount ?? 0;
  const hasMedia = mediaCount > 0;
  const hasRera = Boolean(input.reraRegistrationNo?.trim());

  const items: PropertyCompletenessItem[] = [
    {
      id: "title",
      label: "Clear property title",
      required: true,
      passed: titleLen >= 10,
      detail: titleLen >= 10 ? `${titleLen} characters provided` : "Title should be at least 10 characters",
    },
    {
      id: "description",
      label: "Useful description",
      required: true,
      passed: descLen >= 40,
      detail: descLen >= 40 ? `${descLen} characters provided` : "Description under 40 characters",
    },
    {
      id: "price",
      label: "Valid asking price (> ₹0)",
      required: true,
      passed: hasPrice,
      detail: hasPrice ? formatSafeIndianPrice(input.price) : "Missing or ₹0 price",
    },
    {
      id: "location",
      label: "City & locality mapped",
      required: true,
      passed: hasLocation,
      detail: hasLocation ? `${input.locality}, ${input.city}` : "City or locality missing",
    },
    {
      id: "config",
      label: "Area or configuration details",
      required: true,
      passed: hasAreaOrConfig,
      detail: hasAreaOrConfig ? "Area or room spec recorded" : "No area or bedroom spec recorded",
    },
    {
      id: "media",
      label: "Photos added",
      required: true,
      passed: hasMedia,
      detail: hasMedia ? `${mediaCount} media asset${mediaCount === 1 ? "" : "s"}` : "No photos uploaded yet",
    },
    {
      id: "rera",
      label: "RERA identifier (optional disclosure)",
      required: false,
      passed: hasRera,
      detail: hasRera ? input.reraRegistrationNo! : "Not supplied (optional for resale/land)",
    },
  ];

  const requiredItems = items.filter((item) => item.required);
  const requiredPassed = requiredItems.filter((item) => item.passed).length;
  const score = Math.round((requiredPassed / requiredItems.length) * 100);

  return {
    score,
    requiredPassed,
    requiredTotal: requiredItems.length,
    items,
  };
}

export function PropertyCompletenessPanel({
  input,
  compact = false,
}: {
  input: PropertyCompletenessInput;
  compact?: boolean;
}) {
  const result = React.useMemo(() => computePropertyCompleteness(input), [input]);

  const barColor =
    result.score >= 85
      ? "bg-emerald-600"
      : result.score >= 60
        ? "bg-amber-500"
        : "bg-rose-600";

  return (
    <div
      data-testid="property-completeness-panel"
      className="space-y-3 rounded-xl border border-p25-neutral-200 bg-surface p-4"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-bold text-p25-neutral-900">Listing Data Completeness</p>
          <p className="mt-0.5 text-[11px] text-slate-blue-700">
            {result.requiredPassed} of {result.requiredTotal} core listing fields populated
          </p>
        </div>
        <span className="rounded-lg border border-p25-neutral-200 bg-ivory-50 px-2.5 py-1 font-display text-sm font-bold text-p25-neutral-900 tabular-nums">
          {result.score}%
        </span>
      </div>

      <div className="h-2 w-full overflow-hidden rounded-full bg-p25-neutral-100">
        <div
          className={cn("h-full rounded-full transition-all duration-200", barColor)}
          style={{ width: `${result.score}%` }}
        />
      </div>

      <ul className={cn("space-y-1.5", compact && "grid gap-1.5 space-y-0 sm:grid-cols-2")}>
        {result.items.map((item) => (
          <li
            key={item.id}
            className="flex items-start gap-2 rounded-lg border border-p25-neutral-100 bg-ivory-50/40 px-2.5 py-1.5 text-[11.5px]"
          >
            {item.passed ? (
              <CheckCircle2
                className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600"
                aria-hidden="true"
              />
            ) : item.required ? (
              <AlertTriangle
                className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600"
                aria-hidden="true"
              />
            ) : (
              <Clock
                className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-blue-600"
                aria-hidden="true"
              />
            )}
            <div className="min-w-0">
              <p className="font-semibold text-p25-neutral-900">
                {item.label}
                {!item.required ? (
                  <span className="ml-1 font-normal text-slate-blue-600">(Optional)</span>
                ) : null}
              </p>
              <p className="truncate text-[10.5px] text-slate-blue-700">{item.detail}</p>
            </div>
          </li>
        ))}
      </ul>

      <p className="text-[10.5px] leading-relaxed text-slate-blue-700">
        This only checks that details are filled in. It never implies legal title or ownership verification.
      </p>
    </div>
  );
}

const HUMAN_MODERATION_CHECKS = [
  {
    id: "accuracy",
    label: "Category, transaction type, and price match listing description",
  },
  {
    id: "media_policy",
    label: "Uploaded photographs contain no watermarks, phone numbers, or prohibited imagery",
  },
  {
    id: "location_consistency",
    label: "Locality and address disclosures align with selected city & project",
  },
  {
    id: "duplicate_manual",
    label: "No obvious manual duplicate or spam wording spotted in queue",
  },
] as const;

export function PropertyModerationChecklist({
  propertyId,
  completenessInput,
}: {
  propertyId: string;
  completenessInput: PropertyCompletenessInput;
}) {
  const [checked, setChecked] = React.useState<Record<string, boolean>>({});
  const completeness = React.useMemo(
    () => computePropertyCompleteness(completenessInput),
    [completenessInput]
  );

  React.useEffect(() => {
    setChecked({});
  }, [propertyId]);

  return (
    <div
      data-testid="property-moderation-checklist"
      className="space-y-3 rounded-xl border border-p25-neutral-200 bg-ivory-50/50 p-3.5"
    >
      <div className="flex items-center justify-between gap-2">
        <p className="text-[11px] font-bold uppercase tracking-[0.1em] text-burgundy-700">
          Moderation Review Checklist
        </p>
        <span className="rounded bg-surface px-1.5 py-0.5 text-[10px] font-semibold text-slate-blue-700">
          Human Review Only
        </span>
      </div>

      {/* Auto-determined from data */}
      <div className="space-y-1">
        <p className="text-[10px] font-bold uppercase tracking-wider text-slate-blue-700">
          Auto-checked from record
        </p>
        <div className="flex flex-wrap gap-1.5">
          {completeness.items
            .filter((i) => i.required)
            .map((i) => (
              <span
                key={i.id}
                className={cn(
                  "inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[10.5px] font-semibold",
                  i.passed
                    ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                    : "border-amber-200 bg-amber-50 text-amber-900"
                )}
              >
                {i.passed ? (
                  <Check className="h-3 w-3" aria-hidden="true" />
                ) : (
                  <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                )}
                <span>{i.id === "media" ? "Media" : i.id === "config" ? "Area/Specs" : i.id.charAt(0).toUpperCase() + i.id.slice(1)}</span>
              </span>
            ))}
        </div>
      </div>

      {/* Manual human checkboxes */}
      <div className="space-y-1.5">
        <p className="text-[10px] font-bold uppercase tracking-wider text-slate-blue-700">
          Manual reviewer checks
        </p>
        {HUMAN_MODERATION_CHECKS.map((item) => (
          <label
            key={item.id}
            className="flex cursor-pointer items-start gap-2 text-[11.5px] leading-snug text-p25-neutral-900"
          >
            <input
              type="checkbox"
              checked={Boolean(checked[item.id])}
              onChange={(e) =>
                setChecked((prev) => ({ ...prev, [item.id]: e.target.checked }))
              }
              className="mt-0.5 h-3.5 w-3.5 rounded accent-burgundy-700"
            />
            <span>{item.label}</span>
          </label>
        ))}
      </div>

      {/* Unavailable future automation disclosed honestly */}
      <div className="flex items-start gap-2 rounded-lg border border-dashed border-p25-neutral-300 bg-surface px-2.5 py-2 text-[10.5px] text-slate-blue-700">
        <Lock className="mt-0.5 h-3 w-3 shrink-0 text-burgundy-700" aria-hidden="true" />
        <span>
          <strong>Automated Duplicate &amp; Image Authenticity Analysis:</strong> Unavailable (Coming Soon). Checklist ticks never auto-approve listings.
        </span>
      </div>
    </div>
  );
}

export interface PropertyMediaModerationItem {
  id: string;
  url: string;
  mediaType: string;
  mediaCategory?: string | null;
  caption?: string | null;
  altText?: string | null;
  isPrimary?: boolean;
  moderationStatus?: string;
  moderationNote?: string | null;
  floorPlanTitle?: string | null;
  floorPlanAreaSqft?: number | null;
}

function isVideoMedia(item: PropertyMediaModerationItem): boolean {
  return item.mediaType.toUpperCase().includes("VIDEO") || /\.(mp4|webm|mov)(\?|$)/i.test(item.url);
}

export function PropertyMediaGalleryViewer({
  items,
  propertyTitle,
  onModerateMedia,
  moderatingMediaId,
}: {
  items: PropertyMediaModerationItem[];
  propertyTitle: string;
  onModerateMedia?: (mediaId: string, decision: "APPROVED" | "REJECTED") => void;
  moderatingMediaId?: string | null;
}) {
  const [selectedIndex, setSelectedIndex] = React.useState(0);
  const [lightboxOpen, setLightboxOpen] = React.useState(false);
  const [brokenIds, setBrokenIds] = React.useState<Record<string, boolean>>({});
  const [zoomed, setZoomed] = React.useState(false);

  React.useEffect(() => {
    setSelectedIndex(0);
  }, [items.length]);

  React.useEffect(() => {
    setZoomed(false);
  }, [selectedIndex, lightboxOpen]);

  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-p25-neutral-300 bg-ivory-50/50 px-6 py-10 text-center">
        <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-p25-neutral-200 bg-surface text-slate-blue-700">
          <ImageIcon className="h-5 w-5" aria-hidden="true" />
        </span>
        <p className="mt-3 text-xs font-bold text-p25-neutral-900">
          No property media uploaded
        </p>
        <p className="mt-1 max-w-sm text-[11.5px] text-slate-blue-700">
          This listing does not have any photographs, floor plans, or media assets attached yet.
        </p>
      </div>
    );
  }

  const safeIdx = Math.min(selectedIndex, items.length - 1);
  const active = items[safeIdx]!;
  const isBroken = Boolean(brokenIds[active.id]);
  const isVideo = isVideoMedia(active);

  const step = (delta: number) => {
    setSelectedIndex((prev) => (prev + delta + items.length) % items.length);
  };

  return (
    <div data-testid="property-media-gallery" className="space-y-4">
      {/* Main Preview Stage */}
      <div className="overflow-hidden rounded-xl border border-p25-neutral-200 bg-p25-neutral-900/5">
        <div className="relative aspect-[16/9] w-full bg-ivory-100">
          {!isBroken && isVideo ? (
            <video
              key={active.id}
              src={active.url}
              controls
              preload="metadata"
              aria-label={active.altText || `${propertyTitle} video ${safeIdx + 1}`}
              onError={() => setBrokenIds((prev) => ({ ...prev, [active.id]: true }))}
              className="h-full w-full bg-p25-neutral-900 object-contain"
            />
          ) : !isBroken ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={active.url}
              alt={active.altText || `${propertyTitle} media ${safeIdx + 1}`}
              onError={() => setBrokenIds((prev) => ({ ...prev, [active.id]: true }))}
              className="h-full w-full object-contain"
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-slate-blue-700">
              <FileWarning className="h-7 w-7 text-amber-600" aria-hidden="true" />
              <p className="text-xs font-semibold">This file could not be shown</p>
            </div>
          )}

          {/* Top badges */}
          <div className="absolute left-3 top-3 flex flex-wrap items-center gap-1.5">
            {active.isPrimary ? (
              <span className="rounded-md bg-burgundy-700 px-2 py-0.5 text-[10.5px] font-bold text-white shadow-subtle">
                Cover Photo
              </span>
            ) : null}
            <span className="rounded-md bg-p25-neutral-900/80 px-2 py-0.5 text-[10.5px] font-semibold uppercase text-white">
              {formatCodeWords(active.mediaCategory || active.mediaType || "PHOTO")}
            </span>
            {active.moderationStatus ? (
              <AdminFamilyStatusBadge status={active.moderationStatus} family="moderation" />
            ) : null}
          </div>

          {/* Controls */}
          <div className="absolute right-3 top-3 flex items-center gap-1.5">
            <span className="rounded-md bg-p25-neutral-900/80 px-2 py-1 font-mono text-[10.5px] font-semibold text-white">
              {safeIdx + 1} / {items.length}
            </span>
            <Button
              type="button"
              size="sm"
              variant="secondary"
              aria-label="Open fullscreen photo viewer"
              onClick={() => setLightboxOpen(true)}
              className="h-7 gap-1 bg-surface/95 px-2 text-[11px] font-semibold text-p25-neutral-900 hover:bg-surface"
            >
              <Maximize2 className="h-3 w-3" aria-hidden="true" />
              <span>Fullscreen</span>
            </Button>
          </div>

          {items.length > 1 ? (
            <>
              <button
                type="button"
                aria-label="Previous property image"
                onClick={() => step(-1)}
                className="absolute left-3 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-surface/90 text-p25-neutral-900 shadow-sm transition hover:bg-surface"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-label="Next property image"
                onClick={() => step(1)}
                className="absolute right-3 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-surface/90 text-p25-neutral-900 shadow-sm transition hover:bg-surface"
              >
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </>
          ) : null}
        </div>

        {/* Caption + Per-Asset Moderation Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-p25-neutral-200 bg-surface px-4 py-3 text-xs">
          <div className="min-w-0">
            <p className="truncate font-semibold text-p25-neutral-900">
              {active.floorPlanTitle || active.caption || active.altText || `Asset #${safeIdx + 1}`}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-blue-700">
              {active.mediaType === "IMAGE" ? "Photo" : formatCodeWords(active.mediaType)}
              {active.floorPlanAreaSqft ? ` · ${formatAreaSqft(active.floorPlanAreaSqft)}` : ""}
              {active.moderationNote ? ` · Note: ${active.moderationNote}` : ""}
            </p>
          </div>

          {onModerateMedia ? (
            <div className="flex items-center gap-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={moderatingMediaId === active.id || active.moderationStatus === "APPROVED"}
                onClick={() => onModerateMedia(active.id, "APPROVED")}
                className="h-8 gap-1 border-emerald-200 text-xs font-semibold text-emerald-800 hover:bg-emerald-50"
              >
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Approve Photo</span>
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={moderatingMediaId === active.id || active.moderationStatus === "REJECTED"}
                onClick={() => onModerateMedia(active.id, "REJECTED")}
                className="h-8 gap-1 border-rose-200 text-xs font-semibold text-rose-700 hover:bg-rose-50"
              >
                <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Reject Photo</span>
              </Button>
            </div>
          ) : null}
        </div>
      </div>

      {/* Thumbnail Strip */}
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-6">
        {items.map((item, idx) => {
          const selected = idx === safeIdx;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setSelectedIndex(idx)}
              className={cn(
                "group relative aspect-[16/10] overflow-hidden rounded-lg border text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                selected
                  ? "border-burgundy-700 ring-2 ring-burgundy-700/20"
                  : "border-p25-neutral-200 hover:border-burgundy-300"
              )}
            >
              {isVideoMedia(item) ? (
                <span className="flex h-full w-full items-center justify-center bg-p25-neutral-900 text-white">
                  <Play className="h-4 w-4" aria-hidden="true" />
                  <span className="sr-only">{item.altText || `Video ${idx + 1}`}</span>
                </span>
              ) : !brokenIds[item.id] ? (
                <Image
                  src={item.url}
                  alt={item.altText || `Thumbnail ${idx + 1}`}
                  width={96}
                  height={72}
                  unoptimized={needsOriginalPhoto(item.url)}
                  loading="lazy"
                  onError={() => setBrokenIds((prev) => ({ ...prev, [item.id]: true }))}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-ivory-100 text-slate-blue-600">
                  <FileWarning className="h-4 w-4" aria-hidden="true" />
                </div>
              )}
              {item.moderationStatus === "REJECTED" ? (
                <span className="absolute inset-0 flex items-center justify-center bg-rose-950/60 text-[10px] font-bold uppercase text-white">
                  Rejected
                </span>
              ) : null}
            </button>
          );
        })}
      </div>

      {/* Fullscreen Lightbox Dialog */}
      <Dialog open={lightboxOpen} onOpenChange={setLightboxOpen}>
        <DialogContent
          onKeyDown={(event) => {
            if (items.length < 2 || event.target instanceof HTMLVideoElement) return;
            if (event.key === "ArrowLeft") step(-1);
            if (event.key === "ArrowRight") step(1);
          }}
          className="max-w-5xl border-p25-neutral-200 bg-surface p-4 sm:p-5"
        >
          <DialogHeader>
            <DialogTitle className="font-display text-base font-bold text-p25-neutral-900">
              {propertyTitle} — Media {safeIdx + 1} of {items.length}
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-blue-700">
              {formatCodeWords(active.mediaCategory || active.mediaType)}
              {active.caption ? ` · ${active.caption}` : ""}
            </DialogDescription>
          </DialogHeader>
          <div
            tabIndex={zoomed ? 0 : undefined}
            role={zoomed ? "region" : undefined}
            aria-label={zoomed ? "Enlarged photo, scroll to move around" : undefined}
            className={cn(
              "relative max-h-[70vh] min-h-[280px] rounded-xl bg-p25-neutral-900/95",
              zoomed ? "overflow-auto" : "flex items-center justify-center overflow-hidden"
            )}
          >
            {!isBroken && isVideo ? (
              <video
                key={active.id}
                src={active.url}
                controls
                preload="metadata"
                aria-label={active.altText || propertyTitle}
                className="max-h-[68vh] max-w-full"
              />
            ) : !isBroken ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={active.url}
                alt={active.altText || propertyTitle}
                className={zoomed ? "w-[200%] max-w-none" : "max-h-[68vh] max-w-full object-contain"}
              />
            ) : (
              <p className="text-xs text-white">This file could not be shown.</p>
            )}
          </div>
          <DialogFooter className="flex items-center justify-between sm:justify-between">
            <div className="flex items-center gap-2">
              {!isVideo && !isBroken ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  aria-pressed={zoomed}
                  onClick={() => setZoomed((prev) => !prev)}
                  className="h-8 text-xs"
                >
                  {zoomed ? "Fit to screen" : "Zoom in"}
                </Button>
              ) : null}
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={items.length <= 1}
                onClick={() => step(-1)}
                className="h-8 text-xs"
              >
                Previous
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={items.length <= 1}
                onClick={() => step(1)}
                className="h-8 text-xs"
              >
                Next
              </Button>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setLightboxOpen(false)}
              className="h-8 gap-1 text-xs"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Close</span>
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export const MODERATION_REASON_CATEGORIES = [
  "Incomplete information",
  "Incorrect category",
  "Unclear property details",
  "Duplicate listing concern",
  "Inappropriate media",
  "Misleading information",
  "Unsupported location information",
  "Other",
] as const;

export function StructuredRejectionDialog({
  open,
  onOpenChange,
  mode,
  propertyTitle,
  referenceCode,
  busy = false,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mode: "REJECTED" | "CHANGES_REQUESTED";
  propertyTitle: string;
  referenceCode: string;
  busy?: boolean;
  onConfirm: (formattedReason: string) => void;
}) {
  const [selectedCategory, setSelectedCategory] = React.useState<string>(
    MODERATION_REASON_CATEGORIES[0]
  );
  const [notes, setNotes] = React.useState("");

  React.useEffect(() => {
    if (open) {
      setSelectedCategory(MODERATION_REASON_CATEGORIES[0]);
      setNotes("");
    }
  }, [open, mode, referenceCode]);

  const isReject = mode === "REJECTED";
  const trimmedNotes = notes.trim();
  const canSubmit = trimmedNotes.length >= 8 && !busy;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        data-testid="structured-moderation-dialog"
        className="max-w-lg border-p25-neutral-200 bg-surface"
      >
        <DialogHeader>
          <DialogTitle className="font-display text-lg font-bold text-p25-neutral-900">
            {isReject ? "Reject Property Listing" : "Request Changes from Submitter"}
          </DialogTitle>
          <DialogDescription className="text-xs leading-relaxed text-slate-blue-700">
            <strong className="text-p25-neutral-900">{propertyTitle}</strong> ({referenceCode})
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-1">
          <div className="space-y-2">
            <p className="text-xs font-semibold text-p25-neutral-900">
              Primary reason category
            </p>
            <div className="flex flex-wrap gap-1.5">
              {MODERATION_REASON_CATEGORIES.map((category) => {
                const active = selectedCategory === category;
                return (
                  <button
                    key={category}
                    type="button"
                    onClick={() => setSelectedCategory(category)}
                    className={cn(
                      "rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors",
                      active
                        ? "border-burgundy-700 bg-burgundy-700 text-white"
                        : "border-p25-neutral-200 bg-ivory-50 text-slate-blue-700 hover:border-burgundy-300 hover:text-p25-neutral-900"
                    )}
                  >
                    {category}
                  </button>
                );
              })}
            </div>
          </div>

          <label className="block space-y-1.5 text-xs font-semibold text-p25-neutral-900">
            <span>
              {isReject ? "Rejection Explanation" : "Specific Correction Instructions"}{" "}
              <span className="font-normal text-slate-blue-700">(required, min 8 chars)</span>
            </span>
            <textarea
              rows={3}
              maxLength={440}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={
                isReject
                  ? "Explain specifically why this listing cannot be approved..."
                  : "List the exact missing or inaccurate fields the owner/broker should correct..."
              }
              className="w-full rounded-xl border border-p25-neutral-200 bg-surface px-3 py-2 text-xs text-p25-neutral-900 focus:border-burgundy-700 focus:outline-none focus:ring-2 focus:ring-ring/20"
            />
          </label>

          <div
            className={cn(
              "rounded-xl border p-3 text-[11.5px] leading-relaxed",
              isReject
                ? "border-rose-200 bg-rose-50/70 text-rose-900"
                : "border-amber-200 bg-amber-50/70 text-amber-950"
            )}
          >
            {isReject
              ? "The listing will be rejected and stay hidden from public search. Your reason is kept in the review history and shown to the person who submitted it."
              : "The person who submitted it can edit the listing and send it for review again. Earlier review history is kept."}
          </div>
        </div>

        <DialogFooter className="gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={busy}
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button
            type="button"
            size="sm"
            variant={isReject ? "destructive" : "default"}
            disabled={!canSubmit}
            onClick={() => onConfirm(`[${selectedCategory}] ${trimmedNotes}`)}
            className={cn(!isReject && "bg-burgundy-700 text-white hover:bg-burgundy-800")}
          >
            {busy
              ? "Saving..."
              : isReject
                ? "Confirm Rejection"
                : "Send Changes Request"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
