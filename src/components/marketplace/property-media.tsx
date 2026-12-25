"use client";

import * as React from "react";
import Image from "next/image";
import { ChevronLeft, ChevronRight, Expand, ImageIcon } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";

export interface PropertyMediaItem {
  id: string;
  url: string;
  alt: string;
  caption?: string;
}

export interface PropertyImageProps {
  src?: string | null;
  alt: string;
  aspect?: "16/10" | "16/9" | "4/3" | "square" | "fill";
  priority?: boolean;
  sizes?: string;
  fallbackLabel?: string;
  /** Bypasses Next.js image optimizer when rendering protected local/API media routes */
  unoptimized?: boolean;
  hoverZoom?: boolean;
  className?: string;
}

/**
 * Aspect-ratio-locked property image with neutral loading skeleton and honest
 * missing/error fallback (never substitutes fake stock photos for missing listings).
 */
export function PropertyImage({
  src,
  alt,
  aspect = "16/10",
  priority = false,
  sizes = "(max-width: 768px) 100vw, (max-width: 1280px) 50vw, 33vw",
  fallbackLabel = "Property photograph unavailable",
  unoptimized = false,
  hoverZoom = false,
  className,
}: PropertyImageProps) {
  const [loaded, setLoaded] = React.useState(false);
  const [failed, setFailed] = React.useState(false);

  React.useEffect(() => {
    setLoaded(false);
    setFailed(false);
  }, [src]);

  const aspectClass =
    aspect === "fill"
      ? "h-full w-full"
      : aspect === "16/9"
        ? "aspect-video w-full"
        : aspect === "4/3"
          ? "aspect-[4/3] w-full"
          : aspect === "square"
            ? "aspect-square w-full"
            : "aspect-[16/10] w-full";

  const trimmedSrc = src?.trim() ?? "";
  const shouldBypassOptimization =
    unoptimized ||
    trimmedSrc.startsWith("/api/property-media/") ||
    trimmedSrc.startsWith("/images/properties/");

  if (!trimmedSrc || failed) {
    return (
      <div
        role="img"
        aria-label={alt || fallbackLabel}
        className={cn(
          "relative flex flex-col items-center justify-center overflow-hidden bg-surface-muted p-4 text-center",
          aspectClass,
          className
        )}
      >
        <div className="flex size-10 items-center justify-center rounded-lg border border-border bg-surface text-slate-blue-700 shadow-subtle">
          <ImageIcon className="size-5" aria-hidden="true" />
        </div>
        <span className="mt-2 max-w-[200px] text-xs font-medium text-muted-foreground">
          {fallbackLabel}
        </span>
      </div>
    );
  }

  return (
    <div className={cn("relative overflow-hidden bg-surface-muted", aspectClass, className)}>
      {!loaded ? <Skeleton className="absolute inset-0 rounded-none" /> : null}
      <Image
        src={trimmedSrc}
        alt={alt}
        fill
        priority={priority}
        loading={priority ? undefined : "lazy"}
        unoptimized={shouldBypassOptimization}
        sizes={sizes}
        onLoad={() => setLoaded(true)}
        onError={() => setFailed(true)}
        className={cn(
          "object-cover transition-transform duration-300 motion-reduce:transition-none",
          hoverZoom && "group-hover:scale-[1.03] motion-reduce:group-hover:scale-100",
          loaded ? "opacity-100" : "opacity-0"
        )}
      />
    </div>
  );
}

export interface ImageCarouselProps {
  images: readonly PropertyMediaItem[];
  activeIndex?: number;
  defaultIndex?: number;
  onActiveIndexChange?: (index: number) => void;
  onOpenFullscreen?: (index: number) => void;
  aspect?: "16/10" | "16/9" | "4/3";
  priorityFirst?: boolean;
  label?: string;
  className?: string;
}

/**
 * Accessible property image carousel supporting visible Prev/Next controls,
 * touch swipe, keyboard ArrowLeft/ArrowRight navigation, image counter,
 * no autoplay, and clean reduced-motion behavior.
 */
