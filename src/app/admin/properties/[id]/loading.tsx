import { AdminShell } from "@/components/admin/admin-shell";
import { Skeleton } from "@/components/ui/skeleton";

export default function AdminPropertyDetailLoading() {
  return (
    <AdminShell
      title="Property Detail Inspector"
      eyebrow="Property Operations"
      description="Loading property specifications, media assets, moderation controls, and audit trail..."
    >
      <div role="status" aria-busy="true" className="space-y-5">
        <Skeleton className="h-32 w-full rounded-2xl" />
        <div className="grid gap-6 xl:grid-cols-12">
          <Skeleton className="h-[520px] rounded-xl xl:col-span-8" />
          <Skeleton className="h-[520px] rounded-xl xl:col-span-4" />
        </div>
      </div>
    </AdminShell>
  );
}
