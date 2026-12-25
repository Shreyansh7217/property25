/**
 * Property25 — Production Reusable Layout Foundations
 * Lightweight, accessible layout primitives aligned with the locked container & spacing architecture.
 */

import type { ComponentPropsWithoutRef } from "react";
import { cn } from "@/lib/utils/cn";
import type { DensityMode } from "@/design-system/tokens";

export const CONTAINER_WIDTH_CLASSES = {
  standard: "[--content-width:80rem]", // 1280px — Homepage, Cities, Categories, Footer
  wide: "[--content-width:87.5rem]", // 1400px — Search Results, Filters, Split-Map
  detail: "[--content-width:80rem]", // 1280px — Property & Project Details
  narrow: "[--content-width:42rem]", // 672px — Auth, Forms, Account Settings
  reading: "[--content-width:48rem]", // 768px — Editorial Articles (backward-compatible)
  full: "[--content-width:100%]",
} as const;

export type ContainerWidth = keyof typeof CONTAINER_WIDTH_CLASSES;

export function Container({
  width = "standard",
  className,
  ...props
}: ComponentPropsWithoutRef<"div"> & { width?: ContainerWidth }) {
  return (
    <div
      className={cn(
        width === "full" ? "w-full" : "p25-container",
        CONTAINER_WIDTH_CLASSES[width],
        className
      )}
      {...props}
    />
  );
}

const SECTION_SURFACES = {
  transparent: "",
  white: "bg-surface",
  warm: "bg-warm border-y border-border",
  muted: "bg-surface-muted border-y border-border",
  slate: "bg-secondary text-secondary-foreground",
  dark: "p25-inverse bg-inverse text-inverse-foreground",
} as const;

const SECTION_SPACING = {
  standard: "py-10 md:py-14 lg:py-16",
  comfortable: "py-12 md:py-16 lg:py-20",
  compact: "py-8 lg:py-12",
  efficient: "py-6 lg:py-8",
} as const;

export function Section({
  spacing = "standard",
  surface = "transparent",
  className,
  ...props
}: ComponentPropsWithoutRef<"section"> & {
  spacing?: keyof typeof SECTION_SPACING;
  surface?: keyof typeof SECTION_SURFACES;
}) {
  return (
    <section
      className={cn(SECTION_SPACING[spacing], SECTION_SURFACES[surface], className)}
      {...props}
    />
  );
}

const GAP_CLASSES = {
  xs: "gap-2",
  sm: "gap-3",
  md: "gap-4",
  lg: "gap-6",
  xl: "gap-8",
} as const;

export function Stack({
  gap = "md",
  className,
  ...props
}: ComponentPropsWithoutRef<"div"> & { gap?: keyof typeof GAP_CLASSES }) {
  return <div className={cn("flex min-w-0 flex-col", GAP_CLASSES[gap], className)} {...props} />;
}

export function Inline({
  gap = "sm",
  className,
  ...props
}: ComponentPropsWithoutRef<"div"> & { gap?: keyof typeof GAP_CLASSES }) {
  return (
    <div
      className={cn("flex min-w-0 flex-wrap items-center", GAP_CLASSES[gap], className)}
      {...props}
    />
  );
}

const GRID_PRESETS = {
  "12-col": "grid-cols-4 gap-4 md:grid-cols-8 lg:grid-cols-12 lg:gap-6",
  "2-col": "grid-cols-1 gap-4 md:grid-cols-2 lg:gap-6",
  "3-col": "grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3 lg:gap-5",
  "4-col": "grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:gap-5",
  sidebar: "grid-cols-1 gap-6 lg:grid-cols-[270px_minmax(0,1fr)]",
  detail: "grid-cols-1 gap-7 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,0.85fr)]",
} as const;

export function ResponsiveGrid({
  preset = "12-col",
  className,
  ...props
}: ComponentPropsWithoutRef<"div"> & { preset?: keyof typeof GRID_PRESETS }) {
  return <div className={cn("grid min-w-0", GRID_PRESETS[preset], className)} {...props} />;
}

const DENSITY_CLASSES: Record<DensityMode, string> = {
  comfortable: "p25-density-comfortable",
  efficient: "p25-density-efficient",
  operational: "p25-density-operational",
};

export function PageShell({
  density = "comfortable",
  className,
  ...props
}: ComponentPropsWithoutRef<"div"> & { density?: DensityMode }) {
  return (
    <div
      className={cn(
        "property25-theme flex min-h-screen min-h-[100dvh] flex-col bg-background text-foreground",
        DENSITY_CLASSES[density],
        className
      )}
      {...props}
    />
  );
}

export function ContentShell({
  width = "standard",
  className,
  ...props
}: ComponentPropsWithoutRef<"main"> & { width?: ContainerWidth }) {
  return (
    <main className={cn("flex-1", className)} {...props}>
      <Container width={width} className="py-6 md:py-10 lg:py-12">
        {props.children}
      </Container>
    </main>
  );
}

export function VisuallyHidden({
  className,
  ...props
}: ComponentPropsWithoutRef<"span">) {
  return <span className={cn("sr-only", className)} {...props} />;
}
