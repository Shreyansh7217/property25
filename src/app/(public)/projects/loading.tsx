import { Skeleton } from "@/components/ui/skeleton";

export default function ProjectsDirectoryLoading() {
  return (
    <div
      className="min-h-screen bg-section pb-16"
      aria-busy="true"
      aria-label="Loading published residential projects..."
    >
      {/* Header Skeleton */}
      <div className="border-b border-border bg-gradient-to-b from-warm/65 via-surface to-surface">
        <div className="mx-auto max-w-[1360px] space-y-5 px-4 py-6 sm:px-6 sm:py-8 lg:px-8 lg:py-10">
          <Skeleton className="h-4 w-40 rounded motion-reduce:animate-none" />
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-center">
            <div className="space-y-3 lg:col-span-8">
              <Skeleton className="h-3.5 w-32 rounded motion-reduce:animate-none" />
              <Skeleton className="h-10 w-80 max-w-full rounded-lg motion-reduce:animate-none" />
              <Skeleton className="h-4 w-full max-w-2xl rounded motion-reduce:animate-none" />
              <Skeleton className="h-4 w-56 rounded motion-reduce:animate-none" />
            </div>
            <div className="hidden lg:col-span-4 lg:block">
              <Skeleton className="aspect-[16/9] w-full rounded-xl motion-reduce:animate-none" />
            </div>
          </div>
        </div>
      </div>

      {/* Filter Bar + Project Cards Skeleton */}
      <div className="mx-auto max-w-[1360px] space-y-6 px-4 pt-6 sm:px-6 sm:pt-8 lg:px-8">
        <div className="rounded-xl border border-border bg-surface p-4 shadow-subtle sm:p-5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-12">
            <Skeleton className="h-11 rounded-[10px] lg:col-span-2 motion-reduce:animate-none" />
            <Skeleton className="h-11 rounded-[10px] lg:col-span-4 motion-reduce:animate-none" />
            <Skeleton className="h-11 rounded-[10px] lg:col-span-2 motion-reduce:animate-none" />
            <Skeleton className="h-11 rounded-[10px] lg:col-span-2 motion-reduce:animate-none" />
            <Skeleton className="h-11 rounded-[10px] lg:col-span-2 motion-reduce:animate-none" />
          </div>
        </div>

        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="grid grid-cols-1 overflow-hidden rounded-xl border border-border bg-surface lg:grid-cols-12"
            >
              <Skeleton className="aspect-[16/10] w-full rounded-none lg:col-span-4 lg:h-full motion-reduce:animate-none" />
              <div className="space-y-3 p-6 lg:col-span-5">
                <Skeleton className="h-5 w-36 rounded motion-reduce:animate-none" />
                <Skeleton className="h-6 w-64 max-w-full rounded motion-reduce:animate-none" />
                <Skeleton className="h-4 w-48 rounded motion-reduce:animate-none" />
                <div className="flex gap-2 pt-2">
                  <Skeleton className="h-6 w-16 rounded motion-reduce:animate-none" />
                  <Skeleton className="h-6 w-16 rounded motion-reduce:animate-none" />
                </div>
              </div>
              <div className="flex flex-col justify-between gap-4 border-t border-border bg-warm/45 p-6 lg:col-span-3 lg:border-l lg:border-t-0">
                <div className="space-y-2">
                  <Skeleton className="h-3 w-20 rounded motion-reduce:animate-none" />
                  <Skeleton className="h-7 w-40 rounded motion-reduce:animate-none" />
                </div>
                <Skeleton className="h-10 w-full rounded-[10px] motion-reduce:animate-none" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
