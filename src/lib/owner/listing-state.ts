import type { ListingStatusValue } from "@/validations/property";

/** Text the server stores when a draft is saved without a description. It is not the owner's own. */
const PLACEHOLDER_DESCRIPTION = "Draft listing saved prior to final submission.";

/** A listing in one of these states keeps the owner's single slot, until its period ends. */
export const SLOT_STATUSES: readonly ListingStatusValue[] = ["ACTIVE", "UNDER_OFFER", "PAUSED", "PENDING_MODERATION"];

export type OwnerStage = "new" | "draft" | "pending" | "changes" | "active" | "paused" | "expired" | "closed";

export interface OwnerListingFacts {
  status: ListingStatusValue;
  expiresAt: string | null;
  updatedAt: string;
}

/** A period that has ended counts as expired, even before the nightly job updates the status. */
export function effectiveListingStatus(listing: Pick<OwnerListingFacts, "status" | "expiresAt">, now = new Date()): ListingStatusValue {
  const ended = Boolean(listing.expiresAt) && new Date(listing.expiresAt!).getTime() <= now.getTime();
  return ended && ["ACTIVE", "UNDER_OFFER", "PAUSED"].includes(listing.status) ? "EXPIRED" : listing.status;
}

export function holdsListingSlot(listing: Pick<OwnerListingFacts, "status" | "expiresAt">, now = new Date()): boolean {
  if (!SLOT_STATUSES.includes(listing.status)) return false;
  return !listing.expiresAt || new Date(listing.expiresAt).getTime() > now.getTime();
}

const STAGE_BY_STATUS: Record<string, OwnerStage> = {
  ACTIVE: "active",
  UNDER_OFFER: "active",
  PAUSED: "paused",
  PENDING_MODERATION: "pending",
  CHANGES_REQUESTED: "changes",
  REJECTED: "changes",
  EXPIRED: "expired",
  DRAFT: "draft",
};
const STAGE_ORDER: readonly OwnerStage[] = ["active", "paused", "pending", "changes", "expired", "draft", "closed"];

/** The listing the owner most likely came to look at, and where it stands. */
export function pickCurrentListing<T extends OwnerListingFacts>(listings: T[], now = new Date()): { stage: OwnerStage; listing: T | null } {
  let best: { stage: OwnerStage; listing: T } | null = null;
  for (const listing of listings) {
    const stage = STAGE_BY_STATUS[effectiveListingStatus(listing, now)] ?? "closed";
    const rank = STAGE_ORDER.indexOf(stage);
    const bestRank = best ? STAGE_ORDER.indexOf(best.stage) : Infinity;
    if (rank < bestRank || (rank === bestRank && listing.updatedAt > best!.listing.updatedAt)) best = { stage, listing };
  }
  return best ?? { stage: "new", listing: null };
}

export interface ReadinessInput {
  title: string;
  description: string;
  price: number;
  hasPropertyType: boolean;
  city: string;
  locality: string;
  hasPrivateAddress: boolean;
  photoCount: number;
  photoRequired: boolean;
}

export interface ReadinessItem {
  id: "type" | "location" | "price" | "photos" | "description";
  label: string;
  done: boolean;
  todo: string;
}

/** The same rules the listing form checks before it accepts a submission. Not a quality score. */
export function listingReadiness(input: ReadinessInput): ReadinessItem[] {
  const description = input.description.trim();
  return [
    { id: "type", label: "Property type", done: input.hasPropertyType, todo: "Choose the property type." },
    {
      id: "location",
      label: "Location",
      done: Boolean(input.city.trim() && input.locality.trim()) && input.hasPrivateAddress,
      todo: "Add the city, locality and address. The address stays private.",
    },
    { id: "price", label: "Price", done: input.price > 0, todo: "Enter the price or monthly rent." },
    ...(input.photoRequired
      ? [{ id: "photos" as const, label: "Photos", done: input.photoCount > 0, todo: "Add at least one photo." }]
      : []),
    {
      id: "description",
      label: "Title and description",
      done: input.title.trim().length >= 10 && description.length >= 30 && description !== PLACEHOLDER_DESCRIPTION,
      todo: "Write a title of 10 or more characters and a description of 30 or more.",
    },
  ];
}

const DAY_MS = 86_400_000;

export interface ListingValidity {
  endsAt: string;
  daysLeft: number;
  ended: boolean;
  /** When a renewal bought today would run to. Days still left are added on, never lost. */
  renewedUntil: string;
}

export function listingValidity(expiresAt: string | null, listingDays: number, now = new Date()): ListingValidity | null {
  if (!expiresAt) return null;
  const end = new Date(expiresAt).getTime();
  if (Number.isNaN(end)) return null;
  const ended = end <= now.getTime();
  return {
    endsAt: new Date(end).toISOString(),
    daysLeft: ended ? 0 : Math.ceil((end - now.getTime()) / DAY_MS),
    ended,
    renewedUntil: new Date(Math.max(end, now.getTime()) + listingDays * DAY_MS).toISOString(),
  };
}

export function formatIstDate(iso: string): string {
  return new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", year: "numeric" }).format(new Date(iso));
}

export function formatIstDateTime(iso: string): string {
  return `${new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }).format(new Date(iso))} IST`;
}

export function formatPaise(paise: number): string {
  return `₹${(paise / 100).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
}

/** Taxonomy names such as BUILDER_FLOOR, written for people. Names that are already readable stay as they are. */
export function readableLabel(value: string): string {
  if (!/^[A-Z0-9_]+$/.test(value) || value === "PG") return value;
  const text = value.toLowerCase().replaceAll("_", " ");
  return text.charAt(0).toUpperCase() + text.slice(1);
}

const STATUS_EVENTS: Partial<Record<ListingStatusValue, string>> = {
  DRAFT: "Moved back to draft",
  PENDING_MODERATION: "Submitted for review",
  ACTIVE: "Listing went live",
  UNDER_OFFER: "Marked as under offer",
  CHANGES_REQUESTED: "Changes requested",
  REJECTED: "Not approved",
  PAUSED: "Listing paused",
  SOLD: "Marked as sold",
  RENTED: "Marked as rented",
  ARCHIVED: "Listing archived",
  EXPIRED: "Listing period ended",
};

const REVIEW_EVENTS: Record<string, string> = {
  RESUBMITTED: "Submitted again for review",
  RESUME: "Listing resumed",
  SUSPENDED: "Paused by our review team",
  REVISION_SUBMITTED: "Changes sent for review",
  REVISION_APPROVED: "Changes approved",
  REVISION_REJECTED: "Changes not approved",
};

/** What happened to a listing, in the owner's words. */
export function listingEventTitle(toStatus: string, action?: string): string {
  return (action && REVIEW_EVENTS[action]) || STATUS_EVENTS[toStatus as ListingStatusValue] || readableLabel(action ?? toStatus);
}
