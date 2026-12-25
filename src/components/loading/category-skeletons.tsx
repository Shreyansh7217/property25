import { Skeleton } from "@/components/ui/skeleton";

/**
 * Category-Specific Commercial Property Details Skeleton (Property25 Phase 22)
 * Matches Commercial Office / Retail / Warehouse PDP structure without residential BHK shapes.
 */
export function CommercialDetailsSkeleton() {
  return (
    <div
      data-testid="commercial-details-skeleton"
      aria-busy="true"
      aria-label="Loading commercial property details"
      className="min-h-screen bg-surface pb-16 pt-5 sm:pt-7"
    >
      <div className="mx-auto max-w-[1360px] space-y-6 px-4 sm:px-6 lg:px-8">
        <Skeleton className="h-4 w-72 rounded motion-reduce:animate-none" />
        {/* Media Mosaic */}
        <div className="grid grid-cols-1 gap-2.5 overflow-hidden rounded-xl border border-border lg:grid-cols-12">
          <Skeleton className="aspect-[16/10] w-full rounded-none lg:col-span-8 motion-reduce:animate-none" />
          <div className="hidden grid-cols-2 gap-2.5 p-2.5 lg:col-span-4 lg:grid">
            {[1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="min-h-[120px] rounded-[10px] motion-reduce:animate-none" />
            ))}
          </div>
        </div>
        {/* 8 + 4 Workspace */}
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-8">
            <div className="space-y-3">
              <div className="flex gap-2">
                <Skeleton className="h-6 w-28 rounded-md motion-reduce:animate-none" />
                <Skeleton className="h-6 w-24 rounded-md motion-reduce:animate-none" />
              </div>
              <Skeleton className="h-9 w-4/5 rounded-lg motion-reduce:animate-none" />
              <Skeleton className="h-8 w-52 rounded-lg motion-reduce:animate-none" />
            </div>
            {/* Warm Commercial Spec Highlights */}
            <div className="grid grid-cols-2 gap-4 rounded-xl border border-border bg-warm/50 p-5 sm:grid-cols-4">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="space-y-2">
                  <Skeleton className="h-4 w-24 rounded motion-reduce:animate-none" />
                  <Skeleton className="h-3 w-16 rounded motion-reduce:animate-none" />
                </div>
              ))}
            </div>
            {/* Lease / Pricing & Specifications */}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <Skeleton className="h-48 rounded-xl motion-reduce:animate-none" />
              <Skeleton className="h-48 rounded-xl motion-reduce:animate-none" />
            </div>
            <Skeleton className="h-56 w-full rounded-xl motion-reduce:animate-none" />
          </div>
          <div className="lg:col-span-4">
            <Skeleton className="h-[460px] w-full rounded-xl motion-reduce:animate-none" />
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Category-Specific Plot & Land Details Skeleton (Property25 Phase 22)
 * Reflects Plot Identity, Site Imagery, Plot Area/Dimensions/Road Access Strip & Regulatory Disclosure.
 */
export function PlotDetailsSkeleton() {
  return (
    <div
      data-testid="plot-details-skeleton"
      aria-busy="true"
      aria-label="Loading plot and land details"
      className="min-h-screen bg-surface pb-16 pt-5 sm:pt-7"
    >
      <div className="mx-auto max-w-[1360px] space-y-6 px-4 sm:px-6 lg:px-8">
        <Skeleton className="h-4 w-64 rounded motion-reduce:animate-none" />
        <Skeleton className="aspect-[21/9] w-full rounded-xl motion-reduce:animate-none" />
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-8">
            <div className="space-y-3">
              <Skeleton className="h-6 w-36 rounded-md motion-reduce:animate-none" />
              <Skeleton className="h-9 w-3/4 rounded-lg motion-reduce:animate-none" />
              <Skeleton className="h-8 w-48 rounded-lg motion-reduce:animate-none" />
            </div>
            {/* Plot Area / Road Width / Facing / Ownership Grid */}
            <div className="grid grid-cols-2 gap-4 rounded-xl border border-border bg-warm/50 p-5 sm:grid-cols-4">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="space-y-2">
                  <Skeleton className="h-4 w-28 rounded motion-reduce:animate-none" />
                  <Skeleton className="h-3 w-20 rounded motion-reduce:animate-none" />
                </div>
              ))}
            </div>
            <Skeleton className="h-40 w-full rounded-xl motion-reduce:animate-none" />
            <Skeleton className="h-52 w-full rounded-xl motion-reduce:animate-none" />
          </div>
          <div className="lg:col-span-4">
            <Skeleton className="h-[440px] w-full rounded-xl motion-reduce:animate-none" />
          </div>
        </div>
      </div>
    </div>
  );
}
