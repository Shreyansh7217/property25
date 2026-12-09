import * as React from "react";
import { cn } from "@/lib/utils/cn";
import { Skeleton } from "./skeleton";

export interface LoadingStateProps extends React.HTMLAttributes<HTMLDivElement> {
  cardCount?: number;
  label?: string;
}

/**
 * Reusable LoadingState skeleton grid for property discovery sections.
 */
export function LoadingState({
  cardCount = 3,
  label = "Loading property inventory...",
  className,
  ...props
}: LoadingStateProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={label}
      className={cn("w-full space-y-4", className)}
      {...props}
    >
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: cardCount }).map((_, index) => (
          <div
            key={index}
            className="overflow-hidden rounded-lg border border-border bg-surface p-4 shadow-subtle"
          >
            <Skeleton className="aspect-[16/10] w-full rounded-md" />
            <div className="mt-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <Skeleton className="h-5 w-28" />
                <Skeleton className="h-5 w-20" />
              </div>
              <Skeleton className="h-5 w-4/5" />
              <Skeleton className="h-4 w-3/5" />
              <div className="grid grid-cols-3 gap-2 pt-2">
                <Skeleton className="h-8 w-full" />
                <Skeleton className="h-8 w-full" />
                <Skeleton className="h-8 w-full" />
              </div>
            </div>
          </div>
        ))}
      </div>
      <span className="sr-only">{label}</span>
    </div>
  );
}

