import { OwnerRouteSkeleton } from "@/components/owner/owner-route-skeleton";

export default function OwnerPaymentsLoading() {
  return (
    <OwnerRouteSkeleton
      variant="payments"
      label="Loading your listing plan and payment history..."
    />
  );
}
