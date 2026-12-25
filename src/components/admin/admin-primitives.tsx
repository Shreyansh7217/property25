"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Inbox,
  RotateCcw,
  Search,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils/cn";

/**
 * Shared Enterprise Admin Design System Primitives (Property25 Brand System)
 * Palette: Burgundy Prime #6B0F29, Slate Blue #2F4A64, Soft Gray #D5D9DD,
 * Ivory Creme #F8F4EA, Deep Slate #1E2936, Elevated Cards #FFFFFF.
 */

export interface AdminKpiCardProps {
  label: string;
  value: string | number;
  detail?: string;
  icon?: React.ComponentType<{ className?: string }> | React.ReactNode;
  href?: string;
  onClick?: () => void;
  active?: boolean;
  tone?: "default" | "accent" | "success" | "warning";
  className?: string;
}

function renderAdminIcon(
  icon: React.ComponentType<{ className?: string }> | React.ReactNode | undefined,
  className: string
): React.ReactNode {
  if (!icon) return null;
  if (React.isValidElement(icon)) return icon;
  if (typeof icon === "function" || (typeof icon === "object" && "$$typeof" in icon)) {
    const IconComp = icon as React.ComponentType<{ className?: string }>;
    return <IconComp className={className} aria-hidden="true" />;
  }
  return icon;
}

export function AdminKpiCard({
  label,
  value,
  detail,
  icon,
  href,
  onClick,
  active = false,
  tone = "default",
  className,
}: AdminKpiCardProps) {
  const renderedIcon = renderAdminIcon(icon, "h-4 w-4");
  const iconToneClass =
    tone === "success"
      ? "bg-emerald-50 text-emerald-700 border-emerald-200/80"
      : tone === "warning"
        ? "bg-amber-50 text-amber-800 border-amber-200/80"
        : tone === "accent"
          ? "bg-burgundy-50 text-burgundy-700 border-burgundy-200/80"
          : "bg-ivory-50 text-slate-blue-700 border-p25-neutral-200";

  const cardClasses = cn(
    "group block w-full rounded-xl border bg-surface p-4 text-left shadow-subtle transition-all duration-fast ease-architectural sm:p-5",
    active
      ? "border-burgundy-700 bg-ivory-50/70 ring-2 ring-burgundy-700/15 shadow-architectural"
      : "border-p25-neutral-200 hover:border-burgundy-300 hover:shadow-architectural",
    (href || onClick) && "cursor-pointer",
    className
  );

  const inner = (
    <>
      <div className="flex items-start justify-between gap-2">
        <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
          {label}
        </span>
        {renderedIcon ? (
          <span
            className={cn(
              "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border transition-colors duration-fast",
              iconToneClass
            )}
          >
            {renderedIcon}
          </span>
        ) : null}
      </div>
      <p className="lsf-kpi-number mt-2.5">
        {value}
      </p>
      {detail ? (
        <p className="mt-1 line-clamp-1 text-xs text-muted-foreground">{detail}</p>
      ) : null}
    </>
  );

  if (href) {
    return (
      <Link href={href} className={cardClasses}>
        {inner}
      </Link>
    );
  }

  if (onClick) {
    return (
      <button type="button" onClick={onClick} className={cardClasses}>
        {inner}
      </button>
    );
  }

  return <div className={cardClasses}>{inner}</div>;
}

export type AdminSemanticStatus =
  | "ACTIVE"
  | "PUBLISHED"
  | "APPROVED"
  | "RESOLVED"
  | "CLOSED_WON"
  | "SENT"
  | "PENDING_MODERATION"
  | "PENDING"
  | "CHANGES_REQUESTED"
  | "NEW"
  | "INACTIVE"
  | "CONTACTED"
  | "QUALIFIED"
  | "SITE_VISIT_SCHEDULED"
  | "DRAFT"
  | "PAUSED"
  | "SOLD"
  | "RENTED"
  | "UNDER_OFFER"
  | "ARCHIVED"
  | "EXPIRED"
  | "LOCKED"
  | "REJECTED"
  | "FAILED"
  | "CLOSED_LOST"
  | "DEAD_LETTER"
  | string;

