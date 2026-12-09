import type { PropertyPrefillContext } from "@/components/calculators/calculator-primitives";
import { findStateCodeByStateName } from "@/lib/calculators/stamp-duty-rules";

export type RawSearchParams = Record<string, string | string[] | undefined>;

function readFirst(params: RawSearchParams, key: string): string | null {
  const val = params[key];
  if (typeof val === "string" && val.trim()) return val.trim();
  if (Array.isArray(val) && val[0]?.trim()) return val[0].trim();
  return null;
}

function readPositiveNumber(params: RawSearchParams, key: string): number | null {
  const raw = readFirst(params, key);
  if (!raw) return null;
  const n = Number(raw);
  if (!Number.isFinite(n) || n <= 0) return null;
  return n;
}

/**
 * Safely parses verified public listing query parameters into calculator prefill context.
 * Strictly ignores personal financial fields (never accepts income/debt via URL).
 */
export function parseCalculatorPrefillParams(
  params: RawSearchParams
): PropertyPrefillContext | null {
  const priceInr = readPositiveNumber(params, "price");
  const monthlyRentInr = readPositiveNumber(params, "rent");
  const maintenanceMonthlyInr = readPositiveNumber(params, "maintenance");
  const areaValue = readPositiveNumber(params, "area");
  const rawAreaType = readFirst(params, "areaType")?.toUpperCase();
  const areaType =
    rawAreaType === "CARPET" ||
    rawAreaType === "BUILT_UP" ||
    rawAreaType === "SUPER_BUILT_UP" ||
    rawAreaType === "PLOT"
      ? rawAreaType
      : null;

  const rawState = readFirst(params, "state");
  const stateCode = rawState
    ? rawState.length === 2
      ? rawState.toUpperCase()
      : findStateCodeByStateName(rawState)
    : null;

  const propertyTitle = readFirst(params, "title")?.slice(0, 140) ?? null;
  const propertySlug = readFirst(params, "slug")?.slice(0, 140) ?? null;
  const propertyRef = readFirst(params, "ref")?.slice(0, 40) ?? null;

  if (
    !priceInr &&
    !monthlyRentInr &&
    !areaValue &&
    !stateCode &&
    !propertyTitle &&
    !propertyRef
  ) {
    return null;
  }

  return {
    priceInr,
    monthlyRentInr,
    maintenanceMonthlyInr,
    areaValue,
    areaType,
    stateCode,
    propertyTitle,
    propertySlug,
    propertyRef,
  };
}
