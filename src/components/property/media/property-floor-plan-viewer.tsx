"use client";

import * as React from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import {
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  FileText,
  RotateCcw,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { GalleryZoomStage } from "@/components/property/media/gallery-zoom-stage";
import { isSafeExternalMediaUrl } from "@/lib/media/media-utils";
import { cn } from "@/lib/utils/cn";
import type { PropertyDetailMediaItem } from "@/types/property-detail";
import { useReturnFocus } from "@/components/ui/use-return-focus";

export interface PropertyFloorPlanViewerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  floorPlans: readonly PropertyDetailMediaItem[];
  initialIndex: number;
}

/**
 * Dedicated full-viewport interactive Floor Plan Viewer.
 * Uses a clean light drafting background for maximum architectural blueprint readability,
 * preserves complete proportions (`object-contain`), and supports multi-step zoom (1x–2.5x),
 * drag/touch pan, reset view, keyboard navigation, and configuration switching.
 */
export function PropertyFloorPlanViewer({
  open,
  onOpenChange,
  title,
  floorPlans,
  initialIndex,
}: PropertyFloorPlanViewerProps) {
  const [activeIndex, setActiveIndex] = React.useState(0);
  const [zoom, setZoom] = React.useState(1);
  const returnFocus = useReturnFocus();

  React.useEffect(() => {
    if (!open) return;
    const clamped = Math.max(0, Math.min(initialIndex, Math.max(0, floorPlans.length - 1)));
    setActiveIndex(clamped);
    setZoom(1);
  }, [open, initialIndex, floorPlans.length]);

  const safeIndex = Math.max(0, Math.min(activeIndex, Math.max(0, floorPlans.length - 1)));
  const activePlan = floorPlans[safeIndex] ?? null;
  const isPdf = activePlan ? /\.pdf(\?|$)/i.test(activePlan.url) : false;

  const goPrev = React.useCallback(() => {
    if (floorPlans.length <= 1) return;
    setZoom(1);
    setActiveIndex((prev) => (prev === 0 ? floorPlans.length - 1 : prev - 1));
  }, [floorPlans.length]);

  const goNext = React.useCallback(() => {
    if (floorPlans.length <= 1) return;
    setZoom(1);
    setActiveIndex((prev) => (prev === floorPlans.length - 1 ? 0 : prev + 1));
  }, [floorPlans.length]);

  const handleZoomIn = React.useCallback(() => {
    setZoom((prev) => (prev < 1.5 ? 1.75 : 2.5));
  }, []);

  const handleZoomOut = React.useCallback(() => {
    setZoom((prev) => (prev > 2 ? 1.75 : 1));
  }, []);

  React.useEffect(() => {
    if (!open || floorPlans.length === 0) return;
    const onKeyDown = (event: KeyboardEvent) => {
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
  }, [open, floorPlans.length, goPrev, goNext, handleZoomIn, handleZoomOut]);

  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-[var(--z-lightbox,60)] bg-foreground/75 backdrop-blur-sm" />
        <DialogPrimitive.Content
          {...returnFocus}
          data-testid="property-floor-plan-viewer"
          aria-label={`${title} Floor Plan Viewer`}
          className="fixed inset-0 z-[var(--z-lightbox,60)] flex h-[100dvh] w-screen flex-col overflow-hidden bg-surface text-foreground outline-none"
        >
          <DialogPrimitive.Title className="sr-only">
            {activePlan?.floorPlanTitle || `${title} Floor Plan Viewer`}
          </DialogPrimitive.Title>
          <DialogPrimitive.Description className="sr-only">
            Inspect architectural floor plans with zoom, pan, and layout switching controls.
          </DialogPrimitive.Description>

          {/* Top Bar */}
          <header className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-border bg-surface px-3 pb-2.5 pt-[max(0.625rem,env(safe-area-inset-top))] sm:px-5">
            <div className="flex min-w-0 items-center gap-2.5">
              <DialogPrimitive.Close
                aria-label="Close floor plan viewer"
                className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-lg border border-border bg-surface px-3 text-xs font-semibold text-foreground transition hover:bg-warm/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <X className="h-4 w-4" aria-hidden="true" />
                <span>Close</span>
              </DialogPrimitive.Close>

              {activePlan ? (
                <div className="min-w-0">
                  <p className="truncate font-display text-sm font-bold text-foreground sm:text-base">
                    {activePlan.floorPlanTitle ||
                      activePlan.caption ||
                      `Floor Plan ${safeIndex + 1}`}
                  </p>
                  <p className="truncate text-xs text-muted-foreground tabular-nums">
                    {floorPlans.length > 1
                      ? `Layout ${safeIndex + 1} of ${floorPlans.length}`
                      : "Architectural Layout"}
                    {activePlan.floorPlanAreaSqft
                      ? ` · ${activePlan.floorPlanAreaSqft.toLocaleString("en-IN")} sq.ft.`
                      : ""}
                  </p>
                </div>
              ) : null}
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              {!isPdf && activePlan ? (
                <div className="flex items-center rounded-lg border border-border bg-warm/45 p-0.5">
                  <button
                    type="button"
                    onClick={handleZoomOut}
                    disabled={zoom <= 1}
                    aria-label="Zoom out floor plan"
                    className="flex h-8 w-8 items-center justify-center rounded-md text-foreground transition hover:bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40"
                  >
                    <ZoomOut className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <span className="min-w-[44px] text-center text-xs font-semibold text-foreground tabular-nums">
                    {Math.round(zoom * 100)}%
                  </span>
                  <button
                    type="button"
                    onClick={handleZoomIn}
                    disabled={zoom >= 2.5}
                    aria-label="Zoom in floor plan"
                    className="flex h-8 w-8 items-center justify-center rounded-md text-foreground transition hover:bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40"
                  >
                    <ZoomIn className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  {zoom > 1 ? (
                    <button
                      type="button"
                      onClick={() => setZoom(1)}
                      aria-label="Reset floor plan zoom"
                      className="inline-flex h-8 items-center gap-1 rounded-md px-2 text-xs font-semibold text-primary transition hover:bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <RotateCcw className="h-3 w-3" aria-hidden="true" />
                      <span className="hidden sm:inline">Reset</span>
                    </button>
                  ) : null}
                </div>
              ) : null}

              {activePlan && isSafeExternalMediaUrl(activePlan.url) ? (
                <a
                  href={activePlan.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-surface px-3 text-xs font-semibold text-foreground transition hover:bg-warm/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <span className="hidden sm:inline">Open Original</span>
                  <ExternalLink className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
                </a>
              ) : null}
            </div>
          </header>

          {/* Main Blueprint Stage */}
          <div className="relative flex-1 min-h-0 w-full bg-warm/25">
            {activePlan && !isPdf ? (
              <GalleryZoomStage
                mediaId={activePlan.id}
                src={activePlan.url}
                alt={
                  activePlan.altText ||
                  activePlan.floorPlanTitle ||
                  `Floor plan ${safeIndex + 1}`
                }
                zoom={zoom}
                onZoomChange={setZoom}
                onSwipePrev={floorPlans.length > 1 ? goPrev : undefined}
                onSwipeNext={floorPlans.length > 1 ? goNext : undefined}
                onClose={() => onOpenChange(false)}
                tone="light"
                sizes="100vw"
              />
            ) : activePlan ? (
              <div className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-border bg-surface text-slate-blue-700">
                  <FileText className="h-6 w-6" aria-hidden="true" />
                </div>
                <p className="font-display text-base font-bold text-foreground">
                  {activePlan.floorPlanTitle || "PDF Architectural Floor Plan"}
                </p>
                <p className="max-w-md text-xs leading-relaxed text-muted-foreground">
                  Open this authorized PDF layout document in a new tab to inspect vector measurements at full clarity.
                </p>
                {isSafeExternalMediaUrl(activePlan.url) ? (
                  <a
                    href={activePlan.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-10 items-center gap-2 rounded-lg bg-primary px-4 text-xs font-semibold text-primary-foreground hover:bg-primary-hover"
                  >
                    <span>Open PDF Floor Plan</span>
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                ) : null}
              </div>
            ) : null}

            {floorPlans.length > 1 ? (
              <>
                <button
                  type="button"
                  aria-label="Previous floor plan"
                  onClick={goPrev}
                  className="absolute left-3 top-1/2 z-10 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-border bg-surface/95 text-foreground shadow-card transition hover:bg-warm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:left-5"
                >
                  <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  aria-label="Next floor plan"
                  onClick={goNext}
                  className="absolute right-3 top-1/2 z-10 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-border bg-surface/95 text-foreground shadow-card transition hover:bg-warm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:right-5"
                >
                  <ChevronRight className="h-5 w-5" aria-hidden="true" />
                </button>
              </>
            ) : null}
          </div>

          {/* Bottom Configuration Switcher Strip */}
          {floorPlans.length > 1 ? (
            <footer className="shrink-0 border-t border-border bg-surface px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-2.5">
              <div
                role="tablist"
                aria-label="Switch floor plan layout"
                className="no-scrollbar mx-auto flex max-w-4xl items-center justify-start gap-2 overflow-x-auto sm:justify-center"
              >
                {floorPlans.map((plan, idx) => {
                  const isActive = idx === safeIndex;
                  return (
                    <button
                      key={plan.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => {
                        setZoom(1);
                        setActiveIndex(idx);
                      }}
                      className={cn(
                        "shrink-0 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors",
                        isActive
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border bg-surface text-foreground hover:bg-warm/60"
                      )}
                    >
                      {plan.floorPlanTitle || `Plan ${idx + 1}`}
                      {plan.floorPlanAreaSqft
                        ? ` · ${plan.floorPlanAreaSqft.toLocaleString("en-IN")} sq.ft.`
                        : ""}
                    </button>
                  );
                })}
              </div>
            </footer>
          ) : null}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
