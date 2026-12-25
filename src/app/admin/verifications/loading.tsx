import { AdminLoadingPanel } from "@/components/admin/admin-enterprise-primitives";
import { Skeleton } from "@/components/ui/skeleton";

export default function AdminVerificationsLoading() {
  return (
    <div className="space-y-6 p-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-28 rounded-xl" />
        ))}
      </div>
      <div className="grid gap-5 xl:grid-cols-12">
        <div className="rounded-xl border border-p25-neutral-200 bg-surface xl:col-span-3">
          <AdminLoadingPanel rows={5} />
        </div>
        <div className="rounded-xl border border-p25-neutral-200 bg-surface xl:col-span-5">
          <AdminLoadingPanel rows={5} />
        </div>
        <div className="rounded-xl border border-p25-neutral-200 bg-surface xl:col-span-4">
          <AdminLoadingPanel rows={4} />
        </div>
      </div>
    </div>
  );
}
