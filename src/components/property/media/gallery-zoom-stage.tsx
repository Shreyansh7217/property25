"use client";

import * as React from "react";
import Image from "next/image";
import {
  clampPanOffset,
  shouldUseUnoptimizedImage,
} from "@/lib/media/media-utils";
import {
  GalleryImageErrorState,
  GalleryImageLoadingState,
} from "@/components/property/media/gallery-states";
import { cn } from "@/lib/utils/cn";

export const ZOOM_LEVELS = [1, 1.75, 2.5] as const;

export interface GalleryZoomStageProps {
  mediaId: string;
  src: string;
  alt: string;
  zoom: number;
  onZoomChange: (nextZoom: number) => void;
  onSwipePrev?: () => void;
  onSwipeNext?: () => void;
  onClose?: () => void;
  tone?: "dark" | "light";
  sizes?: string;
  className?: string;
}

/**
 * Interactive photography & architectural floor plan viewing stage.
 * Supports:
 * - Multi-step zoom (1x / 1.75x / 2.5x) via controls, double-click, double-tap, or 2-finger pinch
 * - Clamped pointer drag & touch pan while zoomed (zero viewport overflow)
 * - Natural horizontal touch swipe for prev/next navigation at 1x zoom
 * - Per-image loading shimmer + independent retry recovery on broken images
 * - Preserves full original image proportions (`object-contain`) with zero cropping
 */
