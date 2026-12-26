"use client";

import * as React from "react";
import Image from "next/image";
import * as Dialog from "@radix-ui/react-dialog";
import {
  Camera,
  ChevronLeft,
  ChevronRight,
  Expand,
  Film,
  Maximize2,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { illustrationUrl } from "@/lib/property/listing-media";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { ProjectGalleryItemDto } from "@/modules/discovery/service";

interface ProjectGalleryLightboxProps {
  projectName: string;
  images: readonly ProjectGalleryItemDto[];
  videos?: readonly ProjectGalleryItemDto[];
  badges?: React.ReactNode;
}

function SafeMediaImage({
  src,
  alt,
  fill = true,
  priority = false,
  sizes = "(max-width: 1024px) 100vw, 60vw",
  className = "object-cover",
}: {
  src: string;
  alt: string;
  fill?: boolean;
  priority?: boolean;
  sizes?: string;
  className?: string;
}) {
  if (src.startsWith("/images/")) {
    return (
      <Image
        src={src}
        alt={alt}
        fill={fill}
        priority={priority}
        sizes={sizes}
        className={className}
      />
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt={alt} className={`h-full w-full ${className}`} />
  );
}

/**
 * Architectural Project Gallery & Accessible Radix Fullscreen Lightbox (Property25 Phase 21)
 * - Explicitly distinguishes architectural renderings/elevations from published property photos.
 * - Radix Dialog focus trap & focus restoration, keyboard ArrowLeft/ArrowRight/Escape,
 *   zoom toggle, category tabs (when multiple media categories exist), touch swipe,
 *   and on-demand video walkthrough modal (zero autoplay).
 */
export function ProjectGalleryLightbox({
  projectName,
  images,
  videos = [],
  badges,
}: ProjectGalleryLightboxProps) {
  const [activeCategory, setActiveCategory] = React.useState<"ALL" | "ELEVATION" | "SITE_PHOTO">(
    "ALL"
  );
  const [activeIndex, setActiveIndex] = React.useState(0);
  const [lightboxOpen, setLightboxOpen] = React.useState(false);
  const [zoomed, setZoomed] = React.useState(false);
  const [activeVideo, setActiveVideo] = React.useState<ProjectGalleryItemDto | null>(null);
  const touchStartX = React.useRef<number | null>(null);

  const elevationCount = React.useMemo(
    () => images.filter((img) => img.category === "ELEVATION").length,
    [images]
  );
  const sitePhotoCount = React.useMemo(
    () => images.filter((img) => img.category !== "ELEVATION").length,
    [images]
  );
  const showCategoryTabs = elevationCount > 0 && sitePhotoCount > 0;

  const visibleImages = React.useMemo(() => {
    if (activeCategory === "ELEVATION") {
      return images.filter((img) => img.category === "ELEVATION");
    }
    if (activeCategory === "SITE_PHOTO") {
      return images.filter((img) => img.category !== "ELEVATION");
    }
    return images;
  }, [images, activeCategory]);

  const count = visibleImages.length;
  const safeIndex = count > 0 ? Math.min(activeIndex, count - 1) : 0;
  const activeItem = count > 0 ? visibleImages[safeIndex]! : null;

  const goPrev = React.useCallback(() => {
    if (count <= 1) return;
    setZoomed(false);
    setActiveIndex((prev) => (prev === 0 ? count - 1 : prev - 1));
  }, [count]);

  const goNext = React.useCallback(() => {
    if (count <= 1) return;
    setZoomed(false);
    setActiveIndex((prev) => (prev === count - 1 ? 0 : prev + 1));
  }, [count]);

  React.useEffect(() => {
    if (!lightboxOpen) return;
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
  }, [lightboxOpen, goPrev, goNext]);

  const handleTouchStart = (event: React.TouchEvent) => {
    touchStartX.current = event.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (event: React.TouchEvent) => {
    if (touchStartX.current === null) return;
    const endX = event.changedTouches[0]?.clientX ?? touchStartX.current;
    const delta = endX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(delta) > 40) {
      if (delta > 0) goPrev();
      else goNext();
    }
  };

  if (images.length === 0) {
    return (
      <div className="relative h-52 w-full overflow-hidden rounded-xl border border-border bg-warm/40 sm:h-72">
        <Image
          src={illustrationUrl("apartment")}
          alt=""
          fill
          priority
          sizes="(max-width: 1360px) 100vw, 1296px"
          className="object-cover object-[center_65%]"
        />
        <p className="absolute bottom-4 left-4 rounded-lg bg-surface px-3 py-2 text-sm font-medium text-foreground shadow-subtle">
          The developer has not published images of {projectName} yet
        </p>
        {badges ? (
          <div className="absolute left-4 top-4 flex flex-wrap gap-2">{badges}</div>
        ) : null}
      </div>
    );
  }

  const secondaryThumbnails = visibleImages.slice(1, 5);

  return (
    <div className="space-y-3">
      {/* Media Category Tabs (rendered strictly when multiple real categories exist) */}
      {showCategoryTabs ? (
        <div
          role="tablist"
          aria-label="Filter project media by category"
          className="flex flex-wrap items-center gap-2"
        >
          {(
            [
              { id: "ALL", label: `All Media (${images.length})` },
              { id: "ELEVATION", label: `Architectural Renderings (${elevationCount})` },
              { id: "SITE_PHOTO", label: `Site & Unit Photos (${sitePhotoCount})` },
            ] as const
          ).map((tab) => {
            const isSelected = activeCategory === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => {
                  setActiveCategory(tab.id);
                  setActiveIndex(0);
                  setZoomed(false);
                }}
                className={`rounded-[8px] border px-3 py-1.5 text-xs font-semibold transition-colors tabular-nums ${
                  isSelected
                    ? "border-primary bg-primary text-white"
                    : "border-border bg-surface text-foreground hover:border-slate-blue-400 hover:bg-warm/50"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      ) : null}

      {/* Desktop Architectural Mosaic / Mobile Swipeable Hero */}
      <div className="grid grid-cols-1 gap-2.5 overflow-hidden rounded-xl border border-border bg-surface shadow-subtle lg:grid-cols-12">
        {/* Primary Visual */}
        <div
          className={`group relative aspect-[16/10] w-full overflow-hidden bg-inverse ${
            secondaryThumbnails.length > 0
              ? "lg:col-span-8 lg:aspect-[16/10]"
              : "lg:col-span-12 lg:aspect-[21/9]"
          }`}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
        >
          {activeItem ? (
            <button
              type="button"
              onClick={() => setLightboxOpen(true)}
              aria-label={`Open fullscreen gallery for ${projectName}`}
              className="relative block h-full w-full text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <SafeMediaImage
                src={activeItem.url}
                alt={activeItem.altText}
                priority
                sizes="(max-width: 1024px) 100vw, 66vw"
                className="object-cover transition-transform duration-300 group-hover:scale-[1.02]"
              />
              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-inverse/85 via-inverse/30 to-transparent" />
            </button>
          ) : null}

          {/* Top-left badges */}
          {badges ? (
            <div className="pointer-events-none absolute left-3.5 top-3.5 flex flex-wrap gap-1.5">
              {badges}
            </div>
          ) : null}

          {/* Top-right media origin disclosure pill */}
          {activeItem ? (
            <div className="pointer-events-none absolute right-3.5 top-3.5">
              <Badge className="border border-white/20 bg-inverse/80 text-xs font-medium text-white backdrop-blur-sm">
                {activeItem.mediaOriginLabel}
              </Badge>
            </div>
          ) : null}

          {/* Prev / Next arrows */}
          {count > 1 ? (
            <>
              <button
                type="button"
                onClick={goPrev}
                aria-label="Previous project image"
                className="absolute left-3 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-white/25 bg-inverse/70 text-white transition hover:bg-inverse"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={goNext}
                aria-label="Next project image"
                className="absolute right-3 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-white/25 bg-inverse/70 text-white transition hover:bg-inverse"
              >
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </>
          ) : null}

          {/* Bottom Bar: Caption + Gallery & Video triggers */}
          <div className="absolute inset-x-3.5 bottom-3.5 flex flex-wrap items-end justify-between gap-2">
            <div className="min-w-0 max-w-xl">
              {activeItem?.caption ? (
                <p className="truncate text-xs font-medium text-white/95">
                  {activeItem.caption}
                </p>
              ) : null}
              <p className="text-xs text-white/80 tabular-nums">
                Photo {safeIndex + 1} of {count}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {videos.length > 0 ? (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => setActiveVideo(videos[0]!)}
                  className="h-8 gap-1.5 rounded-[8px] border-white/30 bg-inverse/80 text-xs font-semibold text-white hover:bg-inverse hover:text-white"
                >
                  <Film className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Video ({videos.length})</span>
                </Button>
              ) : null}
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => setLightboxOpen(true)}
                className="h-8 gap-1.5 rounded-[8px] border-white/30 bg-inverse/80 text-xs font-semibold text-white hover:bg-inverse hover:text-white"
              >
                <Camera className="h-3.5 w-3.5" aria-hidden="true" />
                <span>View Gallery ({count})</span>
              </Button>
            </div>
          </div>
        </div>

        {/* Desktop Supporting Thumbnails */}
        {secondaryThumbnails.length > 0 ? (
          <div
            className={`hidden gap-2.5 p-2.5 lg:col-span-4 lg:grid ${
              secondaryThumbnails.length === 1
                ? "grid-cols-1"
                : secondaryThumbnails.length === 2
                  ? "grid-cols-1 grid-rows-2"
                  : "grid-cols-2 grid-rows-2"
            }`}
          >
            {secondaryThumbnails.map((img, idx) => {
              const realIndex = idx + 1;
              const isLastThumbWithMore =
                idx === secondaryThumbnails.length - 1 && count > 5;
              const isSelected = safeIndex === realIndex;
              return (
                <button
                  key={img.id}
                  type="button"
                  onClick={() => {
                    setActiveIndex(realIndex);
                    if (isLastThumbWithMore) setLightboxOpen(true);
                  }}
                  className={`group/thumb relative min-h-[120px] w-full overflow-hidden rounded-[10px] border bg-section text-left transition ${
                    isSelected
                      ? "border-primary ring-2 ring-primary/25"
                      : "border-border hover:border-border-strong"
                  }`}
                >
                  <SafeMediaImage
                    src={img.url}
                    alt={img.altText}
                    sizes="22vw"
                    className="object-cover transition-transform duration-300 group-hover/thumb:scale-[1.04]"
                  />
                  <span className="absolute bottom-2 left-2 rounded bg-inverse/80 px-1.5 py-0.5 text-xs font-medium text-white">
                    {img.category === "ELEVATION" ? "Rendering" : "Photo"}
                  </span>
                  {isLastThumbWithMore ? (
                    <span className="absolute inset-0 flex items-center justify-center bg-inverse/70 font-display text-sm font-bold text-white">
                      +{count - 5} More
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>
        ) : null}
      </div>

      {/* Mobile Compact Thumbnail Strip */}
      {count > 1 ? (
        <div
          className="flex items-center gap-2 overflow-x-auto pb-1 lg:hidden"
          role="tablist"
          aria-label="Project photo thumbnails"
        >
          {visibleImages.map((img, idx) => (
            <button
              aria-label={`Show photo: ${img.altText}`}
              key={img.id}
              type="button"
              role="tab"
              aria-selected={safeIndex === idx}
              onClick={() => setActiveIndex(idx)}
              className={`relative h-14 w-20 shrink-0 overflow-hidden rounded-[8px] border transition ${
                safeIndex === idx
                  ? "border-primary ring-2 ring-primary/25"
                  : "border-border opacity-75"
              }`}
            >
              <SafeMediaImage
                src={img.url}
                alt={img.altText}
                sizes="80px"
                className="object-cover"
              />
            </button>
          ))}
        </div>
      ) : null}

      {/* Accessible Radix Fullscreen Image Lightbox */}
      <Dialog.Root
        open={lightboxOpen && Boolean(activeItem)}
        onOpenChange={(open) => {
          setLightboxOpen(open);
          if (!open) setZoomed(false);
        }}
      >
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-inverse/95 backdrop-blur-sm" />
          <Dialog.Content
            aria-label={`${projectName} media gallery`}
            aria-labelledby={undefined}
            aria-describedby={undefined}
            className="fixed inset-0 z-50 flex flex-col text-white focus:outline-none"
          >
            {activeItem ? (
              <>
                {/* Top Bar */}
                <div className="flex items-center justify-between gap-3 border-b border-white/15 px-4 py-3 sm:px-6">
                  <div className="min-w-0">
                    <Dialog.Title className="truncate font-display text-sm font-bold text-white sm:text-base">
                      {projectName} <span className="sr-only">media gallery</span>
                    </Dialog.Title>
                    <p className="text-xs text-white/75 tabular-nums">
                      {activeItem.mediaOriginLabel} · Image {safeIndex + 1} of {count}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setZoomed((z) => !z)}
                      aria-label={zoomed ? "Reset zoom" : "Zoom in image"}
                      className="inline-flex h-9 items-center gap-1.5 rounded-[8px] border border-white/20 bg-white/10 px-3 text-xs font-semibold text-white transition hover:bg-white/20"
                    >
                      {zoomed ? (
                        <>
                          <ZoomOut className="h-3.5 w-3.5" aria-hidden="true" />
                          <span className="hidden sm:inline">100%</span>
                        </>
                      ) : (
                        <>
                          <ZoomIn className="h-3.5 w-3.5" aria-hidden="true" />
                          <span className="hidden sm:inline">Zoom</span>
                        </>
                      )}
                    </button>
                    <Dialog.Close asChild>
                      <button
                        type="button"
                        aria-label="Close gallery lightbox"
                        className="inline-flex h-9 w-9 items-center justify-center rounded-[8px] border border-white/20 bg-white/10 text-white transition hover:bg-white/20"
                      >
                        <X className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </Dialog.Close>
                  </div>
                </div>

                {/* Main Stage */}
                <div
                  className="relative flex flex-1 items-center justify-center overflow-auto p-4 sm:p-8"
                  onTouchStart={handleTouchStart}
                  onTouchEnd={handleTouchEnd}
                >
                  {count > 1 ? (
                    <button
                      type="button"
                      onClick={goPrev}
                      aria-label="Previous image"
                      className="absolute left-3 top-1/2 z-10 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/25 bg-inverse/85 text-white transition hover:bg-inverse sm:left-6"
                    >
                      <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                    </button>
                  ) : null}

                  <div
                    className={`relative transition-transform duration-300 ${
                      zoomed ? "scale-150 cursor-zoom-out" : "cursor-zoom-in"
                    }`}
                    onClick={() => setZoomed((z) => !z)}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={activeItem.url}
                      alt={activeItem.altText}
                      className="max-h-[70vh] max-w-[90vw] rounded-lg object-contain shadow-modal"
                    />
                  </div>

                  {count > 1 ? (
                    <button
                      type="button"
                      onClick={goNext}
                      aria-label="Next image"
                      className="absolute right-3 top-1/2 z-10 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/25 bg-inverse/85 text-white transition hover:bg-inverse sm:right-6"
                    >
                      <ChevronRight className="h-5 w-5" aria-hidden="true" />
                    </button>
                  ) : null}
                </div>

                {/* Caption & Thumbnail Strip */}
                <div className="border-t border-white/15 bg-inverse/90 px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-6">
                  <div className="mx-auto flex max-w-4xl flex-col items-center gap-3">
                    {activeItem.caption ? (
                      <p className="text-center text-xs text-white/90">
                        {activeItem.caption}
                      </p>
                    ) : null}
                    {count > 1 ? (
                      <div className="flex max-w-full items-center gap-2 overflow-x-auto pb-1">
                        {visibleImages.map((img, idx) => (
                          <button
                            key={img.id}
                            type="button"
                            onClick={() => {
                              setZoomed(false);
                              setActiveIndex(idx);
                            }}
                            aria-label={`View image ${idx + 1}`}
                            className={`relative h-12 w-16 shrink-0 overflow-hidden rounded-md border transition ${
                              safeIndex === idx
                                ? "border-primary ring-2 ring-primary/60"
                                : "border-white/20 opacity-60 hover:opacity-100"
                            }`}
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={img.url}
                              alt={img.altText}
                              className="h-full w-full object-cover"
                            />
                          </button>
                        ))}
                      </div>
                    ) : null}
                  </div>
                </div>
              </>
            ) : null}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      {/* Accessible Radix On-Demand Video Walkthrough Modal (Zero Autoplay) */}
      <Dialog.Root
        open={Boolean(activeVideo)}
        onOpenChange={(open) => {
          if (!open) setActiveVideo(null);
        }}
      >
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-inverse/85 backdrop-blur-sm" />
          <Dialog.Content
            aria-label={`${projectName} walkthrough video`}
            aria-describedby={undefined}
            className="fixed left-1/2 top-1/2 z-50 w-[calc(100%-2rem)] max-w-3xl -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-xl border border-white/15 bg-inverse text-white shadow-modal focus:outline-none"
          >
            {activeVideo ? (
              <>
                <div className="flex items-center justify-between border-b border-white/15 px-5 py-3.5">
                  <div className="flex items-center gap-2">
                    <Film className="h-4 w-4 text-warm" aria-hidden="true" />
                    <Dialog.Title className="font-display text-sm font-bold text-white">
                      {activeVideo.caption || `${projectName} Walkthrough`}
                    </Dialog.Title>
                  </div>
                  <Dialog.Close asChild>
                    <button
                      type="button"
                      aria-label="Close video dialog"
                      className="rounded-[8px] border border-white/20 p-1.5 text-white hover:bg-white/10"
                    >
                      <X className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </Dialog.Close>
                </div>
                <div className="p-4">
                  <video
                    src={activeVideo.url}
                    controls
                    preload="metadata"
                    className="max-h-[65vh] w-full rounded-lg bg-black"
                  >
                    Your browser does not support embedded video playback.
                  </video>
                </div>
              </>
            ) : null}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  );
}

export { Expand, Maximize2 };