export function ImageCarousel({
  images,
  activeIndex,
  defaultIndex = 0,
  onActiveIndexChange,
  onOpenFullscreen,
  aspect = "16/10",
  priorityFirst = false,
  label = "Property photo carousel",
  className,
}: ImageCarouselProps) {
  const isControlled = activeIndex !== undefined;
  const [internalIndex, setInternalIndex] = React.useState(defaultIndex);
  const current = Math.max(
    0,
    Math.min(Math.max(0, images.length - 1), isControlled ? activeIndex : internalIndex)
  );
  const pointerStartX = React.useRef<number | null>(null);

  const goTo = (nextIndex: number) => {
    const clamped = Math.max(0, Math.min(images.length - 1, nextIndex));
    if (!isControlled) setInternalIndex(clamped);
    onActiveIndexChange?.(clamped);
  };

  if (images.length === 0) {
    return (
      <PropertyImage
        src={null}
        alt={label}
        aspect={aspect}
        className={cn("rounded-xl border border-border", className)}
      />
    );
  }

  const currentImage = images[current] ?? images[0];
  const hasMultiple = images.length > 1;
  const canPrev = current > 0;
  const canNext = current < images.length - 1;

  return (
    <div
      role="region"
      aria-roledescription="carousel"
      aria-label={label}
      tabIndex={0}
      onKeyDown={(event) => {
        if (event.key === "ArrowLeft" && canPrev) {
          event.preventDefault();
          goTo(current - 1);
        } else if (event.key === "ArrowRight" && canNext) {
          event.preventDefault();
          goTo(current + 1);
        }
      }}
      onTouchStart={(event) => {
        pointerStartX.current = event.touches[0]?.clientX ?? null;
      }}
      onTouchEnd={(event) => {
        if (pointerStartX.current === null) return;
        const endX = event.changedTouches[0]?.clientX ?? pointerStartX.current;
        const delta = endX - pointerStartX.current;
        pointerStartX.current = null;
        if (delta > 40 && canPrev) goTo(current - 1);
        else if (delta < -40 && canNext) goTo(current + 1);
      }}
      className={cn(
        "relative overflow-hidden rounded-xl border border-border bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
        className
      )}
    >
      {currentImage ? (
        <PropertyImage
          src={currentImage.url}
          alt={currentImage.alt}
          aspect={aspect}
          priority={priorityFirst && current === 0}
        />
      ) : null}

      {hasMultiple ? (
        <>
          <button
            type="button"
            disabled={!canPrev}
            aria-label="Previous image"
            onClick={() => goTo(current - 1)}
            className="absolute left-2.5 top-1/2 z-10 inline-flex size-10 -translate-y-1/2 items-center justify-center rounded-full border border-border/80 bg-surface/95 text-foreground shadow-subtle transition-colors hover:bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ChevronLeft className="size-5" aria-hidden="true" />
          </button>
          <button
            type="button"
            disabled={!canNext}
            aria-label="Next image"
            onClick={() => goTo(current + 1)}
            className="absolute right-2.5 top-1/2 z-10 inline-flex size-10 -translate-y-1/2 items-center justify-center rounded-full border border-border/80 bg-surface/95 text-foreground shadow-subtle transition-colors hover:bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ChevronRight className="size-5" aria-hidden="true" />
          </button>
        </>
      ) : null}

      <div className="absolute bottom-2.5 left-2.5 right-2.5 z-10 flex items-center justify-between gap-2">
        <span
          aria-live="polite"
          className="rounded-md bg-inverse/85 px-2.5 py-1 text-xs font-semibold tabular-nums text-inverse-foreground"
        >
          {current + 1} / {images.length}
        </span>

        {onOpenFullscreen ? (
          <button
            type="button"
            aria-label="Open fullscreen image gallery"
            onClick={() => onOpenFullscreen(current)}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-md bg-inverse/85 px-3 text-xs font-semibold text-inverse-foreground transition-colors hover:bg-inverse focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Expand className="size-3.5" aria-hidden="true" />
            <span>View Gallery</span>
          </button>
        ) : null}
      </div>
    </div>
  );
}