export function AdminStatusBadge({
  status,
  label,
  className,
}: {
  status: AdminSemanticStatus;
  label?: string;
  className?: string;
}) {
  const normalized = String(status).toUpperCase();
  let variant: "success" | "warning" | "destructive" | "accent" | "secondary" | "outline" =
    "outline";

  if (
    ["ACTIVE", "PUBLISHED", "APPROVED", "RESOLVED", "CLOSED_WON", "SENT"].includes(
      normalized
    )
  ) {
    variant = "success";
  } else if (
    ["PENDING_MODERATION", "PENDING", "CHANGES_REQUESTED", "INACTIVE", "NEW"].includes(
      normalized
    )
  ) {
    variant = "warning";
  } else if (["CONTACTED", "QUALIFIED", "SITE_VISIT_SCHEDULED"].includes(normalized)) {
    variant = "accent";
  } else if (["REJECTED", "FAILED", "CLOSED_LOST", "DEAD_LETTER"].includes(normalized)) {
    variant = "destructive";
  } else if (["DRAFT", "SOLD", "RENTED", "UNDER_OFFER", "LOCKED"].includes(normalized)) {
    variant = "secondary";
  }

  const display =
    label ??
    (normalized === "ACTIVE"
      ? "Published"
      : normalized === "CLOSED_WON"
        ? "Resolved"
        : normalized.replaceAll("_", " "));

  return (
    <Badge
      variant={variant}
      className={cn("whitespace-nowrap text-[11px] font-semibold", className)}
    >
      {display}
    </Badge>
  );
}

export function AdminDataTableToolbar({
  searchValue,
  onSearchChange,
  onSearchSubmit,
  searchPlaceholder = "Search records...",
  searchLabel = "Search records",
  filters,
  actions,
  hasActiveFilters = false,
  onClearFilters,
  resultSummary,
  className,
}: {
  searchValue: string;
  onSearchChange: (value: string) => void;
  onSearchSubmit?: () => void;
  searchPlaceholder?: string;
  searchLabel?: string;
  filters?: React.ReactNode;
  actions?: React.ReactNode;
  hasActiveFilters?: boolean;
  onClearFilters?: () => void;
  resultSummary?: string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "rounded-xl border border-border bg-surface p-4 shadow-subtle",
        className
      )}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onSearchSubmit?.();
        }}
        className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between"
      >
        <div className="flex flex-1 flex-wrap items-center gap-2.5">
          <div className="relative min-w-0 basis-full sm:min-w-[220px] sm:max-w-sm sm:basis-auto sm:flex-1">
            <label htmlFor="admin-toolbar-search" className="sr-only">
              {searchLabel}
            </label>
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <input
              id="admin-toolbar-search"
              type="search"
              value={searchValue}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder={searchPlaceholder}
              className="h-9 w-full rounded-lg border border-border bg-section/60 pl-9 pr-8 text-sm text-foreground placeholder:text-muted-foreground transition-colors focus:border-accent focus:bg-surface focus:outline-none focus:ring-2 focus:ring-ring/20"
            />
            {searchValue ? (
              <button
                type="button"
                aria-label="Clear search query"
                onClick={() => onSearchChange("")}
                className="absolute right-2 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded text-muted-foreground hover:bg-surface-muted hover:text-foreground"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            ) : null}
          </div>

          {filters}

          {hasActiveFilters && onClearFilters ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={onClearFilters}
              className="h-9 gap-1.5 text-xs text-muted-foreground hover:text-foreground"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Clear Filters</span>
            </Button>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {resultSummary ? (
            <span className="text-xs font-medium text-muted-foreground">
              {resultSummary}
            </span>
          ) : null}
          {actions}
        </div>
      </form>
    </div>
  );
}

