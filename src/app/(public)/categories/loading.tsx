import { Skeleton } from "@/components/ui/skeleton";

export default function CategoriesDirectoryLoading() {
  return (
    <div
      className="min-h-screen bg-section pb-16"
      aria-busy="true"
      aria-label="Loading property categories..."
    >
      <div className="border-b border-border bg-gradient-to-b from-warm/65 via-surface to-surface">
        <div className="mx-auto max-w-[1360px] space-y-5 px-4 py-6 sm:px-6 sm:py-8 lg:px-8 lg:py-10">
          <Skeleton className="h-4 w-44 rounded motion-reduce:animate-none" />
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-center">
            <div className="space-y-3 lg:col-span-8">
              <Skeleton className="h-3.5 w-32 rounded motion-reduce:animate-none" />
              <Skeleton className="h-10 w-80 max-w-full rounded-lg motion-reduce:animate-none" />
              <Skeleton className="h-4 w-full max-w-2xl rounded motion-reduce:animate-none" />
            </div>
            <div className="hidden lg:col-span-4 lg:block">
              <Skeleton className="aspect-[16/9] w-full rounded-xl motion-reduce:animate-none" />
            </div>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-[1360px] px-4 pt-8 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div
              key={i}
              className="overflow-hidden rounded-xl border border-border bg-surface"
            >
              <Skeleton className="aspect-[16/10] w-full rounded-none motion-reduce:animate-none" />
              <div className="space-y-3 p-5">
                <Skeleton className="h-6 w-40 rounded motion-reduce:animate-none" />
                <Skeleton className="h-10 w-full rounded motion-reduce:animate-none" />
                <div className="flex gap-2">
                  <Skeleton className="h-6 w-20 rounded motion-reduce:animate-none" />
                  <Skeleton className="h-6 w-24 rounded motion-reduce:animate-none" />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
