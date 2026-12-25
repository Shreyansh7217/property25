"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { ChevronLeft, ChevronRight, ImageIcon } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { Skeleton } from "@/components/ui/skeleton";
import { MediaFallbackSurface } from "@/components/shared/marketplace-media";
import type { PropertyMediaSummary } from "@/types";

export interface PropertyImageGalleryProps
  extends React.HTMLAttributes<HTMLDivElement> {
  media: readonly PropertyMediaSummary[];
  propertyTitle: string;
  href?: string;
  priority?: boolean;
  variant?: "grid" | "list" | "featured" | "compact";
}

function isNextOptimizableLocalAsset(url: string): boolean {
  const clean = url.trim();
  if (!clean.startsWith("/images/") || clean.startsWith("//") || clean.includes("..")) {
    return false;
  }
  // Route user-uploaded / protected property media through standard <img>
  // so cookie-gated or dynamically stored assets never fail Next's optimizer.
  if (clean.startsWith("/images/properties/")) {
    return false;
  }
  return true;
}

/**
 * Accessible, responsive property media gallery with clickable photography,
 * keyboard (ArrowLeft/ArrowRight) and horizontal touch swipe support,
 * multi-image dots/counter (hidden on single-image cards), and clean fallback.
 */
export function PropertyImageGallery({
  media,
  propertyTitle,
  href,
  priority = false,
  variant = "grid",
  className,
  ...props
}: PropertyImageGalleryProps) {
  const [activeIndex, setActiveIndex] = React.useState(0);
  const [isLoaded, setIsLoaded] = React.useState(false);
  const [hasError, setHasError] = React.useState(false);
  const touchStartRef = React.useRef<{ x: number; y: number } | null>(null);

  const safeIndex =
    media.length > 0 ? Math.min(activeIndex, media.length - 1) : 0;
  const currentMedia = media[safeIndex] ?? media[0];
  const hasMultiple = media.length > 1;

  React.useEffect(() => {
    setIsLoaded(false);
    setHasError(false);
  }, [safeIndex, currentMedia?.url]);

  const frameClass =
    variant === "list"
      ? "aspect-[16/10] w-full overflow-hidden md:aspect-auto md:h-full md:min-h-[224px]"
      : variant === "compact"
        ? "aspect-[16/9] w-full overflow-hidden"
        : "aspect-[16/10] w-full overflow-hidden";

  const goPrevious = React.useCallback(() => {
    if (media.length <= 1) return;
    setActiveIndex((prev) => (prev === 0 ? media.length - 1 : prev - 1));
  }, [media.length]);

  const goNext = React.useCallback(() => {
    if (media.length <= 1) return;
    setActiveIndex((prev) => (prev === media.length - 1 ? 0 : prev + 1));
  }, [media.length]);

  const handlePrevious = (event: React.MouseEvent) => {
    event.preventDefault();
    event.stopPropagation();
    goPrevious();
  };

  const handleNext = (event: React.MouseEvent) => {
    event.preventDefault();
    event.stopPropagation();
    goNext();
  };

  const handleDotClick = (event: React.MouseEvent, index: number) => {
    event.preventDefault();
    event.stopPropagation();
    setActiveIndex(index);
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (!hasMultiple) return;
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      goPrevious();
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      goNext();
    }
  };

  const handleTouchStart = (event: React.TouchEvent<HTMLDivElement>) => {
    if (!hasMultiple) return;
    const touch = event.touches[0];
    if (!touch) return;
    touchStartRef.current = { x: touch.clientX, y: touch.clientY };
  };

  const handleTouchEnd = (event: React.TouchEvent<HTMLDivElement>) => {
    if (!hasMultiple || !touchStartRef.current) return;
    const touch = event.changedTouches[0];
    if (!touch) return;
    const dx = touch.clientX - touchStartRef.current.x;
    const dy = touch.clientY - touchStartRef.current.y;
    touchStartRef.current = null;

    // Trigger slide change only for clearly intentional horizontal swipes
    if (Math.abs(dx) >= 42 && Math.abs(dx) > Math.abs(dy) * 1.25) {
      if (dx < 0) {
        goNext();
      } else {
        goPrevious();
      }
    }
  };

  if (media.length === 0) {
    const emptySurface = (
      <MediaFallbackSurface
        variant="property"
        label="Architectural media pending upload"
      />
    );

    return (
      <div className={cn("relative bg-surface-muted", frameClass, className)} {...props}>
        {href ? (
          <Link
            href={href}
            aria-label={`View ${propertyTitle}`}
            className="block h-full w-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
          >
            {emptySurface}
          </Link>
        ) : (
          emptySurface
        )}
      </div>
    );
  }

  const sizes =
    variant === "list"
      ? "(max-width: 768px) 100vw, 340px"
      : "(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw";

  const imageAlt = currentMedia?.altText?.trim() || propertyTitle;
  const mediaUrl = currentMedia?.url?.trim() || "";
  const showFallback = hasError || !mediaUrl;
  const canUseNextImage = mediaUrl.length > 0 && isNextOptimizableLocalAsset(mediaUrl);

  const mediaVisual = (
    <div className="relative h-full w-full">
      {!showFallback ? (
        canUseNextImage ? (
          <Image
            src={mediaUrl}
            alt={imageAlt}
            fill
            priority={priority}
            loading={priority ? undefined : "lazy"}
            sizes={sizes}
            className="object-cover transition-transform duration-500 ease-out group-hover/card:scale-[1.03] motion-reduce:transition-none motion-reduce:group-hover/card:scale-100"
            onLoad={() => setIsLoaded(true)}
            onError={() => setHasError(true)}
          />
        ) : (
          // Standard img for protected /api/property-media or external URLs
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={mediaUrl}
            alt={imageAlt}
            loading={priority ? "eager" : "lazy"}
            decoding="async"
            className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover/card:scale-[1.03] motion-reduce:transition-none motion-reduce:group-hover/card:scale-100"
            onLoad={() => setIsLoaded(true)}
            onError={() => setHasError(true)}
          />
        )
      ) : null}

      {!isLoaded && !showFallback ? (
        <Skeleton
          className="pointer-events-none absolute inset-0 rounded-none"
          aria-hidden="true"
        />
      ) : null}

      {showFallback ? (
        <MediaFallbackSurface
          variant="property"
          label="Property image unavailable"
          className="absolute inset-0"
        />
      ) : null}
    </div>
  );

  // Cap visible indicator dots to 5 for clean geometry on large galleries
  const dotCount = Math.min(media.length, 5);
  const dotWindowStart =
    media.length <= 5
      ? 0
      : Math.max(0, Math.min(safeIndex - 2, media.length - 5));

  return (
    <div
      className={cn(
        "group/gallery relative bg-surface-muted",
        frameClass,
        className
      )}
      onKeyDown={handleKeyDown}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      {...props}
    >
      {href ? (
        <Link
          href={href}
          aria-label={`View ${propertyTitle}`}
          className="block h-full w-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
        >
          {mediaVisual}
        </Link>
      ) : (
        mediaVisual
      )}

      {hasMultiple ? (
        <>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-foreground/60 via-foreground/20 to-transparent"
          />

          {/* Compact Slide Dots */}
          <div
            className="absolute bottom-2.5 left-1/2 z-10 flex -translate-x-1/2 items-center gap-1.5"
            role="tablist"
            aria-label={`Photo slides for ${propertyTitle}`}
          >
            {Array.from({ length: dotCount }).map((_, offset) => {
              const slideIdx = dotWindowStart + offset;
              const isActive = slideIdx === safeIndex;
              return (
                <button
                  key={slideIdx}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  aria-label={`Show photo ${slideIdx + 1} of ${media.length}`}
                  onClick={(event) => handleDotClick(event, slideIdx)}
                  className={cn(
                    "h-1.5 rounded-full transition-all duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white",
                    isActive
                      ? "w-4 bg-white shadow-subtle"
                      : "w-1.5 bg-white/65 hover:bg-white/90"
                  )}
                />
              );
            })}
          </div>

          {/* Multi-Image Counter */}
          <div
            aria-live="polite"
            className="pointer-events-none absolute bottom-2.5 right-3 z-10 flex items-center gap-1 rounded-md bg-foreground/80 px-2 py-0.5 text-[11px] font-semibold text-white tabular-nums backdrop-blur-sm"
          >
            <ImageIcon className="h-3 w-3" aria-hidden="true" />
            <span>
              {safeIndex + 1} / {media.length}
            </span>
          </div>

          {/* Carousel Controls (Sibling Buttons, Never Nested in Link) */}
          <button
            type="button"
            onClick={handlePrevious}
            aria-label="Previous property photo"
            className="absolute left-2.5 top-1/2 z-10 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full border border-border/70 bg-surface/95 text-foreground shadow-subtle transition-all duration-fast hover:bg-surface hover:text-primary focus:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:opacity-0 sm:group-hover/gallery:opacity-100 sm:group-focus-within/gallery:opacity-100"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={handleNext}
            aria-label="Next property photo"
            className="absolute right-2.5 top-1/2 z-10 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full border border-border/70 bg-surface/95 text-foreground shadow-subtle transition-all duration-fast hover:bg-surface hover:text-primary focus:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:opacity-0 sm:group-hover/gallery:opacity-100 sm:group-focus-within/gallery:opacity-100"
          >
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </>
      ) : null}
    </div>
  );
}
