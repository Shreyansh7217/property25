"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowUpRight, Check, Lock, Sparkles, X } from "lucide-react";
import { BrokerFeatureIcon } from "@/components/broker/broker-feature-icon";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  getCategoryMeta,
  type BrokerFeatureDefinition,
  type BrokerFeaturePreviewType,
} from "@/lib/broker/broker-feature-registry";

/* ============================================================================
 * 1. Lightweight Decorative Conceptual Previews (Strictly Brand Palette — Zero Fake Data)
 * ============================================================================ */

function BrokerFeaturePreview({ type }: { type: BrokerFeaturePreviewType }) {
  return (
    <div
      className="overflow-hidden rounded-xl border border-border/80 bg-warm/60 p-3.5"
      data-testid="broker-feature-conceptual-preview"
    >
      <div className="mb-2 flex items-center justify-between text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
        <span>Conceptual preview</span>
        <span className="inline-flex items-center gap-1 text-slate-blue-700">
          <Lock className="h-2.5 w-2.5" aria-hidden="true" />
          Not active yet
        </span>
      </div>

      <div
        aria-hidden="true"
        className="flex h-20 items-center justify-center rounded-lg border border-border/70 bg-surface px-4"
      >
        {type === "matching" ? (
          <svg viewBox="0 0 280 64" className="h-14 w-full max-w-[260px]">
            <rect x="6" y="14" width="84" height="36" rx="7" fill="#F8F4EA" stroke="#6B0F29" strokeWidth="1.4" />
            <rect x="16" y="24" width="44" height="5" rx="2.5" fill="#6B0F29" opacity="0.75" />
            <rect x="16" y="34" width="60" height="4" rx="2" fill="#D5D9DD" />
            <path d="M94 32 H134 M134 32 L160 18 M134 32 L160 46" stroke="#2F4A64" strokeWidth="1.5" strokeDasharray="3 3" fill="none" />
            <circle cx="134" cy="32" r="4" fill="#6B0F29" />
            <rect x="164" y="8" width="108" height="20" rx="5" fill="#FFFFFF" stroke="#2F4A64" strokeWidth="1.2" />
            <rect x="174" y="16" width="58" height="4" rx="2" fill="#2F4A64" opacity="0.65" />
            <rect x="164" y="36" width="108" height="20" rx="5" fill="#FFFFFF" stroke="#D5D9DD" strokeWidth="1.2" />
            <rect x="174" y="44" width="68" height="4" rx="2" fill="#94A3B8" opacity="0.65" />
          </svg>
        ) : type === "voice-wave" ? (
          <svg viewBox="0 0 280 64" className="h-14 w-full max-w-[260px]">
            <circle cx="34" cy="32" r="16" fill="#F8F4EA" stroke="#6B0F29" strokeWidth="1.4" />
            <circle cx="34" cy="32" r="6" fill="#6B0F29" opacity="0.85" />
            {[16, 28, 42, 22, 48, 34, 20, 44, 26, 38, 18, 30, 22, 14].map((h, i) => (
              <rect
                key={i}
                x={68 + i * 14}
                y={32 - h / 2}
                width="6"
                height={h}
                rx="3"
                fill={i % 3 === 0 ? "#6B0F29" : "#2F4A64"}
                opacity={i % 3 === 0 ? 0.85 : 0.45}
              />
            ))}
          </svg>
        ) : type === "workflow" ? (
          <svg viewBox="0 0 280 64" className="h-14 w-full max-w-[260px]">
            <rect x="10" y="18" width="64" height="28" rx="6" fill="#F8F4EA" stroke="#6B0F29" strokeWidth="1.4" />
            <rect x="20" y="29" width="44" height="5" rx="2.5" fill="#6B0F29" opacity="0.7" />
            <line x1="74" y1="32" x2="108" y2="32" stroke="#2F4A64" strokeWidth="1.5" />
            <rect x="108" y="18" width="64" height="28" rx="6" fill="#FFFFFF" stroke="#2F4A64" strokeWidth="1.4" />
            <rect x="118" y="29" width="44" height="5" rx="2.5" fill="#2F4A64" opacity="0.7" />
            <line x1="172" y1="32" x2="206" y2="32" stroke="#2F4A64" strokeWidth="1.5" />
            <rect x="206" y="18" width="64" height="28" rx="6" fill="#FFFFFF" stroke="#D5D9DD" strokeWidth="1.4" />
            <rect x="216" y="29" width="44" height="5" rx="2.5" fill="#6B0F29" opacity="0.5" />
          </svg>
        ) : type === "ai-chat" || type === "messaging" ? (
          <svg viewBox="0 0 280 64" className="h-14 w-full max-w-[260px]">
            <rect x="14" y="10" width="152" height="18" rx="8" fill="#F8F4EA" stroke="#D5D9DD" strokeWidth="1.2" />
            <rect x="24" y="17" width="96" height="4" rx="2" fill="#2F4A64" opacity="0.65" />
            <rect x="114" y="34" width="152" height="20" rx="8" fill="#6B0F29" opacity="0.1" stroke="#6B0F29" strokeWidth="1.2" />
            <rect x="126" y="42" width="112" height="4" rx="2" fill="#6B0F29" opacity="0.75" />
          </svg>
        ) : type === "brochure" || type === "ai-copy" ? (
          <svg viewBox="0 0 280 64" className="h-14 w-full max-w-[260px]">
            <rect x="34" y="8" width="212" height="48" rx="7" fill="#FFFFFF" stroke="#D5D9DD" strokeWidth="1.3" />
            <rect x="44" y="16" width="62" height="32" rx="4" fill="#F8F4EA" stroke="#6B0F29" strokeWidth="1.2" />
            <rect x="118" y="18" width="84" height="5" rx="2.5" fill="#6B0F29" opacity="0.8" />
            <rect x="118" y="29" width="112" height="4" rx="2" fill="#2F4A64" opacity="0.45" />
            <rect x="118" y="39" width="92" height="4" rx="2" fill="#D5D9DD" />
          </svg>
        ) : type === "network" || type === "co-brokerage" ? (
          <svg viewBox="0 0 280 64" className="h-14 w-full max-w-[260px]">
            <line x1="64" y1="32" x2="140" y2="20" stroke="#2F4A64" strokeWidth="1.4" strokeDasharray="3 3" />
            <line x1="140" y1="20" x2="216" y2="32" stroke="#2F4A64" strokeWidth="1.4" strokeDasharray="3 3" />
            <line x1="64" y1="32" x2="140" y2="48" stroke="#D5D9DD" strokeWidth="1.4" />
            <line x1="140" y1="48" x2="216" y2="32" stroke="#D5D9DD" strokeWidth="1.4" />
            <circle cx="64" cy="32" r="12" fill="#F8F4EA" stroke="#6B0F29" strokeWidth="1.5" />
            <circle cx="140" cy="20" r="10" fill="#FFFFFF" stroke="#2F4A64" strokeWidth="1.5" />
            <circle cx="140" cy="48" r="8" fill="#FFFFFF" stroke="#D5D9DD" strokeWidth="1.4" />
            <circle cx="216" cy="32" r="12" fill="#F8F4EA" stroke="#6B0F29" strokeWidth="1.5" />
          </svg>
        ) : type === "protection" || type === "duplicate-check" ? (
          <svg viewBox="0 0 280 64" className="h-14 w-full max-w-[260px]">
            <path d="M56 12 L80 20 V35 C80 46 69 52 56 56 C43 52 32 46 32 35 V20 Z" fill="#F8F4EA" stroke="#6B0F29" strokeWidth="1.5" />
            <path d="M48 33 L54 39 L65 27" fill="none" stroke="#6B0F29" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            <rect x="104" y="16" width="144" height="12" rx="4" fill="#F8F4EA" stroke="#D5D9DD" strokeWidth="1.2" />
            <rect x="114" y="20" width="84" height="4" rx="2" fill="#2F4A64" opacity="0.65" />
            <rect x="104" y="36" width="144" height="12" rx="4" fill="#FFFFFF" stroke="#D5D9DD" strokeWidth="1.2" />
            <rect x="114" y="40" width="102" height="4" rx="2" fill="#94A3B8" opacity="0.65" />
          </svg>
        ) : type === "calendar-timeline" ? (
          <svg viewBox="0 0 280 64" className="h-14 w-full max-w-[260px]">
            <line x1="22" y1="32" x2="258" y2="32" stroke="#D5D9DD" strokeWidth="1.5" />
            <circle cx="48" cy="32" r="7" fill="#F8F4EA" stroke="#6B0F29" strokeWidth="1.5" />
            <circle cx="140" cy="32" r="7" fill="#FFFFFF" stroke="#2F4A64" strokeWidth="1.5" />
            <circle cx="232" cy="32" r="7" fill="#F8F4EA" stroke="#6B0F29" strokeWidth="1.5" />
            <rect x="24" y="10" width="48" height="10" rx="4" fill="#6B0F29" opacity="0.14" stroke="#6B0F29" strokeWidth="1" />
            <rect x="114" y="44" width="52" height="10" rx="4" fill="#2F4A64" opacity="0.14" stroke="#2F4A64" strokeWidth="1" />
            <rect x="206" y="10" width="52" height="10" rx="4" fill="#F8F4EA" stroke="#D5D9DD" strokeWidth="1" />
          </svg>
        ) : (
          <svg viewBox="0 0 280 64" className="h-14 w-full max-w-[260px]">
            <rect x="10" y="10" width="260" height="44" rx="7" fill="#FFFFFF" stroke="#D5D9DD" strokeWidth="1.2" />
            <rect x="22" y="20" width="60" height="6" rx="3" fill="#6B0F29" opacity="0.75" />
            <rect x="92" y="20" width="84" height="6" rx="3" fill="#2F4A64" opacity="0.5" />
            <rect x="186" y="20" width="72" height="6" rx="3" fill="#D5D9DD" />
            <rect x="22" y="36" width="124" height="5" rx="2.5" fill="#2F4A64" opacity="0.35" />
            <rect x="156" y="36" width="102" height="5" rx="2.5" fill="#6B0F29" opacity="0.25" />
          </svg>
        )}
      </div>
    </div>
  );
}

