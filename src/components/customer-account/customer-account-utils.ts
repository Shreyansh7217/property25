import { formatIndianPrice } from "@/lib/utils/format";

export const NOTIFICATION_SYNC_EVENT = "property25:notifications-sync";

export function dispatchNotificationCountSync(unreadCount: number) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(
    new CustomEvent<{ unreadCount: number }>(NOTIFICATION_SYNC_EVENT, {
      detail: { unreadCount: Math.max(0, unreadCount) },
    })
  );
}

export function isSafeNotificationDestination(
  url: string | null | undefined
): url is string {
  if (!url) return false;
  const trimmed = url.trim();
  if (!trimmed.startsWith("/")) return false;
  if (trimmed.startsWith("//")) return false;
  if (/^\/[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed)) return false;
  return true;
}

export function formatRelativeNotificationTime(isoString: string): string {
  const parsed = new Date(isoString);
  if (Number.isNaN(parsed.getTime())) return "";
  const diffSec = Math.max(0, Math.floor((Date.now() - parsed.getTime()) / 1000));
  if (diffSec < 60) return "Just now";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 7) return `${diffDay}d ago`;
  return new Intl.DateTimeFormat("en-IN", { dateStyle: "medium" }).format(parsed);
}

export function formatCustomerIstDateTime(iso: string): string {
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return "Date unavailable";
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(parsed);
}

export type NotificationDateGroupKey =
  | "Today"
  | "Yesterday"
  | "This week"
  | "Earlier";

export interface NotificationDateGroup<T> {
  label: NotificationDateGroupKey;
  items: T[];
}

export function groupNotificationsByDate<T extends { createdAt: string }>(
  items: readonly T[],
  nowInput: Date = new Date()
): NotificationDateGroup<T>[] {
  const startOfToday = new Date(
    nowInput.getFullYear(),
    nowInput.getMonth(),
    nowInput.getDate()
  ).getTime();
  const startOfYesterday = startOfToday - 24 * 60 * 60 * 1000;
  const startOfWeek = startOfToday - 6 * 24 * 60 * 60 * 1000;

  const buckets: Record<NotificationDateGroupKey, T[]> = {
    Today: [],
    Yesterday: [],
    "This week": [],
    Earlier: [],
  };

  for (const item of items) {
    const ts = new Date(item.createdAt).getTime();
    if (Number.isNaN(ts)) {
      buckets.Earlier.push(item);
    } else if (ts >= startOfToday) {
      buckets.Today.push(item);
    } else if (ts >= startOfYesterday) {
      buckets.Yesterday.push(item);
    } else if (ts >= startOfWeek) {
      buckets["This week"].push(item);
    } else {
      buckets.Earlier.push(item);
    }
  }

  return (
    ["Today", "Yesterday", "This week", "Earlier"] as NotificationDateGroupKey[]
  )
    .filter((label) => buckets[label].length > 0)
    .map((label) => ({ label, items: buckets[label] }));
}

export interface SavedSearchCriterionChip {
  label: string;
  tone?: "primary" | "secondary";
}

function titleCaseSlug(value: string): string {
  return value
    .replaceAll("-", " ")
    .replaceAll("_", " ")
    .trim()
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

export function parseSavedSearchCriteria(
  serializedQuery: string | null | undefined,
  purposeCode?: string | null
): SavedSearchCriterionChip[] {
  const chips: SavedSearchCriterionChip[] = [];

  const queryIndex = (serializedQuery ?? "").indexOf("?");
  const params = new URLSearchParams(
    queryIndex >= 0 ? (serializedQuery ?? "").slice(queryIndex + 1) : ""
  );

  const rawPurpose =
    params.get("purpose") ||
    params.get("intent") ||
    purposeCode ||
    "";
  if (rawPurpose) {
    const upper = rawPurpose.toUpperCase();
    const purposeLabel =
      upper === "RENT" || upper === "LEASE"
        ? "Rent"
        : upper === "PG"
          ? "PG / Co-living"
          : upper === "COMMERCIAL"
            ? "Commercial"
            : upper === "PROJECTS"
              ? "New Projects"
              : "Buy";
    chips.push({ label: purposeLabel, tone: "primary" });
  }

  const city = params.get("city");
  const localities = (params.get("localities") ?? params.get("locality") ?? "").split(",").filter(Boolean);
  const locality = localities.length > 1 ? `${localities[0]} +${localities.length - 1} more` : localities[0];
  if (locality && city) {
    chips.push({
      label: `${titleCaseSlug(locality)}, ${titleCaseSlug(city)}`,
      tone: "secondary",
    });
  } else if (city) {
    chips.push({ label: titleCaseSlug(city), tone: "secondary" });
  } else if (locality) {
    chips.push({ label: titleCaseSlug(locality), tone: "secondary" });
  }

  const category = params.get("category");
  const propertyType = params.get("type") || params.get("propertyType");
  if (propertyType) {
    chips.push({ label: titleCaseSlug(propertyType), tone: "secondary" });
  } else if (category) {
    chips.push({ label: titleCaseSlug(category), tone: "secondary" });
  }

  const bhk = params.getAll("bhk").flatMap((v) => v.split(",")).filter(Boolean);
  if (bhk.length > 0) {
    chips.push({ label: `${bhk.join(" / ")} BHK`, tone: "secondary" });
  }

  const minPrice = Number(params.get("minPrice") || params.get("budgetMin") || 0);
  const maxPrice = Number(params.get("maxPrice") || params.get("budgetMax") || 0);
  if (minPrice > 0 && maxPrice > 0) {
    chips.push({
      label: `${formatIndianPrice(minPrice).compactFormatted} – ${formatIndianPrice(maxPrice).compactFormatted}`,
      tone: "secondary",
    });
  } else if (maxPrice > 0) {
    chips.push({
      label: `Up to ${formatIndianPrice(maxPrice).compactFormatted}`,
      tone: "secondary",
    });
  } else if (minPrice > 0) {
    chips.push({
      label: `From ${formatIndianPrice(minPrice).compactFormatted}`,
      tone: "secondary",
    });
  }

  const furnishing = params.get("furnishing");
  if (furnishing) {
    chips.push({ label: titleCaseSlug(furnishing), tone: "secondary" });
  }

  const q = params.get("q");
  if (q && q.trim() && !city && !locality) {
    chips.push({ label: `"${q.trim().slice(0, 32)}"`, tone: "secondary" });
  }

  return chips.slice(0, 5);
}

export function formatAlertFrequencyLabel(freq: string | null | undefined): string {
  switch ((freq ?? "OFF").toUpperCase()) {
    case "INSTANT":
    case "DAILY":
      return "Daily digest";
    case "WEEKLY":
      return "Weekly digest";
    default:
      return "Alerts off";
  }
}
