import { Skeleton } from "@/components/ui/skeleton";

/**
 * Custom layout-matched skeleton for /post-property (Landing & 3-column Listing Wizard).
 * Keeps global header visible and matches max-w-[1280px] proportions with zero CLS.
 */
export default function PostPropertyLoading() {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading Post Property experience..."
      className="min-h-[65vh] bg-section pb-16"
    >
      {/* Hero Skeleton */}
      <section className="border-b border-border bg-surface py-8 sm:py-10">
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
          <Skeleton className="mb-5 h-4 w-40" />
          <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-7">
              <Skeleton className="h-6 w-52 rounded-md" />
              <Skeleton className="h-10 w-full max-w-xl" />
              <Skeleton className="h-4 w-full max-w-lg" />
              <div className="flex flex-wrap gap-3 pt-1">
                <Skeleton className="h-12 w-40 rounded-md" />
                <Skeleton className="h-12 w-48 rounded-md" />
              </div>
            </div>
            <div className="lg:col-span-5">
              <Skeleton className="aspect-[16/10] w-full rounded-2xl" />
            </div>
          </div>
        </div>
      </section>

      {/* Wizard / Role Cards Skeleton */}
      <section className="mx-auto mt-8 max-w-[1280px] px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="hidden space-y-2.5 lg:col-span-3 lg:block">
            <div className="rounded-xl border border-border bg-surface p-4 space-y-2.5">
              <Skeleton className="h-4 w-28" />
              {Array.from({ length: 6 }).map((_, idx) => (
                <Skeleton key={idx} className="h-9 w-full rounded-lg" />
              ))}
            </div>
          </div>
          <div className="space-y-4 lg:col-span-6">
            <div className="rounded-xl border border-border bg-surface p-6 space-y-4">
              <Skeleton className="h-6 w-56" />
              <Skeleton className="h-4 w-80 max-w-full" />
              <div className="grid grid-cols-1 gap-4 pt-2 sm:grid-cols-2">
                <Skeleton className="h-24 w-full rounded-xl" />
                <Skeleton className="h-24 w-full rounded-xl" />
                <Skeleton className="h-11 w-full rounded-md" />
                <Skeleton className="h-11 w-full rounded-md" />
              </div>
            </div>
          </div>
          <div className="hidden lg:col-span-3 lg:block">
            <div className="rounded-xl border border-border bg-surface p-4 space-y-3">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="aspect-[16/10] w-full rounded-lg" />
              <Skeleton className="h-5 w-28" />
              <Skeleton className="h-4 w-44" />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