/* ============================================================================
 * 2. Reusable Centralized Coming Soon Modal
 * ============================================================================ */

export interface BrokerComingSoonDialogProps {
  feature: BrokerFeatureDefinition | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Hide "Explore upcoming features" link when already on the directory page */
  hideExploreDirectoryLink?: boolean;
  /** Optional ref to explicitly restore focus when opened via mobile drawer */
  restoreFocusRef?: React.RefObject<HTMLElement | null>;
}

export function BrokerComingSoonDialog({
  feature,
  open,
  onOpenChange,
  hideExploreDirectoryLink = false,
  restoreFocusRef,
}: BrokerComingSoonDialogProps) {
  const category = feature ? getCategoryMeta(feature.category) : null;
  const isPartiallyImplemented =
    feature?.availability === "PARTIALLY_IMPLEMENTED";

  return (
    <Dialog open={open && Boolean(feature)} onOpenChange={onOpenChange}>
      <DialogContent
        data-testid="broker-coming-soon-dialog"
        onCloseAutoFocus={(event) => {
          if (restoreFocusRef?.current) {
            event.preventDefault();
            restoreFocusRef.current.focus();
          }
        }}
        className="property25-theme property25-broker-shell max-h-[90dvh] w-[calc(100vw-24px)] max-w-[496px] overflow-y-auto rounded-2xl border border-border bg-surface p-6 text-foreground shadow-strong sm:p-7 [&>button.absolute]:hidden"
      >
        {feature ? (
          <div className="space-y-5">
            {/* Top Bar: Status Pill + Accessible Close Button */}
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3.5">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-primary/15 bg-primary-subtle text-primary sm:h-16 sm:w-16">
                  <BrokerFeatureIcon
                    name={feature.icon}
                    className="h-7 w-7 sm:h-8 sm:w-8"
                  />
                </div>
                <div className="min-w-0 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge
                      variant="outline"
                      className="inline-flex items-center gap-1 border-primary/25 bg-primary-subtle px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.12em] text-primary"
                    >
                      <Lock className="h-2.5 w-2.5" aria-hidden="true" />
                      <span>
                        {isPartiallyImplemented ? "Enhanced Soon" : "Coming Soon"}
                      </span>
                    </Badge>
                    {category ? (
                      <span className="text-[11px] font-medium text-muted-foreground">
                        {category.shortLabel}
                      </span>
                    ) : null}
                  </div>
                  <DialogTitle className="font-display text-[22px] font-bold leading-tight tracking-[-0.02em] text-foreground sm:text-2xl">
                    {feature.name}
                  </DialogTitle>
                </div>
              </div>

              <button
                type="button"
                aria-label="Close upcoming feature dialog"
                onClick={() => onOpenChange(false)}
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border bg-surface text-muted-foreground transition-colors hover:bg-warm hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <DialogDescription className="text-sm leading-relaxed text-muted-foreground">
              {feature.description}
            </DialogDescription>

            {/* Existing Live Capabilities Banner (For Partially Implemented Features Only) */}
            {isPartiallyImplemented && feature.existingCapabilitiesSummary ? (
              <div className="rounded-xl border border-success/30 bg-success/10 px-3.5 py-2.5 text-xs leading-relaxed text-foreground">
                <p className="font-semibold text-success">Live today in your workspace</p>
                <p className="mt-0.5 text-foreground/85">
                  {feature.existingCapabilitiesSummary}
                </p>
              </div>
            ) : null}

            {/* Tasteful Conceptual Preview */}
            <BrokerFeaturePreview type={feature.previewType} />

            {/* Planned Capabilities List */}
            <div className="space-y-2.5">
              <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-slate-blue-700">
                What you will be able to do
              </p>
              <ul className="space-y-2 text-[13px] leading-relaxed text-foreground/90">
                {feature.plannedCapabilities.map((capability) => (
                  <li key={capability} className="flex items-start gap-2.5">
                    <span
                      aria-hidden="true"
                      className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-primary-subtle text-primary"
                    >
                      <Check className="h-2.5 w-2.5" />
                    </span>
                    <span>{capability}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Honest Availability Notice (Zero Fake Waitlists / Zero Fake Launch Dates) */}
            <p className="rounded-xl border border-border bg-warm/50 px-3.5 py-2.5 text-xs leading-relaxed text-muted-foreground">
              {isPartiallyImplemented
                ? "These advanced capabilities are currently in development and are not yet available. Existing core tools remain fully operational."
                : "This feature is currently in development and is not yet available. No action or payment is required."}
            </p>

            {/* Primary & Optional Secondary Actions */}
            <div className="flex flex-col-reverse gap-2.5 pt-1 sm:flex-row sm:items-center sm:justify-end">
              {feature.existingRoute ? (
                <Button
                  asChild
                  variant="outline"
                  className="h-11 w-full gap-1.5 sm:w-auto"
                >
                  <Link
                    href={feature.existingRoute}
                    onClick={() => onOpenChange(false)}
                  >
                    <span>{feature.existingRouteLabel ?? "Open current workspace"}</span>
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </Button>
              ) : !hideExploreDirectoryLink ? (
                <Button
                  asChild
                  variant="outline"
                  className="h-11 w-full gap-1.5 sm:w-auto"
                >
                  <Link
                    href="/dashboard/broker/upcoming-features"
                    onClick={() => onOpenChange(false)}
                  >
                    <Sparkles className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
                    <span>Explore upcoming features</span>
                  </Link>
                </Button>
              ) : null}

              <Button
                type="button"
                onClick={() => onOpenChange(false)}
                className="h-11 w-full px-6 sm:w-auto"
              >
                Got it
              </Button>
            </div>
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
