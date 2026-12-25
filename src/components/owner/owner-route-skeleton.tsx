import * as React from "react";

export type OwnerRouteSkeletonVariant =
  | "overview"
  | "properties"
  | "enquiries"
  | "analytics"
  | "payments"
  | "tools"
  | "notifications"
  | "settings"
  | "detail";

export interface OwnerRouteSkeletonProps {
  variant?: OwnerRouteSkeletonVariant;
  label?: string;
}

/**
 * Calm, layout-matched owner dashboard loading skeletons.
 * Respects prefers-reduced-motion via motion-reduce:animate-none.
 */
export function OwnerRouteSkeleton({
  variant = "overview",
  label = "Loading your property owner workspace...",
}: OwnerRouteSkeletonProps) {
  if (variant === "overview") {
    return (
      <div
        role="status"
        aria-busy="true"
        aria-label={label}
        className="space-y-7"
      >
        <span className="sr-only">{label}</span>

        {/* Page Intro Skeleton */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="space-y-2.5">
            <div className="h-3.5 w-32 rounded-md bg-border/60 animate-pulse motion-reduce:animate-none" />
            <div className="h-8 w-64 rounded-lg bg-border/70 animate-pulse motion-reduce:animate-none" />
            <div className="h-4 w-80 max-w-full rounded-md bg-border/50 animate-pulse motion-reduce:animate-none" />
          </div>
          <div className="h-11 w-40 rounded-lg bg-border/70 animate-pulse motion-reduce:animate-none" />
        </div>

        {/* Listing Plan Banner Skeleton */}
        <div className="h-24 w-full rounded-2xl border border-border bg-surface p-5">
          <div className="h-4 w-48 rounded bg-border/60 animate-pulse motion-reduce:animate-none" />
          <div className="mt-3 h-3.5 w-96 max-w-full rounded bg-border/50 animate-pulse motion-reduce:animate-none" />
        </div>

        {/* 4 Portfolio Metric Cards */}
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {[0, 1, 2, 3].map((idx) => (
            <div
              key={idx}
              className="rounded-2xl border border-border bg-surface p-5"
            >
              <div className="h-3.5 w-24 rounded bg-border/60 animate-pulse motion-reduce:animate-none" />
              <div className="mt-3 h-8 w-16 rounded-md bg-border/70 animate-pulse motion-reduce:animate-none" />
              <div className="mt-2 h-3 w-28 rounded bg-border/50 animate-pulse motion-reduce:animate-none" />
            </div>
          ))}
        </div>

        {/* Property Cards Grid Skeleton */}
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {[0, 1, 2].map((idx) => (
            <div
              key={idx}
              className="overflow-hidden rounded-2xl border border-border bg-surface"
            >
              <div className="aspect-[16/10] w-full bg-border/50 animate-pulse motion-reduce:animate-none" />
              <div className="space-y-3 p-5">
                <div className="h-5 w-3/4 rounded bg-border/70 animate-pulse motion-reduce:animate-none" />
                <div className="h-3.5 w-1/2 rounded bg-border/50 animate-pulse motion-reduce:animate-none" />
                <div className="h-6 w-28 rounded bg-border/70 animate-pulse motion-reduce:animate-none" />
                <div className="h-12 w-full rounded-xl bg-border/40 animate-pulse motion-reduce:animate-none" />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (variant === "properties") {
    return (
      <div role="status" aria-busy="true" aria-label={label} className="space-y-6">
        <span className="sr-only">{label}</span>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="h-7 w-52 rounded-lg bg-border/70 animate-pulse motion-reduce:animate-none" />
            <div className="h-4 w-72 rounded bg-border/50 animate-pulse motion-reduce:animate-none" />
          </div>
          <div className="h-10 w-36 rounded-lg bg-border/70 animate-pulse motion-reduce:animate-none" />
        </div>
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {[0, 1, 2, 3, 4, 5].map((idx) => (
            <div key={idx} className="overflow-hidden rounded-2xl border border-border bg-surface">
              <div className="aspect-[16/10] w-full bg-border/50 animate-pulse motion-reduce:animate-none" />
              <div className="space-y-2.5 p-5">
                <div className="h-5 w-4/5 rounded bg-border/70 animate-pulse motion-reduce:animate-none" />
                <div className="h-4 w-1/2 rounded bg-border/50 animate-pulse motion-reduce:animate-none" />
                <div className="h-9 w-full rounded-lg bg-border/40 animate-pulse motion-reduce:animate-none" />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (variant === "enquiries") {
    return (
      <div role="status" aria-busy="true" aria-label={label} className="space-y-6">
        <span className="sr-only">{label}</span>

        {/* Header Skeleton */}
        <div className="flex flex-col justify-between gap-4 border-b border-border/80 pb-5 sm:flex-row sm:items-end">
          <div className="space-y-2">
            <div className="h-3.5 w-36 rounded bg-border/60 animate-pulse motion-reduce:animate-none" />
            <div className="h-8 w-52 rounded-lg bg-border/70 animate-pulse motion-reduce:animate-none" />
            <div className="h-4 w-80 max-w-full rounded bg-border/50 animate-pulse motion-reduce:animate-none" />
          </div>
          <div className="h-11 w-56 rounded-xl bg-border/60 animate-pulse motion-reduce:animate-none" />
        </div>

        {/* 4 Summary Metric Skeletons */}
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {[0, 1, 2, 3].map((idx) => (
            <div key={idx} className="rounded-2xl border border-border bg-surface p-4 sm:p-5">
              <div className="h-3.5 w-24 rounded bg-border/60 animate-pulse motion-reduce:animate-none" />
              <div className="mt-3 h-7 w-14 rounded bg-border/70 animate-pulse motion-reduce:animate-none" />
              <div className="mt-2 h-3 w-28 rounded bg-border/50 animate-pulse motion-reduce:animate-none" />
            </div>
          ))}
        </div>

        {/* Filter Bar Skeleton */}
        <div className="rounded-2xl border border-border bg-surface p-4 space-y-3">
          <div className="flex gap-2 overflow-hidden">
            {[0, 1, 2, 3, 4].map((idx) => (
              <div key={idx} className="h-9 w-24 shrink-0 rounded-xl bg-border/50 animate-pulse motion-reduce:animate-none" />
            ))}
          </div>
          <div className="flex flex-col gap-2.5 sm:flex-row">
            <div className="h-10 w-full rounded-xl bg-border/40 animate-pulse motion-reduce:animate-none sm:w-72" />
            <div className="h-10 flex-1 rounded-xl bg-border/40 animate-pulse motion-reduce:animate-none" />
          </div>
        </div>

        {/* 2-Panel Split Inbox Skeleton */}
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(320px,368px)_minmax(0,1fr)]">
          <div className="overflow-hidden rounded-2xl border border-border bg-surface">
            <div className="border-b border-border/80 px-4 py-3">
              <div className="h-4 w-32 rounded bg-border/60 animate-pulse motion-reduce:animate-none" />
            </div>
            <div className="divide-y divide-border/80">
              {[0, 1, 2, 3].map((idx) => (
                <div key={idx} className="flex items-start gap-3 p-4">
                  <div className="h-10 w-10 shrink-0 rounded-full bg-border/60 animate-pulse motion-reduce:animate-none" />
                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="h-4 w-3/5 rounded bg-border/70 animate-pulse motion-reduce:animate-none" />
                    <div className="h-3.5 w-4/5 rounded bg-border/50 animate-pulse motion-reduce:animate-none" />
                    <div className="h-3 w-full rounded bg-border/40 animate-pulse motion-reduce:animate-none" />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="hidden rounded-2xl border border-border bg-surface p-6 space-y-5 xl:block">
            <div className="flex items-center gap-3.5 border-b border-border/80 pb-5">
              <div className="h-12 w-12 rounded-full bg-border/60 animate-pulse motion-reduce:animate-none" />
              <div className="space-y-2">
                <div className="h-5 w-48 rounded bg-border/70 animate-pulse motion-reduce:animate-none" />
                <div className="h-3.5 w-64 rounded bg-border/50 animate-pulse motion-reduce:animate-none" />
              </div>
            </div>
            <div className="h-24 w-full rounded-xl bg-border/40 animate-pulse motion-reduce:animate-none" />
            <div className="h-32 w-full rounded-xl bg-border/40 animate-pulse motion-reduce:animate-none" />
            <div className="h-28 w-full rounded-xl bg-border/40 animate-pulse motion-reduce:animate-none" />
          </div>
        </div>
      </div>
    );
  }

  if (variant === "analytics") {
    return (
      <div role="status" aria-busy="true" aria-label={label} className="space-y-6">
        <span className="sr-only">{label}</span>
        <div className="flex flex-col justify-between gap-4 border-b border-border/80 pb-5 sm:flex-row sm:items-end">
          <div className="space-y-2">
            <div className="h-3.5 w-40 rounded bg-border/60 animate-pulse motion-reduce:animate-none" />
            <div className="h-8 w-64 rounded-lg bg-border/70 animate-pulse motion-reduce:animate-none" />
            <div className="h-4 w-80 max-w-full rounded bg-border/50 animate-pulse motion-reduce:animate-none" />
          </div>
          <div className="h-10 w-36 rounded-xl bg-border/60 animate-pulse motion-reduce:animate-none" />
        </div>
        <div className="flex flex-col gap-3 rounded-2xl border border-border bg-surface p-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="h-11 w-full rounded-xl bg-border/45 animate-pulse motion-reduce:animate-none lg:w-80" />
          <div className="h-11 w-64 rounded-xl bg-border/45 animate-pulse motion-reduce:animate-none" />
        </div>
        <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
          {[0, 1, 2, 3].map((idx) => (
            <div key={idx} className="rounded-2xl border border-border bg-surface p-5">
              <div className="h-3.5 w-28 rounded bg-border/60 animate-pulse motion-reduce:animate-none" />
              <div className="mt-3 h-8 w-20 rounded bg-border/70 animate-pulse motion-reduce:animate-none" />
              <div className="mt-2 h-3 w-32 rounded bg-border/50 animate-pulse motion-reduce:animate-none" />
            </div>
          ))}
        </div>
        <div className="grid gap-6 xl:grid-cols-12">
          <div className="rounded-2xl border border-border bg-surface p-5 xl:col-span-8">
            <div className="h-5 w-48 rounded bg-border/70 animate-pulse motion-reduce:animate-none" />
            <div className="mt-4 h-[230px] w-full rounded-xl bg-border/40 animate-pulse motion-reduce:animate-none" />
          </div>
          <div className="rounded-2xl border border-border bg-surface p-5 space-y-4 xl:col-span-4">
            <div className="h-5 w-44 rounded bg-border/70 animate-pulse motion-reduce:animate-none" />
            {[0, 1, 2, 3].map((idx) => (
              <div key={idx} className="space-y-1.5">
                <div className="h-3.5 w-32 rounded bg-border/60 animate-pulse motion-reduce:animate-none" />
                <div className="h-2.5 w-full rounded-full bg-border/40 animate-pulse motion-reduce:animate-none" />
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (variant === "payments") {
    return (
      <div role="status" aria-busy="true" aria-label={label} className="space-y-6">
        <span className="sr-only">{label}</span>
        <div className="flex flex-col justify-between gap-4 border-b border-border/80 pb-5 sm:flex-row sm:items-end">
          <div className="space-y-2">
            <div className="h-3.5 w-40 rounded bg-border/60 animate-pulse motion-reduce:animate-none" />
            <div className="h-8 w-56 rounded-lg bg-border/70 animate-pulse motion-reduce:animate-none" />
            <div className="h-4 w-80 max-w-full rounded bg-border/50 animate-pulse motion-reduce:animate-none" />
          </div>
          <div className="h-10 w-44 rounded-xl bg-border/60 animate-pulse motion-reduce:animate-none" />
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          {[0, 1, 2].map((idx) => (
            <div key={idx} className="rounded-2xl border border-border bg-surface p-5">
              <div className="h-3.5 w-28 rounded bg-border/60 animate-pulse motion-reduce:animate-none" />
              <div className="mt-3 h-7 w-24 rounded bg-border/70 animate-pulse motion-reduce:animate-none" />
              <div className="mt-2 h-3 w-36 rounded bg-border/50 animate-pulse motion-reduce:animate-none" />
            </div>
          ))}
        </div>
        <div className="rounded-2xl border border-border bg-surface p-5 space-y-3">
          {[0, 1, 2, 3].map((idx) => (
            <div key={idx} className="h-14 w-full rounded-xl bg-border/40 animate-pulse motion-reduce:animate-none" />
          ))}
        </div>
      </div>
    );
  }

  if (variant === "tools") {
    return (
      <div role="status" aria-busy="true" aria-label={label} className="space-y-6">
        <span className="sr-only">{label}</span>
        <div className="space-y-2 border-b border-border/80 pb-5">
          <div className="h-3.5 w-36 rounded bg-border/60 animate-pulse motion-reduce:animate-none" />
          <div className="h-8 w-52 rounded-lg bg-border/70 animate-pulse motion-reduce:animate-none" />
          <div className="h-4 w-96 max-w-full rounded bg-border/50 animate-pulse motion-reduce:animate-none" />
        </div>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {[0, 1, 2, 3, 4, 5].map((idx) => (
            <div key={idx} className="rounded-2xl border border-border bg-surface p-5 space-y-3">
              <div className="h-10 w-10 rounded-xl bg-border/60 animate-pulse motion-reduce:animate-none" />
              <div className="h-5 w-44 rounded bg-border/70 animate-pulse motion-reduce:animate-none" />
              <div className="h-12 w-full rounded bg-border/45 animate-pulse motion-reduce:animate-none" />
              <div className="h-10 w-32 rounded-xl bg-border/55 animate-pulse motion-reduce:animate-none" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (variant === "notifications") {
    return (
      <div role="status" aria-busy="true" aria-label={label} className="space-y-6">
        <span className="sr-only">{label}</span>
        <div className="flex flex-col justify-between gap-4 border-b border-border/80 pb-5 sm:flex-row sm:items-end">
          <div className="space-y-2">
            <div className="h-3.5 w-32 rounded bg-border/60 animate-pulse motion-reduce:animate-none" />
            <div className="h-8 w-44 rounded-lg bg-border/70 animate-pulse motion-reduce:animate-none" />
            <div className="h-4 w-80 max-w-full rounded bg-border/50 animate-pulse motion-reduce:animate-none" />
          </div>
          <div className="h-10 w-32 rounded-xl bg-border/60 animate-pulse motion-reduce:animate-none" />
        </div>
        <div className="flex flex-wrap gap-2">
          {[0, 1, 2, 3, 4].map((idx) => (
            <div
              key={idx}
              className="h-9 w-24 rounded-lg bg-border/50 animate-pulse motion-reduce:animate-none"
            />
          ))}
        </div>
        <div className="space-y-3">
          {[0, 1, 2, 3].map((idx) => (
            <div
              key={idx}
              className="flex items-start gap-3.5 rounded-2xl border border-border bg-surface p-4 sm:p-5"
            >
              <div className="h-10 w-10 shrink-0 rounded-xl bg-border/60 animate-pulse motion-reduce:animate-none" />
              <div className="flex-1 space-y-2">
                <div className="h-4 w-48 rounded bg-border/70 animate-pulse motion-reduce:animate-none" />
                <div className="h-3.5 w-full max-w-xl rounded bg-border/50 animate-pulse motion-reduce:animate-none" />
                <div className="h-3 w-28 rounded bg-border/40 animate-pulse motion-reduce:animate-none" />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (variant === "settings") {
    return (
      <div role="status" aria-busy="true" aria-label={label} className="space-y-6">
        <span className="sr-only">{label}</span>
        <div className="space-y-2 border-b border-border/80 pb-5">
          <div className="h-3.5 w-36 rounded bg-border/60 animate-pulse motion-reduce:animate-none" />
          <div className="h-8 w-52 rounded-lg bg-border/70 animate-pulse motion-reduce:animate-none" />
          <div className="h-4 w-80 max-w-full rounded bg-border/50 animate-pulse motion-reduce:animate-none" />
        </div>
        <div className="grid gap-6 lg:grid-cols-[232px_minmax(0,1fr)]">
          <div className="space-y-2 rounded-2xl border border-border bg-surface p-3">
            {[0, 1, 2, 3].map((idx) => (
              <div key={idx} className="h-12 w-full rounded-xl bg-border/45 animate-pulse motion-reduce:animate-none" />
            ))}
          </div>
          <div className="space-y-5 rounded-2xl border border-border bg-surface p-6">
            {[0, 1, 2, 3].map((idx) => (
              <div key={idx} className="space-y-2">
                <div className="h-3.5 w-32 rounded bg-border/60 animate-pulse motion-reduce:animate-none" />
                <div className="h-11 w-full rounded-xl bg-border/40 animate-pulse motion-reduce:animate-none" />
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div role="status" aria-busy="true" aria-label={label} className="space-y-6">
      <span className="sr-only">{label}</span>
      <div className="space-y-2">
        <div className="h-7 w-56 rounded-lg bg-border/70 animate-pulse motion-reduce:animate-none" />
        <div className="h-4 w-72 max-w-full rounded bg-border/50 animate-pulse motion-reduce:animate-none" />
      </div>
      <div className="grid gap-5 lg:grid-cols-2">
        {[0, 1, 2, 3].map((idx) => (
          <div key={idx} className="rounded-2xl border border-border bg-surface p-5 space-y-3">
            <div className="h-5 w-44 rounded bg-border/70 animate-pulse motion-reduce:animate-none" />
            <div className="h-4 w-full rounded bg-border/50 animate-pulse motion-reduce:animate-none" />
            <div className="h-4 w-2/3 rounded bg-border/40 animate-pulse motion-reduce:animate-none" />
          </div>
        ))}
      </div>
    </div>
  );
}
