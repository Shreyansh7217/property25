import { Skeleton } from "@/components/ui/skeleton";

export default function ProjectDetailLoading() {
  return (
    <div
      className="min-h-screen bg-section pb-16 pt-5 sm:pt-7"
      aria-busy="true"
      aria-label="Loading project details"
    >
      <div className="mx-auto max-w-[1360px] space-y-6 px-4 sm:px-6 lg:px-8">
        {/* Breadcrumb row */}
        <div className="flex items-center justify-between">
          <Skeleton className="h-4 w-64 rounded motion-reduce:animate-none" />
          <Skeleton className="h-4 w-32 rounded motion-reduce:animate-none" />
        </div>

        {/* Identity Header Skeleton */}
        <div className="rounded-xl border border-border bg-surface p-6 shadow-subtle">
          <div className="flex flex-col justify-between gap-6 lg:flex-row">
            <div className="space-y-3">
              <div className="flex flex-wrap gap-2">
                <Skeleton className="h-6 w-40 rounded-md motion-reduce:animate-none" />
                <Skeleton className="h-6 w-28 rounded-md motion-reduce:animate-none" />
              </div>
              <Skeleton className="h-9 w-80 max-w-full rounded-lg motion-reduce:animate-none" />
              <Skeleton className="h-4 w-60 rounded motion-reduce:animate-none" />
            </div>
            <div className="space-y-3 rounded-xl border border-border bg-warm/45 p-4 sm:min-w-[280px]">
              <Skeleton className="h-3 w-20 rounded motion-reduce:animate-none" />
              <Skeleton className="h-8 w-44 rounded motion-reduce:animate-none" />
              <div className="flex gap-2">
                <Skeleton className="h-9 w-28 rounded-[10px] motion-reduce:animate-none" />
                <Skeleton className="h-9 w-24 rounded-[10px] motion-reduce:animate-none" />
              </div>
            </div>
          </div>
        </div>

        {/* Gallery Mosaic Skeleton */}
        <div className="grid grid-cols-1 gap-2.5 overflow-hidden rounded-xl border border-border bg-surface lg:grid-cols-12">
          <Skeleton className="aspect-[16/10] w-full rounded-none lg:col-span-8 motion-reduce:animate-none" />
          <div className="hidden grid-cols-2 gap-2.5 p-2.5 lg:col-span-4 lg:grid">
            {[1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="h-full min-h-[120px] rounded-[10px] motion-reduce:animate-none" />
            ))}
          </div>
        </div>

        {/* Two-Column Body + Sticky Enquiry Skeleton */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-8">
            <div className="space-y-4 rounded-xl border border-border bg-surface p-6">
              <Skeleton className="h-6 w-64 rounded motion-reduce:animate-none" />
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {[1, 2, 3, 4].map((i) => (
                  <Skeleton key={i} className="h-20 rounded-xl motion-reduce:animate-none" />
                ))}
              </div>
              <Skeleton className="h-20 w-full rounded motion-reduce:animate-none" />
            </div>
            <div className="space-y-3 rounded-xl border border-border bg-surface p-6">
              <Skeleton className="h-6 w-56 rounded motion-reduce:animate-none" />
              <Skeleton className="h-44 w-full rounded-lg motion-reduce:animate-none" />
            </div>
          </div>
          <div className="lg:col-span-4">
            <div className="space-y-4 rounded-xl border border-border bg-surface p-6">
              <Skeleton className="h-5 w-36 rounded motion-reduce:animate-none" />
              <Skeleton className="h-6 w-52 rounded motion-reduce:animate-none" />
              <Skeleton className="h-10 w-full rounded-[10px] motion-reduce:animate-none" />
              <Skeleton className="h-10 w-full rounded-[10px] motion-reduce:animate-none" />
              <Skeleton className="h-10 w-full rounded-[10px] motion-reduce:animate-none" />
              <Skeleton className="h-20 w-full rounded-[10px] motion-reduce:animate-none" />
              <Skeleton className="h-11 w-full rounded-[10px] motion-reduce:animate-none" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
