"use client";

import * as React from "react";
import Link from "next/link";
import { Loader2 } from "lucide-react";
import { Button, type ButtonProps } from "@/components/ui/button";
import { ErrorState } from "@/components/ui/error-state";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils/cn";

export interface LoadingButtonProps extends ButtonProps {
  loading?: boolean;
  loadingText?: string;
}

/**
 * Accessible button with compact pending spinner, contextual pending text
 * (e.g., "Searching…", "Saving…", "Submitting…"), and automatic duplicate-submit lock.
 */
export const LoadingButton = React.forwardRef<
  HTMLButtonElement,
  LoadingButtonProps
>(
  (
    {
      loading = false,
      loadingText,
      disabled,
      children,
      className,
      ...props
    },
    ref
  ) => (
    <Button
      ref={ref}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cn(loading && "cursor-wait", className)}
      {...props}
    >
      {loading ? (
        <>
          <Loader2
            className="h-3.5 w-3.5 shrink-0 animate-spin"
            aria-hidden="true"
          />
          <span>{loadingText ?? children}</span>
        </>
      ) : (
        children
      )}
    </Button>
  )
);
LoadingButton.displayName = "LoadingButton";

export interface InlineLoaderProps extends React.HTMLAttributes<HTMLDivElement> {
  label?: string;
  size?: "sm" | "md";
}

/**
 * Compact inline status loader for in-place section refreshes or contextual status.
 */
export function InlineLoader({
  label = "Loading…",
  size = "sm",
  className,
  ...props
}: InlineLoaderProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        "inline-flex items-center gap-2 text-muted-foreground",
        size === "sm" ? "text-xs font-medium" : "text-sm font-medium",
        className
      )}
      {...props}
    >
      <Loader2
        className={cn(
          "shrink-0 animate-spin text-primary",
          size === "sm" ? "h-3.5 w-3.5" : "h-4 w-4"
        )}
        aria-hidden="true"
      />
      <span>{label}</span>
    </div>
  );
}

export interface ImageLoadingPlaceholderProps
  extends React.HTMLAttributes<HTMLDivElement> {
  ratio?: "16/10" | "16/9" | "4/3" | "square" | "fill";
}

/**
 * Reserved-dimension image shimmer placeholder preventing CLS before photography paints.
 */
export function ImageLoadingPlaceholder({
  ratio = "16/10",
  className,
  ...props
}: ImageLoadingPlaceholderProps) {
  const ratioClass =
    ratio === "fill"
      ? "h-full w-full"
      : ratio === "16/9"
        ? "aspect-[16/9] w-full"
        : ratio === "4/3"
          ? "aspect-[4/3] w-full"
          : ratio === "square"
            ? "aspect-square w-full"
            : "aspect-[16/10] w-full";

  return (
    <Skeleton
      className={cn("rounded-none", ratioClass, className)}
      {...props}
    />
  );
}

export interface DelayedLoadingBannerProps {
  message?: string;
  delayMs?: number;
  className?: string;
}

/**
 * Displays a quiet contextual loading message ONLY when navigation or data fetch
 * exceeds `delayMs` (default 900ms), avoiding flash on fast connections while
 * reassuring customers on slow 3G/4G networks.
 */
export function DelayedLoadingBanner({
  message = "Loading property details…",
  delayMs = 900,
  className,
}: DelayedLoadingBannerProps) {
  const [show, setShow] = React.useState(false);

  React.useEffect(() => {
    const timer = window.setTimeout(() => setShow(true), delayMs);
    return () => window.clearTimeout(timer);
  }, [delayMs]);

  if (!show) return null;

  return (
    <div
      data-testid="delayed-loading-banner"
      role="status"
      aria-live="polite"
      className={cn(
        "inline-flex items-center gap-2 rounded-lg border border-border bg-surface px-3.5 py-2 text-xs font-semibold text-foreground shadow-subtle",
        className
      )}
    >
      <Loader2
        className="h-3.5 w-3.5 shrink-0 animate-spin text-primary"
        aria-hidden="true"
      />
      <span>{message}</span>
    </div>
  );
}

export interface LoadingErrorStateProps {
  title?: string;
  description?: string;
  code?: string;
  onRetry?: () => void;
  retryLabel?: string;
  secondaryHref?: string;
  secondaryLabel?: string;
  className?: string;
}

/**
 * Brand-aligned route and section error recovery state with keyboard-accessible
 * retry and safe return-to-listings navigation. Never exposes internal stack traces.
 */
export function LoadingErrorState({
  title = "Unable to load this property right now",
  description = "We couldn't complete this request. Check your connection and try again, or return to property listings.",
  code,
  onRetry,
  retryLabel = "Try Again",
  secondaryHref = "/properties",
  secondaryLabel = "Browse Properties",
  className,
}: LoadingErrorStateProps) {
  return (
    <div
      className={cn(
        "mx-auto flex min-h-[60vh] max-w-[1280px] flex-col items-center justify-center gap-4 px-4 py-14 sm:px-6",
        className
      )}
    >
      <ErrorState
        title={title}
        description={description}
        code={code}
        onRetry={onRetry}
        retryLabel={retryLabel}
        className="w-full max-w-lg"
      />
      <div className="flex flex-wrap items-center justify-center gap-2.5">
        <Button
          asChild
          variant="outline"
          size="sm"
          className="h-10 rounded-lg border-border bg-surface px-4 text-xs font-semibold text-foreground hover:border-border-strong"
        >
          <Link href={secondaryHref}>{secondaryLabel}</Link>
        </Button>
        <Button
          asChild
          variant="ghost"
          size="sm"
          className="h-10 rounded-lg px-4 text-xs font-semibold text-slate-blue-700 hover:text-foreground"
        >
          <Link href="/">Return Home</Link>
        </Button>
      </div>
    </div>
  );
}
