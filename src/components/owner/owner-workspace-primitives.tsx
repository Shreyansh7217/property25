"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  Bell,
  CheckCircle2,
  Clock3,
  Info,
  RefreshCw,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils/cn";

export interface OwnerPageHeaderProps {
  eyebrow: string;
  title: string;
  description?: string;
  badges?: React.ReactNode;
  actions?: React.ReactNode;
  backHref?: string;
  backLabel?: string;
  className?: string;
}

/**
 * Canonical Owner Dashboard page header (Prompt 40 — Section 11).
 * Standardizes desktop/mobile title scale (26px -> 32px), eyebrow typography,
 * title-to-description spacing, and restrained action hierarchy across all
 * Property Owner workspace routes.
 */
export function OwnerPageHeader({
  eyebrow,
  title,
  description,
  badges,
  actions,
  backHref,
  backLabel,
  className,
}: OwnerPageHeaderProps) {
  return (
    <header
      className={cn(
        "flex flex-col justify-between gap-4 border-b border-border/80 pb-5 sm:flex-row sm:items-end",
        className
      )}
    >
      <div className="min-w-0 max-w-2xl space-y-1.5">
        {backHref && backLabel ? (
          <Button
            asChild
            variant="ghost"
            size="sm"
            className="-ml-2 mb-1 h-8 w-fit gap-1.5 px-2 text-xs font-semibold text-slate-blue-700 hover:bg-surface hover:text-primary"
          >
            <Link href={backHref}>
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{backLabel}</span>
            </Link>
          </Button>
        ) : null}

        <div className="flex flex-wrap items-center gap-2">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-primary">
            {eyebrow}
          </p>
          {badges}
        </div>

        <h1 className="font-display text-[26px] font-bold leading-tight tracking-tight text-foreground sm:text-[32px]">
          {title}
        </h1>

        {description ? (
          <p className="text-sm leading-relaxed text-muted-foreground sm:text-[15px]">
            {description}
          </p>
        ) : null}
      </div>

      {actions ? (
        <div className="flex shrink-0 flex-wrap items-center gap-2.5">{actions}</div>
      ) : null}
    </header>
  );
}

export type OwnerStatusTone = "success" | "warning" | "danger" | "info" | "neutral";

export interface OwnerStatusBadgeProps {
  label: string;
  tone?: OwnerStatusTone;
  icon?: "verified" | "pending" | "failed" | "info" | "bell" | "none";
  className?: string;
}

const TONE_CLASSES: Record<OwnerStatusTone, string> = {
  success: "border-emerald-200 bg-emerald-50 text-emerald-800",
  warning: "border-amber-200 bg-amber-50 text-amber-900",
  danger: "border-destructive/30 bg-destructive/10 text-destructive",
  info: "border-slate-blue-200 bg-slate-blue-50 text-slate-blue-700",
  neutral: "border-border bg-background text-muted-foreground",
};

/**
 * Unified Owner semantic status pill (Prompt 40 — Section 37).
 * Never communicates status by color alone; pairs concise text + subtle icon.
 */
export function OwnerStatusBadge({
  label,
  tone = "neutral",
  icon = "none",
  className,
}: OwnerStatusBadgeProps) {
  return (
    <Badge
      variant="outline"
      className={cn(
        "inline-flex h-[24px] items-center gap-1 rounded-full px-2.5 text-[11px] font-semibold leading-none",
        TONE_CLASSES[tone],
        className
      )}
    >
      {icon === "verified" ? (
        <CheckCircle2 className="h-3 w-3 shrink-0" aria-hidden="true" />
      ) : icon === "pending" ? (
        <Clock3 className="h-3 w-3 shrink-0" aria-hidden="true" />
      ) : icon === "failed" ? (
        <XCircle className="h-3 w-3 shrink-0" aria-hidden="true" />
      ) : icon === "info" ? (
        <Info className="h-3 w-3 shrink-0" aria-hidden="true" />
      ) : icon === "bell" ? (
        <Bell className="h-3 w-3 shrink-0" aria-hidden="true" />
      ) : null}
      <span>{label}</span>
    </Badge>
  );
}

export interface OwnerSectionCardProps {
  title: string;
  description?: string;
  icon?: React.ReactNode;
  headerAction?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  bodyClassName?: string;
}

