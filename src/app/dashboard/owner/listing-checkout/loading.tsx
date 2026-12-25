import { OwnerRouteSkeleton } from "@/components/owner/owner-route-skeleton";

export default function OwnerListingCheckoutLoading() {
  return (
    <OwnerRouteSkeleton
      variant="detail"
      label="Loading 30-day listing checkout..."
    />
  );
}
