/** Stored codes such as INDEPENDENT_HOUSE as words. Text that is not a code is left alone. */
export function formatListingWords(value: string): string {
  if (!/^[A-Z0-9_]+$/.test(value) || value.length <= 3) return value;
  const text = value.toLowerCase().replaceAll("_", " ").replace("pg ", "PG ");
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export function formatPurposeLabel(purposeCode: string): string {
  switch (purposeCode.toUpperCase()) {
    case "BUY":
    case "SALE":
    case "SELL":
      return "For sale";
    case "RENT":
      return "For rent";
    case "LEASE":
      return "For lease";
    default:
      return purposeCode.toUpperCase().startsWith("PG")
        ? "PG / co-living"
        : formatListingWords(purposeCode);
  }
}

const ABBREVIATIONS =
  /\b(ai|api|cms|crm|csv|cta|faq|gst|kyc|otp|pdf|pg|rera|seo|sms|url|whatsapp)\b/gi;

/** Any stored code (status, type, audit action) as a short sentence-case phrase. */
export function formatCodeWords(value: string | null | undefined): string {
  if (!value) return "—";
  const text = value.replace(/[_.]+/g, " ").trim();
  const lower = text === text.toUpperCase() || /[_.]/.test(value) ? text.toLowerCase() : text;
  return (lower.charAt(0).toUpperCase() + lower.slice(1)).replace(ABBREVIATIONS, (word) =>
    word.toLowerCase() === "whatsapp" ? "WhatsApp" : word.toUpperCase()
  );
}
