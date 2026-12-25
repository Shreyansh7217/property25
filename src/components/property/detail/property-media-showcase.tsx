"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import {
  Camera,
  ChevronLeft,
  ChevronRight,
  Compass,
  Expand,
  Film,
  ImageIcon,
  Layers,
  LayoutGrid,
  Lock,
  MapPin,
  ShieldCheck,
} from "lucide-react";
import { MediaFallbackSurface } from "@/components/shared/marketplace-media";

const AuthDialog = dynamic(
  () => import("@/components/auth/auth-dialog").then((m) => m.AuthDialog),
  { ssr: false }
);
import {
  GalleryImageLoadingState,
  PropertyFloorPlanViewer,
  PropertyPhotoLightbox,
  PropertyVideoPlayer,
  PropertyVirtualTour,
} from "@/components/property/media";
import { usePropertyInteractionOptional } from "@/components/property/detail/property-interaction-context";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  isSafeExternalMediaUrl,
  shouldUseUnoptimizedImage,
} from "@/lib/media/media-utils";
import { cn } from "@/lib/utils/cn";
import type { CategorizedPropertyMedia } from "@/types/property-detail";
import type { PropertyDetailConfigPayload } from "@/validations/property-detail";

export interface PropertyMediaShowcaseProps {
  title: string;
  categorizedMedia: CategorizedPropertyMedia;
  mediaPolicy: PropertyDetailConfigPayload["mediaPolicy"];
  /** Preserves backend phone-verification gate cleanly inside the gallery surface. */
  requiresPhoneVerification?: boolean;
  isViewerAuthenticated?: boolean;
  propertySlug?: string;
  locationSummary?: string;
  reraRegistrationNo?: string | null;
  isVerified?: boolean;
}

type ActiveStream = "photos" | "floorPlans" | "videos" | "virtualTours";

