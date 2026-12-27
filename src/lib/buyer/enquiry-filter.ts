import type { BuyerEnquiryItem } from "@/components/buyer/buyer-enquiries-view";

export type EnquiryStatusFilter = "all" | "responded" | "awaiting" | "visits";

export interface EnquiryFilters {
  purpose: "all" | "buy" | "rent";
  status: EnquiryStatusFilter;
  intent: string;
  city: string;
  /** Sent in the last N days; empty means any time. */
  days: string;
  query: string;
  sort: "latest" | "oldest";
}

export const NO_ENQUIRY_FILTERS: EnquiryFilters = {
  purpose: "all",
  status: "all",
  intent: "all",
  city: "all",
  days: "",
  query: "",
  sort: "latest",
};

export const ENQUIRY_INTENT_LABELS: Record<string, string> = {
  BUY_ENQUIRY: "Buying enquiry",
  RENT_ENQUIRY: "Rental enquiry",
  CALLBACK_REQUEST: "Callback request",
  SITE_VISIT_REQUEST: "Site visit request",
  BROCHURE_REQUEST: "Brochure request",
};

export function enquiryIntentLabel(intent: string) {
  const known = ENQUIRY_INTENT_LABELS[intent];
  if (known) return known;
  const words = intent.replaceAll("_", " ").toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

export function isRentalEnquiry(item: BuyerEnquiryItem) {
  return (
    item.property?.priceFrequency === "MONTHLY" ||
    item.property?.priceFrequency === "PER_BED_MONTHLY" ||
    item.property?.transactionType === "RENT" ||
    item.property?.transactionType === "PG" ||
    item.property?.listingPurposeCode === "RENT" ||
    item.property?.listingPurposeCode === "LEASE"
  );
}

export function filterEnquiries(items: readonly BuyerEnquiryItem[], filters: EnquiryFilters, now = Date.now()) {
  const words = filters.query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const since = Number(filters.days) > 0 ? now - Number(filters.days) * 86_400_000 : null;
  const matches = items.filter((item) => {
    if (filters.purpose === "rent" && !isRentalEnquiry(item)) return false;
    if (filters.purpose === "buy" && isRentalEnquiry(item)) return false;
    if (filters.status === "responded" && !item.respondedAt) return false;
    if (filters.status === "awaiting" && item.respondedAt) return false;
    if (filters.status === "visits" && item.siteVisits.length === 0) return false;
    if (filters.intent !== "all" && item.intent !== filters.intent) return false;
    if (filters.city !== "all" && item.property?.city !== filters.city) return false;
    if (since !== null && new Date(item.createdAt).getTime() < since) return false;
    const text = [
      item.property?.title,
      item.property?.referenceCode,
      item.property?.locality,
      item.property?.city,
      item.property?.advertiserDisplayName,
      item.project?.name,
      item.project?.place,
      item.message,
    ]
      .join(" ")
      .toLowerCase();
    return words.every((word) => text.includes(word));
  });
  return matches.sort((a, b) =>
    filters.sort === "oldest" ? a.createdAt.localeCompare(b.createdAt) : b.createdAt.localeCompare(a.createdAt)
  );
}

/** What happens next, from the recorded status. A request is never described as a booking. */
export function enquiryNextStep(item: BuyerEnquiryItem, now = Date.now()): string {
  const ahead = item.siteVisits.filter((visit) => new Date(visit.scheduledAt).getTime() >= now);
  if (ahead.some((visit) => visit.status === "CONFIRMED")) return "Your site visit is confirmed. See the date below.";
  if (ahead.some((visit) => ["REQUESTED", "PENDING_CONFIRMATION"].includes(visit.status))) {
    return "Your visit request is waiting for the advertiser to confirm.";
  }
  if (ahead.some((visit) => ["RESCHEDULED", "RESCHEDULE_REQUESTED"].includes(visit.status))) {
    return "The advertiser proposed a different visit time. Agree on it with them directly.";
  }
  if (item.buyerStatusLabel === "Closed" || item.buyerStatusLabel === "Finalized") return "This enquiry is closed.";
  if (item.respondedAt) return "The advertiser has responded. Continue with them by phone, email or WhatsApp.";
  if (item.intent === "CALLBACK_REQUEST") return "Waiting for the advertiser to call. This is a request, not a booked call.";
  return "Waiting for the advertiser to respond.";
}
