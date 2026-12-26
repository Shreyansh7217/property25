import { HeroSearch } from "@/components/search/hero-search";
import type { DatabaseConnectionStatus } from "@/types";

export interface HomeSearchExperienceProps {
  initialDbStatus: DatabaseConnectionStatus;
  defaultCity: string;
  availableCities: readonly string[];
}

/** The homepage search: follows the header's city and restores the last search on return. */
export function HomeSearchExperience(props: HomeSearchExperienceProps) {
  return <HeroSearch {...props} remember />;
}
