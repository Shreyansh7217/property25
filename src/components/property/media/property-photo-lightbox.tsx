"use client";

import * as React from "react";
import Image from "next/image";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Heart,
  LayoutGrid,
  Loader2,
  Maximize2,
  Minimize2,
  RotateCcw,
  Share2,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { GalleryZoomStage } from "@/components/property/media/gallery-zoom-stage";
import {
  prefersReducedMotion,
  shouldPreloadAdjacentMedia,
  shouldUseUnoptimizedImage,
} from "@/lib/media/media-utils";
import { cn } from "@/lib/utils/cn";
import type { PropertyDetailMediaItem } from "@/types/property-detail";
import { useReturnFocus } from "@/components/ui/use-return-focus";

export interface PropertyPhotoLightboxProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  items: readonly PropertyDetailMediaItem[];
  initialIndex: number;
  initialViewMode?: "single" | "grid";
  categories?: readonly string[];
  /** Synchronized wishlist/save state from PropertyDetailView (single source of truth). */
  isSaved?: boolean;
  isSaving?: boolean;
  onToggleSave?: () => void;
  /** Synchronized canonical share handler from PropertyDetailView. */
  copiedShare?: boolean;
  onShare?: () => void;
}

/**
 * Full-viewport Deep Slate (#1E2936 / #121A24) Property25 photography viewer.
 * Features:
 * - Zero cramped box framing: occupies full `100dvh × 100vw` with safe-area padding
 * - Clean non-overlapping responsive toolbar (works cleanly from 320px to 1920px)
 * - Focused Viewer ↔ Complete Photo Grid toggle with category filters
 * - Multi-step zoom (1x / 1.75x / 2.5x), drag/touch pan, pinch-to-zoom, double-click/tap
 * - Auto-centering thumbnail filmstrip with Burgundy Prime (#6B0F29) active indicator
 * - Adjacent-slide smart preloading (respects Save-Data / 2G)
 * - Synchronized Save & Share actions + optional explicit native Fullscreen API toggle
 * - Radix Dialog focus trapping, Escape to close, and automatic focus/scroll restoration
 */
