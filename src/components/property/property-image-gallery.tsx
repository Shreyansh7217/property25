"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { Camera, ChevronLeft, ChevronRight, ImageOff, LockKeyhole } from "lucide-react";
import { useSettledImage } from "@/components/ui/use-settled-image";
import { isStockImage } from "@/lib/home/homepage-inventory";
import { cn } from "@/lib/utils/cn";
import { Skeleton } from "@/components/ui/skeleton";
import { usePropertyMediaAccess } from "@/components/property/property-media-access";
import {
  illustrationAlt,
  illustrationUrl,
  protectedPhotoUrl,
  resolveCardMedia,
  type IllustrationKind,
} from "@/lib/property/listing-media";
import type { PropertyMediaSummary } from "@/types";

export interface PropertyImageGalleryProps
  extends React.HTMLAttributes<HTMLDivElement> {
  media: readonly PropertyMediaSummary[];
  propertyTitle: string;
  href?: string;
  priority?: boolean;
  variant?: "grid" | "list" | "featured" | "compact";
  /** Drawing shown when there is no photo this visitor may see. */
  illustration?: IllustrationKind;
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

/** The drawing of the property type, with a plain statement of why there is no photograph. */
function IllustrationSurface({
  kind,
  priority,
  icon: Icon,
  note,
}: {
  kind: IllustrationKind;
  priority: boolean;
  icon: typeof Camera;
  note: string;
}) {
  return (
    <div className="relative h-full w-full">
      {/* Already the right size and format, so it skips the image optimiser. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={illustrationUrl(kind)}
        alt={illustrationAlt(kind)}
        width={960}
        height={600}
        loading={priority ? "eager" : "lazy"}
        fetchPriority={priority ? "high" : undefined}
        decoding="async"
        className="absolute inset-0 h-full w-full object-cover"
      />
      <span className="absolute bottom-2.5 left-2.5 z-10 inline-flex max-w-[calc(100%-1.25rem)] items-center gap-1.5 rounded-md bg-foreground/85 px-2 py-1 text-xs font-medium text-white">
        <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span className="truncate">{note}</span>
      </span>
    </div>
  );
}

/**
 * Card photographs: one image at a time, moved by arrows, swipe or arrow keys. Only the photo on
 * screen is requested; the next one starts loading when the visitor shows interest in the card.
 */
export function PropertyImageGallery({
  media: listedMedia,
  propertyTitle,
  href,
  priority = false,
  variant = "grid",
  illustration = "apartment",
  className,
  ...props
}: PropertyImageGalleryProps) {
  const access = usePropertyMediaAccess();
  const { photos: media, lockedCount } = React.useMemo(
    () => resolveCardMedia(listedMedia, access),
    [listedMedia, access]
  );
  const [activeIndex, setActiveIndex] = React.useState(0);
  const [isLoaded, setIsLoaded] = React.useState(false);
  const [hasError, setHasError] = React.useState(false);
  const [preloadNext, setPreloadNext] = React.useState(false);
  const touchStartRef = React.useRef<{ x: number; y: number } | null>(null);

  const safeIndex =
    media.length > 0 ? Math.min(activeIndex, media.length - 1) : 0;
  const currentMedia = media[safeIndex] ?? media[0];
  const hasMultiple = media.length > 1;

  React.useEffect(() => {
    setIsLoaded(false);
    setHasError(false);
  }, [safeIndex, currentMedia?.url]);
  // Must stay below the reset above, or the reset would undo it.
  const imageRef = useSettledImage(currentMedia && `${safeIndex}:${currentMedia.url || currentMedia.id}`, {
    onLoad: () => setIsLoaded(true),
    onError: () => setHasError(true),
  });

  const frameClass =
    variant === "list"
      ? "aspect-[16/10] w-full overflow-hidden md:aspect-auto md:h-full md:min-h-[236px]"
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
    const emptyNote =
      lockedCount > 0
        ? `${lockedCount} ${lockedCount === 1 ? "photo" : "photos"} · ${access === "phone" ? "Add your mobile number to view" : "Sign in to view"}`
        : "No photos added yet";
    const emptySurface = (
      <IllustrationSurface
        kind={illustration}
        priority={priority}
        icon={lockedCount > 0 ? LockKeyhole : Camera}
        note={emptyNote}
      />
    );

    return (
      <div className={cn("relative bg-surface-muted", frameClass, className)} {...props}>
        {href ? (
          <Link
            href={href}
            aria-label={`View ${propertyTitle}. ${emptyNote}`}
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
  const cardWidth = variant === "list" || variant === "compact" ? 480 : 800;
  const urlFor = (item?: PropertyMediaSummary) =>
    item?.isIllustration ? protectedPhotoUrl(item.id, cardWidth) : item?.url?.trim() || "";
  const mediaUrl = urlFor(currentMedia);
  const nextUrl = hasMultiple ? urlFor(media[(safeIndex + 1) % media.length]) : "";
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
            className="object-cover transition-transform duration-300 ease-out group-hover/card:scale-[1.03] motion-reduce:transition-none motion-reduce:group-hover/card:scale-100"
            onLoad={() => setIsLoaded(true)}
            onError={() => setHasError(true)}
          />
        ) : (
          // Standard img for protected /api/property-media or external URLs
          // eslint-disable-next-line @next/next/no-img-element
          <img
            ref={imageRef}
            src={mediaUrl}
            alt={imageAlt}
            loading={priority ? "eager" : "lazy"}
            fetchPriority={priority ? "high" : undefined}
            decoding="async"
            className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover/card:scale-[1.03] motion-reduce:transition-none motion-reduce:group-hover/card:scale-100"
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
        <div className="absolute inset-0">
          <IllustrationSurface kind={illustration} priority={false} icon={ImageOff} note="Photo could not be loaded" />
        </div>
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
      onPointerEnter={hasMultiple ? () => setPreloadNext(true) : undefined}
      onFocus={hasMultiple ? () => setPreloadNext(true) : undefined}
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

      {!showFallback && isStockImage(currentMedia?.url) ? (
        <p className="pointer-events-none absolute bottom-3 left-3 z-10 rounded bg-slate-blue-950/80 px-2 py-0.5 text-xs text-white">
          Representative image
        </p>
      ) : null}

      {hasMultiple ? (
        <>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-foreground/60 via-foreground/20 to-transparent"
          />

          {preloadNext && nextUrl && nextUrl !== mediaUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={nextUrl} alt="" aria-hidden="true" className="hidden" />
          ) : null}

          {/* Compact Slide Dots */}
          <div
            className="absolute bottom-1 left-1/2 z-10 flex -translate-x-1/2 items-center"
            role="group"
            aria-label={`Photos of ${propertyTitle}`}
          >
            {Array.from({ length: dotCount }).map((_, offset) => {
              const slideIdx = dotWindowStart + offset;
              const isActive = slideIdx === safeIndex;
              return (
                <button
                  key={slideIdx}
                  type="button"
                  aria-current={isActive || undefined}
                  aria-label={`Show photo ${slideIdx + 1} of ${media.length}`}
                  onClick={(event) => handleDotClick(event, slideIdx)}
                  className="group/dot flex h-6 min-w-4 items-center justify-center px-1 focus-visible:outline-none"
                >
                  <span
                    className={cn(
                      "h-1.5 rounded-full transition-[width,background-color] duration-fast group-focus-visible/dot:ring-2 group-focus-visible/dot:ring-white motion-reduce:transition-none",
                      isActive ? "w-4 bg-white" : "w-1.5 bg-white/65 group-hover/dot:bg-white"
                    )}
                  />
                </button>
              );
            })}
          </div>

          {/* Multi-Image Counter */}
          <div
            aria-live="polite"
            className="pointer-events-none absolute bottom-2.5 right-3 z-10 flex items-center gap-1 rounded-md bg-foreground/80 px-2 py-0.5 text-xs font-semibold text-white tabular-nums backdrop-blur-sm"
          >
            <Camera className="h-3 w-3" aria-hidden="true" />
            <span>
              {safeIndex + 1} / {media.length}
            </span>
          </div>

          {/* Carousel Controls (Sibling Buttons, Never Nested in Link) */}
          <button
            type="button"
            onClick={handlePrevious}
            aria-label="Previous property photo"
            className="absolute left-2.5 top-1/2 z-10 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-border/70 bg-surface/95 text-foreground shadow-subtle transition-all duration-fast hover:bg-surface hover:text-primary focus:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:opacity-0 sm:group-hover/gallery:opacity-100 sm:group-focus-within/gallery:opacity-100"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={handleNext}
            aria-label="Next property photo"
            className="absolute right-2.5 top-1/2 z-10 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-border/70 bg-surface/95 text-foreground shadow-subtle transition-all duration-fast hover:bg-surface hover:text-primary focus:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:opacity-0 sm:group-hover/gallery:opacity-100 sm:group-focus-within/gallery:opacity-100"
          >
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </>
      ) : null}
    </div>
  );
}