export function OwnerSectionCard({
  title,
  description,
  icon,
  headerAction,
  children,
  className,
  bodyClassName,
}: OwnerSectionCardProps) {
  return (
    <section
      className={cn(
        "overflow-hidden rounded-2xl border border-border bg-surface shadow-subtle",
        className
      )}
    >
      <div className="flex flex-col justify-between gap-3 border-b border-border/80 px-5 py-4 sm:flex-row sm:items-center sm:px-6">
        <div className="flex min-w-0 items-start gap-2.5">
          {icon ? (
            <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border/80 bg-background text-slate-blue-700">
              {icon}
            </span>
          ) : null}
          <div className="min-w-0">
            <h2 className="font-display text-base font-bold text-foreground sm:text-[17px]">
              {title}
            </h2>
            {description ? (
              <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                {description}
              </p>
            ) : null}
          </div>
        </div>
        {headerAction ? <div className="shrink-0">{headerAction}</div> : null}
      </div>
      <div className={cn("p-5 sm:p-6", bodyClassName)}>{children}</div>
    </section>
  );
}

export interface OwnerEmptyStateProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
  className?: string;
}

export function OwnerEmptyState({
  icon,
  title,
  description,
  action,
  className,
}: OwnerEmptyStateProps) {
  return (
    <div
      className={cn(
        "rounded-2xl border border-dashed border-border bg-surface px-6 py-10 text-center shadow-subtle sm:px-10 sm:py-12",
        className
      )}
    >
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-border/80 bg-background text-slate-blue-700">
        {icon}
      </div>
      <h2 className="mt-4 font-display text-lg font-bold text-foreground">
        {title}
      </h2>
      <p className="mx-auto mt-1.5 max-w-md text-sm leading-relaxed text-muted-foreground">
        {description}
      </p>
      {action ? <div className="mt-5 flex justify-center">{action}</div> : null}
    </div>
  );
}

export interface OwnerErrorBannerProps {
  title?: string;
  message: string;
  onRetry?: () => void | Promise<void>;
  retrying?: boolean;
  className?: string;
}

export function OwnerErrorBanner({
  title = "Something went wrong",
  message,
  onRetry,
  retrying = false,
  className,
}: OwnerErrorBannerProps) {
  return (
    <div
      role="alert"
      className={cn(
        "flex flex-col justify-between gap-3 rounded-2xl border border-destructive/30 bg-destructive/5 p-4 text-sm sm:flex-row sm:items-center",
        className
      )}
    >
      <div className="flex items-start gap-3">
        <AlertTriangle
          className="mt-0.5 h-5 w-5 shrink-0 text-destructive"
          aria-hidden="true"
        />
        <div>
          <p className="font-semibold text-foreground">{title}</p>
          <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
            {message}
          </p>
        </div>
      </div>
      {onRetry ? (
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={retrying}
          onClick={() => void onRetry()}
          className="h-10 shrink-0 gap-1.5 border-border bg-surface text-xs font-semibold sm:h-9"
        >
          <RefreshCw
            className={cn("h-3.5 w-3.5", retrying && "animate-spin")}
            aria-hidden="true"
          />
          <span>{retrying ? "Retrying..." : "Try again"}</span>
        </Button>
      ) : null}
    </div>
  );
}

export function resolveOwnerVerificationBadge(
  status?: string | null
): { label: string; tone: OwnerStatusTone; icon: OwnerStatusBadgeProps["icon"] } {
  const normalized = (status ?? "").toUpperCase();
  if (normalized === "APPROVED" || normalized === "VERIFIED") {
    return { label: "Verification Approved", tone: "success", icon: "verified" };
  }
  if (normalized === "PENDING" || normalized === "UNDER_REVIEW" || normalized === "SUBMITTED") {
    return { label: "Verification Pending", tone: "warning", icon: "pending" };
  }
  if (normalized === "REJECTED") {
    return { label: "Verification Declined", tone: "danger", icon: "failed" };
  }
  return { label: "Standard Self-Owner", tone: "info", icon: "info" };
}

export function OwnerPrivacyAssuranceBanner({
  text = "Your private mobile number, personal email address, and street address are never displayed publicly on Property25.",
}: {
  text?: string;
}) {
  return (
    <div className="flex items-start gap-2.5 rounded-xl border border-slate-blue-200/80 bg-slate-blue-50/60 px-3.5 py-3 text-xs leading-relaxed text-slate-blue-700">
      <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-slate-blue-700" aria-hidden="true" />
      <span>{text}</span>
    </div>
  );
}
