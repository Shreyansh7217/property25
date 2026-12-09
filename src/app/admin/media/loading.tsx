import { MediaLibrarySkeleton } from "@/components/ui/skeleton-patterns";

export default function AdminMediaLoading() {
  return <MediaLibrarySkeleton itemCount={8} label="Loading centralized media library..." />;
}
