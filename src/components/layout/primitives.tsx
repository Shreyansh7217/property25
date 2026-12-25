import type { ComponentPropsWithoutRef } from "react";
import { cn } from "@/lib/utils/cn";
import { SectionHeading, type SectionHeadingProps } from "@/components/shared/section-heading";
import {
  Container,
  ContentShell,
  Inline,
  PageShell,
  ResponsiveGrid,
  Section,
  Stack,
  VisuallyHidden,
  type ContainerWidth,
} from "@/design-system/foundations/layout";

export {
  Container,
  ContentShell,
  Inline,
  PageShell,
  ResponsiveGrid,
  Section,
  Stack,
  VisuallyHidden,
  SectionHeading as SectionHeader,
  type ContainerWidth,
};

export function PageContainer({
  className,
  ...props
}: ComponentPropsWithoutRef<typeof Container>) {
  return <Container className={cn("py-8 md:py-12 lg:py-16", className)} {...props} />;
}

export function PageHeader(props: Omit<SectionHeadingProps, "as">) {
  return <SectionHeading {...props} as="h1" />;
}

export function Cluster({ className, ...props }: ComponentPropsWithoutRef<"div">) {
  return <Inline gap="sm" className={className} {...props} />;
}
