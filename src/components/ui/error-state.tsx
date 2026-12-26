import * as React from "react";
import Link from "next/link";
import { AlertTriangle, LockKeyhole } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { Button } from "./button";
import { EmptyState } from "./empty-state";

export interface ErrorStateProps extends React.HTMLAttributes<HTMLDivElement> {
  title?: string;
  description: string;
  code?: string;
  onRetry?: () => void;
  retryLabel?: string;
}

/**
 * Reusable ErrorState primitive for recoverable boundary or data-fetching errors.
 */
export function ErrorState({
  title = "Unable to load section",
  description,
  code,
  onRetry,
  retryLabel = "Try again",
  className,
  ...props
}: ErrorStateProps) {
  return (
    <div
      role="alert"
      className={cn(
        "flex flex-col items-center justify-center rounded-lg border border-destructive/30 bg-destructive/5 p-8 text-center",
        className
      )}
      {...props}
    >
      <div className="flex h-11 w-11 items-center justify-center rounded-full bg-destructive/10 text-destructive">
        <AlertTriangle className="h-5 w-5" aria-hidden="true" />
      </div>

      <h3 className="mt-3 text-base font-semibold text-foreground">{title}</h3>

      <p className="mt-1.5 max-w-md text-sm text-muted-foreground">
        {description}
      </p>

      {code ? (
        <span className="mt-2 font-mono text-xs text-muted-foreground">
          Reference: {code}
        </span>
      ) : null}

      {onRetry ? (
        <div className="mt-4">
          <Button variant="outline" size="sm" onClick={onRetry}>
            {retryLabel}
          </Button>
        </div>
      ) : null}
    </div>
  );
}


/** Request failed before a response arrived. Always offers a retry. */
export function NetworkErrorState({
  onRetry,
  subject = "this content",
  className,
}: {
  onRetry: () => void;
  /** What failed to load, in the customer's words, e.g. "search results". */
  subject?: string;
  className?: string;
}) {
  return (
    <ErrorState
      title="Connection problem"
      description={`We could not load ${subject}. Check your internet connection and try again.`}
      onRetry={onRetry}
      className={className}
    />
  );
}

/** The visitor must sign in, or lacks permission. Presentation only: access is enforced on the server. */
export function UnauthorizedState({
  title = "Sign in to continue",
  description,
  signInHref,
  className,
}: {
  title?: string;
  description: string;
  /** Omit when the visitor is signed in but lacks permission. */
  signInHref?: string;
  className?: string;
}) {
  return (
    <EmptyState
      icon={LockKeyhole}
      title={title}
      description={description}
      className={className}
      actions={
        <>
          {signInHref ? (
            <Button asChild variant="primary">
              <Link href={signInHref}>Sign in</Link>
            </Button>
          ) : null}
          <Button asChild variant="outline">
            <Link href="/">Return to homepage</Link>
          </Button>
        </>
      }
    />
  );
}
