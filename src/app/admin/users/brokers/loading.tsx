import { AdminLoadingPanel } from "@/components/admin/admin-enterprise-primitives";
import { Skeleton } from "@/components/ui/skeleton";

export default function AdminBrokersLoading() {
  return (
    <div className="space-y-6 p-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton key={i} className="h-28 rounded-xl" />
        ))}
      </div>
      <div className="rounded-xl border border-p25-neutral-200 bg-surface">
        <AdminLoadingPanel rows={6} />
      </div>
    </div>
  );
}
