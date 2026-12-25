import { OwnerRouteSkeleton } from "@/components/owner/owner-route-skeleton";

export default function OwnerDashboardLoading() {
  return (
    <OwnerRouteSkeleton
      variant="overview"
      label="Loading your property owner dashboard..."
    />
  );
}