export function PropertyMediaShowcase({
  title,
  categorizedMedia,
  mediaPolicy,
  requiresPhoneVerification = false,
  isViewerAuthenticated = false,
  propertySlug,
  locationSummary,
  reraRegistrationNo,
  isVerified = false,
}: PropertyMediaShowcaseProps) {
  const interaction = usePropertyInteractionOptional();

  const [authDialogOpen, setAuthDialogOpen] = React.useState(false);
  const [authDialogMode, setAuthDialogMode] = React.useState<"login" | "register">("login");
  const [stream, setStream] = React.useState<ActiveStream>("photos");
  const [selectedCategory, setSelectedCategory] = React.useState<string>("ALL");
  const [activeSlideIndex, setActiveSlideIndex] = React.useState(0);
  const [lightboxOpen, setLightboxOpen] = React.useState(false);
  const [lightboxIndex, setLightboxIndex] = React.useState(0);
  const [lightboxViewMode, setLightboxViewMode] = React.useState<"single" | "grid">("single");
  const [floorPlanViewerOpen, setFloorPlanViewerOpen] = React.useState(false);
  const [floorPlanViewerIndex, setFloorPlanViewerIndex] = React.useState(0);
  const [heroTouchStart, setHeroTouchStart] = React.useState<{ x: number; y: number } | null>(null);
  const [loadedMediaIds, setLoadedMediaIds] = React.useState<Record<string, boolean>>({});
  const [failedMediaIds, setFailedMediaIds] = React.useState<Record<string, boolean>>({});

  const filteredPhotos = React.useMemo(() => {
    if (selectedCategory === "ALL") return categorizedMedia.photos;
    return categorizedMedia.photos.filter(
      (item) => item.mediaCategory === selectedCategory
    );
  }, [categorizedMedia.photos, selectedCategory]);

  // Reset gallery index cleanly whenever property collection or category changes
  React.useEffect(() => {
    setActiveSlideIndex(0);
  }, [selectedCategory, stream, categorizedMedia.photos]);

  const markMediaLoaded = React.useCallback((id: string) => {
    setLoadedMediaIds((prev) => (prev[id] ? prev : { ...prev, [id]: true }));
  }, []);

  const markMediaFailed = React.useCallback((id: string) => {
    setFailedMediaIds((prev) => (prev[id] ? prev : { ...prev, [id]: true }));
    setLoadedMediaIds((prev) => (prev[id] ? prev : { ...prev, [id]: true }));
  }, []);

  const openLightboxAt = React.useCallback(
    (index: number, mode: "single" | "grid" = "single") => {
      if (!mediaPolicy.enableLightbox || filteredPhotos.length === 0) return;
      const safeIndex = Math.max(0, Math.min(index, filteredPhotos.length - 1));
      setLightboxIndex(safeIndex);
      setLightboxViewMode(filteredPhotos.length >= 4 && mode === "grid" ? "grid" : "single");
      setLightboxOpen(true);
    },
    [filteredPhotos.length, mediaPolicy.enableLightbox]
  );

  const openFloorPlanAt = React.useCallback((index: number) => {
    const safeIdx = Math.max(
      0,
      Math.min(index, Math.max(0, categorizedMedia.floorPlans.length - 1))
    );
    setFloorPlanViewerIndex(safeIdx);
    setFloorPlanViewerOpen(true);
  }, [categorizedMedia.floorPlans.length]);

  const safeSlideIndex = Math.min(
    activeSlideIndex,
    Math.max(0, filteredPhotos.length - 1)
  );
  const primaryPhoto = filteredPhotos[safeSlideIndex] ?? filteredPhotos[0];
  const sideThumbs = filteredPhotos.slice(
    1,
    Math.min(5, Math.max(2, mediaPolicy.maxInitialGalleryThumbs))
  );
  const remainingCount = Math.max(0, filteredPhotos.length - (1 + sideThumbs.length));

  const hasPhotos = categorizedMedia.photos.length > 0;
  const hasFloorPlans = categorizedMedia.floorPlans.length > 0;
  const hasVideos = categorizedMedia.videos.length > 0;
  const hasVirtualTours = categorizedMedia.virtualTours.some((t) =>
    isSafeExternalMediaUrl(t.url)
  );
  const hasSecondaryStreams = hasFloorPlans || hasVideos || hasVirtualTours;
  const showCategoryChips =
    stream === "photos" &&
    mediaPolicy.enableCategoryTabs &&
    categorizedMedia.photoCategories.length > 1;

  const returnPath = propertySlug ? `/property/${propertySlug}` : "/properties";

  return (
    <section
      aria-label="Property Media Gallery"
      data-testid="property-media-showcase"
      className="space-y-2.5"
    >
      {/* Compact Media Stream / Category Filter Strip (omitted completely when single stream & <= 1 category) */}
      {hasSecondaryStreams || showCategoryChips ? (
        <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
          {hasSecondaryStreams ? (
            <div
              className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5"
              role="tablist"
              aria-label="Media views"
            >
              <button
                type="button"
                role="tab"
                aria-selected={stream === "photos"}
                onClick={() => setStream("photos")}
                className={cn(
                  "inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors duration-fast",
                  stream === "photos"
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-surface text-foreground hover:bg-warm/60"
                )}
              >
                <ImageIcon className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Photos ({categorizedMedia.photos.length})</span>
              </button>

              {hasFloorPlans ? (
                <button
                  type="button"
                  role="tab"
                  aria-selected={stream === "floorPlans"}
                  onClick={() => setStream("floorPlans")}
                  className={cn(
                    "inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors duration-fast",
                    stream === "floorPlans"
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-surface text-foreground hover:bg-warm/60"
                  )}
                >
                  <Layers className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Floor Plans ({categorizedMedia.floorPlans.length})</span>
                </button>
              ) : null}

              {hasVideos ? (
                <button
                  type="button"
                  role="tab"
                  aria-selected={stream === "videos"}
                  onClick={() => setStream("videos")}
                  className={cn(
                    "inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors duration-fast",
                    stream === "videos"
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-surface text-foreground hover:bg-warm/60"
                  )}
                >
                  <Film className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Videos ({categorizedMedia.videos.length})</span>
                </button>
              ) : null}

              {hasVirtualTours ? (
                <button
                  type="button"
                  role="tab"
                  aria-selected={stream === "virtualTours"}
                  onClick={() => setStream("virtualTours")}
                  className={cn(
                    "inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors duration-fast",
                    stream === "virtualTours"
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-surface text-foreground hover:bg-warm/60"
                  )}
                >
                  <Compass className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>360° Tour ({categorizedMedia.virtualTours.length})</span>
                </button>
              ) : null}
            </div>
          ) : (
            <div className="hidden items-center gap-1.5 text-xs font-semibold text-slate-blue-700 sm:flex">
              <Camera className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{categorizedMedia.photos.length} Property Photos</span>
            </div>
          )}

          {showCategoryChips ? (
            <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5">
              <button
                type="button"
                onClick={() => setSelectedCategory("ALL")}
                className={cn(
                  "shrink-0 rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors duration-fast",
                  selectedCategory === "ALL"
                    ? "bg-primary text-primary-foreground"
                    : "border border-border bg-surface text-muted-foreground hover:bg-warm/60 hover:text-foreground"
                )}
              >
                All ({categorizedMedia.photos.length})
              </button>
              {categorizedMedia.photoCategories.map((category) => (
                <button
                  key={category}
                  type="button"
                  onClick={() => setSelectedCategory(category)}
                  className={cn(
                    "shrink-0 rounded-lg px-2.5 py-1 text-xs font-medium transition-colors duration-fast",
                    selectedCategory === category
                      ? "bg-primary text-primary-foreground"
                      : "border border-border bg-surface text-muted-foreground hover:bg-warm/60 hover:text-foreground"
                  )}
                >
                  {category}
                </button>
              ))}
            </div>
          ) : null}
        </div>
      ) : null}

      {/* Main Photography-First Gallery Canvas */}
      {stream === "photos" ? (
        hasPhotos && primaryPhoto ? (
          <div className="relative grid grid-cols-1 gap-2 overflow-hidden rounded-2xl bg-surface-muted lg:h-[364px] lg:grid-cols-12 xl:h-[382px]">
            {/* Primary Dominant Architectural Photograph */}
            <div
              className={cn(
                "group relative aspect-[16/10] w-full touch-pan-y overflow-hidden bg-surface-muted lg:aspect-auto lg:h-full",
                sideThumbs.length > 0 ? "lg:col-span-7" : "lg:col-span-12"
              )}
              onTouchStart={(e) => {
                const t = e.touches[0];
                setHeroTouchStart(t ? { x: t.clientX, y: t.clientY } : null);
              }}
              onTouchEnd={(e) => {
                if (!heroTouchStart || filteredPhotos.length <= 1) return;
                const t = e.changedTouches[0];
                if (t) {
                  const deltaX = t.clientX - heroTouchStart.x;
                  const deltaY = t.clientY - heroTouchStart.y;
                  if (Math.abs(deltaX) > 40 && Math.abs(deltaX) > Math.abs(deltaY)) {
                    if (deltaX > 0) {
                      setActiveSlideIndex((prev) =>
                        prev === 0 ? filteredPhotos.length - 1 : prev - 1
                      );
                    } else {
                      setActiveSlideIndex((prev) =>
                        prev === filteredPhotos.length - 1 ? 0 : prev + 1
                      );
                    }
                  }
                }
                setHeroTouchStart(null);
              }}
            >
              <button
                type="button"
                onClick={() => openLightboxAt(safeSlideIndex, "single")}
                aria-label={`Open full-screen photo gallery for ${title}`}
                className="absolute inset-0 block h-full w-full text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
              >
                {!loadedMediaIds[primaryPhoto.id] && !failedMediaIds[primaryPhoto.id] ? (
                  <GalleryImageLoadingState tone="light" label="Loading main property photo" />
                ) : null}

                {failedMediaIds[primaryPhoto.id] ? (
                  <MediaFallbackSurface
                    variant="property"
                    label={mediaPolicy.emptyMediaFallbackText}
                  />
                ) : (
                  <Image
                    src={primaryPhoto.url}
                    alt={primaryPhoto.altText || title}
                    fill
                    priority
                    sizes="(max-width: 1024px) 100vw, 62vw"
                    unoptimized={shouldUseUnoptimizedImage(primaryPhoto.url)}
                    onLoad={() => markMediaLoaded(primaryPhoto.id)}
                    onError={() => markMediaFailed(primaryPhoto.id)}
                    className="object-cover transition-transform duration-slow ease-architectural group-hover:scale-[1.015] motion-reduce:transition-none"
                  />
                )}

                {/* Top-Left Subtle Verified / RERA Pill (Max 1 signal on hero photo) */}
                {reraRegistrationNo || isVerified ? (
                  <div className="pointer-events-none absolute left-3.5 top-3.5 z-10 hidden sm:flex">
                    <span className="inline-flex items-center gap-1.5 rounded-lg bg-surface/95 px-2.5 py-1 text-[11px] font-semibold text-foreground shadow-subtle backdrop-blur-sm">
                      <ShieldCheck
                        className="h-3.5 w-3.5 text-success"
                        aria-hidden="true"
                      />
                      <span>
                        {reraRegistrationNo ? "RERA Recorded" : "Verified Listing"}
                      </span>
                    </span>
                  </div>
                ) : null}

                {/* Subtle Bottom Gradient Caption + Single-Image / Mobile View Trigger */}
                <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 bg-gradient-to-t from-slate-950/70 via-slate-950/15 to-transparent p-3.5 text-white sm:p-4">
                  <div className="min-w-0 space-y-1">
                    {primaryPhoto.mediaCategory ? (
                      <span className="inline-block rounded-md bg-slate-950/65 px-2 py-0.5 text-[10px] font-semibold text-white backdrop-blur-sm">
                        {primaryPhoto.mediaCategory}
                      </span>
                    ) : null}
                    {primaryPhoto.caption ? (
                      <p className="line-clamp-1 text-xs font-medium text-white/95">
                        {primaryPhoto.caption}
                      </p>
                    ) : null}
                  </div>
                  {mediaPolicy.enableLightbox && sideThumbs.length === 0 ? (
                    <span className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-white/15 bg-surface/95 px-3 py-1.5 text-xs font-semibold text-foreground shadow-subtle backdrop-blur-sm">
                      <Expand className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
                      <span>
                        View {filteredPhotos.length === 1 ? "Photo" : `All ${filteredPhotos.length} Photos`}
                      </span>
                    </span>
                  ) : null}
                  {mediaPolicy.enableLightbox && sideThumbs.length > 0 ? (
                    <span className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-white/15 bg-surface/95 px-3 py-1.5 text-xs font-semibold text-foreground shadow-subtle backdrop-blur-sm lg:hidden">
                      <LayoutGrid className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
                      <span>View All ({filteredPhotos.length})</span>
                    </span>
                  ) : null}
                </div>
              </button>

              {/* Mobile Counter & 44px Touch Slide Controls (< lg) */}
              {filteredPhotos.length > 1 ? (
                <>
                  <span className="pointer-events-none absolute right-3 top-3 rounded-lg bg-foreground/80 px-2.5 py-1 text-[11px] font-semibold text-white tabular-nums backdrop-blur-sm lg:hidden">
                    {safeSlideIndex + 1} / {filteredPhotos.length}
                  </span>
                  <button
                    type="button"
                    aria-label="Previous gallery photo"
                    onClick={(e) => {
                      e.stopPropagation();
                      setActiveSlideIndex((prev) =>
                        prev === 0 ? filteredPhotos.length - 1 : prev - 1
                      );
                    }}
                    className="absolute left-2.5 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-foreground/75 text-white backdrop-blur-sm transition hover:bg-foreground/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white lg:hidden"
                  >
                    <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    aria-label="Next gallery photo"
                    onClick={(e) => {
                      e.stopPropagation();
                      setActiveSlideIndex((prev) =>
                        prev === filteredPhotos.length - 1 ? 0 : prev + 1
                      );
                    }}
                    className="absolute right-2.5 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-foreground/75 text-white backdrop-blur-sm transition hover:bg-foreground/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white lg:hidden"
                  >
                    <ChevronRight className="h-5 w-5" aria-hidden="true" />
                  </button>
                </>
              ) : null}
            </div>

            {/* Desktop Supporting Mosaic Tiles (>= lg) — Balanced grid with zero photo duplication */}
            {sideThumbs.length > 0 ? (
              <div
                className={cn(
                  "hidden h-full min-h-0 gap-2 lg:col-span-5 lg:grid",
                  sideThumbs.length === 1
                    ? "grid-cols-1 grid-rows-1"
                    : sideThumbs.length === 2
                      ? "grid-cols-1 grid-rows-[minmax(0,1fr)_minmax(0,1fr)]"
                      : "grid-cols-2 grid-rows-[minmax(0,1fr)_minmax(0,1fr)]"
                )}
              >
                {sideThumbs.map((thumb, idx) => {
                  const absoluteIdx = idx + 1;
                  const isLastVisibleThumb = idx === sideThumbs.length - 1;
                  const spanFullRow = sideThumbs.length === 3 && idx === 0;
                  return (
                    <button
                      key={thumb.id}
                      type="button"
                      onClick={() => openLightboxAt(absoluteIdx, "single")}
                      aria-label={`View photo ${absoluteIdx + 1} of ${filteredPhotos.length}`}
                      className={cn(
                        "group relative h-full min-h-0 w-full overflow-hidden bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
                        spanFullRow ? "col-span-2" : ""
                      )}
                    >
                      {!loadedMediaIds[thumb.id] && !failedMediaIds[thumb.id] ? (
                        <GalleryImageLoadingState tone="light" label="Loading photo thumbnail" />
                      ) : null}

                      {failedMediaIds[thumb.id] ? (
                        <MediaFallbackSurface
                          variant="property"
                          label="Photo unavailable"
                        />
                      ) : (
                        <Image
                          src={thumb.url}
                          alt={thumb.altText || `${title} photo ${absoluteIdx + 1}`}
                          fill
                          sizes="24vw"
                          unoptimized={shouldUseUnoptimizedImage(thumb.url)}
                          onLoad={() => markMediaLoaded(thumb.id)}
                          onError={() => markMediaFailed(thumb.id)}
                          className="object-cover transition-transform duration-slow ease-architectural group-hover:scale-[1.03] motion-reduce:transition-none"
                        />
                      )}

                      {thumb.mediaCategory && !(isLastVisibleThumb && remainingCount > 0) ? (
                        <span className="pointer-events-none absolute left-2.5 top-2.5 rounded-md bg-slate-950/65 px-2 py-0.5 text-[10px] font-semibold text-white backdrop-blur-sm">
                          {thumb.mediaCategory}
                        </span>
                      ) : null}

                      {isLastVisibleThumb && remainingCount > 0 ? (
                        <div className="absolute inset-0 flex flex-col items-center justify-center gap-0.5 bg-foreground/60 text-white backdrop-blur-[1px] transition group-hover:bg-foreground/75">
                          <span className="font-display text-xl font-bold tabular-nums">
                            +{remainingCount}
                          </span>
                          <span className="text-xs font-semibold">
                            more photos
                          </span>
                        </div>
                      ) : null}
                    </button>
                  );
                })}
              </div>
            ) : null}

            {/* Dedicated Crisp Desktop "View All N Photos" Action Button (opens Grid on 4+ photos, Viewer on 2–3) */}
            {mediaPolicy.enableLightbox && sideThumbs.length > 0 ? (
              <button
                type="button"
                data-testid="view-all-photos-button"
                onClick={() => openLightboxAt(0, filteredPhotos.length >= 4 ? "grid" : "single")}
                className="absolute bottom-3.5 right-3.5 z-10 hidden h-9 items-center gap-1.5 rounded-lg border border-border/80 bg-surface/95 px-3.5 text-xs font-semibold text-foreground shadow-card backdrop-blur-sm transition hover:bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring lg:inline-flex"
              >
                <LayoutGrid className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
                <span>View all {filteredPhotos.length} photos</span>
              </button>
            ) : null}
          </div>
        ) : requiresPhoneVerification ? (
          /* Dignified Privacy-Protected Guest Media & Exact Location Gate (Zero Unauthorized Photos Exposed) */
          <div
            data-testid="property-media-privacy-gate"
            className="grid grid-cols-1 overflow-hidden rounded-2xl border border-border bg-surface shadow-subtle lg:grid-cols-12"
          >
            <div className="flex flex-col justify-between gap-4 bg-slate-blue-700 p-4 text-white sm:p-6 lg:col-span-7 lg:p-7">
              <div className="space-y-2 sm:space-y-2.5">
                <div className="inline-flex items-center gap-1.5 rounded-lg bg-white/15 px-2.5 py-1 text-[11px] font-semibold tracking-wide text-white">
                  <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Privacy-Protected Gallery &amp; Exact Location</span>
                </div>
                <h2 className="font-display text-lg font-bold leading-snug tracking-[-0.015em] text-white sm:text-xl lg:text-2xl">
                  Explore the complete property gallery &amp; street location
                </h2>
                <p className="max-w-xl text-xs leading-relaxed text-white/85 sm:text-sm">
                  Sign in and add your mobile number to view verified property photographs,
                  floor plans, and exact street location. Property Viewers do not need an OTP.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {isViewerAuthenticated ? (
                  <Button
                    asChild
                    size="sm"
                    className="h-10 bg-primary px-4 font-semibold text-primary-foreground hover:bg-primary-hover"
                  >
                    <Link
                      href={`/complete-profile?next=${encodeURIComponent(returnPath)}`}
                      prefetch={false}
                    >
                      Complete Mobile Details
                    </Link>
                  </Button>
                ) : (
                  <>
                    <Button
                      asChild
                      size="sm"
                      className="h-10 bg-primary px-4 font-semibold text-primary-foreground hover:bg-primary-hover"
                    >
                      <Link
                        href={`/login?redirectTo=${encodeURIComponent(returnPath)}`}
                        prefetch={false}
                        onClick={(event) => {
                          if (
                            !event.metaKey &&
                            !event.ctrlKey &&
                            !event.shiftKey &&
                            !event.altKey
                          ) {
                            event.preventDefault();
                            setAuthDialogMode("login");
                            setAuthDialogOpen(true);
                          }
                        }}
                      >
                        Sign In to View Photos
                      </Link>
                    </Button>
                    <Button
                      asChild
                      size="sm"
                      variant="outline"
                      className="h-10 border-white/30 bg-white/10 px-4 font-semibold text-white hover:bg-white/20 hover:text-white"
                    >
                      <Link
                        href={`/register?redirectTo=${encodeURIComponent(returnPath)}`}
                        prefetch={false}
                        onClick={(event) => {
                          if (
                            !event.metaKey &&
                            !event.ctrlKey &&
                            !event.shiftKey &&
                            !event.altKey
                          ) {
                            event.preventDefault();
                            setAuthDialogMode("register");
                            setAuthDialogOpen(true);
                          }
                        }}
                      >
                        Create Free Account
                      </Link>
                    </Button>
                  </>
                )}
              </div>
            </div>

            <div className="hidden flex-col justify-between gap-4 border-l border-border/80 bg-warm/65 p-7 lg:col-span-5 lg:flex">
              <div className="space-y-3">
                <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-slate-blue-700">
                  Included Once Signed In
                </p>
                <ul className="space-y-2.5 text-sm text-foreground">
                  <li className="flex items-start gap-2.5">
                    <Camera
                      className="mt-0.5 h-4 w-4 shrink-0 text-slate-blue-700"
                      aria-hidden="true"
                    />
                    <span>Full-resolution property photographs &amp; interior views</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <MapPin
                      className="mt-0.5 h-4 w-4 shrink-0 text-slate-blue-700"
                      aria-hidden="true"
                    />
                    <span>
                      Exact tower/street address &amp; map pin
                      {locationSummary ? ` in ${locationSummary}` : ""}
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <ShieldCheck
                      className="mt-0.5 h-4 w-4 shrink-0 text-slate-blue-700"
                      aria-hidden="true"
                    />
                    <span>Direct advertiser enquiry &amp; shortlist sync across devices</span>
                  </li>
                </ul>
              </div>
              <p className="text-xs leading-relaxed text-muted-foreground">
                Property specifications, verified pricing, area conversions, and advertiser
                enquiry controls remain fully accessible below.
              </p>
            </div>
          </div>
        ) : (
          /* Honest Missing-Photo Architectural Surface (Authenticated with 0 Uploaded Images) */
          <div
            data-testid="property-media-empty-state"
            className="h-60 overflow-hidden rounded-2xl border border-border bg-warm/45 sm:h-72"
          >
            <MediaFallbackSurface
              variant="property"
              label={mediaPolicy.emptyMediaFallbackText}
            />
          </div>
        )
      ) : null}

      {/* Floor Plans Stream Tab */}
      {stream === "floorPlans" ? (
        <div className="grid grid-cols-1 gap-4 rounded-2xl border border-border bg-surface p-4 sm:grid-cols-2">
          {categorizedMedia.floorPlans.map((plan, index) => {
            const isPdf = /\.pdf(\?|$)/i.test(plan.url);
            return (
              <div
                key={plan.id}
                className="overflow-hidden rounded-xl border border-border bg-warm/30"
              >
                {!isPdf ? (
                  <button
                    type="button"
                    onClick={() => openFloorPlanAt(index)}
                    aria-label={`Inspect ${plan.floorPlanTitle || `Floor Plan ${index + 1}`} fullscreen`}
                    className="group relative block aspect-[16/10] w-full bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
                  >
                    {failedMediaIds[plan.id] ? (
                      <MediaFallbackSurface
                        variant="property"
                        label="Floor plan preview unavailable"
                      />
                    ) : (
                      <Image
                        src={plan.url}
                        alt={plan.altText || plan.floorPlanTitle || "Floor plan"}
                        fill
                        sizes="(max-width: 768px) 100vw, 45vw"
                        unoptimized={shouldUseUnoptimizedImage(plan.url)}
                        onError={() => markMediaFailed(plan.id)}
                        className="object-contain p-3 transition-transform duration-200 group-hover:scale-[1.01]"
                      />
                    )}
                    <span className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1 rounded-lg border border-border bg-surface/95 px-2.5 py-1 text-[11px] font-semibold text-foreground shadow-subtle">
                      <Expand className="h-3 w-3 text-slate-blue-700" aria-hidden="true" />
                      <span>Zoom Plan</span>
                    </span>
                  </button>
                ) : (
                  <div className="p-4">
                    <div className="flex items-center justify-between rounded-lg border border-border bg-surface p-3.5">
                      <span className="text-xs font-semibold text-foreground">
                        PDF Architectural Floor Plan
                      </span>
                      <Badge
                        variant="outline"
                        className="text-[10px] font-bold text-slate-blue-700"
                      >
                        PDF
                      </Badge>
                    </div>
                  </div>
                )}
                <div className="flex items-center justify-between gap-2 border-t border-border bg-surface p-3.5">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-foreground">
                      {plan.floorPlanTitle || plan.caption || `Floor Plan ${index + 1}`}
                    </p>
                    {plan.floorPlanAreaSqft ? (
                      <p className="text-xs text-muted-foreground tabular-nums">
                        {plan.floorPlanAreaSqft.toLocaleString("en-IN")} sq.ft.
                      </p>
                    ) : null}
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    {!isPdf ? (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => openFloorPlanAt(index)}
                        className="border-border text-foreground hover:bg-warm/60"
                      >
                        Inspect
                      </Button>
                    ) : null}
                    {isSafeExternalMediaUrl(plan.url) ? (
                      <Button
                        asChild
                        size="sm"
                        variant="outline"
                        className="border-border text-foreground hover:bg-warm/60"
                      >
                        <a href={plan.url} target="_blank" rel="noopener noreferrer">
                          Open File
                        </a>
                      </Button>
                    ) : null}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : null}

      {/* Videos Stream Tab */}
      {stream === "videos" ? (
        <PropertyVideoPlayer
          videos={categorizedMedia.videos}
          posterUrl={filteredPhotos[0]?.url ?? null}
          propertyTitle={title}
        />
      ) : null}

      {/* Virtual Tours Stream Tab */}
      {stream === "virtualTours" ? (
        <PropertyVirtualTour
          virtualTours={categorizedMedia.virtualTours}
          propertyTitle={title}
        />
      ) : null}

      {/* True Full-Viewport Property Photo Lightbox & Complete Photo Grid */}
      <PropertyPhotoLightbox
        open={lightboxOpen}
        onOpenChange={setLightboxOpen}
        title={title}
        items={filteredPhotos}
        initialIndex={lightboxIndex}
        initialViewMode={lightboxViewMode}
        categories={categorizedMedia.photoCategories}
        isSaved={interaction?.isSaved}
        isSaving={interaction?.saving}
        onToggleSave={interaction?.canSave ? interaction.handleToggleSave : undefined}
        copiedShare={interaction?.copiedShare}
        onShare={interaction?.handleShare}
      />

      {/* Dedicated Full-Viewport Interactive Floor Plan Viewer */}
      {hasFloorPlans ? (
        <PropertyFloorPlanViewer
          open={floorPlanViewerOpen}
          onOpenChange={setFloorPlanViewerOpen}
          title={title}
          floorPlans={categorizedMedia.floorPlans}
          initialIndex={floorPlanViewerIndex}
        />
      ) : null}
      {authDialogOpen ? (
        <AuthDialog
          open={authDialogOpen}
          onOpenChange={setAuthDialogOpen}
          initialMode={authDialogMode}
          context="enquiry"
          redirectTo={returnPath}
          initialIntent="VIEWER"
        />
      ) : null}
    </section>
  );
}
