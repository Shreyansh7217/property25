import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils/cn";

const cardVariants = cva("min-w-0 rounded-lg border border-border bg-card text-card-foreground", {
  variants: {
    variant: {
      standard: "shadow-card",
      outlined: "shadow-none",
      elevated: "shadow-elevated",
      interactive: "shadow-subtle transition-[box-shadow,border-color] duration-fast ease-architectural hover:border-border-strong hover:shadow-card focus-within:border-ring",
      "image-first": "overflow-hidden shadow-subtle",
      compact: "p-4 shadow-subtle",
      horizontal: "grid grid-cols-1 overflow-hidden shadow-subtle sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]",
    },
  },
  defaultVariants: { variant: "standard" },
});

const Card = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement> & VariantProps<typeof cardVariants>
>(({ className, variant, ...props }, ref) => (
  <div
    ref={ref}
    className={cn(cardVariants({ variant }), className)}
    {...props}
  />
));
Card.displayName = "Card";

/**
 * Section padding resolves through one responsive variable rather than `sm:p-*` utilities, so a
 * caller's `p-4`, `py-3` or `p-0` applies at every breakpoint instead of being undone at `sm`.
 */
const cardSectionPadding =
  "[--card-section-pad:1.25rem] sm:[--card-section-pad:1.5rem] px-[var(--card-section-pad)] pb-[var(--card-section-pad)]";

const mediaRatios = {
  property: "aspect-[4/3]",
  editorial: "aspect-video",
  hero: "aspect-[4/3] sm:aspect-video lg:aspect-[21/9]",
  square: "aspect-square",
} as const;

export type CardMediaRatio = keyof typeof mediaRatios;

const CardMedia = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement> & { ratio?: CardMediaRatio }
>(({ className, ratio = "property", ...props }, ref) => (
  <div
    ref={ref}
    className={cn("relative isolate overflow-hidden bg-surface-muted", mediaRatios[ratio], className)}
    {...props}
  />
));
CardMedia.displayName = "CardMedia";

const CardHeader = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div
    ref={ref}
    className={cn("flex flex-col space-y-1.5", cardSectionPadding, "pt-[var(--card-section-pad)]", className)}
    {...props}
  />
));
CardHeader.displayName = "CardHeader";

const CardTitle = React.forwardRef<
  HTMLHeadingElement,
  React.HTMLAttributes<HTMLHeadingElement>
>(({ className, ...props }, ref) => (
  <h3
    ref={ref}
    className={cn(
      "font-display text-lg font-semibold leading-snug tracking-tight text-foreground",
      className
    )}
    {...props}
  />
));
CardTitle.displayName = "CardTitle";

const CardDescription = React.forwardRef<
  HTMLParagraphElement,
  React.HTMLAttributes<HTMLParagraphElement>
>(({ className, ...props }, ref) => (
  <p
    ref={ref}
    className={cn("text-sm text-muted-foreground", className)}
    {...props}
  />
));
CardDescription.displayName = "CardDescription";

const CardContent = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div ref={ref} className={cn(cardSectionPadding, "pt-0", className)} {...props} />
));
CardContent.displayName = "CardContent";

const CardFooter = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div
    ref={ref}
    className={cn("flex items-center", cardSectionPadding, "pt-0", className)}
    {...props}
  />
));
CardFooter.displayName = "CardFooter";

export {
  Card,
  CardHeader,
  CardFooter,
  CardTitle,
  CardDescription,
  CardContent,
  CardMedia,
};

