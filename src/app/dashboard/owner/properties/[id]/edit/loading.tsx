import { OwnerRouteSkeleton } from "@/components/owner/owner-route-skeleton";

export default function OwnerPropertyEditLoading() {
  return (
    <OwnerRouteSkeleton
      variant="settings"
      label="Loading property listing editor..."
    />
  );
}
