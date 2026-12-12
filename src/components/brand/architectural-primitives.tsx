import * as React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils/cn";

export type ArchitecturalSurface = "white" | "slate" | "warm" | "navy";

export interface ArchitecturalSectionProps
  extends React.HTMLAttributes<HTMLElement> {
  surface?: ArchitecturalSurface;
  spacing?: "compact" | "default" | "generous";
  bordered?: boolean;
  containerClassName?: string;
}

const SURFACE_CLASSES: Record<ArchitecturalSurface, string> = {
  white: "bg-surface text-foreground border-border/80",
  slate: "bg-surface-muted text-foreground border-border/80",
  warm: "bg-warm text-foreground border-border",
  navy: "p25-inverse bg-inverse text-inverse-foreground border-inverse-foreground/15",
};

const SPACING_CLASSES = {
  compact: "py-10 sm:py-12 lg:py-14",
  default: "py-14 sm:py-16 lg:py-20",
  generous: "py-16 sm:py-20 lg:py-24",
} as const;

/**
 * ArchitecturalSection (UI-09 / UI-10 Ready)
 * Disciplined full-width section wrapper establishing alternating white, soft slate,
 * Ivory Creme and Deep Slate surfaces.
 */
export function ArchitecturalSection({
  surface = "white",
  spacing = "default",
  bordered = true,
  containerClassName,
  className,
  children,
  ...props
}: ArchitecturalSectionProps) {
  return (
    <section
      data-surface={surface}
      className={cn(
        SURFACE_CLASSES[surface],
        SPACING_CLASSES[spacing],
        bordered && "border-b",
        className
      )}
      {...props}
    >
      <div className={cn("container", containerClassName)}>{children}</div>
    </section>
  );
}

/**
 * ArchitecturalEyebrow
 * Signature property25 eyebrow mark pairing a hairline architectural rule
 * with refined uppercase tracked metadata.
 */
export function ArchitecturalEyebrow({
  children,
  tone = "accent",
  className,
}: {
  children: React.ReactNode;
  tone?: "accent" | "muted" | "inverse";
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-2.5 text-[11px] font-bold uppercase tracking-[0.16em]",
        tone === "inverse"
          ? "text-inverse-foreground/90"
          : tone === "muted"
            ? "text-muted-foreground"
            : "text-accent",
        className
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "inline-block h-[1.5px] w-5 shrink-0 rounded-full",
          tone === "inverse"
            ? "bg-inverse-foreground/80"
            : tone === "muted"
              ? "bg-slate-400"
              : "bg-accent/85"
        )}
      />
      <span>{children}</span>
    </span>
  );
}

export interface EditorialSplitPanelProps {
  eyebrow?: string;
  title: string;
  description?: string;
  media: React.ReactNode;
  actions?: React.ReactNode;
  children?: React.ReactNode;
  mediaPosition?: "left" | "right";
  className?: string;
}

/**
 * EditorialSplitPanel (UI-09 / UI-10 Ready)
 * Asymmetric architectural 12-column editorial panel combining concise copy with
 * framed photography, calculator previews, or discovery modules.
 */
export function EditorialSplitPanel({
  eyebrow,
  title,
  description,
  media,
  actions,
  children,
  mediaPosition = "right",
  className,
}: EditorialSplitPanelProps) {
  return (
    <div
      className={cn(
        "grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-12",
        className
      )}
    >
      <div
        className={cn(
          "min-w-0 space-y-5 lg:col-span-6",
          mediaPosition === "left" && "lg:order-2"
        )}
      >
        {eyebrow ? <ArchitecturalEyebrow>{eyebrow}</ArchitecturalEyebrow> : null}
        <h2 className="lsf-section-heading">{title}</h2>
        {description ? (
          <p className="lsf-body-lg max-w-xl">{description}</p>
        ) : null}
        {children}
        {actions ? (
          <div className="flex flex-wrap items-center gap-3 pt-1">{actions}</div>
        ) : null}
      </div>

      <div
        className={cn(
          "min-w-0 lg:col-span-6",
          mediaPosition === "left" && "lg:order-1"
        )}
      >
        {media}
      </div>
    </div>
  );
}

