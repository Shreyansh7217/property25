/**
 * Pure Super Admin Bulk Property Validation & Safe CSV Export Utilities (UI-17 Phases 19–21)
 * - Enforces per-property publication eligibility so bulk Publish NEVER bypasses validation.
 * - Protects CSV exports against spreadsheet formula injection (=, +, -, @, tab, CR).
 * - Exports strictly approved non-PII operational columns.
 */

export interface BulkEligibilityCandidate {
  id: string;
  title?: string | null;
  description?: string | null;
  price?: number | string | null;
  category?: string | null;
  propertyType?: string | null;
  status?: string | null;
  location?: {
    city?: string | null;
    locality?: string | null;
  } | null;
  mediaCount?: number;
}

export interface PropertyEligibilityCheck {
  eligible: boolean;
  reasons: string[];
}

export function validatePropertyForPublication(
  prop: BulkEligibilityCandidate
): PropertyEligibilityCheck {
  const reasons: string[] = [];

  if (!prop.title || prop.title.trim().length < 5) {
    reasons.push("Title must be at least 5 characters.");
  }
  const numericPrice = Number(prop.price ?? 0);
  if (!Number.isFinite(numericPrice) || numericPrice <= 0) {
    reasons.push("Valid positive price is required.");
  }
  if (!prop.category || !prop.propertyType) {
    reasons.push("Property category and property type are required.");
  }
  if (!prop.location?.city?.trim() || !prop.location?.locality?.trim()) {
    reasons.push("Canonical city and locality are required.");
  }
  if (!prop.description || prop.description.trim().length < 20) {
    reasons.push("Description must be at least 20 characters before publication.");
  }

  return {
    eligible: reasons.length === 0,
    reasons,
  };
}

/**
 * Escapes a CSV cell per RFC-4180 and neutralizes OWASP spreadsheet formula injection
 * by prefixing leading =, +, -, @, tab, or carriage return with a single quote.
 */
export function escapeCsvCellSafe(raw: unknown): string {
  if (raw === null || raw === undefined) return "";
  let str = String(raw).replace(/\r\n/g, " ").replace(/[\r\n]/g, " ");
  if (/^[=+\-@\t]/.test(str)) {
    str = `'${str}`;
  }
  if (/[",]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export interface ExportablePropertyCsvRow {
  referenceCode: string;
  title: string;
  status: string;
  transactionType: string;
  category: string;
  propertyType: string;
  city: string;
  locality: string;
  state: string;
  price: number;
  mediaCount: number;
  isVerified: boolean;
  isFeatured: boolean;
  updatedAt: string;
}

const APPROVED_EXPORT_HEADERS = [
  "Reference Code",
  "Property Title",
  "Publication Status",
  "Listing Purpose",
  "Category",
  "Property Type",
  "City",
  "Locality",
  "State",
  "Asking Price (INR)",
  "Media Count",
  "Verified",
  "Featured",
  "Last Updated (ISO)",
] as const;

export function buildAuthorizedPropertyCsv(
  rows: readonly ExportablePropertyCsvRow[]
): string {
  const headerLine = APPROVED_EXPORT_HEADERS.map(escapeCsvCellSafe).join(",");
  const dataLines = rows.map((row) =>
    [
      row.referenceCode,
      row.title,
      row.status,
      row.transactionType,
      row.category,
      row.propertyType,
      row.city,
      row.locality,
      row.state,
      row.price,
      row.mediaCount,
      row.isVerified ? "Yes" : "No",
      row.isFeatured ? "Yes" : "No",
      row.updatedAt,
    ]
      .map(escapeCsvCellSafe)
      .join(",")
  );
  return [headerLine, ...dataLines].join("\n");
}
