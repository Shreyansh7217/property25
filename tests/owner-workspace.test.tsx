import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { OwnerDraftsView } from "@/components/owner/owner-drafts-view";
import { OwnerListingPlanBanner } from "@/components/owner/owner-listing-plan-banner";
import {
  effectiveListingStatus,
  holdsListingSlot,
  listingEventTitle,
  listingReadiness,
  listingValidity,
  pickCurrentListing,
  readableLabel,
} from "@/lib/owner/listing-state";
import { pickRevisionFields } from "@/modules/properties/admin-detail-service";
import { hasListingLocationChanged, hasListingMediaChanged } from "@/modules/properties/posting-service";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn(), push: vi.fn() }) }));

const now = new Date("2026-03-10T06:00:00Z");
const past = "2026-03-09T06:00:00Z";
const ahead = "2026-03-20T06:00:00Z";
const DAY = 86_400_000;

describe("where an owner's listing stands", () => {
  it("tells the listing's history in plain words, never as raw codes", () => {
    expect(listingEventTitle("PAUSED", "PAUSE")).toBe("Listing paused");
    expect(listingEventTitle("PAUSED", "SUSPENDED")).toBe("Paused by our review team");
    expect(listingEventTitle("PAUSED", "REVISION_SUBMITTED")).toBe("Changes sent for review");
    expect(listingEventTitle("ACTIVE", "RESUME")).toBe("Listing resumed");
    expect(listingEventTitle("ACTIVE", "APPROVED")).toBe("Listing went live");
    expect(listingEventTitle("SOMETHING_NEW", "STATUS_CHANGED")).toBe("Status changed");
  });

  it("treats a finished period as expired before the nightly job runs, and frees the slot", () => {
    for (const status of ["ACTIVE", "PAUSED", "UNDER_OFFER"] as const) {
      expect(effectiveListingStatus({ status, expiresAt: past }, now)).toBe("EXPIRED");
      expect(holdsListingSlot({ status, expiresAt: past }, now)).toBe(false);
      expect(holdsListingSlot({ status, expiresAt: ahead }, now)).toBe(true);
    }
    expect(effectiveListingStatus({ status: "SOLD", expiresAt: past }, now)).toBe("SOLD");
  });

  it("counts a listing under review as using the slot, and never a draft or a closed one", () => {
    expect(holdsListingSlot({ status: "PENDING_MODERATION", expiresAt: null }, now)).toBe(true);
    for (const status of ["DRAFT", "SOLD", "RENTED", "ARCHIVED", "REJECTED", "CHANGES_REQUESTED", "EXPIRED"] as const) {
      expect(holdsListingSlot({ status, expiresAt: null }, now)).toBe(false);
    }
  });

  it("leads with the live listing, then the newest of the same kind", () => {
    const row = (id: string, status: "DRAFT" | "ACTIVE" | "ARCHIVED", updatedAt: string) => ({ id, status, updatedAt, expiresAt: null });
    expect(pickCurrentListing([], now)).toEqual({ stage: "new", listing: null });
    expect(pickCurrentListing([row("d", "DRAFT", ahead), row("a", "ACTIVE", past)], now).listing?.id).toBe("a");
    expect(pickCurrentListing([row("d1", "DRAFT", past), row("d2", "DRAFT", ahead)], now).listing?.id).toBe("d2");
    expect(pickCurrentListing([row("x", "ARCHIVED", past)], now).stage).toBe("closed");
  });

  it("adds a renewal to the days left, and starts today once the period is over", () => {
    expect(listingValidity(ahead, 30, now)).toMatchObject({ daysLeft: 10, ended: false, renewedUntil: new Date(Date.parse(ahead) + 30 * DAY).toISOString() });
    expect(listingValidity(past, 30, now)).toMatchObject({ daysLeft: 0, ended: true, renewedUntil: new Date(now.getTime() + 30 * DAY).toISOString() });
    expect(listingValidity(null, 30, now)).toBeNull();
    expect(listingValidity("not a date", 30, now)).toBeNull();
  });

  it("does not count the stored placeholder description as the owner's own", () => {
    const base = {
      title: "Two bedroom home", price: 1, hasPropertyType: true, city: "Pune", locality: "Baner",
      hasPrivateAddress: true, photoCount: 0, photoRequired: true, description: "Draft listing saved prior to final submission.",
    };
    expect(listingReadiness(base).filter((item) => !item.done).map((item) => item.id)).toEqual(["photos", "description"]);
    expect(listingReadiness({ ...base, photoRequired: false }).some((item) => item.id === "photos")).toBe(false);
  });

  it("writes taxonomy codes for people", () => {
    expect(readableLabel("BUILDER_FLOOR")).toBe("Builder floor");
    expect(readableLabel("PG")).toBe("PG");
    expect(readableLabel("Residential")).toBe("Residential");
  });
});

