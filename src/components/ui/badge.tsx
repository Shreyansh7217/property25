import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils/cn";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-md border px-2.5 py-0.5 text-xs font-semibold tracking-[0.01em] transition-colors duration-fast focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2",
  {
    variants: {
      variant: {
        default:
          "border-transparent bg-primary text-primary-foreground",
        accent:
          "border-accent/20 bg-accent-subtle text-accent",
        secondary:
          "border-border bg-secondary-subtle text-foreground",
        warm:
          "border-border bg-warm text-primary",
        outline:
          "border-border bg-surface text-foreground",
        success:
          "border-success/25 bg-success/10 text-success",
        warning:
          "border-warning/25 bg-warning/10 text-warning",
        info:
          "border-info/25 bg-info/10 text-info",
        destructive:
          "border-destructive/25 bg-destructive/10 text-destructive",
        featured:
          "border-primary/15 bg-accent-subtle text-primary",
        availability:
          "border-success/25 bg-success/10 text-success",
        category:
          "border-border bg-surface-muted text-foreground",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <div className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}

export { Badge, badgeVariants };
