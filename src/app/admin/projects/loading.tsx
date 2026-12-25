import { AdminShell } from "@/components/admin/admin-shell";
import { Skeleton } from "@/components/ui/skeleton";

export default function AdminProjectsLoading() {
  return (
    <AdminShell
      title="Real Estate Projects"
      eyebrow="Project Management"
      description="Loading project directory, developer associations, and RERA records..."
    >
      <div role="status" aria-busy="true" className="space-y-5">
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-28 rounded-xl" />
          ))}
        </div>
        <Skeleton className="h-14 w-full rounded-xl" />
        <Skeleton className="h-[380px] w-full rounded-xl" />
      </div>
    </AdminShell>
  );
}
