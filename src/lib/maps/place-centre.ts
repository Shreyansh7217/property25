import { getVerifiedCityAliasVariants } from "@/lib/locations/normalization";
import { isValidLatLng, type LatLngPoint } from "@/lib/maps/geo-validation";
import { CITY_CENTRES, LOCALITY_CENTRES } from "@/lib/maps/place-coordinates";

/**
 * Map positions come only from public place centres. A listing's own coordinates are never read
 * here, so neither the response nor an area search can reveal where a property is.
 */
export interface PlaceFields {
  city: string;
  locality: string | null;
  localityLat?: unknown;
  localityLng?: unknown;
  cityLat?: unknown;
  cityLng?: unknown;
}

export interface PlaceCentre extends LatLngPoint {
  key: string;
  label: string;
  city: string;
  precision: "LOCALITY" | "CITY";
}

const number = (value: unknown) => (value === null || value === undefined ? NaN : Number(value));

export function resolvePlaceCentre(place: PlaceFields): PlaceCentre | null {
  const city = getVerifiedCityAliasVariants(place.city)[0] ?? place.city;
  const cityKey = place.city.trim().toLowerCase();
  const names = [cityKey, city.trim().toLowerCase(), ...getVerifiedCityAliasVariants(place.city).map((n) => n.toLowerCase())];
  const locality = place.locality?.trim();
  if (locality) {
    const known = names.map((name) => LOCALITY_CENTRES[`${locality.toLowerCase()}|${name}`]).find(Boolean);
    const [lat, lng] = isValidLatLng(number(place.localityLat), number(place.localityLng))
      ? [number(place.localityLat), number(place.localityLng)]
      : known ?? [NaN, NaN];
    if (isValidLatLng(lat, lng)) {
      return {
        key: `l:${locality.toLowerCase()}|${cityKey}`,
        label: `${locality}, ${place.city}`,
        city: place.city,
        precision: "LOCALITY",
        lat: lat as number,
        lng: lng as number,
      };
    }
  }
  const known = names.map((name) => CITY_CENTRES[name]).find(Boolean);
  const [lat, lng] = isValidLatLng(number(place.cityLat), number(place.cityLng))
    ? [number(place.cityLat), number(place.cityLng)]
    : known ?? [NaN, NaN];
  if (!isValidLatLng(lat, lng)) return null;
  return { key: `c:${cityKey}`, label: place.city, city: place.city, precision: "CITY", lat: lat as number, lng: lng as number };
}
