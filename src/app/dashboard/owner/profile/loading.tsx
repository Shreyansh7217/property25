import { OwnerRouteSkeleton } from "@/components/owner/owner-route-skeleton";

export default function OwnerProfileLoading() {
  return (
    <OwnerRouteSkeleton
      variant="settings"
      label="Loading owner profile..."
    />
  );
}
