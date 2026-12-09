import { DashboardSkeleton } from "@/components/ui/skeleton-patterns";

export default function BuyerDashboardLoading() {
  return <DashboardSkeleton metricCount={4} showChart={false} tableRows={4} label="Loading buyer workspace..." />;
}
