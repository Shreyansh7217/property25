/**
 * Shared Indian Real Estate Financial Formatters & Numeric Validation (UI-15 Phases 31–32)
 * - Preserves full numeric precision internally; rounds only at display boundaries.
 * - Ensures ₹1,50,000 and ₹1.5 Lakh represent the exact same underlying numeric value.
 * - Guards against NaN, Infinity, empty editing strings, and overflow.
 */

const INR_ZERO_DEC_FORMATTER = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

const INR_TWO_DEC_FORMATTER = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

const NUMBER_IN_FORMATTER = new Intl.NumberFormat("en-IN", {
  maximumFractionDigits: 2,
});

const NUMBER_IN_HIGH_PRECISION = new Intl.NumberFormat("en-IN", {
  maximumFractionDigits: 4,
});

export function formatInrExact(amount: number, showDecimals = false): string {
  if (!Number.isFinite(amount)) return "—";
  const rounded = showDecimals ? Math.round(amount * 100) / 100 : Math.round(amount);
  const safeVal = Object.is(rounded, -0) ? 0 : rounded;
  return showDecimals
    ? INR_TWO_DEC_FORMATTER.format(safeVal)
    : INR_ZERO_DEC_FORMATTER.format(safeVal);
}

export function formatIndianCompactInr(amount: number): string {
  if (!Number.isFinite(amount)) return "—";
  const sign = amount < 0 ? "-" : "";
  const abs = Math.abs(amount);

  if (abs >= 1_00_00_000) {
    const cr = Number((abs / 1_00_00_000).toFixed(2));
    return `${sign}₹${cr} Cr`;
  }
  if (abs >= 1_00_000) {
    const lakh = Number((abs / 1_00_000).toFixed(2));
    return `${sign}₹${lakh} Lakh`;
  }
  return formatInrExact(amount);
}

export function formatPercentValue(pct: number, decimals = 2): string {
  if (!Number.isFinite(pct)) return "—";
  const factor = Math.pow(10, decimals);
  const rounded = Math.round(pct * factor) / factor;
  const safe = Object.is(rounded, -0) ? 0 : rounded;
  return `${safe}%`;
}

export function formatIndianNumber(val: number, highPrecision = false): string {
  if (!Number.isFinite(val)) return "—";
  return highPrecision
    ? NUMBER_IN_HIGH_PRECISION.format(val)
    : NUMBER_IN_FORMATTER.format(val);
}

export function formatTenureLabel(totalMonths: number): string {
  if (!Number.isFinite(totalMonths) || totalMonths <= 0) return "0 Months";
  const months = Math.round(totalMonths);
  const yrs = Math.floor(months / 12);
  const rem = months % 12;
  if (yrs === 0) return `${rem} ${rem === 1 ? "Month" : "Months"}`;
  if (rem === 0) return `${yrs} ${yrs === 1 ? "Year" : "Years"}`;
  return `${yrs} ${yrs === 1 ? "Yr" : "Yrs"} ${rem} ${rem === 1 ? "Mo" : "Mos"}`;
}

export function formatMonthYearFromStart(startIsoMonth: string | null | undefined, offsetMonths: number): string {
  const monthNames = [
    "Jan", "Feb", "Mar", "Apr", "May", "Jun",
    "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
  ];
  if (startIsoMonth && /^\d{4}-\d{2}$/.test(startIsoMonth)) {
    const [yStr, mStr] = startIsoMonth.split("-");
    const baseYear = Number(yStr);
    const baseMonthIdx = Number(mStr) - 1;
    if (Number.isFinite(baseYear) && baseMonthIdx >= 0 && baseMonthIdx <= 11) {
      const total = baseYear * 12 + baseMonthIdx + offsetMonths;
      const year = Math.floor(total / 12);
      const monthIdx = ((total % 12) + 12) % 12;
      return `${monthNames[monthIdx]} ${year}`;
    }
  }
  return `Month ${offsetMonths + 1}`;
}

export interface ParsedNumericField {
  valid: boolean;
  value: number | null;
  error: string | null;
}

/**
 * Safely parses a user-typed numeric string without silently replacing empty strings
 * with default numbers while editing (Phase 08 & Phase 32).
 */
export function parseValidatedNumber(
  raw: string,
  options: {
    label: string;
    min?: number;
    max?: number;
    allowZero?: boolean;
    integerOnly?: boolean;
    maxDecimals?: number;
    required?: boolean;
  }
): ParsedNumericField {
  const cleaned = raw.replace(/,/g, "").replace(/₹/g, "").trim();
  if (cleaned === "") {
    if (options.required === false) {
      return { valid: true, value: 0, error: null };
    }
    return {
      valid: false,
      value: null,
      error: `Enter a value for ${options.label}.`,
    };
  }

  if (!/^-?\d+(\.\d+)?$/.test(cleaned)) {
    return {
      valid: false,
      value: null,
      error: `${options.label} must be a valid number.`,
    };
  }

  if (options.maxDecimals !== undefined) {
    const parts = cleaned.split(".");
    if (parts[1] && parts[1].length > options.maxDecimals) {
      return {
        valid: false,
        value: null,
        error: `${options.label} allows at most ${options.maxDecimals} decimal places.`,
      };
    }
  }

  const parsed = Number(cleaned);
  if (!Number.isFinite(parsed)) {
    return {
      valid: false,
      value: null,
      error: `${options.label} is outside supported numeric bounds.`,
    };
  }

  if (options.integerOnly && !Number.isInteger(parsed)) {
    return {
      valid: false,
      value: null,
      error: `${options.label} must be a whole number.`,
    };
  }

  if (parsed < 0) {
    return {
      valid: false,
      value: null,
      error: `${options.label} cannot be negative.`,
    };
  }

  if (options.allowZero === false && parsed === 0) {
    return {
      valid: false,
      value: null,
      error: `${options.label} must be greater than zero.`,
    };
  }

  if (options.min !== undefined && parsed < options.min) {
    return {
      valid: false,
      value: null,
      error: `${options.label} must be at least ${formatIndianNumber(options.min)}.`,
    };
  }

  if (options.max !== undefined && parsed > options.max) {
    return {
      valid: false,
      value: null,
      error: `${options.label} cannot exceed ${formatIndianNumber(options.max)}.`,
    };
  }

  return { valid: true, value: parsed, error: null };
}
