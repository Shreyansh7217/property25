import * as React from "react";
import { MapPin } from "lucide-react";
import { cn } from "@/lib/utils/cn";

export type PropertyCardLayout = "grid" | "list" | "compact";

export interface PropertyCardRootProps extends React.HTMLAttributes<HTMLElement> {
  layout?: PropertyCardLayout;
  highlighted?: boolean;
}

/**
 * Composable visual foundation for Property25 property & project cards.
 * Consumes Phase 04 card tokens (--card-bg, --card-border, --card-radius)
 * and supports Grid discovery, Horizontal SRP List, and Compact Map preview layouts.
 */
export const PropertyCardRoot = React.forwardRef<HTMLElement, PropertyCardRootProps>(
  ({ layout = "grid", highlighted = false, className, ...props }, ref) => (
    <article
      ref={ref}
      className={cn(
        "group relative overflow-hidden rounded-[var(--card-radius,14px)] border bg-surface transition-[border-color,box-shadow] duration-fast ease-architectural",
        highlighted
          ? "border-primary shadow-dropdown"
          : "border-border shadow-subtle hover:border-border-strong hover:shadow-card",
        layout === "list" &&
          "grid grid-cols-1 md:grid-cols-[300px_minmax(0,1fr)] lg:grid-cols-[330px_minmax(0,1fr)]",
        layout === "grid" && "flex flex-col",
        layout === "compact" && "flex w-full max-w-[300px] flex-col",
        className
      )}
      {...props}
    />
  )
);
PropertyCardRoot.displayName = "PropertyCardRoot";

export function PropertyCardMedia({
  layout = "grid",
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLDivElement> & { layout?: PropertyCardLayout }) {
  return (
    <div
      className={cn(
        "relative overflow-hidden bg-surface-muted",
        layout === "list"
          ? "aspect-[16/10] w-full md:aspect-auto md:h-full md:min-h-[224px]"
          : layout === "compact"
            ? "aspect-[16/9] w-full"
            : "aspect-[16/10] w-full",
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}

/** Zero-collision top-left badge slot (max 1 primary status badge) */
export function PropertyCardBadgeSlot({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn("pointer-events-none absolute left-2.5 top-2.5 z-10 flex items-center gap-1.5", className)}
      {...props}
    />
  );
}

/** Zero-collision top-right interactive slot (Wishlist / Share controls) */
export function PropertyCardWishlistSlot({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn("absolute right-2.5 top-2.5 z-10 flex items-center gap-1.5", className)}
      {...props}
    />
  );
}

export function PropertyCardBody({
  layout = "grid",
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement> & { layout?: PropertyCardLayout }) {
  return (
    <div
      className={cn(
        "flex min-w-0 flex-1 flex-col",
        layout === "compact" ? "gap-2 p-3" : "gap-2.5 p-4",
        className
      )}
      {...props}
    />
  );
}

export function PropertyCardMeta({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "flex flex-wrap items-center justify-between gap-2 text-[11px] font-bold uppercase tracking-wider text-slate-blue-700",
        className
      )}
      {...props}
    />
  );
}

export function PropertyCardTitle({
  className,
  ...props
}: React.HTMLAttributes<HTMLHeadingElement>) {
  return (
    <h3
      className={cn(
        "line-clamp-2 font-display text-base font-bold leading-snug tracking-tight text-foreground",
        className
      )}
      {...props}
    />
  );
}

export function PropertyCardLocation({
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLParagraphElement>) {
  return (
    <p
      className={cn(
        "flex items-center gap-1.5 truncate text-xs font-medium text-muted-foreground",
        className
      )}
      {...props}
    >
      <MapPin className="size-3.5 shrink-0 text-slate-blue-700" aria-hidden="true" />
      <span className="truncate">{children}</span>
    </p>
  );
}

export function PropertyCardFooter({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-border/75 pt-3",
        className
      )}
      {...props}
    />
  );
}
