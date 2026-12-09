import type { ResolvedPropertyField } from "@/modules/taxonomy/field-engine";
/** Shared browser/server conversion of form values to taxonomy field values. */
type CoreValues = Partial<
  Record<
    | "bedrooms"
    | "bathrooms"
    | "balconies"
    | "carpetAreaSqft"
    | "builtUpAreaSqft"
    | "superBuiltUpAreaSqft"
    | "plotAreaSqft"
    | "floorNumber"
    | "totalFloors"
    | "coveredParkingCount"
    | "openParkingCount"
    | "propertyAgeYears"
    | "price"
    | "securityDeposit",
    number | null
  >
> & {
  listingPurposeCode?: string;
  furnishingStatus?: string | null;
  facing?: string | null;
  possessionStatus?: string;
  availableFrom?: string | null;
};
export function hydrateListingFieldValues(
  parsed: CoreValues,
  fields: readonly Pick<ResolvedPropertyField, "key" | "dataType">[],
  rawValues: Record<string, unknown> = {},
) {
  const hydratedDynamicInput: Record<string, unknown> = { ...rawValues };
  const deriveCoreValue = (key: string, dataType: string): unknown => {
    const asArea = (val: number | null | undefined) =>
      val && val > 0
        ? dataType === "AREA"
          ? { value: val, unit: "SQFT" }
          : val
        : undefined;
    switch (key) {
      case "bhk_config":
        if (parsed.bedrooms === 0) return "1_RK";
        if (parsed.bedrooms === 1) return "1_BHK";
        if (parsed.bedrooms === 2) return "2_BHK";
        if (parsed.bedrooms === 3) return "3_BHK";
        if (parsed.bedrooms === 4) return "4_BHK";
        if (parsed.bedrooms != null && parsed.bedrooms >= 5)
          return "5_PLUS_BHK";
        return undefined;
      case "bedrooms":
        return parsed.bedrooms ?? undefined;
      case "bathrooms":
        return parsed.bathrooms ?? undefined;
      case "balconies":
        return parsed.balconies ?? undefined;
      case "carpet_area":
      case "carpet_area_sqft":
        return asArea(parsed.carpetAreaSqft);
      case "built_up_area":
      case "built_up_area_sqft":
        return asArea(parsed.builtUpAreaSqft);
      case "super_built_up_area":
        return asArea(parsed.superBuiltUpAreaSqft);
      case "plot_area":
      case "plot_area_sqft":
        return asArea(parsed.plotAreaSqft);
      case "floor_number":
        return parsed.floorNumber ?? undefined;
      case "total_floors":
        return parsed.totalFloors ?? undefined;
      case "covered_parking":
        return parsed.coveredParkingCount;
      case "open_parking":
        return parsed.openParkingCount;
      case "furnishing":
      case "furnishing_status":
        return parsed.furnishingStatus ?? undefined;
      case "facing":
      case "facing_direction":
        return parsed.facing ?? undefined;
      case "possession_status":
        return parsed.possessionStatus ?? undefined;
      case "property_age":
        return parsed.propertyAgeYears ?? undefined;
      case "available_from":
        return parsed.availableFrom ?? undefined;
      case "sale_price":
        return parsed.listingPurposeCode === "BUY" ? parsed.price : undefined;
      case "monthly_rent":
        return parsed.listingPurposeCode !== "BUY" ? parsed.price : undefined;
      case "security_deposit":
        return parsed.securityDeposit ?? undefined;
      default:
        return undefined;
    }
  };

  for (const field of fields) {
    {
      const derived = deriveCoreValue(field.key, field.dataType);
      if (derived !== undefined && derived !== null && derived !== "") {
        hydratedDynamicInput[field.key] = derived;
      }
    }
  }

  return hydratedDynamicInput;
}
