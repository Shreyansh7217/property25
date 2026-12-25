# 09 — Area Conversion & Precision Swap Contract

Authoritative implementation: `convertExtendedPropertyArea()` & `calculatePricePerArea()` in [`src/lib/calculators/area-and-yield-engine.ts`](../../../src/lib/calculators/area-and-yield-engine.ts), rendered by [`AreaConverterClient`](../../../src/components/calculators/area-and-yield-clients.tsx).

## Exact International & Metric Base Constants
All conversions route through a single high-precision internal square-feet base (`sqftPerUnit`) with zero intermediate rounding:

| Unit | Exact Mathematical Definition | Verified Benchmark |
|---|---|---|
| Square Feet (`SQFT`) | `1 sq.ft.` (base) | `900 sq.ft. = 100 sq.yd.` |
| Square Yards / Gaj (`SQYD`) | `1 sq.yd. = 3 ft × 3 ft = 9 sq.ft.` (exact) | `200 sq.yd. = 1,800 sq.ft.` |
| Square Metres (`SQM`) | `1 sq.ft. = 0.09290304 sq.m.` exact (`1 sq.m. = 10.763910416709722 sq.ft.`) | `1,000 sq.ft. = 92.903 sq.m.` |
| Acres (`ACRE`) | `1 Acre = 43,560 sq.ft. = 4,840 sq.yd. = 4,046.8564224 sq.m.` (exact) | `1 Acre = 43,560 sq.ft.` |
| Hectares (`HECTARE`) | `1 Hectare = 10,000 sq.m. = 107,639.104167 sq.ft.` (exact) | `1 Hectare = 10,000 sq.m.` |

## Precision-Preserving Unit Swap Contract (Phase 23 Fix)
In `AreaConverterClient.handleSwap()`:
1. Captures exact physical square-feet anchor in `swapAnchorSqftRef` before swapping units.
2. Swaps `fromUnit` ↔ `toUnit`.
3. Updates the displayed `Area Value` input to the exact converted physical measurement (`1200 sq.ft.` → `111.4836 sq.m.` on first swap, so result becomes `1,200 sq.ft.`).
4. Subsequent swap back restores exact `1200` and `111.4836 sq.m.` with **zero cumulative rounding drift** (verified across repeated swaps in Vitest & Playwright).
5. Any manual typing into `Area Value` or manual `From Unit` selection immediately clears `swapAnchorSqftRef` so user input is always authoritative.

## Strict Area-Type Price-per-Area Semantics
`calculatePricePerArea()` explicitly binds every computed `₹/sq.ft.`, `₹/sq.m.`, and `₹/sq.yd.` rate to one of four area bases (`RERA Carpet Area`, `Built-up Area`, `Super Built-up Area`, `Plot / Land Area`) and surfaces a clear comparability warning against mixing Carpet and Super Built-up rates.
