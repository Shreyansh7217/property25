"use client";

import * as React from "react";
import Image from "next/image";
import {
  ChevronLeft,
  ChevronRight,
  Compass,
  Expand,
  Film,
  ImageIcon,
  Layers,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { MediaFallbackSurface } from "@/components/shared/marketplace-media";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils/cn";
import type { CategorizedPropertyMedia, PropertyDetailMediaItem } from "@/types/property-detail";
import type { PropertyDetailConfigPayload } from "@/validations/property-detail";

export interface PropertyMediaShowcaseProps {
  title: string;
  categorizedMedia: CategorizedPropertyMedia;
  mediaPolicy: PropertyDetailConfigPayload["mediaPolicy"];
}

type ActiveStream = "photos" | "floorPlans" | "videos" | "virtualTours";

export function PropertyMediaShowcase({
  title,
  categorizedMedia,
  mediaPolicy,
}: PropertyMediaShowcaseProps) {
  const [stream, setStream] = React.useState<ActiveStream>("photos");
  const [selectedCategory, setSelectedCategory] = React.useState<string>("ALL");
  const [activeSlideIndex, setActiveSlideIndex] = React.useState(0);
  const [lightboxOpen, setLightboxOpen] = React.useState(false);
  const [lightboxIndex, setLightboxIndex] = React.useState(0);
  const [lightboxZoomed, setLightboxZoomed] = React.useState(false);
  const [touchStart, setTouchStart] = React.useState<{ x: number; y: number } | null>(null);
  const [heroTouchStart, setHeroTouchStart] = React.useState<{ x: number; y: number } | null>(null);
  const [failedMediaIds, setFailedMediaIds] = React.useState<Record<string, boolean>>({});

  const filteredPhotos = React.useMemo(() => {
    if (selectedCategory === "ALL") return categorizedMedia.photos;
    return categorizedMedia.photos.filter(
      (item) => item.mediaCategory === selectedCategory
    );
  }, [categorizedMedia.photos, selectedCategory]);

  React.useEffect(() => {
    setActiveSlideIndex(0);
  }, [selectedCategory, stream]);

  const activePhotoList: PropertyDetailMediaItem[] = React.useMemo(
    () =>
      stream === "floorPlans"
        ? categorizedMedia.floorPlans.filter((fp) => !/\.pdf(\?|$)/i.test(fp.url))
        : filteredPhotos,
    [stream, categorizedMedia.floorPlans, filteredPhotos]
  );

  const markMediaFailed = React.useCallback((id: string) => {
    setFailedMediaIds((prev) => (prev[id] ? prev : { ...prev, [id]: true }));
  }, []);

  const openLightboxAt = React.useCallback(
    (index: number) => {
      if (!mediaPolicy.enableLightbox || activePhotoList.length === 0) return;
      const safeIndex = Math.max(0, Math.min(index, activePhotoList.length - 1));
      setLightboxIndex(safeIndex);
      setLightboxZoomed(false);
      setLightboxOpen(true);
    },
    [activePhotoList.length, mediaPolicy.enableLightbox]
  );

  React.useEffect(() => {
    if (!lightboxOpen || activePhotoList.length === 0) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        setLightboxZoomed(false);
        setLightboxIndex((prev) => (prev === 0 ? activePhotoList.length - 1 : prev - 1));
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        setLightboxZoomed(false);
        setLightboxIndex((prev) => (prev === activePhotoList.length - 1 ? 0 : prev + 1));
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [lightboxOpen, activePhotoList.length]);

  const safeSlideIndex = Math.min(activeSlideIndex, Math.max(0, filteredPhotos.length - 1));
  const primaryPhoto = filteredPhotos[safeSlideIndex] ?? filteredPhotos[0];
  const sideThumbs = filteredPhotos.slice(
    1,
    Math.min(5, Math.max(2, mediaPolicy.maxInitialGalleryThumbs))
  );
  const remainingCount = Math.max(0, filteredPhotos.length - (1 + sideThumbs.length));

  const hasPhotos = categorizedMedia.photos.length > 0;
  const hasFloorPlans = categorizedMedia.floorPlans.length > 0;
  const hasVideos = categorizedMedia.videos.length > 0;
  const hasVirtualTours = categorizedMedia.virtualTours.length > 0;
  const hasSecondaryStreams = hasFloorPlans || hasVideos || hasVirtualTours;

  const activeLightboxItem = activePhotoList[lightboxIndex];

  return (
    <section aria-label="Property Media Gallery" className="space-y-3">
      {/* Mode Switcher + Photo Category Chips */}
      {hasSecondaryStreams ||
      (stream === "photos" &&
        mediaPolicy.enableCategoryTabs &&
        categorizedMedia.photoCategories.length > 0) ? (
        <div className="flex flex-col justify-between gap-2.5 sm:flex-row sm:items-center">
          <div
            className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-0.5"
            role="tablist"
            aria-label="Media views"
          >
            <button
              type="button"
              role="tab"
              aria-selected={stream === "photos"}
              onClick={() => setStream("photos")}
              className={cn(
                "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors",
                stream === "photos"
                  ? "border-primary bg-primary text-primary-foreground shadow-subtle"
                  : "border-border bg-surface text-foreground hover:bg-surface-muted"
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
                  "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors",
                  stream === "floorPlans"
                    ? "border-primary bg-primary text-primary-foreground shadow-subtle"
                    : "border-border bg-surface text-foreground hover:bg-surface-muted"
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
                  "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors",
                  stream === "videos"
                    ? "border-primary bg-primary text-primary-foreground shadow-subtle"
                    : "border-border bg-surface text-foreground hover:bg-surface-muted"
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
                  "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors",
                  stream === "virtualTours"
                    ? "border-primary bg-primary text-primary-foreground shadow-subtle"
                    : "border-border bg-surface text-foreground hover:bg-surface-muted"
                )}
              >
                <Compass className="h-3.5 w-3.5" aria-hidden="true" />
                <span>360° Tour ({categorizedMedia.virtualTours.length})</span>
              </button>
            ) : null}
          </div>

          {/* Category Filter Tabs strictly driven by real media categories */}
          {stream === "photos" &&
          mediaPolicy.enableCategoryTabs &&
          categorizedMedia.photoCategories.length > 0 ? (
            <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5">
              <button
                type="button"
                onClick={() => setSelectedCategory("ALL")}
                className={cn(
                  "shrink-0 rounded-full px-3 py-1 text-xs font-medium transition-colors",
                  selectedCategory === "ALL"
                    ? "bg-accent text-accent-foreground"
                    : "border border-border bg-surface text-muted-foreground hover:text-foreground"
                )}
              >
                All
              </button>
              {categorizedMedia.photoCategories.map((category) => (
                <button
                  key={category}
                  type="button"
                  onClick={() => setSelectedCategory(category)}
                  className={cn(
                    "shrink-0 rounded-full px-3 py-1 text-xs font-medium transition-colors",
                    selectedCategory === category
                      ? "bg-accent text-accent-foreground"
                      : "border border-border bg-surface text-muted-foreground hover:text-foreground"
                  )}
                >
                  {category}
                </button>
              ))}
            </div>
          ) : null}
        </div>
      ) : null}

      {/* Main Viewer Canvas */}
      {stream === "photos" ? (
        hasPhotos && primaryPhoto ? (
          <div className="grid grid-cols-1 gap-2.5 overflow-hidden rounded-2xl border border-border bg-surface p-2 shadow-architectural sm:p-2.5 lg:grid-cols-12">
            {/* Primary Architectural Photo Frame (Swipeable on Mobile, Hero Mosaic on Desktop) */}
            <div
              className={cn(
                "group relative aspect-[16/10] w-full touch-pan-y overflow-hidden rounded-xl bg-surface-muted",
                sideThumbs.length > 0
                  ? "lg:col-span-7 lg:aspect-[16/11] lg:min-h-[420px]"
                  : "lg:col-span-12 lg:aspect-[21/9] lg:max-h-[480px]"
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
                onClick={() => openLightboxAt(safeSlideIndex)}
                aria-label={`Open full-screen photo gallery for ${title}`}
                className="absolute inset-0 block h-full w-full text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {failedMediaIds[primaryPhoto.id] ? (
                  <MediaFallbackSurface
                    variant="property"
                    label={mediaPolicy.emptyMediaFallbackText}
                  />
                ) : (
                  <Image
                    unoptimized
                    src={primaryPhoto.url}
                    alt={primaryPhoto.altText || title}
                    fill
                    priority
                    sizes="(max-width: 1024px) 100vw, 60vw"
                    onError={() => markMediaFailed(primaryPhoto.id)}
                    className="object-cover transition-transform duration-slow ease-architectural group-hover:scale-[1.02]"
                  />
                )}

                <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 bg-gradient-to-t from-slate-950/75 via-slate-950/20 to-transparent p-3.5 text-white sm:p-4">
                  <div className="min-w-0 space-y-1">
                    {primaryPhoto.mediaCategory ? (
                      <Badge className="border-white/25 bg-slate-950/60 text-[10px] font-semibold text-white backdrop-blur-sm">
                        {primaryPhoto.mediaCategory}
                      </Badge>
                    ) : null}
                    {primaryPhoto.caption ? (
                      <p className="line-clamp-1 text-xs font-medium text-white/95">
                        {primaryPhoto.caption}
                      </p>
                    ) : null}
                  </div>
                  {mediaPolicy.enableLightbox ? (
                    <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-white/95 px-3 py-1.5 text-xs font-semibold text-primary shadow-subtle transition group-hover:bg-white sm:px-3.5">
                      <Expand className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>View All Photos ({filteredPhotos.length})</span>
                    </span>
                  ) : null}
                </div>
              </button>

              {/* Mobile Counter & Quick Slide Controls (< lg) */}
              {filteredPhotos.length > 1 ? (
                <>
                  <span className="pointer-events-none absolute right-3 top-3 rounded-full bg-slate-950/70 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-sm lg:hidden">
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
                    className="absolute left-2.5 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-slate-950/70 text-white backdrop-blur-sm transition hover:bg-slate-950/90 lg:hidden"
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
                    className="absolute right-2.5 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-slate-950/70 text-white backdrop-blur-sm transition hover:bg-slate-950/90 lg:hidden"
                  >
                    <ChevronRight className="h-5 w-5" aria-hidden="true" />
                  </button>
                </>
              ) : null}
            </div>

            {/* Desktop Side Mosaic Thumbnails (>= lg) */}
            {sideThumbs.length > 0 ? (
              <div
                className={cn(
                  "hidden gap-2.5 lg:col-span-5 lg:grid",
                  sideThumbs.length === 1
                    ? "grid-cols-1"
                    : sideThumbs.length === 2
                      ? "grid-cols-1 grid-rows-2"
                      : "grid-cols-2 grid-rows-2"
                )}
              >
                {sideThumbs.map((thumb, idx) => {
                  const absoluteIdx = idx + 1;
                  const isLastVisibleThumb =
                    idx === sideThumbs.length - 1 && remainingCount > 0;
                  const spanFullRow = sideThumbs.length === 3 && idx === 0;
                  return (
                    <button
                      key={thumb.id}
                      type="button"
                      onClick={() => openLightboxAt(absoluteIdx)}
                      aria-label={`View photo ${absoluteIdx + 1} of ${filteredPhotos.length}`}
                      className={cn(
                        "group relative min-h-[190px] overflow-hidden rounded-xl bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                        spanFullRow ? "col-span-2" : ""
                      )}
                    >
                      {failedMediaIds[thumb.id] ? (
                        <MediaFallbackSurface variant="property" label="Photo unavailable" />
                      ) : (
                        <Image
                    unoptimized
                          src={thumb.url}
                          alt={thumb.altText || `${title} photo ${absoluteIdx + 1}`}
                          fill
                          sizes="24vw"
                          onError={() => markMediaFailed(thumb.id)}
                          className="object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                      )}
                      {thumb.mediaCategory ? (
                        <span className="absolute left-2.5 top-2.5 rounded-md bg-slate-950/65 px-2 py-0.5 text-[10px] font-semibold text-white backdrop-blur-sm">
                          {thumb.mediaCategory}
                        </span>
                      ) : null}
                      {isLastVisibleThumb ? (
                        <div className="absolute inset-0 flex flex-col items-center justify-center gap-0.5 bg-slate-950/60 text-white backdrop-blur-[1px] transition group-hover:bg-slate-950/70">
                          <span className="font-display text-lg font-bold">
                            +{remainingCount}
                          </span>
                          <span className="text-xs font-semibold">more photos</span>
                        </div>
                      ) : null}
                    </button>
                  );
                })}
              </div>
            ) : null}
          </div>
        ) : (
          <div className="h-64 overflow-hidden rounded-2xl border border-border bg-surface shadow-subtle sm:h-80">
            <MediaFallbackSurface
              variant="property"
              label={mediaPolicy.emptyMediaFallbackText}
            />
          </div>
        )
      ) : null}

      {stream === "floorPlans" ? (
        <div className="grid grid-cols-1 gap-4 rounded-2xl border border-border bg-surface p-4 shadow-subtle sm:grid-cols-2">
          {categorizedMedia.floorPlans.map((plan, index) => {
            const isPdf = /\.pdf(\?|$)/i.test(plan.url);
            return (
              <div
                key={plan.id}
                className="overflow-hidden rounded-xl border border-border bg-section/60"
              >
                {!isPdf ? (
                  <button
                    type="button"
                    onClick={() => {
                      const imgIdx = activePhotoList.findIndex((i) => i.id === plan.id);
                      openLightboxAt(imgIdx >= 0 ? imgIdx : index);
                    }}
                    aria-label={`Enlarge ${plan.floorPlanTitle || `Floor Plan ${index + 1}`}`}
                    className="relative block aspect-[16/10] w-full bg-surface"
                  >
                    {failedMediaIds[plan.id] ? (
                      <MediaFallbackSurface
                        variant="property"
                        label="Floor plan preview unavailable"
                      />
                    ) : (
                      <Image
                    unoptimized
                        src={plan.url}
                        alt={plan.altText || plan.floorPlanTitle || "Floor plan"}
                        fill
                        sizes="(max-width: 768px) 100vw, 45vw"
                        onError={() => markMediaFailed(plan.id)}
                        className="object-contain p-3"
                      />
                    )}
                  </button>
                ) : (
                  <div className="p-4">
                    <div className="flex items-center justify-between rounded-lg border border-border bg-surface p-3.5">
                      <span className="text-xs font-semibold text-foreground">
                        PDF Architectural Floor Plan
                      </span>
                      <span className="rounded bg-accent-subtle px-2 py-0.5 text-[10px] font-bold text-accent">
                        PDF
                      </span>
                    </div>
                  </div>
                )}
                <div className="flex items-center justify-between gap-2 border-t border-border bg-surface p-3.5">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-foreground">
                      {plan.floorPlanTitle || plan.caption || `Floor Plan ${index + 1}`}
                    </p>
                    {plan.floorPlanAreaSqft ? (
                      <p className="text-xs text-muted-foreground">
                        {plan.floorPlanAreaSqft.toLocaleString("en-IN")} sq.ft.
                      </p>
                    ) : null}
                  </div>
                  <Button asChild size="sm" variant="outline" className="shrink-0">
                    <a href={plan.url} target="_blank" rel="noopener noreferrer">
                      Open File
                    </a>
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      ) : null}

      {stream === "videos" ? (
        <div className="grid grid-cols-1 gap-4 rounded-2xl border border-border bg-surface p-4 shadow-subtle md:grid-cols-2">
          {categorizedMedia.videos.map((video) => (
            <div key={video.id} className="space-y-2 rounded-xl border border-border bg-section/40 p-3">
              <video
                src={video.url}
                poster={filteredPhotos[0]?.url}
                controls
                preload="none"
                className="aspect-video w-full rounded-lg bg-slate-950"
              />
              {video.caption ? (
                <p className="text-xs text-muted-foreground">{video.caption}</p>
              ) : null}
            </div>
          ))}
        </div>
      ) : null}

      {stream === "virtualTours" ? (
        <div className="space-y-3 rounded-2xl border border-border bg-surface p-5 shadow-subtle">
          {categorizedMedia.virtualTours.map((tour, index) => (
            <div
              key={tour.id}
              className="flex flex-col justify-between gap-3 rounded-xl border border-border bg-section/60 p-4 sm:flex-row sm:items-center"
            >
              <div>
                <p className="font-semibold text-foreground">
                  {tour.caption || `Interactive 360° Virtual Tour #${index + 1}`}
                </p>
                <p className="text-xs text-muted-foreground">
                  Opens the listing&apos;s external 360° walkthrough media in a new tab.
                </p>
              </div>
              <Button asChild variant="accent" size="sm">
                <a href={tour.url} target="_blank" rel="noopener noreferrer">
                  Launch 360° Tour
                </a>
              </Button>
            </div>
          ))}
        </div>
      ) : null}

      {/* Full-Screen Accessible Lightbox Modal */}
      <Dialog
        open={lightboxOpen}
        onOpenChange={(nextOpen) => {
          setLightboxOpen(nextOpen);
          if (!nextOpen) setLightboxZoomed(false);
        }}
      >
        <DialogContent className="overscroll-contain-safe max-h-[92dvh] max-w-5xl overflow-y-auto border-inverse-foreground/15 bg-inverse p-4 pb-[max(1rem,env(safe-area-inset-bottom))] text-white sm:p-6">
          <DialogTitle className="sr-only">{title} Photo Lightbox</DialogTitle>
          <DialogDescription className="sr-only">
            Use arrow keys, swipe gestures, or navigation buttons to browse property photographs.
          </DialogDescription>

          {activeLightboxItem ? (
            <div
              className="touch-pan-y space-y-4"
              onTouchStart={(e) => {
                const t = e.touches[0];
                setTouchStart(t ? { x: t.clientX, y: t.clientY } : null);
              }}
              onTouchEnd={(e) => {
                if (!touchStart) return;
                const t = e.changedTouches[0];
                if (t) {
                  const deltaX = t.clientX - touchStart.x;
                  const deltaY = t.clientY - touchStart.y;
                  if (Math.abs(deltaX) > 45 && Math.abs(deltaX) > Math.abs(deltaY)) {
                    setLightboxZoomed(false);
                    if (deltaX > 0) {
                      setLightboxIndex((prev) =>
                        prev === 0 ? activePhotoList.length - 1 : prev - 1
                      );
                    } else {
                      setLightboxIndex((prev) =>
                        prev === activePhotoList.length - 1 ? 0 : prev + 1
                      );
                    }
                  }
                }
                setTouchStart(null);
              }}
            >
              <div className="flex flex-wrap items-center justify-between gap-3 pr-10 text-xs text-slate-300">
                <div className="flex min-w-0 items-center gap-2">
                  <span className="rounded-full bg-white/10 px-2.5 py-0.5 font-semibold text-white">
                    {lightboxIndex + 1} / {activePhotoList.length}
                  </span>
                  {activeLightboxItem.mediaCategory ? (
                    <span className="rounded-full border border-white/15 bg-white/5 px-2.5 py-0.5 font-medium text-slate-200">
                      {activeLightboxItem.mediaCategory}
                    </span>
                  ) : null}
                  {activeLightboxItem.caption ? (
                    <span className="truncate text-slate-300">{activeLightboxItem.caption}</span>
                  ) : null}
                </div>

                <button
                  type="button"
                  onClick={() => setLightboxZoomed((prev) => !prev)}
                  aria-label={lightboxZoomed ? "Reset photo zoom" : "Zoom in on photo"}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/10 px-2.5 py-1 text-xs font-medium text-white transition hover:bg-white/20"
                >
                  {lightboxZoomed ? (
                    <>
                      <ZoomOut className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>1x</span>
                    </>
                  ) : (
                    <>
                      <ZoomIn className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Zoom</span>
                    </>
                  )}
                </button>
              </div>

              <div className="relative aspect-[16/10] w-full overflow-hidden rounded-xl bg-black/55">
                {failedMediaIds[activeLightboxItem.id] ? (
                  <MediaFallbackSurface variant="property" label="Unable to load image" />
                ) : (
                  <Image
                    unoptimized
                    src={activeLightboxItem.url}
                    alt={activeLightboxItem.altText || title}
                    fill
                    sizes="90vw"
                    onError={() => markMediaFailed(activeLightboxItem.id)}
                    className={cn(
                      "object-contain transition-transform duration-300",
                      lightboxZoomed ? "scale-150 cursor-zoom-out" : "cursor-zoom-in"
                    )}
                    onClick={() => setLightboxZoomed((prev) => !prev)}
                  />
                )}

                {activePhotoList.length > 1 ? (
                  <>
                    <button
                      type="button"
                      aria-label="Previous photo"
                      onClick={() => {
                        setLightboxZoomed(false);
                        setLightboxIndex((prev) =>
                          prev === 0 ? activePhotoList.length - 1 : prev - 1
                        );
                      }}
                      className="absolute left-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-slate-950/75 text-white transition hover:bg-slate-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                    >
                      <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      aria-label="Next photo"
                      onClick={() => {
                        setLightboxZoomed(false);
                        setLightboxIndex((prev) =>
                          prev === activePhotoList.length - 1 ? 0 : prev + 1
                        );
                      }}
                      className="absolute right-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-slate-950/75 text-white transition hover:bg-slate-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                    >
                      <ChevronRight className="h-5 w-5" aria-hidden="true" />
                    </button>
                  </>
                ) : null}
              </div>

              {activePhotoList.length > 1 ? (
                <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
                  {activePhotoList.map((item, idx) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setLightboxZoomed(false);
                        setLightboxIndex(idx);
                      }}
                      aria-label={`Jump to photo ${idx + 1}`}
                      className={cn(
                        "relative h-14 w-20 shrink-0 overflow-hidden rounded-lg border-2 transition",
                        idx === lightboxIndex
                          ? "border-accent opacity-100"
                          : "border-transparent opacity-55 hover:opacity-90"
                      )}
                    >
                      <Image
                    unoptimized
                        src={item.url}
                        alt={item.altText || `Thumbnail ${idx + 1}`}
                        fill
                        sizes="80px"
                        className="object-cover"
                      />
                    </button>
                  ))}
                </div>
              ) : null}
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </section>
  );
}
