/**
 * Indian Real Estate Currency & Measurement Formatting Utilities
 * Formats INR values using Indian numbering conventions (Cr, Lakh, K)
 * and standardizes area measurements (sq.ft., sq.yd., acres).
 */

export interface FormattedIndianPrice {
  fullFormatted: string;
  compactFormatted: string;
  unitLabel?: "Cr" | "Lakh" | "K";
  numericValue: number;
}

const INR_FULL_FORMATTER = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

const NUMBER_IN_FORMATTER = new Intl.NumberFormat("en-IN", {
  maximumFractionDigits: 0,
});

/**
 * Formats an amount in INR into both compact Indian notation (e.g., "₹1.85 Cr", "₹78.5 Lakh")
 * and full Indian comma-separated notation (e.g., "₹1,85,00,000").
 */
export function formatIndianPrice(amountInr: number): FormattedIndianPrice {
  if (!Number.isFinite(amountInr) || amountInr < 0) {
    return {
      fullFormatted: "Price on Request",
      compactFormatted: "Price on Request",
      numericValue: 0,
    };
  }

  if (amountInr === 0) {
    return {
      fullFormatted: "Price on Request",
      compactFormatted: "Price on Request",
      numericValue: 0,
    };
  }

  const fullFormatted = INR_FULL_FORMATTER.format(amountInr);

  // 1 Crore = 1,00,00,000 (10^7)
  if (amountInr >= 10_000_000) {
    const crores = amountInr / 10_000_000;
    const formattedCrores = Number(crores.toFixed(2)).toString();
    return {
      fullFormatted,
      compactFormatted: `₹${formattedCrores} Cr`,
      unitLabel: "Cr",
      numericValue: amountInr,
    };
  }

  // 1 Lakh = 1,00,000 (10^5)
  if (amountInr >= 100_000) {
    const lakhs = amountInr / 100_000;
    const formattedLakhs = Number(lakhs.toFixed(2)).toString();
    return {
      fullFormatted,
      compactFormatted: `₹${formattedLakhs} Lakh`,
      unitLabel: "Lakh",
      numericValue: amountInr,
    };
  }

  // 1 Thousand = 1,000 (10^3) — common for monthly rentals / PG
  if (amountInr >= 1_000) {
    return {
      fullFormatted,
      compactFormatted: fullFormatted,
      unitLabel: "K",
      numericValue: amountInr,
    };
  }

  return {
    fullFormatted,
    compactFormatted: fullFormatted,
    numericValue: amountInr,
  };
}

/**
 * Formats price per sq.ft. using standard Indian currency notation.
 */
export function formatPricePerSqft(pricePerSqft: number | null | undefined): string | null {
  if (pricePerSqft === null || pricePerSqft === undefined || pricePerSqft <= 0) {
    return null;
  }
  return `${INR_FULL_FORMATTER.format(Math.round(pricePerSqft))} / sq.ft.`;
}

/**
 * Formats square footage cleanly with Indian digit grouping.
 */
export function formatAreaSqft(areaSqft: number | null | undefined): string | null {
  if (areaSqft === null || areaSqft === undefined || areaSqft <= 0) {
    return null;
  }
  return `${NUMBER_IN_FORMATTER.format(Math.round(areaSqft))} sq.ft.`;
}
