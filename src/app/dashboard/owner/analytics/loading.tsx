import { OwnerRouteSkeleton } from "@/components/owner/owner-route-skeleton";

export default function OwnerAnalyticsLoading() {
  return (
    <OwnerRouteSkeleton
      variant="analytics"
      label="Loading listing performance analytics..."
    />
  );
}