export interface FullscreenGalleryProps {
  images: readonly PropertyMediaItem[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialIndex?: number;
  title?: string;
}

/**
 * Accessible Radix Dialog-backed fullscreen property gallery with keyboard
 * Arrow/Escape navigation, swipe support, thumbnail strip, and automatic focus restoration.
 */
export function FullscreenGallery({
  images,
  open,
  onOpenChange,
  initialIndex = 0,
  title = "Property Photo Gallery",
}: FullscreenGalleryProps) {
  const [index, setIndex] = React.useState(initialIndex);
  const touchStartX = React.useRef<number | null>(null);

  React.useEffect(() => {
    if (open) {
      setIndex(Math.max(0, Math.min(Math.max(0, images.length - 1), initialIndex)));
    }
  }, [images.length, initialIndex, open]);

  const canPrev = index > 0;
  const canNext = index < images.length - 1;
  const current = images[index] ?? images[0];

  const handleKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === "ArrowLeft" && canPrev) {
      event.preventDefault();
      setIndex((prev) => prev - 1);
    } else if (event.key === "ArrowRight" && canNext) {
      event.preventDefault();
      setIndex((prev) => prev + 1);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        closeLabel="Close gallery"
        onKeyDown={handleKeyDown}
        className="max-w-4xl gap-4 p-4 sm:p-6"
      >
        <div className="pr-10">
          <DialogTitle className="font-display text-lg font-bold text-foreground">
            {title}
          </DialogTitle>
          <DialogDescription className="mt-0.5 text-xs tabular-nums text-muted-foreground">
            {images.length > 0
              ? `Photo ${index + 1} of ${images.length}${current?.caption ? ` · ${current.caption}` : ""}`
              : "No photos available"}
          </DialogDescription>
        </div>

        <div
          onTouchStart={(event) => {
            touchStartX.current = event.touches[0]?.clientX ?? null;
          }}
          onTouchEnd={(event) => {
            if (touchStartX.current === null) return;
            const delta = (event.changedTouches[0]?.clientX ?? touchStartX.current) - touchStartX.current;
            touchStartX.current = null;
            if (delta > 40 && canPrev) setIndex((prev) => prev - 1);
            else if (delta < -40 && canNext) setIndex((prev) => prev + 1);
          }}
          className="relative overflow-hidden rounded-lg border border-border bg-inverse/95"
        >
          {current ? (
            <PropertyImage
              src={current.url}
              alt={current.alt}
              aspect="16/10"
              sizes="(max-width: 1024px) 100vw, 880px"
              priority
            />
          ) : null}

          {images.length > 1 ? (
            <>
              <button
                type="button"
                disabled={!canPrev}
                aria-label="Previous photo"
                onClick={() => setIndex((prev) => prev - 1)}
                className="absolute left-3 top-1/2 z-10 inline-flex size-11 -translate-y-1/2 items-center justify-center rounded-full border border-border bg-surface/95 text-foreground shadow-subtle hover:bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40"
              >
                <ChevronLeft className="size-5" aria-hidden="true" />
              </button>
              <button
                type="button"
                disabled={!canNext}
                aria-label="Next photo"
                onClick={() => setIndex((prev) => prev + 1)}
                className="absolute right-3 top-1/2 z-10 inline-flex size-11 -translate-y-1/2 items-center justify-center rounded-full border border-border bg-surface/95 text-foreground shadow-subtle hover:bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40"
              >
                <ChevronRight className="size-5" aria-hidden="true" />
              </button>
            </>
          ) : null}
        </div>

        {images.length > 1 ? (
          <div
            role="tablist"
            aria-label="Gallery thumbnails"
            className="flex gap-2 overflow-x-auto pb-1"
          >
            {images.map((item, idx) => {
              const selected = idx === index;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  aria-label={`View photo ${idx + 1}: ${item.alt}`}
                  onClick={() => setIndex(idx)}
                  className={cn(
                    "relative h-14 w-20 shrink-0 overflow-hidden rounded-md border-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    selected ? "border-primary" : "border-transparent opacity-70 hover:opacity-100"
                  )}
                >
                  <PropertyImage src={item.url} alt="" aspect="fill" sizes="80px" />
                </button>
              );
            })}
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
