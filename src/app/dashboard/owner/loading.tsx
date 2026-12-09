import { DashboardSkeleton } from "@/components/ui/skeleton-patterns";

export default function OwnerDashboardLoading() {
  return <DashboardSkeleton metricCount={4} showChart tableRows={5} label="Loading owner dashboard..." />;
}
