import * as React from "react";
import type { LucideIcon } from "lucide-react";
import { Building2 } from "lucide-react";
import { cn } from "@/lib/utils/cn";

export interface EmptyStateProps extends React.HTMLAttributes<HTMLDivElement> {
  icon?: LucideIcon;
  badge?: string;
  title: string;
  description: string;
  metadata?: string;
  actions?: React.ReactNode;
}

/**
 * Reusable EmptyState primitive for database-backed sections when 0 records match
 * or when no production records have been published yet.
 */
export function EmptyState({
  icon: Icon = Building2,
  badge,
  title,
  description,
  metadata,
  actions,
  className,
  ...props
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-surface p-8 text-center shadow-subtle sm:p-10",
        className
      )}
      {...props}
    >
      <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-accent/20 bg-accent-subtle text-accent">
        <Icon className="h-5 w-5" aria-hidden="true" />
      </div>

      {badge ? (
        <span className="mt-4 inline-flex items-center rounded-full border border-border bg-surface-muted px-3 py-0.5 text-xs font-medium text-muted-foreground">
          {badge}
        </span>
      ) : null}

      <h3 className="mt-3 font-display text-base font-semibold text-foreground sm:text-lg">
        {title}
      </h3>

      <p className="mt-1.5 max-w-lg text-sm leading-relaxed text-muted-foreground">
        {description}
      </p>

      {metadata ? (
        <p className="mt-3 rounded-md bg-surface-muted px-3 py-1.5 font-mono text-xs text-muted-foreground">
          {metadata}
        </p>
      ) : null}

      {actions ? (
        <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
          {actions}
        </div>
      ) : null}
    </div>
  );
}

