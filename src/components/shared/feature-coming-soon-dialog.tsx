"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowUpRight, Check, Lock, Sparkles, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils/cn";

export interface FeatureComingSoonDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Workspace theme scope class, e.g. "property25-owner-shell" or "property25-broker-shell" */
  shellClassName?: string;
  /** Optional portal token theme class (defaults to "property25-theme") */
  themeClassName?: string;
  testId?: string;
  featureName: string;
  categoryLabel?: string;
  description: string;
  plannedCapabilities: readonly string[];
  icon: React.ReactNode;
  isPartial?: boolean;
  existingCapabilitiesSummary?: string;
  existingRoute?: string;
  existingRouteLabel?: string;
  supportingMessage: string;
  primaryButtonLabel?: string;
  /** Optional secondary callback to open a compact upcoming features sheet */
  onExploreAll?: () => void;
  exploreAllLabel?: string;
  /** Optional ref to explicitly restore keyboard focus on dialog dismissal */
  restoreFocusRef?: React.RefObject<HTMLElement | null>;
}

/**
 * Shared, role-agnostic premium Coming Soon modal for Property25 dashboards.
 *
 * Guarantees:
 * - Zero network requests, zero browser history mutations, zero fake waitlists,
 *   zero release date promises, and zero nonfunctional "Notify Me" controls.
 * - Full WCAG 2.2 AA compliance: focus trap, Escape dismissal, explicit focus
 *   restoration, readable Slate Blue & Deep Slate contrast, mobile safe scroll.
 */
export function FeatureComingSoonDialog({
  open,
  onOpenChange,
  shellClassName = "property25-owner-shell",
  themeClassName = "property25-theme",
  testId = "feature-coming-soon-dialog",
  featureName,
  categoryLabel,
  description,
  plannedCapabilities,
  icon,
  isPartial = false,
  existingCapabilitiesSummary,
  existingRoute,
  existingRouteLabel,
  supportingMessage,
  primaryButtonLabel = "Got it",
  onExploreAll,
  exploreAllLabel = "Explore upcoming tools",
  restoreFocusRef,
}: FeatureComingSoonDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        data-testid={testId}
        onCloseAutoFocus={(event) => {
          if (restoreFocusRef?.current) {
            event.preventDefault();
            restoreFocusRef.current.focus();
          }
        }}
        className={cn(
          themeClassName,
          "max-h-[90dvh] w-[calc(100vw-24px)] max-w-[508px] overflow-y-auto overscroll-contain rounded-2xl border border-border bg-surface p-4 text-foreground shadow-modal duration-200 motion-reduce:duration-0 sm:rounded-[18px] sm:p-7 [&>button.absolute]:hidden",
          shellClassName
        )}
      >
        <div className="space-y-3.5 sm:space-y-5">
          {/* Top Bar: Feature Icon Tile + Coming Soon Badge + Accessible Close Action */}
          <div className="flex items-start justify-between gap-2.5 sm:gap-3">
            <div className="flex min-w-0 items-start gap-3 sm:gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-primary/15 bg-background text-primary shadow-subtle sm:h-16 sm:w-16">
                {icon}
              </div>

              <div className="min-w-0 space-y-1 pt-0.5 sm:space-y-1.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  <Badge
                    variant="outline"
                    className="inline-flex items-center gap-1 border-primary/25 bg-primary/5 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.12em] text-primary"
                  >
                    <Lock className="h-2.5 w-2.5" aria-hidden="true" />
                    <span>Coming Soon</span>
                  </Badge>
                  {categoryLabel ? (
                    <span className="truncate text-[11px] font-medium text-slate-blue-700">
                      {categoryLabel}
                    </span>
                  ) : null}
                </div>

                <DialogTitle className="font-display text-[19px] font-bold leading-tight tracking-[-0.02em] text-foreground sm:text-[26px]">
                  {featureName}
                </DialogTitle>
              </div>
            </div>

            <button
              type="button"
              aria-label={`Close ${featureName} dialog`}
              onClick={() => onOpenChange(false)}
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-border bg-surface text-muted-foreground transition-colors duration-150 hover:bg-background hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 sm:h-9 sm:w-9"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          {/* Feature-Specific Description */}
          <DialogDescription className="text-sm leading-relaxed text-muted-foreground sm:text-[15px]">
            {description}
          </DialogDescription>

          {/* Existing Live Capabilities Card (Strictly for Partially Available Features) */}
          {isPartial && existingCapabilitiesSummary ? (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/75 px-4 py-3 text-xs leading-relaxed text-foreground">
              <p className="font-semibold text-emerald-800">
                Available today in your workspace
              </p>
              <p className="mt-0.5 text-foreground/85">
                {existingCapabilitiesSummary}
              </p>
            </div>
          ) : null}

          {/* Planned Capabilities */}
          <div className="space-y-2.5 rounded-xl border border-border/80 bg-background/60 p-4">
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-slate-blue-700">
              Planned capabilities
            </p>
            <ul className="space-y-2 text-[13.5px] leading-relaxed text-foreground/90">
              {plannedCapabilities.map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <span
                    aria-hidden="true"
                    className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary"
                  >
                    <Check className="h-2.5 w-2.5" />
                  </span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Honest Availability Message (No Release Dates / No Waitlists / No Guarantees) */}
          <p className="rounded-xl border border-border/80 bg-surface px-3.5 py-2.5 text-xs leading-relaxed text-muted-foreground">
            {supportingMessage}
          </p>

          {/* Footer Actions */}
          <div className="flex flex-col-reverse gap-2.5 pt-1 sm:flex-row sm:items-center sm:justify-end">
            {isPartial && existingRoute ? (
              <Button
                asChild
                variant="outline"
                className="h-11 w-full gap-1.5 rounded-xl border-border bg-surface text-xs font-semibold text-foreground hover:bg-background sm:h-11 sm:w-auto"
              >
                <Link href={existingRoute} onClick={() => onOpenChange(false)}>
                  <span>{existingRouteLabel ?? "Open live tool"}</span>
                  <ArrowUpRight className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
                </Link>
              </Button>
            ) : onExploreAll ? (
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  onOpenChange(false);
                  onExploreAll();
                }}
                className="h-11 w-full gap-1.5 rounded-xl border-border bg-surface text-xs font-semibold text-foreground hover:bg-background sm:h-11 sm:w-auto"
              >
                <Sparkles className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
                <span>{exploreAllLabel}</span>
              </Button>
            ) : null}

            <Button
              type="button"
              onClick={() => onOpenChange(false)}
              className="h-11 w-full rounded-xl bg-primary px-6 text-sm font-semibold text-primary-foreground shadow-subtle hover:bg-primary-hover sm:h-11 sm:w-auto"
            >
              {primaryButtonLabel}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