export function AdminDataTablePagination({
  page,
  totalPages,
  totalCount,
  disabled = false,
  onPageChange,
}: {
  page: number;
  totalPages: number;
  totalCount: number;
  disabled?: boolean;
  onPageChange: (nextPage: number) => void;
}) {
  if (totalPages <= 1) return null;

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border bg-section/40 px-4 py-3 text-xs text-muted-foreground">
      <span>
        Page <strong className="text-foreground">{page}</strong> of{" "}
        <strong className="text-foreground">{totalPages}</strong> ·{" "}
        <strong className="text-foreground">{totalCount.toLocaleString("en-IN")}</strong>{" "}
        records
      </span>
      <div className="flex items-center gap-1.5">
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={disabled || page <= 1}
          onClick={() => onPageChange(Math.max(1, page - 1))}
          className="h-8 gap-1 px-2.5 text-xs"
        >
          <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Previous</span>
        </Button>
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={disabled || page >= totalPages}
          onClick={() => onPageChange(Math.min(totalPages, page + 1))}
          className="h-8 gap-1 px-2.5 text-xs"
        >
          <span>Next</span>
          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Button>
      </div>
    </div>
  );
}

export function AdminTableSkeleton({
  rows = 6,
  columns = 6,
  showThumbnail = true,
  label = "Loading records...",
}: {
  rows?: number;
  columns?: number;
  showThumbnail?: boolean;
  label?: string;
}) {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label={label}
      className="overflow-hidden rounded-xl border border-border bg-surface shadow-subtle"
    >
      <div className="border-b border-border bg-section/60 px-4 py-3">
        <div className="flex items-center gap-4">
          {Array.from({ length: Math.min(columns, 6) }).map((_, idx) => (
            <Skeleton key={idx} className="h-3.5 w-24" />
          ))}
        </div>
      </div>
      <div className="divide-y divide-border">
        {Array.from({ length: rows }).map((_, rowIdx) => (
          <div key={rowIdx} className="flex items-center gap-4 px-4 py-3.5">
            {showThumbnail ? (
              <Skeleton className="h-10 w-14 shrink-0 rounded-lg" />
            ) : null}
            <div className="min-w-0 flex-1 space-y-2">
              <Skeleton className="h-4 w-2/5" />
              <Skeleton className="h-3 w-1/4" />
            </div>
            <Skeleton className="hidden h-4 w-24 sm:block" />
            <Skeleton className="hidden h-6 w-20 rounded-full md:block" />
            <Skeleton className="h-8 w-20 rounded-lg" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function AdminEmptyState({
  icon = Inbox,
  title,
  description,
  primaryAction,
  secondaryAction,
  className,
}: {
  icon?: React.ComponentType<{ className?: string }> | React.ReactNode;
  title: string;
  description: string;
  primaryAction?: { label: string; href?: string; onClick?: () => void };
  secondaryAction?: { label: string; href?: string; onClick?: () => void };
  className?: string;
}) {
  const renderedIcon = renderAdminIcon(icon, "h-5 w-5");
  return (
    <div
      className={cn(
        "rounded-xl border border-dashed border-border bg-surface px-6 py-12 text-center shadow-subtle",
        className
      )}
    >
      <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl border border-border bg-section text-muted-foreground">
        {renderedIcon}
      </div>
      <h3 className="mt-4 font-display text-base font-bold text-primary">{title}</h3>
      <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-muted-foreground sm:text-sm">
        {description}
      </p>
      {primaryAction || secondaryAction ? (
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
          {primaryAction ? (
            primaryAction.href ? (
              <Button asChild size="sm" variant="accent">
                <Link href={primaryAction.href}>{primaryAction.label}</Link>
              </Button>
            ) : (
              <Button
                type="button"
                size="sm"
                variant="accent"
                onClick={primaryAction.onClick}
              >
                {primaryAction.label}
              </Button>
            )
          ) : null}
          {secondaryAction ? (
            secondaryAction.href ? (
              <Button asChild size="sm" variant="outline">
                <Link href={secondaryAction.href}>{secondaryAction.label}</Link>
              </Button>
            ) : (
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={secondaryAction.onClick}
              >
                {secondaryAction.label}
              </Button>
            )
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

export function AdminErrorState({
  title = "Unable to load data",
  message,
  onRetry,
  className,
}: {
  title?: string;
  message: string;
  onRetry?: () => void;
  className?: string;
}) {
  return (
    <div
      role="alert"
      className={cn(
        "flex flex-col items-start justify-between gap-3 rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm sm:flex-row sm:items-center",
        className
      )}
    >
      <div className="flex items-start gap-2.5">
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-destructive" aria-hidden="true" />
        <div>
          <p className="font-semibold text-destructive">{title}</p>
          <p className="mt-0.5 text-xs text-destructive/90">{message}</p>
        </div>
      </div>
      {onRetry ? (
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={onRetry}
          className="shrink-0 border-destructive/30 bg-surface text-xs text-destructive hover:bg-destructive/10"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Retry</span>
        </Button>
      ) : null}
    </div>
  );
}

export function AdminFormSection({
  title,
  description,
  children,
  className,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section
      className={cn(
        "rounded-xl border border-border bg-surface p-5 shadow-subtle sm:p-6",
        className
      )}
    >
      <div className="border-b border-border pb-3.5">
        <h2 className="font-display text-base font-bold text-primary">{title}</h2>
        {description ? (
          <p className="mt-0.5 text-xs text-muted-foreground">{description}</p>
        ) : null}
      </div>
      <div className="mt-4 space-y-4">{children}</div>
    </section>
  );
}

export function AdminFormField({
  label,
  htmlFor,
  required,
  description,
  error,
  children,
  className,
}: {
  label: string;
  htmlFor?: string;
  required?: boolean;
  description?: string;
  error?: string | null;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("space-y-1.5", className)}>
      <label
        htmlFor={htmlFor}
        className="block text-xs font-semibold text-primary"
      >
        {label}
        {required ? <span className="ml-0.5 text-destructive">*</span> : null}
      </label>
      {children}
      {description && !error ? (
        <p className="text-[11px] leading-relaxed text-muted-foreground">{description}</p>
      ) : null}
      {error ? (
        <p role="alert" className="text-xs font-medium text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  );
}

/**
 * Accessible slide-over right inspector drawer with backdrop, Escape-to-close,
 * scroll containment, and sticky header/footer.
 */
export function AdminSlideDrawer({
  open,
  onClose,
  title,
  subtitle,
  badge,
  footer,
  children,
  widthClassName = "max-w-xl",
  testId = "admin-slide-drawer",
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  badge?: React.ReactNode;
  footer?: React.ReactNode;
  children: React.ReactNode;
  widthClassName?: string;
  testId?: string;
}) {
  React.useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      data-testid={testId}
      className="fixed inset-0 z-50 flex justify-end bg-slate-950/45 backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={cn(
          "flex h-[100dvh] w-full flex-col border-l border-border bg-surface shadow-elevated",
          widthClassName
        )}
      >
        <div className="flex items-start justify-between gap-3 border-b border-border bg-surface px-4 py-3.5 sm:px-6 sm:py-4">
          <div className="min-w-0">
            {badge ? <div className="mb-1.5 flex flex-wrap items-center gap-2">{badge}</div> : null}
            <h2 className="truncate font-display text-lg font-bold text-primary">
              {title}
            </h2>
            {subtitle ? (
              <p className="mt-0.5 truncate text-xs text-muted-foreground">{subtitle}</p>
            ) : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={`Close ${title}`}
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-surface-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="overscroll-contain-safe flex-1 overflow-y-auto px-4 py-4 sm:px-6 sm:py-5">
          {children}
        </div>

        {footer ? (
          <div className="border-t border-border bg-section/60 px-4 pt-3.5 pb-[max(0.875rem,env(safe-area-inset-bottom))] sm:px-6">
            {footer}
          </div>
        ) : null}
      </div>
    </div>
  );
}
