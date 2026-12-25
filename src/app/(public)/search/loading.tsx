import { SearchResultsLoadingState } from "@/components/loading/property-skeletons";

export default function SearchLoading() {
  return <SearchResultsLoadingState cardCount={5} label="Loading search results..." />;
}
