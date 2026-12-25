import { OwnerRouteSkeleton } from "@/components/owner/owner-route-skeleton";

export default function OwnerSettingsLoading() {
  return (
    <OwnerRouteSkeleton
      variant="settings"
      label="Loading owner settings..."
    />
  );
}
