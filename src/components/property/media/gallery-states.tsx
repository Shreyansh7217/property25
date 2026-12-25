"use client";

import * as React from "react";
import { ImageOff, RefreshCw, ChevronRight, X, Film, Layers } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils/cn";

export interface GalleryImageLoadingStateProps {
  tone?: "light" | "dark";
  label?: string;
  className?: string;
}

/**
 * Restrained neutral shimmer overlay shown while a full-resolution photo or floor plan decodes.
 * Respects prefers-reduced-motion via `.p25-skeleton`.
 */
export function GalleryImageLoadingState({
  tone = "light",
  label = "Loading photograph",
  className,
}: GalleryImageLoadingStateProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={label}
      className={cn(
        "pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden",
        tone === "dark" ? "bg-[#19232E]" : "bg-surface-muted",
        className
      )}
    >
      <div
        aria-hidden="true"
        className={cn(
          "h-full w-full",
          tone === "dark"
            ? "animate-pulse bg-white/[0.04] motion-reduce:animate-none"
            : "p25-skeleton"
        )}
      />
      <span className="sr-only">{label}</span>
    </div>
  );
}

export interface GalleryImageErrorStateProps {
  tone?: "light" | "dark";
  title?: string;
  description?: string;
  onRetry?: () => void;
  onNext?: () => void;
  onClose?: () => void;
  className?: string;
}

/**
 * Actionable error fallback ensuring a single broken or expired image URL
 * never stalls or breaks the gallery or fullscreen viewer.
 */
export function GalleryImageErrorState({
  tone = "light",
  title = "Unable to load this image",
  description = "The media file could not be loaded right now. You can retry or continue viewing other photos.",
  onRetry,
  onNext,
  onClose,
  className,
}: GalleryImageErrorStateProps) {
  const isDark = tone === "dark";

  return (
    <div
      role="alert"
      data-testid="gallery-image-error-state"
      className={cn(
        "flex h-full w-full flex-col items-center justify-center p-6 text-center",
        isDark
          ? "bg-[#19232E] text-white"
          : "bg-warm/45 text-foreground",
        className
      )}
    >
      <div
        className={cn(
          "flex h-12 w-12 items-center justify-center rounded-xl border",
          isDark
            ? "border-white/15 bg-white/10 text-white/80"
            : "border-border bg-surface text-slate-blue-700"
        )}
      >
        <ImageOff className="h-5 w-5" aria-hidden="true" />
      </div>
      <p className="mt-3 font-display text-sm font-bold sm:text-base">{title}</p>
      <p
        className={cn(
          "mt-1 max-w-sm text-xs leading-relaxed",
          isDark ? "text-slate-300" : "text-muted-foreground"
        )}
      >
        {description}
      </p>

      {(onRetry || onNext || onClose) ? (
        <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
          {onRetry ? (
            <button
              type="button"
              onClick={onRetry}
              className={cn(
                "inline-flex h-9 items-center gap-1.5 rounded-lg px-3.5 text-xs font-semibold transition-colors duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                isDark
                  ? "bg-primary text-primary-foreground hover:bg-primary-hover"
                  : "bg-primary text-primary-foreground hover:bg-primary-hover"
              )}
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Retry Image</span>
            </button>
          ) : null}

          {onNext ? (
            <button
              type="button"
              onClick={onNext}
              className={cn(
                "inline-flex h-9 items-center gap-1 rounded-lg border px-3 text-xs font-semibold transition-colors duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                isDark
                  ? "border-white/20 bg-white/10 text-white hover:bg-white/20"
                  : "border-border bg-surface text-foreground hover:bg-warm/60"
              )}
            >
              <span>Next Photo</span>
              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          ) : null}

          {onClose ? (
            <button
              type="button"
              onClick={onClose}
              className={cn(
                "inline-flex h-9 items-center gap-1 rounded-lg px-3 text-xs font-medium transition-colors duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                isDark
                  ? "text-slate-300 hover:bg-white/10 hover:text-white"
                  : "text-muted-foreground hover:bg-warm/60 hover:text-foreground"
              )}
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Close</span>
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

/**
 * Floor plan drafting-surface skeleton preserving 16:10 architectural dimensions.
 */
export function FloorPlanSkeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "overflow-hidden rounded-xl border border-border bg-surface",
        className
      )}
    >
      <div className="relative flex aspect-[16/10] w-full items-center justify-center bg-warm/25 p-6">
        <Skeleton className="h-full w-full rounded-lg" />
        <Layers
          className="pointer-events-none absolute h-8 w-8 text-muted-foreground/30"
          aria-hidden="true"
        />
      </div>
      <div className="flex items-center justify-between border-t border-border px-4 py-3.5">
        <div className="space-y-1.5">
          <Skeleton className="h-4 w-40" />
          <Skeleton className="h-3 w-28" />
        </div>
        <Skeleton className="h-8 w-24 rounded-lg" />
      </div>
    </div>
  );
}

/**
 * Video poster placeholder reserving stable 16:9 aspect ratio before playback initializes.
 */
export function VideoPosterLoadingState({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "relative flex aspect-video w-full items-center justify-center overflow-hidden rounded-xl border border-border bg-surface-muted",
        className
      )}
    >
      <Skeleton className="h-full w-full rounded-none" />
      <Film
        className="pointer-events-none absolute h-8 w-8 text-muted-foreground/35"
        aria-hidden="true"
      />
    </div>
  );
}
