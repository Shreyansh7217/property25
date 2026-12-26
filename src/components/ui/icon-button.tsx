"use client";

import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils/cn";
import { Spinner } from "./spinner";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "./tooltip";

const iconButtonVariants = cva(
  "inline-flex shrink-0 items-center justify-center rounded-md border transition-colors duration-fast ease-architectural focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-55 [&_svg]:pointer-events-none [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        ghost:
          "border-transparent bg-transparent text-foreground hover:bg-secondary-subtle active:bg-muted",
        outline:
          "border-border bg-surface text-foreground hover:border-border-strong hover:bg-surface-muted active:bg-muted",
        surface:
          "border-border/80 bg-surface/95 text-foreground shadow-subtle hover:bg-surface hover:border-border-strong",
        brand:
          "border-primary/20 bg-primary-subtle text-primary hover:bg-primary hover:text-primary-foreground",
      },
      size: {
        compact: "p25-hit-area size-9 [&_svg]:size-4",
        default: "size-[var(--control-height,44px)] [&_svg]:size-[18px]",
        lg: "size-12 [&_svg]:size-5",
      },
      shape: {
        rounded: "rounded-md",
        circle: "rounded-full",
      },
    },
    defaultVariants: {
      variant: "outline",
      size: "default",
      shape: "rounded",
    },
  }
);

export interface IconButtonProps
  extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "aria-label">,
    VariantProps<typeof iconButtonVariants> {
  /** Required accessible label for screen readers and tooltip fallback */
  label: string;
  /** Optional tooltip copy shown on hover/focus (defaults to hidden unless provided) */
  tooltip?: string;
  /** Visual & aria-pressed active state (e.g. saved wishlist, active map toggle) */
  active?: boolean;
  /** Loading state replaces icon with spinner while keeping button dimensions locked */
  loading?: boolean;
}

export const IconButton = React.forwardRef<HTMLButtonElement, IconButtonProps>(
  (
    {
      label,
      tooltip,
      active,
      loading = false,
      disabled,
      variant,
      size,
      shape,
      type = "button",
      className,
      children,
      ...props
    },
    ref
  ) => {
    const buttonEl = (
      <button
        ref={ref}
        type={type}
        aria-label={label}
        aria-pressed={active !== undefined ? active : props["aria-pressed"]}
        aria-busy={loading || props["aria-busy"]}
        disabled={disabled || loading}
        className={cn(
          iconButtonVariants({ variant, size, shape }),
          active &&
            "border-primary bg-primary-subtle text-primary hover:bg-primary-subtle",
          className
        )}
        {...props}
      >
        {loading ? <Spinner className="size-4" /> : children}
      </button>
    );

    if (!tooltip) {
      return buttonEl;
    }

    return (
      <TooltipProvider delayDuration={200}>
        <Tooltip>
          <TooltipTrigger asChild>{buttonEl}</TooltipTrigger>
          <TooltipContent side="top">{tooltip}</TooltipContent>
        </Tooltip>
      </TooltipProvider>
    );
  }
);
IconButton.displayName = "IconButton";

export { iconButtonVariants };
