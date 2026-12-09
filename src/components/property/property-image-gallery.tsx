"use client";

import * as React from "react";
import Image from "next/image";
import { ChevronLeft, ChevronRight, ImageIcon } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { Skeleton } from "@/components/ui/skeleton";
import { MediaFallbackSurface } from "@/components/shared/marketplace-media";
import type { PropertyMediaSummary } from "@/types";

export interface PropertyImageGalleryProps
  extends React.HTMLAttributes<HTMLDivElement> {
  media: readonly PropertyMediaSummary[];
  propertyTitle: string;
  variant?: "grid" | "list" | "featured" | "compact";
}

/**
 * Accessible, responsive property media gallery with keyboard & touch-friendly
 * image switching and clean fallback when no images are uploaded.
 */
export function PropertyImageGallery({
  media,
  propertyTitle,
  variant = "grid",
  className,
  ...props
}: PropertyImageGalleryProps) {
  const [activeIndex, setActiveIndex] = React.useState(0);
  const [isLoaded, setIsLoaded] = React.useState(false);
  const [hasError, setHasError] = React.useState(false);

  React.useEffect(() => {
    setIsLoaded(false);
    setHasError(false);
  }, [activeIndex]);

  const frameClass =
    variant === "list"
      ? "aspect-[16/10] w-full overflow-hidden rounded-t-xl md:aspect-auto md:h-full md:min-h-[240px] md:rounded-l-xl md:rounded-tr-none"
      : variant === "compact"
        ? "aspect-[16/9] w-full overflow-hidden rounded-t-xl"
        : "aspect-[16/10] w-full overflow-hidden rounded-t-xl";

  if (media.length === 0) {
    return (
      <div className={cn(frameClass, className)} {...props}>
        <MediaFallbackSurface
          variant="property"
          label="Architectural media pending upload"
        />
      </div>
    );
  }

  const currentMedia = media[activeIndex] ?? media[0];

  const handlePrevious = (event: React.MouseEvent) => {
    event.preventDefault();
    event.stopPropagation();
    setActiveIndex((prev) => (prev === 0 ? media.length - 1 : prev - 1));
  };

  const handleNext = (event: React.MouseEvent) => {
    event.preventDefault();
    event.stopPropagation();
    setActiveIndex((prev) => (prev === media.length - 1 ? 0 : prev + 1));
  };

  return (
    <div
      className={cn(
        "group relative bg-surface-muted",
        frameClass,
        className
      )}
      {...props}
    >
      {currentMedia && !hasError ? (
        <Image
          src={currentMedia.url}
          alt={currentMedia.altText || propertyTitle}
          fill
          loading="lazy"
          sizes={
            variant === "list"
              ? "(max-width: 768px) 100vw, 340px"
              : "(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
          }
          className="object-cover transition-transform duration-300 group-hover:scale-[1.02]"
          onLoad={() => setIsLoaded(true)}
          onError={() => setHasError(true)}
        />
      ) : null}

      {!isLoaded && !hasError ? (
        <Skeleton className="absolute inset-0 rounded-none" aria-hidden="true" />
      ) : null}

      {hasError ? (
        <MediaFallbackSurface
          variant="property"
          label="Property image unavailable"
          className="absolute inset-0"
        />
      ) : null}

      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/50 to-transparent" />

      <div className="absolute bottom-2.5 right-3 flex items-center gap-1 rounded-md bg-foreground/80 px-2 py-0.5 text-[11px] font-medium text-background backdrop-blur-sm">
        <ImageIcon className="h-3 w-3" aria-hidden="true" />
        <span>
          {activeIndex + 1} / {media.length}
        </span>
      </div>

      {media.length > 1 ? (
        <>
          <button
            type="button"
            onClick={handlePrevious}
            aria-label="Previous property photo"
            className="absolute left-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-surface/90 text-primary opacity-90 shadow-subtle transition-opacity hover:bg-surface focus:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:opacity-0 sm:group-hover:opacity-100"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={handleNext}
            aria-label="Next property photo"
            className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-surface/90 text-primary opacity-90 shadow-subtle transition-opacity hover:bg-surface focus:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:opacity-0 sm:group-hover:opacity-100"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </>
      ) : null}
    </div>
  );
}

