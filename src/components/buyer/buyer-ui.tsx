import * as React from "react";
import Link from "next/link";
import { ArrowRight, type LucideIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils/cn";

const FOCUS = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

export function BuyerPageHeader({
  title,
  description,
  badge,
  action,
}: {
  title: string;
  description?: string;
  badge?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-[28px] sm:leading-tight">{title}</h1>
          {badge ? <Badge variant="warm">{badge}</Badge> : null}
        </div>
        {description ? <p className="mt-1.5 max-w-2xl text-sm leading-6 text-muted-foreground">{description}</p> : null}
      </div>
      {action ? <div className="flex shrink-0 flex-wrap items-center gap-2">{action}</div> : null}
    </div>
  );
}

export function BuyerSection({
  id,
  title,
  description,
  href,
  linkLabel,
  className,
  children,
}: {
  id: string;
  title: string;
  description?: React.ReactNode;
  href?: string;
  linkLabel?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <section aria-labelledby={id} className={cn("space-y-4", className)}>
      <div className="flex items-end justify-between gap-4">
        <div className="min-w-0">
          <h2 id={id} className="font-display text-lg font-bold text-foreground sm:text-xl">{title}</h2>
          {description ? <p className="mt-0.5 text-sm text-muted-foreground">{description}</p> : null}
        </div>
        {href ? (
          <Link href={href} className={cn("inline-flex min-h-11 shrink-0 items-center gap-1 rounded-sm text-sm font-semibold text-primary underline-offset-4 hover:underline", FOCUS)}>
            {linkLabel ?? "View all"}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        ) : null}
      </div>
      {children}
    </section>
  );
}

/** A real count, or a plain "could not load" when the number is not known. Never a guessed zero. */
export function BuyerStatCard({
  icon: Icon,
  label,
  value,
  note,
  href,
}: {
  icon: LucideIcon;
  label: string;
  value: number | null;
  note: string;
  href: string;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "group flex h-full flex-col rounded-xl border border-border bg-surface p-4 shadow-subtle transition-[border-color,box-shadow] duration-fast hover:border-primary/35 hover:shadow-card motion-reduce:transition-none sm:p-5",
        FOCUS
      )}
    >
      <span className="flex items-center justify-between gap-2">
        <span className="text-sm font-medium text-muted-foreground">{label}</span>
        <Icon className="h-[18px] w-[18px] shrink-0 text-slate-blue-700 group-hover:text-primary" aria-hidden="true" />
      </span>
      {value === null ? (
        <span className="mt-2 text-sm font-semibold text-foreground">Could not load</span>
      ) : (
        <span className="mt-1.5 font-display text-3xl font-bold tabular-nums text-foreground">{value}</span>
      )}
      <span className="mt-1 text-xs leading-5 text-muted-foreground">{value === null ? "Reload the page to try again." : note}</span>
    </Link>
  );
}

export function SectionUnavailable({ what }: { what: string }) {
  return (
    <p role="status" className="rounded-xl border border-border bg-surface px-4 py-5 text-sm text-muted-foreground">
      {what} could not be loaded right now. The rest of the page still works; reload to try again.
    </p>
  );
}

export function CardRowSkeleton({ count = 3, label }: { count?: number; label: string }) {
  return (
    <div role="status" className="space-y-4">
      <span className="sr-only">{label}</span>
      <Skeleton className="h-6 w-48" />
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: count }, (_, index) => (
          <Skeleton key={index} className={cn("h-[136px] rounded-xl", index === 2 && "hidden xl:block")} />
        ))}
      </div>
    </div>
  );
}
