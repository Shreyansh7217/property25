import { DashboardSkeleton } from "@/components/ui/skeleton-patterns";

export default function BrokerLeadsLoading() {
  return (
    <DashboardSkeleton
      metricCount={4}
      showChart={false}
      tableRows={8}
      label="Loading broker leads CRM..."
    />
  );
}
