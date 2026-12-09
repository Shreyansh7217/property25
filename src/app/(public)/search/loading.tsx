import { PropertySearchSkeleton } from "@/components/ui/skeleton-patterns";

export default function SearchLoading() {
  return <PropertySearchSkeleton cardCount={6} label="Loading search results..." />;
}
