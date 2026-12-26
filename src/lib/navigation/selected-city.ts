/**
 * The header's city choice, remembered in this browser so it survives pages whose
 * URL carries no `city` parameter. A city in the URL always wins over this value.
 */
const STORAGE_KEY = "property25_selected_city";
/** Fired on `window` after the header stores a choice, so the homepage search can follow it. */
export const SELECTED_CITY_EVENT = "property25:selected-city";

export interface CityNameSource {
  name: string;
  slug: string;
  aliases?: readonly string[];
}

export function readSelectedCity(): string | null {
  try {
    return window.localStorage.getItem(STORAGE_KEY)?.trim() || null;
  } catch {
    return null;
  }
}

export function storeSelectedCity(city: string | null) {
  try {
    if (city && city !== "ALL_INDIA") window.localStorage.setItem(STORAGE_KEY, city);
    else window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Storage can be blocked; the URL still carries the selection.
  }
  window.dispatchEvent(new CustomEvent<string | null>(SELECTED_CITY_EVENT, { detail: city }));
}

export function findCity<T extends CityNameSource>(value: string, cities: readonly T[] = []) {
  const wanted = value.trim().toLowerCase();
  return cities.find((city) =>
    [city.name, city.slug, ...(city.aliases ?? [])].some((item) => item.toLowerCase() === wanted),
  );
}

/** Display name for a city typed into a URL, e.g. `bombay` or `navi-mumbai`. */
export function canonicalCityName(value: string, cities: readonly CityNameSource[] = []) {
  const match = findCity(value, cities);
  if (match) return match.name;
  if (value !== value.toLowerCase()) return value;
  return value
    .split(/[-\s]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}
