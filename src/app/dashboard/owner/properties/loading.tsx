import { OwnerRouteSkeleton } from "@/components/owner/owner-route-skeleton";

export default function OwnerPropertiesLoading() {
  return (
    <OwnerRouteSkeleton
      variant="properties"
      label="Loading your property portfolio..."
    />
  );
}
