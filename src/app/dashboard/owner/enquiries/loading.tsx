import { OwnerRouteSkeleton } from "@/components/owner/owner-route-skeleton";

export default function OwnerEnquiriesLoading() {
  return (
    <OwnerRouteSkeleton
      variant="enquiries"
      label="Loading buyer enquiries..."
    />
  );
}
