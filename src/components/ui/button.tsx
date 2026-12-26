import * as React from "react";
import { Slot, Slottable } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils/cn";
import { Spinner } from "./spinner";

const primaryButton =
  "bg-primary text-primary-foreground shadow-subtle hover:bg-primary-hover active:bg-primary-active";
const quietButton = "text-foreground hover:bg-secondary-subtle active:bg-muted";

const buttonVariants = cva(
  "p25-button inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-semibold transition-colors duration-fast ease-architectural focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default: primaryButton,
        primary: primaryButton,
        accent:
          "bg-accent text-accent-foreground shadow-subtle hover:bg-accent-hover active:bg-primary-active",
        destructive:
          "bg-destructive text-destructive-foreground shadow-subtle hover:bg-destructive/90",
        outline:
          "border border-primary bg-surface text-primary hover:bg-primary-subtle active:bg-muted",
        secondary:
          "bg-secondary text-secondary-foreground hover:bg-secondary-hover active:bg-secondary-active",
        warm:
          "border border-border bg-warm text-primary hover:border-border-strong hover:bg-section",
        ghost: quietButton,
        text: "text-slate-blue-700 hover:text-primary active:text-primary-active px-1.5",
        icon: quietButton,
        link:
          "text-slate-blue-700 underline-offset-4 hover:text-primary hover:underline",
      },
      size: {
        default: "h-[var(--control-height)] px-4 py-2",
        compact: "p25-hit-area h-9 px-3 text-xs",
        sm: "p25-hit-area h-9 px-3 text-xs",
        lg: "h-12 px-6 py-2.5 text-sm",
        search: "h-[var(--control-h-search,52px)] px-6 py-3 text-[15px] font-semibold",
        icon: "size-[var(--control-height)] shrink-0",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
  /** Shows an accessible inline spinner and disables interaction while an async action runs */
  isLoading?: boolean;
  /** Alias for isLoading matching standard component API guidelines */
  loading?: boolean;
  /** Optional replacement text while isLoading is true */
  loadingText?: string;
  leadingIcon?: React.ReactNode;
  trailingIcon?: React.ReactNode;
  fullWidth?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant,
      size,
      asChild = false,
      isLoading = false,
      loading = false,
      loadingText,
      leadingIcon,
      trailingIcon,
      fullWidth = false,
      disabled,
      children,
      ...props
    },
    ref
  ) => {
    const busy = isLoading || loading;
    const classes = cn(
      buttonVariants({ variant, size: size ?? (variant === "icon" ? "icon" : undefined) }),
      fullWidth && "w-full",
      className
    );
    const leading = leadingIcon && <span className="inline-flex" aria-hidden="true">{leadingIcon}</span>;
    const trailing = trailingIcon && <span className="inline-flex" aria-hidden="true">{trailingIcon}</span>;

    if (asChild && !disabled && !busy) {
      return (
        <Slot className={classes} ref={ref} {...props}>
          {leading}
          <Slottable>{children}</Slottable>
          {trailing}
        </Slot>
      );
    }

    const label = asChild && React.isValidElement<{ children?: React.ReactNode }>(children)
      ? children.props.children
      : children;

    return (
      <button
        {...props}
        className={classes}
        ref={ref}
        disabled={disabled || busy}
        aria-busy={busy || props["aria-busy"]}
      >
        {busy ? (
          <Spinner />
        ) : leading}
        {busy && loadingText ? (
          <span className="inline-grid items-center">
            <span className="invisible col-start-1 row-start-1" aria-hidden="true">{label}</span>
            <span className="col-start-1 row-start-1">{loadingText}</span>
          </span>
        ) : (
          label
        )}
        {trailing}
      </button>
    );
  }
);
Button.displayName = "Button";

export { Button, buttonVariants };
