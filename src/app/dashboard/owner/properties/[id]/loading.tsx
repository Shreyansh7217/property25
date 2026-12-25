import { OwnerRouteSkeleton } from "@/components/owner/owner-route-skeleton";

export default function OwnerPropertyDetailLoading() {
  return (
    <OwnerRouteSkeleton
      variant="detail"
      label="Loading property details and moderation history..."
    />
  );
}
