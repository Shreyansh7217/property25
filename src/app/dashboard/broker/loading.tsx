import { DashboardSkeleton } from "@/components/ui/skeleton-patterns";

export default function BrokerDashboardLoading() {
  return (
    <DashboardSkeleton
      metricCount={4}
      showChart
      tableRows={6}
      label="Loading broker & agency workspace..."
    />
  );
}
