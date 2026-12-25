import { OwnerRouteSkeleton } from "@/components/owner/owner-route-skeleton";

export default function OwnerNotificationsLoading() {
  return (
    <OwnerRouteSkeleton
      variant="notifications"
      label="Loading owner notifications..."
    />
  );
}