export function PropertyPhotoLightbox({
  open,
  onOpenChange,
  title,
  items,
  initialIndex,
  initialViewMode = "single",
  categories = [],
  isSaved = false,
  isSaving = false,
  onToggleSave,
  copiedShare = false,
  onShare,
}: PropertyPhotoLightboxProps) {
  const [activeIndex, setActiveIndex] = React.useState(0);
  const [viewMode, setViewMode] = React.useState<"single" | "grid">("single");
  const [gridCategory, setGridCategory] = React.useState<string>("ALL");
  const [zoom, setZoom] = React.useState<number>(1);
  const returnFocus = useReturnFocus();
  const [isNativeFullscreen, setIsNativeFullscreen] = React.useState(false);
  const [supportsFullscreen, setSupportsFullscreen] = React.useState(false);
  const [failedThumbIds, setFailedThumbIds] = React.useState<Record<string, boolean>>({});
  const viewerRootRef = React.useRef<HTMLDivElement | null>(null);
  const activeThumbRef = React.useRef<HTMLButtonElement | null>(null);

  // Sync opening index & mode cleanly every time viewer opens
  React.useEffect(() => {
    if (!open) return;
    const clamped = Math.max(0, Math.min(initialIndex, Math.max(0, items.length - 1)));
    setActiveIndex(clamped);
    setViewMode(items.length <= 1 ? "single" : initialViewMode);
    setGridCategory("ALL");
    setZoom(1);
  }, [open, initialIndex, initialViewMode, items.length]);

  React.useEffect(() => {
    if (typeof document !== "undefined") {
      setSupportsFullscreen(Boolean(document.fullscreenEnabled));
    }
  }, []);

  React.useEffect(() => {
    if (typeof document === "undefined") return;
    const onFullscreenChange = () => {
      setIsNativeFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener("fullscreenchange", onFullscreenChange);
    return () => document.removeEventListener("fullscreenchange", onFullscreenChange);
  }, []);

  // Exit native fullscreen automatically if dialog closes while native fullscreen is active
  React.useEffect(() => {
    if (!open && typeof document !== "undefined" && document.fullscreenElement) {
      void document.exitFullscreen().catch(() => undefined);
    }
  }, [open]);

  const safeIndex = Math.max(0, Math.min(activeIndex, Math.max(0, items.length - 1)));
  const activeItem = items[safeIndex] ?? null;

  const goPrev = React.useCallback(() => {
    if (items.length <= 1) return;
    setZoom(1);
    setActiveIndex((prev) => (prev === 0 ? items.length - 1 : prev - 1));
  }, [items.length]);

  const goNext = React.useCallback(() => {
    if (items.length <= 1) return;
    setZoom(1);
    setActiveIndex((prev) => (prev === items.length - 1 ? 0 : prev + 1));
  }, [items.length]);

  const handleZoomIn = React.useCallback(() => {
    setZoom((prev) => (prev < 1.5 ? 1.75 : prev < 2.25 ? 2.5 : 2.5));
  }, []);

  const handleZoomOut = React.useCallback(() => {
    setZoom((prev) => (prev > 2 ? 1.75 : 1));
  }, []);

  // Keyboard shortcuts inside viewer: ArrowLeft/Right, +/-, 0 to reset zoom
  React.useEffect(() => {
    if (!open || items.length === 0) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (viewMode !== "single") return;
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        goPrev();
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        goNext();
      } else if (event.key === "+" || event.key === "=") {
        event.preventDefault();
        handleZoomIn();
      } else if (event.key === "-") {
        event.preventDefault();
        handleZoomOut();
      } else if (event.key === "0") {
        event.preventDefault();
        setZoom(1);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, viewMode, items.length, goPrev, goNext, handleZoomIn, handleZoomOut]);

  // Keep active thumbnail visible in filmstrip
  React.useEffect(() => {
    if (!open || viewMode !== "single") return;
    const el = activeThumbRef.current;
    if (el && typeof el.scrollIntoView === "function") {
      el.scrollIntoView({
        behavior: prefersReducedMotion() ? "auto" : "smooth",
        inline: "center",
        block: "nearest",
      });
    }
  }, [open, viewMode, safeIndex]);

  // Smart adjacent-slide preloading (strictly i-1 and i+1, respecting Data Saver / 2G)
  React.useEffect(() => {
    if (!open || viewMode !== "single" || items.length <= 1) return;
    if (!shouldPreloadAdjacentMedia()) return;

    const prevIdx = safeIndex === 0 ? items.length - 1 : safeIndex - 1;
    const nextIdx = safeIndex === items.length - 1 ? 0 : safeIndex + 1;
    const preloadCandidates = [items[prevIdx], items[nextIdx]].filter(
      (item): item is PropertyDetailMediaItem => Boolean(item?.url)
    );

    for (const candidate of preloadCandidates) {
      const img = new window.Image();
      img.decoding = "async";
      img.src = candidate.url;
    }
  }, [open, viewMode, safeIndex, items]);

  const toggleNativeFullscreen = async () => {
    if (typeof document === "undefined") return;
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else if (viewerRootRef.current?.requestFullscreen) {
        await viewerRootRef.current.requestFullscreen();
      }
    } catch {
      // Gracefully ignore browser permission denials
    }
  };

  const visibleGridItems = React.useMemo(() => {
    const mapped = items.map((item, index) => ({ item, index }));
    if (gridCategory === "ALL") return mapped;
    return mapped.filter(({ item }) => item.mediaCategory === gridCategory);
  }, [items, gridCategory]);

  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-[var(--z-lightbox,60)] bg-[#0D131A]/95 backdrop-blur-sm data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 motion-reduce:animate-none" />
        <DialogPrimitive.Content
          {...returnFocus}
          ref={viewerRootRef}
          data-testid="property-photo-lightbox"
          aria-label={`${title} Photo Lightbox`}
          className="fixed inset-0 z-[var(--z-lightbox,60)] flex h-[100dvh] w-screen flex-col overflow-hidden bg-[#131B24] text-white outline-none"
        >
          <DialogPrimitive.Title className="sr-only">
            {title} Photo Lightbox
          </DialogPrimitive.Title>
          <DialogPrimitive.Description className="sr-only">
            Use arrow keys, swipe gestures, thumbnail controls, or zoom actions to inspect property photographs. Press Escape to close.
          </DialogPrimitive.Description>

          {/* Top Viewer Toolbar — Safe-area padded, non-overlapping on 320px–1920px */}
          <header className="flex shrink-0 items-center justify-between gap-2 border-b border-white/10 bg-[#18222E]/95 px-3 pb-2.5 pt-[max(0.625rem,env(safe-area-inset-top))] sm:px-5">
            {/* Left: Close + Counter + Property Title */}
            <div className="flex min-w-0 items-center gap-2 sm:gap-3">
              <DialogPrimitive.Close
                aria-label="Close photo viewer"
                className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-lg border border-white/15 bg-white/10 px-3 text-xs font-semibold text-white transition-colors duration-fast hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                <X className="h-4 w-4" aria-hidden="true" />
                <span>Close</span>
              </DialogPrimitive.Close>

              {items.length > 0 ? (
                <span
                  data-testid="lightbox-photo-counter"
                  aria-live="polite"
                  className="shrink-0 whitespace-nowrap rounded-md bg-white/10 px-2.5 py-1 text-xs font-semibold text-white tabular-nums"
                >
                  {viewMode === "grid"
                    ? `${items.length} Photos`
                    : `${safeIndex + 1} / ${items.length}`}
                </span>
              ) : null}

              <p className="hidden min-w-0 truncate text-sm font-semibold text-slate-200 md:block">
                {title}
              </p>
            </div>

            {/* Right: Grid Toggle, Zoom Controls, Synchronized Save/Share, Optional Fullscreen */}
            <div className="flex shrink-0 items-center gap-1.5">
              {items.length > 1 ? (
                <button
                  type="button"
                  onClick={() => {
                    setZoom(1);
                    setViewMode((prev) => (prev === "single" ? "grid" : "single"));
                  }}
                  aria-pressed={viewMode === "grid"}
                  className={cn(
                    "inline-flex h-9 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold transition-colors duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white",
                    viewMode === "grid"
                      ? "border-primary bg-primary text-white"
                      : "border-white/15 bg-white/10 text-white hover:bg-white/20"
                  )}
                >
                  <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="hidden sm:inline">
                    {viewMode === "grid" ? "Focused View" : "All Photos"}
                  </span>
                </button>
              ) : null}

              {viewMode === "single" && activeItem ? (
                <div className="flex items-center rounded-lg border border-white/15 bg-white/5 p-0.5">
                  <button
                    type="button"
                    onClick={handleZoomOut}
                    disabled={zoom <= 1}
                    aria-label="Zoom out"
                    className="flex h-8 w-8 items-center justify-center rounded-md text-white transition hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white disabled:opacity-40"
                  >
                    <ZoomOut className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <span className="hidden min-w-[44px] text-center text-xs font-semibold text-slate-200 tabular-nums sm:inline-block">
                    {Math.round(zoom * 100)}%
                  </span>
                  <button
                    type="button"
                    onClick={handleZoomIn}
                    disabled={zoom >= 2.5}
                    aria-label="Zoom in on photo"
                    className="flex h-8 w-8 items-center justify-center rounded-md text-white transition hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white disabled:opacity-40"
                  >
                    <ZoomIn className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  {zoom > 1 ? (
                    <button
                      type="button"
                      onClick={() => setZoom(1)}
                      aria-label="Reset photo zoom"
                      className="flex h-8 items-center gap-1 rounded-md px-2 text-xs font-semibold text-white transition hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                    >
                      <RotateCcw className="h-3 w-3" aria-hidden="true" />
                      <span className="hidden sm:inline">Reset</span>
                    </button>
                  ) : null}
                </div>
              ) : null}

              {onToggleSave ? (
                <button
                  type="button"
                  onClick={onToggleSave}
                  disabled={isSaving}
                  aria-pressed={isSaved}
                  aria-label={isSaved ? "Remove from saved properties" : "Save property"}
                  className={cn(
                    "inline-flex h-9 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold transition-colors duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white",
                    isSaved
                      ? "border-primary bg-primary text-white"
                      : "border-white/15 bg-white/10 text-white hover:bg-white/20"
                  )}
                >
                  {isSaving ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  ) : (
                    <Heart
                      className={cn("h-3.5 w-3.5", isSaved && "fill-current")}
                      aria-hidden="true"
                    />
                  )}
                  <span className="hidden md:inline">{isSaved ? "Saved" : "Save"}</span>
                </button>
              ) : null}

              {onShare ? (
                <button
                  type="button"
                  onClick={onShare}
                  aria-label={copiedShare ? "Link copied" : "Share listing"}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/15 bg-white/10 px-2.5 text-xs font-semibold text-white transition-colors duration-fast hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                >
                  {copiedShare ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                      <span className="hidden md:inline">Copied</span>
                    </>
                  ) : (
                    <>
                      <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span className="hidden md:inline">Share</span>
                    </>
                  )}
                </button>
              ) : null}

              {supportsFullscreen ? (
                <button
                  type="button"
                  onClick={toggleNativeFullscreen}
                  aria-label={
                    isNativeFullscreen ? "Exit browser fullscreen" : "Enter browser fullscreen"
                  }
                  className="hidden h-9 w-9 items-center justify-center rounded-lg border border-white/15 bg-white/10 text-white transition hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white lg:inline-flex"
                >
                  {isNativeFullscreen ? (
                    <Minimize2 className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                </button>
              ) : null}
            </div>
          </header>

          {/* Main Viewing Workspace: Focused Single Stage OR Complete Photo Grid */}
          {viewMode === "grid" ? (
            <div
              data-testid="lightbox-photo-grid"
              className="flex-1 overflow-y-auto px-4 py-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:px-8"
            >
              <div className="mx-auto max-w-6xl space-y-5">
                {categories.length > 1 ? (
                  <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-1">
                    <button
                      type="button"
                      onClick={() => setGridCategory("ALL")}
                      className={cn(
                        "shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors",
                        gridCategory === "ALL"
                          ? "bg-primary text-white"
                          : "border border-white/15 bg-white/5 text-slate-200 hover:bg-white/15"
                      )}
                    >
                      All Photos ({items.length})
                    </button>
                    {categories.map((cat) => {
                      const count = items.filter((i) => i.mediaCategory === cat).length;
                      return (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => setGridCategory(cat)}
                          className={cn(
                            "shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors",
                            gridCategory === cat
                              ? "bg-primary text-white"
                              : "border border-white/15 bg-white/5 text-slate-200 hover:bg-white/15"
                          )}
                        >
                          {cat} ({count})
                        </button>
                      );
                    })}
                  </div>
                ) : null}

                <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
                  {visibleGridItems.map(({ item, index }) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setActiveIndex(index);
                        setZoom(1);
                        setViewMode("single");
                      }}
                      aria-label={`Inspect photo ${index + 1} of ${items.length}${item.caption ? `: ${item.caption}` : ""}`}
                      className={cn(
                        "group relative overflow-hidden rounded-xl border bg-[#1B2633] text-left transition hover:border-white/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white",
                        index === safeIndex
                          ? "border-primary ring-2 ring-primary/60"
                          : "border-white/10"
                      )}
                    >
                      <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#0F161E]">
                        <Image
                          src={item.url}
                          alt={item.altText || `${title} photo ${index + 1}`}
                          fill
                          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                          unoptimized={shouldUseUnoptimizedImage(item.url)}
                          className="object-cover transition-transform duration-300 group-hover:scale-[1.03] motion-reduce:transition-none"
                        />
                        <span className="absolute left-2.5 top-2.5 rounded-md bg-[#0F161E]/80 px-2 py-0.5 text-xs font-semibold text-white tabular-nums backdrop-blur-sm">
                          {index + 1} / {items.length}
                        </span>
                        {item.mediaCategory ? (
                          <span className="absolute right-2.5 top-2.5 rounded-md bg-[#0F161E]/80 px-2 py-0.5 text-xs font-semibold text-slate-200 backdrop-blur-sm">
                            {item.mediaCategory}
                          </span>
                        ) : null}
                      </div>
                      {item.caption ? (
                        <p className="truncate px-3 py-2 text-xs text-slate-300">
                          {item.caption}
                        </p>
                      ) : null}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : activeItem ? (
            <>
              <div className="relative flex-1 min-h-0 w-full">
                <GalleryZoomStage
                  mediaId={activeItem.id}
                  src={activeItem.url}
                  alt={activeItem.altText || `${title} photo ${safeIndex + 1}`}
                  zoom={zoom}
                  onZoomChange={setZoom}
                  onSwipePrev={items.length > 1 ? goPrev : undefined}
                  onSwipeNext={items.length > 1 ? goNext : undefined}
                  onClose={() => onOpenChange(false)}
                  tone="dark"
                  sizes="100vw"
                />

                {/* Edge Navigation Arrows (Hidden for single-image galleries) */}
                {items.length > 1 ? (
                  <>
                    <button
                      type="button"
                      aria-label="Previous photo"
                      onClick={goPrev}
                      className="absolute left-3 top-1/2 z-10 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/15 bg-[#131B24]/85 text-white shadow-elevated backdrop-blur-sm transition hover:bg-[#1E2936] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white sm:left-5 sm:h-12 sm:w-12"
                    >
                      <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      aria-label="Next photo"
                      onClick={goNext}
                      className="absolute right-3 top-1/2 z-10 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/15 bg-[#131B24]/85 text-white shadow-elevated backdrop-blur-sm transition hover:bg-[#1E2936] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white sm:right-5 sm:h-12 sm:w-12"
                    >
                      <ChevronRight className="h-5 w-5" aria-hidden="true" />
                    </button>
                  </>
                ) : null}
              </div>

              {/* Bottom Caption & Auto-Centering Thumbnail Filmstrip */}
              <footer className="shrink-0 space-y-2.5 border-t border-white/10 bg-[#18222E]/95 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-2.5 sm:px-5">
                {activeItem.mediaCategory || activeItem.caption ? (
                  <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-center gap-2 text-center text-xs">
                    {activeItem.mediaCategory ? (
                      <span className="rounded-md border border-white/15 bg-white/10 px-2 py-0.5 font-semibold text-white">
                        {activeItem.mediaCategory}
                      </span>
                    ) : null}
                    {activeItem.caption ? (
                      <p className="text-slate-200">{activeItem.caption}</p>
                    ) : null}
                  </div>
                ) : null}

                {items.length > 1 ? (
                  <div
                    role="list"
                    aria-label="Photo thumbnails"
                    data-testid="lightbox-thumbnail-strip"
                    className="no-scrollbar mx-auto flex max-w-5xl items-center justify-start gap-2 overflow-x-auto px-1 py-0.5 sm:justify-center"
                  >
                    {items.map((item, idx) => {
                      const isActive = idx === safeIndex;
                      return (
                        <button
                          key={item.id}
                          ref={isActive ? activeThumbRef : undefined}
                          type="button"
                          onClick={() => {
                            setZoom(1);
                            setActiveIndex(idx);
                          }}
                          aria-label={`Jump to photo ${idx + 1}`}
                          aria-current={isActive ? "true" : undefined}
                          className={cn(
                            "relative h-12 w-[68px] shrink-0 overflow-hidden rounded-lg border-2 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white sm:h-14 sm:w-20",
                            isActive
                              ? "border-primary opacity-100 ring-1 ring-white/80"
                              : "border-transparent opacity-55 hover:opacity-90"
                          )}
                        >
                          {failedThumbIds[item.id] ? (
                            <span className="flex h-full w-full items-center justify-center bg-white/10 text-xs font-semibold text-slate-300">
                              {idx + 1}
                            </span>
                          ) : (
                            <Image
                              src={item.url}
                              alt={item.altText || `Thumbnail ${idx + 1}`}
                              fill
                              sizes="80px"
                              unoptimized={shouldUseUnoptimizedImage(item.url)}
                              onError={() =>
                                setFailedThumbIds((prev) => ({
                                  ...prev,
                                  [item.id]: true,
                                }))
                              }
                              className="object-cover"
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>
                ) : null}
              </footer>
            </>
          ) : null}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
