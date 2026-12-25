import { OwnerRouteSkeleton } from "@/components/owner/owner-route-skeleton";

export default function OwnerPropertyPreviewLoading() {
  return (
    <OwnerRouteSkeleton
      variant="detail"
      label="Loading private property preview..."
    />
  );
}