export interface ArchitecturalMetricItem {
  label: string;
  value: string | number;
  detail?: string;
}

/**
 * ArchitecturalMetricStrip
 * Tabular-numeral architectural hairline strip for honest, database-backed KPIs.
 * Renders nothing if no real items are provided.
 */
export function ArchitecturalMetricStrip({
  items,
  surface = "white",
  className,
}: {
  items: readonly ArchitecturalMetricItem[];
  surface?: "white" | "warm" | "navy";
  className?: string;
}) {
  if (items.length === 0) return null;

  return (
    <dl
      className={cn(
        "grid grid-cols-1 divide-y rounded-2xl border sm:grid-cols-2 sm:divide-x sm:divide-y-0 lg:grid-cols-4",
        surface === "navy"
          ? "divide-white/10 border-white/15 bg-white/5 text-white"
          : surface === "warm"
            ? "divide-border border-border bg-warm"
            : "divide-border border-border bg-surface shadow-subtle",
        className
      )}
    >
      {items.map((item) => (
        <div key={item.label} className="space-y-1 p-5 sm:p-6">
          <dt
            className={cn(
              "text-[11px] font-bold uppercase tracking-[0.14em]",
              surface === "navy" ? "text-slate-300" : "text-muted-foreground"
            )}
          >
            {item.label}
          </dt>
          <dd
            className={cn(
              "font-display text-2xl font-extrabold tracking-tight tabular-nums sm:text-3xl",
              surface === "navy" ? "text-white" : "text-primary"
            )}
          >
            {item.value}
          </dd>
          {item.detail ? (
            <p
              className={cn(
                "text-xs",
                surface === "navy" ? "text-slate-300/90" : "text-muted-foreground"
              )}
            >
              {item.detail}
            </p>
          ) : null}
        </div>
      ))}
    </dl>
  );
}

/**
 * ArchitecturalCtaBand
 * Restrained architectural conversion strip supporting navy or warm stone surfaces.
 */
export function ArchitecturalCtaBand({
  eyebrow,
  title,
  description,
  primaryAction,
  secondaryAction,
  tone = "navy",
  className,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  primaryAction: { label: string; href: string };
  secondaryAction?: { label: string; href: string };
  tone?: "navy" | "warm";
  className?: string;
}) {
  const isNavy = tone === "navy";

  return (
    <div
      className={cn(
        "flex flex-col justify-between gap-6 rounded-2xl border p-6 sm:p-8 lg:flex-row lg:items-center lg:p-10",
        isNavy
          ? "p25-inverse border-inverse bg-inverse text-inverse-foreground shadow-elevated"
          : "border-border bg-warm text-foreground shadow-subtle",
        className
      )}
    >
      <div className="max-w-2xl space-y-2.5">
        {eyebrow ? (
          <ArchitecturalEyebrow tone={isNavy ? "inverse" : "accent"}>
            {eyebrow}
          </ArchitecturalEyebrow>
        ) : null}
        <h2
          className={cn(
            "font-display text-2xl font-bold tracking-tight sm:text-3xl",
            isNavy ? "text-inverse-foreground" : "text-foreground"
          )}
        >
          {title}
        </h2>
        {description ? (
          <p
            className={cn(
              "text-sm leading-relaxed sm:text-base",
              isNavy ? "text-slate-200/90" : "text-ink-slate"
            )}
          >
            {description}
          </p>
        ) : null}
      </div>

      <div className="flex shrink-0 flex-wrap items-center gap-3">
        <Link
          href={primaryAction.href}
          className="inline-flex h-11 items-center gap-2 rounded-xl bg-accent px-5 text-sm font-semibold text-white shadow-subtle transition-colors duration-fast hover:bg-accent-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
        >
          <span>{primaryAction.label}</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
        {secondaryAction ? (
          <Link
            href={secondaryAction.href}
            className={cn(
              "inline-flex h-11 items-center gap-2 rounded-xl border px-5 text-sm font-semibold transition-colors duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
              isNavy
                ? "border-white/25 bg-white/10 text-white hover:bg-white/15"
                : "border-border bg-surface text-primary hover:bg-section"
            )}
          >
            {secondaryAction.label}
          </Link>
        ) : null}
      </div>
    </div>
  );
}
