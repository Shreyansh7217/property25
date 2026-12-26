import type { z } from "zod";

const label = (key: string) => key.replace(/([A-Z])/g, " $1").replace(/_/g, " ").toLowerCase().trim();

/**
 * Validates URL-supplied values and drops only what fails, with one warning per field.
 * A hand-edited link must never take the results page down.
 */
export function parseKeepingValid<S extends z.ZodTypeAny>(
  schema: S,
  candidate: Record<string, unknown>,
  warnings: string[],
): z.output<S> {
  const next: Record<string, unknown> = { ...candidate };
  for (let attempt = 0; attempt < 4; attempt += 1) {
    const result = schema.safeParse(next);
    if (result.success) return result.data;

    const badItems = new Map<string, Set<number>>();
    for (const issue of result.error.issues) {
      const key = String(issue.path[0]);
      const value = next[key];
      const inner = issue.path[1];
      if (Array.isArray(value) && typeof inner === "number") {
        badItems.set(key, (badItems.get(key) ?? new Set()).add(inner));
      } else if (Array.isArray(value) && issue.code === "too_big") {
        next[key] = value.slice(0, Number(issue.maximum));
        warnings.push(`Only the first ${issue.maximum} values for ${label(key)} were used.`);
      } else if (value && typeof value === "object" && typeof inner === "string") {
        const rest = { ...(value as Record<string, unknown>) };
        delete rest[inner];
        next[key] = rest;
        warnings.push(`Ignored an invalid ${label(inner)} value.`);
      } else if (key in next && value !== undefined) {
        delete next[key];
        warnings.push(`Ignored an invalid ${label(key)} value.`);
      }
    }
    for (const [key, indexes] of badItems) {
      next[key] = (next[key] as unknown[]).filter((_, index) => !indexes.has(index));
      warnings.push(`Ignored an invalid ${label(key)} value.`);
    }
  }
  return schema.parse({}) as z.output<S>;
}
