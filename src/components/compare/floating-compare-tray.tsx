"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  Building2,
  ChevronDown,
  ChevronUp,
  GitCompareArrows,
  Scale,
  Trash2,
  X,
} from "lucide-react";
import { useCompareOptional } from "@/components/compare/compare-context";
import {
  formatAskingPriceDisplay,
  MAX_COMPARE_PROPERTIES,
} from "@/lib/compare/comparison-engine";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils/cn";

/**
 * Global Floating Comparison Tray (UI-13 Sections 7 & 8)
 * - Desktop: restrained architectural white bar near the bottom with thumbnails, prices, remove, Clear All & Compare Now.
 * - Mobile: dedicated compact collapsible tray positioned safely above detail sticky CTA bars.
 * - The only compare tray on the site; hidden on `/compare` itself.
 */
export function FloatingCompareTray({ aboveBottomNav = false }: { aboveBottomNav?: boolean } = {}) {
  const pathname = usePathname();
  const ctx = useCompareOptional();
  const [mobileExpanded, setMobileExpanded] = React.useState(false);

  if (!ctx) return null;

  // The comparison page shows the same properties itself.
  if (pathname === "/compare") return null;

  const {
    items,
    limitMessage,
    clearLimitMessage,
    removeCompare,
    clearCompare,
    buildCompareHref,
  } = ctx;

  if (items.length === 0 && !limitMessage) return null;

  const compareHref = buildCompareHref();
  const isDetailWithStickyBar =
    pathname?.startsWith("/property/") || pathname?.startsWith("/projects/");

  return (
    <>
      {/* Limit Reached Toast Notice */}
      {limitMessage ? (
        <div
          role="alert"
          aria-live="assertive"
          className={cn(
            "fixed left-1/2 z-50 flex w-[calc(100%-1.5rem)] max-w-md -translate-x-1/2 items-center justify-between gap-2.5 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs font-semibold text-amber-950 shadow-elevated",
            items.length > 0 ? (aboveBottomNav ? "bottom-40 lg:bottom-24" : "bottom-24 sm:bottom-24") : aboveBottomNav ? "bottom-20 lg:bottom-5" : "bottom-5"
          )}
        >
          <span className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
            <span>{limitMessage}</span>
          </span>
          <button
            type="button"
            onClick={clearLimitMessage}
            aria-label="Dismiss limit notice"
            className="rounded-md p-1 text-amber-800 hover:bg-amber-200/60"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      ) : null}

      {items.length > 0 ? (
        <>
          {/* DESKTOP TRAY */}
          <aside
            aria-label="Selected properties for comparison"
            className={cn(
              "fixed inset-x-4 z-40 mx-auto hidden max-w-[1200px] rounded-2xl border border-border bg-surface/95 px-4 py-3 text-primary shadow-modal backdrop-blur-sm sm:block",
              aboveBottomNav ? "bottom-20 lg:bottom-4" : "bottom-4"
            )}
          >
            <div className="flex items-center justify-between gap-4">
              <div className="flex min-w-0 flex-1 items-center gap-3">
                <div className="flex shrink-0 items-center gap-2 border-r border-border pr-3">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-white">
                    <Scale className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <div>
                    <p className="font-display text-xs font-bold text-primary">
                      Compare ({items.length}/{MAX_COMPARE_PROPERTIES})
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {items.length < 2
                        ? "Add 1 more to compare"
                        : "Ready side by side"}
                    </p>
                  </div>
                </div>

                <div className="no-scrollbar flex min-w-0 flex-1 items-center gap-2 overflow-x-auto py-0.5">
                  {items.map((item) => (
                    <div
                      key={item.id}
                      className="flex max-w-[220px] shrink-0 items-center gap-2 rounded-xl border border-border bg-section/70 py-1.5 pl-1.5 pr-2"
                    >
                      <div className="relative h-9 w-9 shrink-0 overflow-hidden rounded-lg bg-slate-200">
                        {item.coverImageUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={item.coverImageUrl}
                            alt={item.title}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-slate-400">
                            <Building2 className="h-4 w-4" aria-hidden="true" />
                          </div>
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-semibold text-primary">
                          {item.title}
                        </p>
                        <p className="truncate text-xs font-bold text-accent tabular-nums">
                          {formatAskingPriceDisplay(item)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeCompare(item.id)}
                        aria-label={`Remove ${item.title} from comparison`}
                        className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-slate-500 transition hover:bg-slate-200 hover:text-primary"
                      >
                        <X className="h-3 w-3" aria-hidden="true" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={clearCompare}
                  className="h-9 gap-1 text-xs text-muted-foreground hover:text-primary"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Clear All</span>
                </Button>

                {items.length >= 2 ? (
                  <Button asChild variant="accent" size="sm" className="h-9 gap-1.5 px-4 text-xs font-semibold">
                    <Link href={compareHref}>
                      <GitCompareArrows className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Compare Now</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </Button>
                ) : (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled
                    className="h-9 text-xs"
                  >
                    Select 1 more
                  </Button>
                )}
              </div>
            </div>
          </aside>

          {/* MOBILE COMPACT COLLAPSIBLE TRAY */}
          <aside
            aria-label="Mobile property comparison tray"
            className={cn(
              "fixed inset-x-3 z-40 rounded-2xl border border-border bg-surface/95 text-primary shadow-modal backdrop-blur-sm sm:hidden",
              isDetailWithStickyBar || aboveBottomNav ? "bottom-[72px]" : "bottom-3"
            )}
          >
            {mobileExpanded ? (
              <div className="max-h-56 space-y-2 overflow-y-auto border-b border-border p-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    Selected ({items.length}/{MAX_COMPARE_PROPERTIES})
                  </span>
                  <button
                    type="button"
                    onClick={clearCompare}
                    className="text-xs font-semibold text-destructive hover:underline"
                  >
                    Clear All
                  </button>
                </div>
                {items.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-border/80 bg-section/60 p-2"
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      <div className="h-8 w-8 shrink-0 overflow-hidden rounded-lg bg-slate-200">
                        {item.coverImageUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={item.coverImageUrl}
                            alt={item.title}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-slate-400">
                            <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </div>
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-primary">
                          {item.title}
                        </p>
                        <p className="text-xs font-bold text-accent">
                          {formatAskingPriceDisplay(item)}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeCompare(item.id)}
                      aria-label={`Remove ${item.title} from comparison`}
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border bg-surface text-slate-600"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                ))}
              </div>
            ) : null}

            <div className="flex items-center justify-between gap-2 px-3 py-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))]">
              <button
                type="button"
                onClick={() => setMobileExpanded((prev) => !prev)}
                aria-expanded={mobileExpanded}
                className="flex min-h-[38px] min-w-0 items-center gap-2 text-left"
              >
                <div className="flex -space-x-2">
                  {items.slice(0, 3).map((item) => (
                    <div
                      key={item.id}
                      className="h-7 w-7 overflow-hidden rounded-full border-2 border-surface bg-slate-200"
                    >
                      {item.coverImageUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={item.coverImageUrl}
                          alt=""
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-slate-500">
                          <Building2 className="h-3 w-3" aria-hidden="true" />
                        </div>
                      )}
                    </div>
                  ))}
                </div>
                <div className="min-w-0">
                  <p className="flex items-center gap-1 font-display text-xs font-bold text-primary">
                    <span>
                      Compare ({items.length}/{MAX_COMPARE_PROPERTIES})
                    </span>
                    {mobileExpanded ? (
                      <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
                    ) : (
                      <ChevronUp className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
                    )}
                  </p>
                  <p className="truncate text-xs text-muted-foreground">
                    {items.length < 2 ? "Tap another listing" : "Tap to edit or compare"}
                  </p>
                </div>
              </button>

              {items.length >= 2 ? (
                <Button asChild variant="accent" size="sm" className="min-h-[38px] shrink-0 gap-1 px-3.5 text-xs font-semibold">
                  <Link href={compareHref}>
                    <span>Compare</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </Button>
              ) : (
                <Button asChild variant="outline" size="sm" className="min-h-[38px] shrink-0 px-3 text-xs">
                  <Link href="/properties">Add 1 More</Link>
                </Button>
              )}
            </div>
          </aside>
        </>
      ) : null}
    </>
  );
}