export function GalleryZoomStage({
  mediaId,
  src,
  alt,
  zoom,
  onZoomChange,
  onSwipePrev,
  onSwipeNext,
  onClose,
  tone = "dark",
  sizes = "95vw",
  className,
}: GalleryZoomStageProps) {
  const stageRef = React.useRef<HTMLDivElement | null>(null);
  const [pan, setPan] = React.useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = React.useState(false);
  const [isLoaded, setIsLoaded] = React.useState(false);
  const [hasError, setHasError] = React.useState(false);
  const [retryToken, setRetryToken] = React.useState(0);

  const dragOriginRef = React.useRef<{
    startX: number;
    startY: number;
    basePanX: number;
    basePanY: number;
  } | null>(null);
  const swipeOriginRef = React.useRef<{ x: number; y: number } | null>(null);
  const pinchOriginRef = React.useRef<{ dist: number; startZoom: number } | null>(null);
  const lastTapRef = React.useRef<number>(0);

  // Reset pan, loading, and error cleanly when active slide changes
  React.useEffect(() => {
    setPan({ x: 0, y: 0 });
    setIsLoaded(false);
    setHasError(false);
    setRetryToken(0);
    setIsDragging(false);
    dragOriginRef.current = null;
    swipeOriginRef.current = null;
    pinchOriginRef.current = null;
  }, [mediaId, src]);

  // Reset pan whenever zoom returns to 1x, or re-clamp if zoom decreases
  React.useEffect(() => {
    if (zoom <= 1) {
      setPan({ x: 0, y: 0 });
      return;
    }
    const rect = stageRef.current?.getBoundingClientRect();
    if (rect) {
      setPan((prev) => clampPanOffset(prev.x, prev.y, zoom, rect.width, rect.height));
    }
  }, [zoom]);

  const toggleQuickZoom = React.useCallback(() => {
    if (zoom > 1) {
      onZoomChange(1);
    } else {
      onZoomChange(2);
    }
  }, [zoom, onZoomChange]);

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (zoom <= 1 || event.pointerType === "touch") return;
    if (event.button !== 0) return;
    event.preventDefault();
    setIsDragging(true);
    dragOriginRef.current = {
      startX: event.clientX,
      startY: event.clientY,
      basePanX: pan.x,
      basePanY: pan.y,
    };
    event.currentTarget.setPointerCapture?.(event.pointerId);
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging || !dragOriginRef.current || zoom <= 1) return;
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect) return;
    const nextX = dragOriginRef.current.basePanX + (event.clientX - dragOriginRef.current.startX);
    const nextY = dragOriginRef.current.basePanY + (event.clientY - dragOriginRef.current.startY);
    setPan(clampPanOffset(nextX, nextY, zoom, rect.width, rect.height));
  };

  const handlePointerUp = () => {
    setIsDragging(false);
    dragOriginRef.current = null;
  };

  const handleTouchStart = (event: React.TouchEvent<HTMLDivElement>) => {
    if (event.touches.length === 2) {
      const [t1, t2] = [event.touches[0]!, event.touches[1]!];
      const dist = Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);
      pinchOriginRef.current = { dist, startZoom: zoom };
      swipeOriginRef.current = null;
      dragOriginRef.current = null;
      return;
    }

    if (event.touches.length === 1) {
      const t = event.touches[0]!;
      const now = Date.now();
      if (now - lastTapRef.current < 280) {
        lastTapRef.current = 0;
        toggleQuickZoom();
        return;
      }
      lastTapRef.current = now;

      if (zoom > 1) {
        dragOriginRef.current = {
          startX: t.clientX,
          startY: t.clientY,
          basePanX: pan.x,
          basePanY: pan.y,
        };
      } else {
        swipeOriginRef.current = { x: t.clientX, y: t.clientY };
      }
    }
  };

  const handleTouchMove = (event: React.TouchEvent<HTMLDivElement>) => {
    if (event.touches.length === 2 && pinchOriginRef.current) {
      const [t1, t2] = [event.touches[0]!, event.touches[1]!];
      const dist = Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);
      if (pinchOriginRef.current.dist > 0) {
        const ratio = dist / pinchOriginRef.current.dist;
        const clamped = Math.max(
          1,
          Math.min(2.5, Number((pinchOriginRef.current.startZoom * ratio).toFixed(2)))
        );
        onZoomChange(clamped);
      }
      return;
    }

    if (event.touches.length === 1 && zoom > 1 && dragOriginRef.current) {
      const t = event.touches[0]!;
      const rect = stageRef.current?.getBoundingClientRect();
      if (!rect) return;
      const nextX = dragOriginRef.current.basePanX + (t.clientX - dragOriginRef.current.startX);
      const nextY = dragOriginRef.current.basePanY + (t.clientY - dragOriginRef.current.startY);
      setPan(clampPanOffset(nextX, nextY, zoom, rect.width, rect.height));
    }
  };

  const handleTouchEnd = (event: React.TouchEvent<HTMLDivElement>) => {
    pinchOriginRef.current = null;
    dragOriginRef.current = null;

    if (swipeOriginRef.current && zoom <= 1) {
      const t = event.changedTouches[0];
      if (t) {
        const deltaX = t.clientX - swipeOriginRef.current.x;
        const deltaY = t.clientY - swipeOriginRef.current.y;
        if (Math.abs(deltaX) > 42 && Math.abs(deltaX) > Math.abs(deltaY)) {
          if (deltaX > 0) {
            onSwipePrev?.();
          } else {
            onSwipeNext?.();
          }
        }
      }
    }
    swipeOriginRef.current = null;
  };

  const handleRetry = () => {
    setHasError(false);
    setIsLoaded(false);
    setRetryToken((prev) => prev + 1);
  };

  const effectiveSrc =
    retryToken > 0
      ? `${src}${src.includes("?") ? "&" : "?"}_retry=${retryToken}`
      : src;

  return (
    <div
      ref={stageRef}
      data-testid="gallery-zoom-stage"
      data-zoom={zoom}
      onDoubleClick={toggleQuickZoom}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      className={cn(
        "relative h-full w-full select-none overflow-hidden",
        zoom > 1
          ? isDragging
            ? "cursor-grabbing touch-none"
            : "cursor-grab touch-none"
          : "cursor-zoom-in touch-pan-y",
        tone === "dark" ? "bg-[#0F161E]" : "bg-warm/30",
        className
      )}
    >
      {hasError ? (
        <GalleryImageErrorState
          tone={tone}
          onRetry={handleRetry}
          onNext={onSwipeNext}
          onClose={onClose}
        />
      ) : (
        <>
          {!isLoaded ? (
            <GalleryImageLoadingState
              tone={tone}
              label={`Loading ${alt}`}
            />
          ) : null}

          <div
            className={cn(
              "relative h-full w-full will-change-transform",
              !isDragging && "transition-transform duration-200 ease-out motion-reduce:transition-none"
            )}
            style={{
              transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
            }}
          >
            <Image
              key={`${mediaId}-${retryToken}`}
              src={effectiveSrc}
              alt={alt}
              fill
              priority
              sizes={sizes}
              unoptimized={shouldUseUnoptimizedImage(src) || retryToken > 0}
              draggable={false}
              onLoad={() => setIsLoaded(true)}
              onError={() => {
                setHasError(true);
                setIsLoaded(true);
              }}
              className={cn(
                "object-contain transition-opacity duration-200 motion-reduce:transition-none",
                tone === "light" ? "p-3 sm:p-6" : "p-2 sm:p-4",
                isLoaded ? "opacity-100" : "opacity-0"
              )}
            />
          </div>
        </>
      )}
    </div>
  );
}
