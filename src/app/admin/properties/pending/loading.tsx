import { AdminShell } from "@/components/admin/admin-shell";
import { Skeleton } from "@/components/ui/skeleton";

export default function AdminPendingApprovalsLoading() {
  return (
    <AdminShell
      title="Pending Approvals"
      eyebrow="Property Operations"
      description="Loading pending listings..."
    >
      <div role="status" aria-busy="true" className="space-y-5">
        <div className="grid grid-cols-2 gap-3 sm:gap-3.5 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-28 rounded-xl" />
          ))}
        </div>
        <div className="grid gap-5 xl:grid-cols-12">
          <Skeleton className="h-[460px] rounded-xl xl:col-span-4" />
          <Skeleton className="h-[460px] rounded-xl xl:col-span-5" />
          <Skeleton className="h-[460px] rounded-xl xl:col-span-3" />
        </div>
      </div>
    </AdminShell>
  );
}
