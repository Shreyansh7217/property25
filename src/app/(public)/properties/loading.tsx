import { SearchResultsLoadingState } from "@/components/loading/property-skeletons";

export default function PropertiesLoading() {
  return <SearchResultsLoadingState cardCount={5} label="Loading property marketplace..." />;
}
