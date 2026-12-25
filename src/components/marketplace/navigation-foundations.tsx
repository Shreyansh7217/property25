"use client";

import * as React from "react";
import Link from "next/link";
import { ChevronDown, ChevronRight, MapPin, PlusCircle, User } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { Button } from "@/components/ui/button";

export interface MarketplaceNavLinkProps {
  href: string;
  active?: boolean;
  children: React.ReactNode;
  className?: string;
}

/**
 * Reusable global navigation link foundation for Phase 06 header implementation.
 */
export function MarketplaceNavLink({
  href,
  active = false,
  children,
  className,
}: MarketplaceNavLinkProps) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "relative inline-flex min-h-11 items-center rounded-md px-3 text-sm font-semibold transition-colors duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        active
          ? "bg-primary-subtle text-primary"
          : "text-foreground hover:bg-secondary-subtle hover:text-slate-blue-700",
        className
      )}
    >
      {children}
    </Link>
  );
}

export interface MegaMenuColumn {
  heading: string;
  links: readonly { label: string; href: string; description?: string }[];
}

export interface MegaMenuPanelProps {
  columns: readonly MegaMenuColumn[];
  featuredCallout?: {
    eyebrow: string;
    title: string;
    description: string;
    href: string;
    ctaLabel: string;
  };
  className?: string;
}

/**
 * Structured mega-menu panel foundation designed to organize dense Indian
 * property taxonomies cleanly (Buy, Rent, Commercial, New Projects) without clutter.
 */
export function MegaMenuPanel({
  columns,
  featuredCallout,
  className,
}: MegaMenuPanelProps) {
  return (
    <div
      className={cn(
        "grid grid-cols-1 gap-6 rounded-xl border border-border bg-surface p-5 shadow-dropdown md:grid-cols-3",
        className
      )}
    >
      <div
        className={cn(
          "grid grid-cols-1 gap-5 sm:grid-cols-2",
          featuredCallout ? "md:col-span-2" : "md:col-span-3"
        )}
      >
        {columns.map((column) => (
          <div key={column.heading} className="space-y-2.5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-blue-700">
              {column.heading}
            </p>
            <ul className="space-y-1">
              {column.links.map((item) => (
                <li key={item.href + item.label}>
                  <Link
                    href={item.href}
                    className="group block rounded-md px-2.5 py-2 transition-colors hover:bg-warm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <span className="block text-sm font-semibold text-foreground group-hover:text-primary">
                      {item.label}
                    </span>
                    {item.description ? (
                      <span className="mt-0.5 block text-xs text-muted-foreground">
                        {item.description}
                      </span>
                    ) : null}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      {featuredCallout ? (
        <div className="flex flex-col justify-between rounded-lg border border-border bg-warm p-4">
          <div className="space-y-1.5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-blue-700">
              {featuredCallout.eyebrow}
            </p>
            <h3 className="font-display text-base font-bold text-foreground">
              {featuredCallout.title}
            </h3>
            <p className="text-xs leading-relaxed text-muted-foreground">
              {featuredCallout.description}
            </p>
          </div>
          <Link
            href={featuredCallout.href}
            className="mt-4 inline-flex min-h-9 items-center gap-1 text-xs font-bold text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded"
          >
            <span>{featuredCallout.ctaLabel}</span>
            <ChevronRight className="size-3.5" aria-hidden="true" />
          </Link>
        </div>
      ) : null}
    </div>
  );
}

export interface MobileNavItemProps {
  href: string;
  label: string;
  description?: string;
  icon?: React.ReactNode;
  active?: boolean;
  onClick?: () => void;
}

export function MobileNavItem({
  href,
  label,
  description,
  icon,
  active = false,
  onClick,
}: MobileNavItemProps) {
  return (
    <Link
      href={href}
      onClick={onClick}
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex min-h-12 items-center gap-3 rounded-lg border px-3.5 py-2.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        active
          ? "border-primary/30 bg-primary-subtle text-primary"
          : "border-transparent bg-surface text-foreground hover:bg-section"
      )}
    >
      {icon ? (
        <span className="inline-flex shrink-0 text-slate-blue-700 [&_svg]:size-4" aria-hidden="true">
          {icon}
        </span>
      ) : null}
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-semibold">{label}</span>
        {description ? (
          <span className="block truncate text-xs text-muted-foreground">{description}</span>
        ) : null}
      </span>
      <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
    </Link>
  );
}

export interface LocationTriggerButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  cityLabel: string;
  expanded?: boolean;
}

export const LocationTriggerButton = React.forwardRef<
  HTMLButtonElement,
  LocationTriggerButtonProps
>(({ cityLabel, expanded = false, className, ...props }, ref) => (
  <button
    ref={ref}
    type="button"
    aria-expanded={expanded}
    className={cn(
      "inline-flex min-h-10 items-center gap-1.5 rounded-md border border-border bg-surface px-3 text-sm font-semibold text-foreground transition-colors hover:border-secondary hover:bg-warm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
      className
    )}
    {...props}
  >
    <MapPin className="size-4 shrink-0 text-primary" aria-hidden="true" />
    <span className="max-w-[140px] truncate">{cityLabel}</span>
    <ChevronDown
      className={cn("size-3.5 shrink-0 text-muted-foreground transition-transform", expanded && "rotate-180")}
      aria-hidden="true"
    />
  </button>
));
LocationTriggerButton.displayName = "LocationTriggerButton";

export interface NavigationCtaProps {
  href: string;
  label?: string;
  badgeText?: string;
  className?: string;
}

export function NavigationCta({
  href,
  label = "Post Property",
  badgeText,
  className,
}: NavigationCtaProps) {
  return (
    <Button
      asChild
      variant="primary"
      size="default"
      leadingIcon={<PlusCircle />}
      className={className}
    >
      <Link href={href}>
        <span>{label}</span>
        {badgeText ? (
          <span className="ml-1 rounded bg-primary-foreground/15 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-primary-foreground">
            {badgeText}
          </span>
        ) : null}
      </Link>
    </Button>
  );
}

export interface AccountMenuTriggerProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  label: string;
  roleTag?: string;
  expanded?: boolean;
}

export const AccountMenuTrigger = React.forwardRef<
  HTMLButtonElement,
  AccountMenuTriggerProps
>(({ label, roleTag, expanded = false, className, ...props }, ref) => (
  <button
    ref={ref}
    type="button"
    aria-expanded={expanded}
    className={cn(
      "inline-flex min-h-10 items-center gap-2 rounded-md border border-border bg-surface px-3 text-sm font-semibold text-foreground transition-colors hover:border-secondary hover:bg-section focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
      className
    )}
    {...props}
  >
    <span className="inline-flex size-6 items-center justify-center rounded-full bg-secondary-subtle text-slate-blue-700">
      <User className="size-3.5" aria-hidden="true" />
    </span>
    <span className="max-w-[120px] truncate">{label}</span>
    {roleTag ? (
      <span className="hidden rounded bg-warm px-1.5 py-0.5 text-[10px] font-bold uppercase text-slate-blue-700 sm:inline">
        {roleTag}
      </span>
    ) : null}
    <ChevronDown className="size-3.5 text-muted-foreground" aria-hidden="true" />
  </button>
));
AccountMenuTrigger.displayName = "AccountMenuTrigger";
