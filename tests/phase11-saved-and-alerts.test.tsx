import { act, fireEvent, render, renderHook, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { PropertySummary } from "@/types";

const db = vi.hoisted(() => ({
  savedSearch: { count: vi.fn(), findMany: vi.fn(), update: vi.fn() },
  savedSearchAlertMatch: { findMany: vi.fn(), upsert: vi.fn() },
  $transaction: vi.fn(),
}));
const search = vi.hoisted(() => vi.fn());
const dispatch = vi.hoisted(() => vi.fn());
vi.mock("@/lib/db/client", () => ({ prisma: db, isDatabaseConfigured: () => true }));
vi.mock("@/modules/search/service", () => ({ executeAdvancedPropertySearch: search }));
vi.mock("@/modules/notifications/service", () => ({ dispatchNotificationEvent: dispatch }));

import { useSavedList, SavedListToolbar } from "@/components/property/saved-list-controls";
import { resolveSavedInterest } from "@/lib/properties/saved-interest";
import { resolveAccountDestination } from "@/modules/auth/destination";
import { evaluateSavedSearchAlerts } from "@/modules/notifications/scheduler";
import { saveUserSearch } from "@/modules/search/saved-search-service";

const home = (id: string, more: Partial<PropertySummary> = {}) =>
  ({
    id,
    title: `Home ${id}`,
    referenceCode: id.toUpperCase(),
    price: 5_000_000,
    transactionType: "BUY",
    listingPurposeCode: "BUY",
    category: "RESIDENTIAL",
    propertyType: "APARTMENT",
    propertyTypeName: "Apartment / Flat",
    bedrooms: 2,
    publishedAt: "2026-12-01T00:00:00.000Z",
    location: { city: "Noida", locality: "Sector 62" },
    ...more,
  }) as unknown as PropertySummary;

beforeEach(() => vi.clearAllMocks());

describe("saved list controls", () => {
  const items = [
    home("a", { price: 0 }),
    home("b", { price: 9_000_000, location: { city: "Pune", locality: "Baner" } as PropertySummary["location"] }),
    home("c", { price: 20_000, transactionType: "RENT", listingPurposeCode: "RENT" }),
  ];

  it("searches by place and keeps unpriced homes last when sorting by price", () => {
    const { result } = renderHook(() => useSavedList(items));
    act(() => result.current.setSortBy("price_asc"));
    expect(result.current.visible.map((item) => item.id)).toEqual(["c", "b", "a"]);
    act(() => result.current.setQuery("baner 2 bhk"));
    expect(result.current.visible.map((item) => item.id)).toEqual(["b"]);
    expect(result.current.hasActiveFilters).toBe(true);
    act(() => result.current.resetFilters());
    expect(result.current.visible).toHaveLength(3);
  });

  it("has a labelled search field", () => {
    function Page() {
      const list = useSavedList(items);
      return (
        <>
          <SavedListToolbar list={list} />
          <p>{list.visible.length} shown</p>
        </>
      );
    }
    render(<Page />);
    fireEvent.change(screen.getByRole("searchbox", { name: "Search saved properties" }), { target: { value: "pune" } });
    expect(screen.getByText("1 shown")).toBeTruthy();
  });
});

describe("suggestions from the saved list", () => {
  it("uses the most common purpose, type and city and says so", () => {
    const interest = resolveSavedInterest([home("a"), home("b"), home("c", { propertyType: "VILLA" })]);
    expect(interest?.query).toBe("purpose=buy&city=noida&type=apartment");
    expect(interest?.reason).toContain("because you saved 2 listings like this");
  });

  it("has nothing to say about an empty list", () => {
    expect(resolveSavedInterest([])).toBeNull();
  });
});

describe("buyer pages", () => {
  const buyer = { roles: ["BUYER"], activeRole: "BUYER", phoneProvided: true };
  it("lets a buyer reach the saved list and enquiries", () => {
    expect(resolveAccountDestination(buyer, "/saved")).toBe("/saved");
    expect(resolveAccountDestination(buyer, "/my-enquiries")).toBe("/my-enquiries");
    expect(resolveAccountDestination(buyer, "/dashboard/owner")).toBe("/properties");
  });
});

describe("saved searches", () => {
  const actor = { userId: "u1", isAuthenticated: true, roles: ["BUYER"] } as never;

  it("refuses the same search twice, even with another order or layout", async () => {
    db.savedSearch.count.mockResolvedValue(1);
    db.savedSearch.findMany.mockResolvedValue([
      {
        id: "s1",
        name: "Noida flats",
        filters: { purpose: "buy", city: "noida", localities: ["b", "a"], sort: "price_asc" },
        serializedQuery: "",
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ]);
    await expect(
      saveUserSearch(actor, {
        name: "Again",
        filters: { purpose: "buy", city: "noida", localities: ["a", "b"], view: "map" },
      })
    ).rejects.toThrow('You already saved this search as "Noida flats".');
    expect(db.$transaction).not.toHaveBeenCalled();
  });

  const row = {
    id: "s1",
    userId: "u1",
    name: "Noida flats",
    serializedQuery: "/properties?purpose=buy&city=noida&bhk=2&maxPrice=6000000",
    alertFrequency: "DAILY",
    lastNotifiedAt: null as Date | null,
    createdAt: new Date("2026-12-10T00:00:00.000Z"),
  };

  it("alerts only about new listings that match every saved filter, once", async () => {
    db.savedSearch.count.mockResolvedValue(1);
    db.savedSearch.findMany.mockResolvedValue([row]);
    search.mockResolvedValue({
      items: [
        home("new", { publishedAt: "2026-12-12T00:00:00.000Z" }),
        home("told", { publishedAt: "2026-12-11T00:00:00.000Z" }),
        home("old", { publishedAt: "2026-12-01T00:00:00.000Z" }),
      ],
    });
    db.savedSearchAlertMatch.findMany.mockResolvedValue([{ propertyId: "told" }]);
    db.savedSearchAlertMatch.upsert.mockResolvedValue({});

    const outcome = await evaluateSavedSearchAlerts();
    expect(outcome).toEqual({ evaluatedSearches: 1, alertsSent: 1, newMatchesRecorded: 1 });
    expect(search.mock.calls[0]![0]).toMatchObject({ purpose: "buy", city: "noida", bhk: [2], maxPrice: 6_000_000, sort: "newest" });
    expect(db.savedSearchAlertMatch.upsert.mock.calls[0]![0].create.propertyId).toBe("new");
    expect(dispatch.mock.calls[0]![0].variables.matchCount).toBe(1);
  });

  it("keeps weekly alerts weekly", async () => {
    db.savedSearch.count.mockResolvedValue(1);
    db.savedSearch.findMany.mockResolvedValue([
      { ...row, alertFrequency: "WEEKLY", lastNotifiedAt: new Date(Date.now() - 2 * 86_400_000) },
    ]);
    expect((await evaluateSavedSearchAlerts()).alertsSent).toBe(0);
    expect(search).not.toHaveBeenCalled();
  });
});
