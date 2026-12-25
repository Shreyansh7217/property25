import { Skeleton } from "@/components/ui/skeleton";

export default function DeveloperProfileLoading() {
  return (
    <div
      className="min-h-screen bg-section pb-16"
      aria-busy="true"
      aria-label="Loading developer profile..."
    >
      <div className="border-b border-border bg-gradient-to-b from-warm/65 via-surface to-surface">
        <div className="mx-auto max-w-[1360px] space-y-5 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
          <Skeleton className="h-4 w-64 rounded motion-reduce:animate-none" />
          <div className="rounded-xl border border-border bg-surface p-6">
            <div className="flex flex-col justify-between gap-6 lg:flex-row">
              <div className="flex items-start gap-4">
                <Skeleton className="h-20 w-20 rounded-xl motion-reduce:animate-none" />
                <div className="space-y-2.5">
                  <Skeleton className="h-5 w-44 rounded motion-reduce:animate-none" />
                  <Skeleton className="h-8 w-72 max-w-full rounded motion-reduce:animate-none" />
                  <Skeleton className="h-4 w-60 rounded motion-reduce:animate-none" />
                </div>
              </div>
              <Skeleton className="h-24 w-56 rounded-xl motion-reduce:animate-none" />
            </div>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-[1360px] space-y-5 px-4 pt-7 sm:px-6 lg:px-8">
        <Skeleton className="h-7 w-72 rounded motion-reduce:animate-none" />
        {[1, 2].map((i) => (
          <div
            key={i}
            className="grid grid-cols-1 overflow-hidden rounded-xl border border-border bg-surface lg:grid-cols-12"
          >
            <Skeleton className="aspect-[16/10] w-full rounded-none lg:col-span-4 motion-reduce:animate-none" />
            <div className="space-y-3 p-6 lg:col-span-5">
              <Skeleton className="h-5 w-36 rounded motion-reduce:animate-none" />
              <Skeleton className="h-6 w-64 rounded motion-reduce:animate-none" />
              <Skeleton className="h-4 w-48 rounded motion-reduce:animate-none" />
            </div>
            <div className="border-t border-border bg-warm/45 p-6 lg:col-span-3 lg:border-l lg:border-t-0">
              <Skeleton className="h-7 w-36 rounded motion-reduce:animate-none" />
              <Skeleton className="mt-4 h-10 w-full rounded-[10px] motion-reduce:animate-none" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
