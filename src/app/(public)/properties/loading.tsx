import { PropertySearchSkeleton } from "@/components/ui/skeleton-patterns";

export default function PropertiesLoading() {
  return <PropertySearchSkeleton cardCount={6} label="Loading property marketplace..." />;
}
