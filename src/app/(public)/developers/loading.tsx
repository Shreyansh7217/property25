import { Skeleton } from "@/components/ui/skeleton";

export default function DevelopersDirectoryLoading() {
  return (
    <div
      className="min-h-screen bg-section pb-16"
      aria-busy="true"
      aria-label="Loading verified developers..."
    >
      <div className="border-b border-border bg-gradient-to-b from-warm/65 via-surface to-surface">
        <div className="mx-auto max-w-[1360px] space-y-5 px-4 py-6 sm:px-6 sm:py-8 lg:px-8 lg:py-10">
          <Skeleton className="h-4 w-52 rounded motion-reduce:animate-none" />
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-center">
            <div className="space-y-3 lg:col-span-8">
              <Skeleton className="h-3.5 w-36 rounded motion-reduce:animate-none" />
              <Skeleton className="h-10 w-96 max-w-full rounded-lg motion-reduce:animate-none" />
              <Skeleton className="h-4 w-full max-w-2xl rounded motion-reduce:animate-none" />
            </div>
            <div className="hidden lg:col-span-4 lg:block">
              <Skeleton className="aspect-[16/9] w-full rounded-xl motion-reduce:animate-none" />
            </div>
          </div>
          <div className="rounded-xl border border-border bg-surface p-4 sm:p-5">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-12">
              <Skeleton className="h-11 rounded-[10px] lg:col-span-5 motion-reduce:animate-none" />
              <Skeleton className="h-11 rounded-[10px] lg:col-span-3 motion-reduce:animate-none" />
              <Skeleton className="h-11 rounded-[10px] lg:col-span-2 motion-reduce:animate-none" />
              <Skeleton className="h-11 rounded-[10px] lg:col-span-2 motion-reduce:animate-none" />
            </div>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-[1360px] px-4 pt-6 sm:px-6 sm:pt-8 lg:px-8">
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div
              key={i}
              className="space-y-4 rounded-xl border border-border bg-surface p-5"
            >
              <div className="flex items-center gap-3">
                <Skeleton className="h-12 w-12 rounded-[10px] motion-reduce:animate-none" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-3/4 rounded motion-reduce:animate-none" />
                  <Skeleton className="h-3 w-1/2 rounded motion-reduce:animate-none" />
                </div>
              </div>
              <Skeleton className="h-10 w-full rounded motion-reduce:animate-none" />
              <div className="flex justify-between border-t border-border pt-3">
                <Skeleton className="h-3.5 w-24 rounded motion-reduce:animate-none" />
                <Skeleton className="h-3.5 w-28 rounded motion-reduce:animate-none" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