describe("edits that need another review", () => {
  it("notices a swapped photo, but not a new order", () => {
    const published = [{ url: "a" }, { url: "b" }];
    expect(hasListingMediaChanged(published, [{ url: "b" }, { url: "a" }])).toBe(false);
    expect(hasListingMediaChanged(published, [{ url: "a" }, { url: "c" }])).toBe(true);
    expect(hasListingMediaChanged(published, [{ url: "a" }])).toBe(true);
  });

  it("notices a moved property, and compares names when the record predates the directory", () => {
    const next = { cityId: "c1", cityName: "Pune", localityId: "l1", localityName: "Baner", subLocalityId: null };
    const linked = { city: "Pune", locality: "Baner", cityRefId: "c1", localityRefId: "l1", subLocalityRefId: null };
    expect(hasListingLocationChanged(linked, next)).toBe(false);
    expect(hasListingLocationChanged({ ...linked, localityRefId: "l2" }, next)).toBe(true);
    expect(hasListingLocationChanged({ ...linked, cityRefId: null, localityRefId: null }, next)).toBe(false);
    expect(hasListingLocationChanged({ ...linked, cityRefId: null, localityRefId: null, locality: "Aundh" }, next)).toBe(true);
  });

  it("applies only known fields of an approved revision", () => {
    const picked = pickRevisionFields({
      furnishingStatus: "FURNISHED", propertyAgeYears: null, availableFrom: "2026-04-01", coveredParkingCount: 2,
      status: "ACTIVE", ownerId: "someone-else", isVerified: true, expiresAt: "2030-01-01",
    }) as Record<string, unknown>;
    expect(picked).toMatchObject({ furnishingStatus: "FURNISHED", propertyAgeYears: null, coveredParkingCount: 2 });
    expect(picked.availableFrom).toBeInstanceOf(Date);
    for (const key of ["status", "ownerId", "isVerified", "expiresAt"]) expect(picked).not.toHaveProperty(key);
  });
});

describe("owner views", () => {
  it("offers a renewal for a paid period, with the date it would run to", () => {
    const expiresAt = new Date(Date.now() + 5 * DAY).toISOString();
    render(<OwnerListingPlanBanner status="ALLOCATED" currentProperty={{ id: "p1", title: "Baner flat", status: "ACTIVE", expiresAt }} />);
    expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "5");
    expect(screen.getByText(/keeps the days you have left/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Renew for ₹149/ })).toHaveAttribute("href", "/dashboard/owner/listing-checkout?renew=p1");
  });

  it("does not offer a renewal for a draft", () => {
    render(<OwnerListingPlanBanner status="UNPAID" currentProperty={{ id: "p1", title: "Baner flat", status: "DRAFT", expiresAt: null }} />);
    expect(screen.queryByRole("link", { name: /Renew/ })).not.toBeInTheDocument();
  });

  it("explains an empty drafts page instead of leaving it blank", () => {
    render(<OwnerDraftsView drafts={[]} slot={null} />);
    expect(screen.getByRole("link", { name: "Start a listing" })).toHaveAttribute("href", "/post-property");
  });
});
