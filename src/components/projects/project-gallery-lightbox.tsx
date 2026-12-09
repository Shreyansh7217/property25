"use client";

import * as React from "react";
import Image from "next/image";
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
import { MediaFallbackSurface } from "@/components/shared/marketplace-media";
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
 * Immersive Architectural Project Gallery & Accessible Fullscreen Lightbox (UI-12)
 * - Explicitly labels architectural renderings/elevations vs published property photos.
 * - Supports keyboard navigation (ArrowLeft, ArrowRight, Escape), zoom toggle,
 *   mobile touch swipe, and on-demand video walkthrough modal.
 */
export function ProjectGalleryLightbox({
  projectName,
  images,
  videos = [],
  badges,
}: ProjectGalleryLightboxProps) {
  const [activeIndex, setActiveIndex] = React.useState(0);
  const [lightboxOpen, setLightboxOpen] = React.useState(false);
  const [zoomed, setZoomed] = React.useState(false);
  const [activeVideo, setActiveVideo] = React.useState<ProjectGalleryItemDto | null>(null);
  const touchStartX = React.useRef<number | null>(null);

  const count = images.length;
  const safeIndex = count > 0 ? Math.min(activeIndex, count - 1) : 0;
  const activeItem = count > 0 ? images[safeIndex]! : null;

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
    if (!lightboxOpen && !activeVideo) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setLightboxOpen(false);
        setActiveVideo(null);
        setZoomed(false);
      } else if (lightboxOpen && event.key === "ArrowLeft") {
        goPrev();
      } else if (lightboxOpen && event.key === "ArrowRight") {
        goNext();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [lightboxOpen, activeVideo, goPrev, goNext]);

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

  if (count === 0) {
    return (
      <div className="relative aspect-[16/9] w-full overflow-hidden rounded-2xl border border-border bg-section">
        <MediaFallbackSurface
          variant="property"
          label={`${projectName} — Project imagery pending upload`}
        />
        {badges ? (
          <div className="absolute left-4 top-4 flex flex-wrap gap-2">{badges}</div>
        ) : null}
      </div>
    );
  }

  const secondaryThumbnails = images.slice(1, 5);

  return (
    <div className="space-y-3">
      {/* Desktop Mosaic / Mobile Swipeable Hero */}
      <div className="grid grid-cols-1 gap-2.5 overflow-hidden rounded-2xl border border-border bg-surface lg:grid-cols-12">
        {/* Primary Visual */}
        <div
          className={`group relative aspect-[16/10] w-full overflow-hidden bg-slate-900 ${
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
              className="relative block h-full w-full text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              <SafeMediaImage
                src={activeItem.url}
                alt={activeItem.altText}
                priority
                sizes="(max-width: 1024px) 100vw, 66vw"
                className="object-cover transition-transform duration-500 group-hover:scale-[1.02]"
              />
              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-slate-950/75 via-slate-950/25 to-transparent" />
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
              <Badge className="border border-white/20 bg-slate-950/75 text-[11px] font-medium text-white backdrop-blur-sm">
                {activeItem.mediaOriginLabel}
              </Badge>
            </div>
          ) : null}

          {/* Mobile & Multi-image prev/next arrows */}
          {count > 1 ? (
            <>
              <button
                type="button"
                onClick={goPrev}
                aria-label="Previous project image"
                className="absolute left-3 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-white/25 bg-slate-950/65 text-white transition hover:bg-slate-950/85"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={goNext}
                aria-label="Next project image"
                className="absolute right-3 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-white/25 bg-slate-950/65 text-white transition hover:bg-slate-950/85"
              >
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </>
          ) : null}

          {/* Bottom bar: Caption + Gallery & Video triggers */}
          <div className="absolute inset-x-3.5 bottom-3.5 flex flex-wrap items-end justify-between gap-2">
            <div className="min-w-0 max-w-xl">
              {activeItem?.caption ? (
                <p className="truncate text-xs font-medium text-white/95">
                  {activeItem.caption}
                </p>
              ) : null}
              <p className="text-[11px] text-slate-200">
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
                  className="h-8 gap-1.5 border-white/30 bg-slate-950/75 text-xs font-semibold text-white hover:bg-slate-900 hover:text-white"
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
                className="h-8 gap-1.5 border-white/30 bg-slate-950/75 text-xs font-semibold text-white hover:bg-slate-900 hover:text-white"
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
                  className={`group/thumb relative min-h-[120px] w-full overflow-hidden rounded-xl border bg-section text-left transition ${
                    isSelected
                      ? "border-accent ring-2 ring-accent/25"
                      : "border-border hover:border-slate-300"
                  }`}
                >
                  <SafeMediaImage
                    src={img.url}
                    alt={img.altText}
                    sizes="22vw"
                    className="object-cover transition-transform duration-300 group-hover/thumb:scale-[1.04]"
                  />
                  <span className="absolute bottom-2 left-2 rounded-md bg-slate-950/70 px-1.5 py-0.5 text-[10px] font-medium text-white">
                    {img.category === "ELEVATION" ? "Rendering" : "Photo"}
                  </span>
                  {isLastThumbWithMore ? (
                    <span className="absolute inset-0 flex items-center justify-center bg-slate-950/60 font-display text-sm font-bold text-white">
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
          {images.map((img, idx) => (
            <button
              key={img.id}
              type="button"
              role="tab"
              aria-selected={safeIndex === idx}
              onClick={() => setActiveIndex(idx)}
              className={`relative h-14 w-20 shrink-0 overflow-hidden rounded-lg border transition ${
                safeIndex === idx
                  ? "border-accent ring-2 ring-accent/25"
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

      {/* Accessible Fullscreen Image Lightbox */}
      {lightboxOpen && activeItem ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`${projectName} media gallery`}
          className="fixed inset-0 z-50 flex flex-col bg-slate-950/95 text-white backdrop-blur-sm"
        >
          {/* Top Bar */}
          <div className="flex items-center justify-between gap-3 border-b border-white/10 px-4 py-3 sm:px-6">
            <div className="min-w-0">
              <p className="truncate font-display text-sm font-bold text-white sm:text-base">
                {projectName}
              </p>
              <p className="text-xs text-slate-300">
                {activeItem.mediaOriginLabel} · Image {safeIndex + 1} of {count}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setZoomed((z) => !z)}
                aria-label={zoomed ? "Reset zoom" : "Zoom in image"}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/15 bg-white/10 px-3 text-xs font-semibold text-white transition hover:bg-white/20"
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
              <button
                type="button"
                onClick={() => {
                  setLightboxOpen(false);
                  setZoomed(false);
                }}
                aria-label="Close gallery lightbox"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 bg-white/10 text-white transition hover:bg-white/20"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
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
                className="absolute left-3 top-1/2 z-10 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-slate-900/80 text-white transition hover:bg-slate-800 sm:left-6"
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
                className="absolute right-3 top-1/2 z-10 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-slate-900/80 text-white transition hover:bg-slate-800 sm:right-6"
              >
                <ChevronRight className="h-5 w-5" aria-hidden="true" />
              </button>
            ) : null}
          </div>

          {/* Caption & Thumbnails */}
          <div className="border-t border-white/10 bg-slate-950/90 px-4 py-3 sm:px-6">
            <div className="mx-auto flex max-w-4xl flex-col items-center gap-3">
              {activeItem.caption ? (
                <p className="text-center text-xs text-slate-200">{activeItem.caption}</p>
              ) : null}
              {count > 1 ? (
                <div className="flex max-w-full items-center gap-2 overflow-x-auto pb-1">
                  {images.map((img, idx) => (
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
                          ? "border-accent ring-2 ring-accent/50"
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
        </div>
      ) : null}

      {/* On-Demand Video Walkthrough Modal (No Autoplay) */}
      {activeVideo ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`${projectName} walkthrough video`}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-sm"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setActiveVideo(null);
          }}
        >
          <div className="w-full max-w-3xl overflow-hidden rounded-2xl border border-white/15 bg-slate-950 text-white shadow-modal">
            <div className="flex items-center justify-between border-b border-white/10 px-5 py-3.5">
              <div className="flex items-center gap-2">
                <Film className="h-4 w-4 text-accent" aria-hidden="true" />
                <span className="font-display text-sm font-bold">
                  {activeVideo.caption || `${projectName} Walkthrough`}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setActiveVideo(null)}
                aria-label="Close video dialog"
                className="rounded-lg border border-white/15 p-1.5 text-white hover:bg-white/10"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <div className="p-4">
              <video
                src={activeVideo.url}
                controls
                preload="metadata"
                className="max-h-[65vh] w-full rounded-xl bg-black"
              >
                Your browser does not support embedded video playback.
              </video>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

export { Expand, Maximize2 };
