import { AdminTableSkeleton } from "@/components/admin/admin-primitives";
import { AdminShell } from "@/components/admin/admin-shell";

export default function AdminSubscriptionsLoading() {
  return (
    <AdminShell
      title="Subscription Management"
      eyebrow="Monetization Control Center · Subscriptions"
      description="Loading recurring subscriptions and entitlement snapshots..."
    >
      <AdminTableSkeleton rows={6} columns={5} />
    </AdminShell>
  );
}
