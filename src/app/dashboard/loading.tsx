import { DashboardSkeleton } from "@/components/ui/skeleton-patterns";

export default function DashboardLoading() {
  return <DashboardSkeleton metricCount={4} showChart={false} tableRows={5} label="Loading dashboard..." />;
}
