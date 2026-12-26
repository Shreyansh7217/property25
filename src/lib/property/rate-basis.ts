/**
 * Resolves which measured area an advertised price-per-sq.ft. was calculated from.
 *
 * `pricePerSqft` is stored without its denominator, so the basis can only be established by
 * checking the rate against each disclosed area. Listings in India commonly quote the super
 * built-up rate next to a carpet area; labelling that rate "Carpet" understates the true cost.
 */

export type RateBasis = "CARPET" | "BUILT_UP" | "SUPER_BUILT_UP" | "PLOT";

export const RATE_BASIS_LABELS: Record<RateBasis, string> = {
  CARPET: "Carpet basis",
  BUILT_UP: "Built-up basis",
  SUPER_BUILT_UP: "Super Built-up basis",
  PLOT: "Plot basis",
};

/** Allows for rounding of stored rates and areas without conflating distinct areas. */
const RATE_MATCH_TOLERANCE = 0.01;

export interface RateBasisInput {
  price: number;
  pricePerSqft?: number | null;
  carpetAreaSqft?: number | null;
  builtUpAreaSqft?: number | null;
  superBuiltUpAreaSqft?: number | null;
  plotAreaSqft?: number | null;
}

/** Returns the stored rate only when it was derived from `sqft`; otherwise recomputes it. */
export function resolveRateForArea(
  price: number,
  sqft: number,
  storedRate?: number | null
): number {
  const computed = price / sqft;
  const storedMatches =
    storedRate != null &&
    storedRate > 0 &&
    Math.abs(storedRate - computed) / computed <= RATE_MATCH_TOLERANCE;
  return Math.round(storedMatches ? storedRate : computed);
}

/** Returns the area the stored rate is based on, or null when no disclosed area explains it. */
export function resolveRateBasis(input: RateBasisInput): RateBasis | null {
  const { price, pricePerSqft } = input;
  if (!(price > 0) || !pricePerSqft || pricePerSqft <= 0) return null;

  const areas: ReadonlyArray<readonly [RateBasis, number | null | undefined]> = [
    ["CARPET", input.carpetAreaSqft],
    ["BUILT_UP", input.builtUpAreaSqft],
    ["SUPER_BUILT_UP", input.superBuiltUpAreaSqft],
    ["PLOT", input.plotAreaSqft],
  ];

  let best: { basis: RateBasis; deviation: number } | null = null;
  for (const [basis, sqft] of areas) {
    if (!sqft || sqft <= 0) continue;
    const computed = price / sqft;
    const deviation = Math.abs(pricePerSqft - computed) / computed;
    if (deviation <= RATE_MATCH_TOLERANCE && (!best || deviation < best.deviation)) {
      best = { basis, deviation };
    }
  }
  return best?.basis ?? null;
}

/** Display label for the stored rate's basis, or null when it cannot be established. */
export function resolveRateBasisLabel(input: RateBasisInput): string | null {
  const basis = resolveRateBasis(input);
  return basis ? RATE_BASIS_LABELS[basis] : null;
}
