import { AdminExecutiveSkeleton } from "@/components/admin/admin-enterprise-primitives";
import { Skeleton } from "@/components/ui/skeleton";

export default function AdminLoading() {
  return (
    <div className="min-h-screen bg-ivory-50/40 lg:flex">
      <aside className="hidden w-[264px] shrink-0 border-r border-p25-neutral-200 bg-surface p-4 lg:block">
        <div className="space-y-4">
          <div className="flex items-center gap-2.5 border-b border-p25-neutral-200 pb-4">
            <Skeleton className="h-9 w-9 rounded-lg" />
            <div className="space-y-1.5">
              <Skeleton className="h-4 w-28" />
              <Skeleton className="h-2.5 w-20" />
            </div>
          </div>
          <div className="space-y-2 pt-2">
            {Array.from({ length: 12 }).map((_, idx) => (
              <Skeleton key={idx} className="h-8 w-full rounded-lg" />
            ))}
          </div>
        </div>
      </aside>
      <div className="min-w-0 flex-1">
        <div className="h-16 border-b border-p25-neutral-200 bg-surface px-4 sm:px-6 lg:px-8" />
        <div className="mx-auto max-w-[1640px] px-4 py-6 sm:px-6 lg:px-8">
          <AdminExecutiveSkeleton />
        </div>
      </div>
    </div>
  );
}
