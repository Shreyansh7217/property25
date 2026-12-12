import type { ComponentPropsWithoutRef } from "react";
import { cn } from "@/lib/utils/cn";
import { SectionHeading, type SectionHeadingProps } from "@/components/shared/section-heading";

export { SectionHeading as SectionHeader };

const containerWidths = {
  standard: "[--content-width:80rem]",
  wide: "[--content-width:90rem]",
  reading: "[--content-width:48rem]",
} as const;

export function Container({
  width = "standard",
  className,
  ...props
}: ComponentPropsWithoutRef<"div"> & { width?: keyof typeof containerWidths }) {
  return <div className={cn("p25-container", containerWidths[width], className)} {...props} />;
}

export function PageContainer({ className, ...props }: ComponentPropsWithoutRef<typeof Container>) {
  return <Container className={cn("py-8 md:py-12 lg:py-16", className)} {...props} />;
}

export function PageHeader(props: Omit<SectionHeadingProps, "as">) {
  return <SectionHeading {...props} as="h1" />;
}

export function Section({
  spacing = "standard",
  className,
  ...props
}: ComponentPropsWithoutRef<"section"> & { spacing?: "standard" | "compact" }) {
  return (
    <section
      className={cn(spacing === "compact" ? "py-8 lg:py-12" : "py-12 lg:py-20", className)}
      {...props}
    />
  );
}

export function Stack({ className, ...props }: ComponentPropsWithoutRef<"div">) {
  return <div className={cn("flex min-w-0 flex-col gap-4", className)} {...props} />;
}

export function Cluster({ className, ...props }: ComponentPropsWithoutRef<"div">) {
  return <div className={cn("flex min-w-0 flex-wrap items-center gap-3", className)} {...props} />;
}

export function ResponsiveGrid({ className, ...props }: ComponentPropsWithoutRef<"div">) {
  return <div className={cn("grid min-w-0 grid-cols-4 gap-4 md:grid-cols-8 lg:grid-cols-12 lg:gap-6", className)} {...props} />;
}
