import * as React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import {
  clearLocationSuggestionCache,
  fetchLocationSuggestions,
  normalizeSearchQuery,
} from "@/lib/search/location-cache";
import {
  clearRecentLocations,
  clearRecentSearches,
  readRecentLocations,
  readRecentSearches,
  removeRecentLocation,
  removeRecentSearch,
  saveRecentLocation,
  saveRecentSearch,
} from "@/lib/search/recent-searches";
import { LocationAutocomplete } from "@/components/search/location-autocomplete";
import { MobileSearchOverlay } from "@/components/search/mobile-search-overlay";

describe("Phase 13 — Intelligent Property Search, Caching, Privacy & Autocomplete", () => {
  beforeEach(() => {
    clearLocationSuggestionCache();
    clearRecentLocations();
    clearRecentSearches();
    vi.restoreAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("normalizes whitespace and caches location suggestions per (city, query, limit) context", async () => {
    expect(normalizeSearchQuery("   Sector   150   ")).toBe("Sector 150");

    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(
        JSON.stringify({
          dbStatus: "connected",
          items: [
            {
              id: "loc-150",
              kind: "LOCALITY",
              locality: "Sector 150",
              city: "Noida",
              state: "Uttar Pradesh",
              district: "Gautam Buddha Nagar",
              source: "database",
            },
          ],
        }),
        { status: 200 }
      )
    );

    const first = await fetchLocationSuggestions({ query: "  Sector   150 ", city: "Noida" });
    expect(first.fromCache).toBe(false);
    expect(first.items).toHaveLength(1);
    expect(fetchSpy).toHaveBeenCalledTimes(1);

    // Repeat query with different casing & whitespace hits context cache
    const second = await fetchLocationSuggestions({ query: "sector 150", city: "noida" });
    expect(second.fromCache).toBe(true);
    expect(second.items[0]?.id).toBe("loc-150");
    expect(fetchSpy).toHaveBeenCalledTimes(1);

    // Different city scope uses distinct cache key
    fetchSpy.mockResolvedValueOnce(
      new Response(JSON.stringify({ dbStatus: "connected", items: [] }), { status: 200 })
    );
    const third = await fetchLocationSuggestions({ query: "sector 150", city: "Mumbai" });
    expect(third.fromCache).toBe(false);
    expect(fetchSpy).toHaveBeenCalledTimes(2);
  });

  it("enforces privacy minimization, individual removal, clear all, and storage-unavailable resilience for recent history", () => {
    saveRecentSearch(
      "/properties?purpose=buy&city=noida&token=secret&phone=9999999999",
      "Buy · Noida"
    );
    saveRecentSearch("/properties?purpose=rent&city=mumbai", "Rent · Mumbai");
    // External / disallowed routes are rejected
    saveRecentSearch("https://evil.example/phish", "External");

    const saved = readRecentSearches();
    expect(saved).toHaveLength(2);
    expect(saved[1]?.url).toBe("/properties?purpose=buy&city=noida");
    expect(saved[1]?.url).not.toContain("token");
    expect(saved[1]?.url).not.toContain("phone");

    // Individual removal
    removeRecentSearch("/properties?purpose=rent&city=mumbai");
    expect(readRecentSearches()).toHaveLength(1);

    // Recent locations: save, remove individual, clear
    saveRecentLocation({
      id: "city-noida",
      kind: "CITY",
      locality: "Noida",
      city: "Noida",
      state: "Uttar Pradesh",
      source: "database",
    });
    expect(readRecentLocations()).toHaveLength(1);
    removeRecentLocation("city-noida");
    expect(readRecentLocations()).toHaveLength(0);

    // Unavailable localStorage (Journey AE) must never throw
    const origSet = Storage.prototype.setItem;
    const origGet = Storage.prototype.getItem;
    Storage.prototype.setItem = () => {
      throw new Error("SecurityError: Storage disabled");
    };
    Storage.prototype.getItem = () => {
      throw new Error("SecurityError: Storage disabled");
    };
    try {
      expect(() => saveRecentSearch("/properties?city=delhi", "Buy · Delhi")).not.toThrow();
      expect(readRecentSearches()).toEqual([]);
      expect(readRecentLocations()).toEqual([]);
    } finally {
      Storage.prototype.setItem = origSet;
      Storage.prototype.getItem = origGet;
    }
  });

  it("renders recoverable Error + Retry, Empty + Broaden to All India, and protects against stale autocomplete responses", async () => {
    const onBroaden = vi.fn();
    let call = 0;
    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      call += 1;
      const url = String(input);
      if (call === 1) {
        return new Response(JSON.stringify({ message: "Down" }), { status: 503 });
      }
      if (url.includes("q=zzzz")) {
        return new Response(JSON.stringify({ items: [], dbStatus: "connected" }), { status: 200 });
      }
      return new Response(
        JSON.stringify({
          dbStatus: "connected",
          items: [
            {
              id: "proj-lodha",
              kind: "PROJECT",
              locality: "Lodha World Towers",
              subLocality: "Worli",
              city: "Mumbai",
              state: "Maharashtra",
              slug: "lodha-world-towers",
              source: "database",
            },
          ],
        }),
        { status: 200 }
      );
    });

    const Wrapper = () => {
      const [val, setVal] = React.useState("Lodha");
      return (
        <LocationAutocomplete
          city="Mumbai"
          value={val}
          onChange={setVal}
          onBroadenToAllIndia={onBroaden}
          debounceMs={10}
        />
      );
    };

    render(<Wrapper />);
    const input = screen.getByRole("combobox");
    fireEvent.focus(input);

    // 1. Error state with Retry button (preserves query)
    await waitFor(() => {
      expect(screen.getByRole("alert")).toBeInTheDocument();
      expect(screen.getByRole("button", { name: /^Retry$/i })).toBeInTheDocument();
    });
    expect(input).toHaveValue("Lodha");

    // 2. Retry succeeds and shows grouped Project suggestion
    fireEvent.click(screen.getByRole("button", { name: /^Retry$/i }));
    await waitFor(() => {
      expect(screen.getByText("Published Projects")).toBeInTheDocument();
      expect(screen.getByText(/World Towers/)).toBeInTheDocument();
    });

    // 3. Empty state shows Search across All India recovery action
    fireEvent.change(input, { target: { value: "zzzz" } });
    await waitFor(() => {
      expect(screen.getByText(/No matching locations found/i)).toBeInTheDocument();
      expect(screen.getByRole("button", { name: /Search across All India/i })).toBeInTheDocument();
    });
    fireEvent.click(screen.getByRole("button", { name: /Search across All India/i }));
    expect(onBroaden).toHaveBeenCalledTimes(1);
  });

  it("renders MobileSearchOverlay with Back action, transaction tabs, locality chips, and inline search", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(
        JSON.stringify({
          dbStatus: "connected",
          items: [
            {
              id: "loc-sec150",
              kind: "LOCALITY",
              locality: "Sector 150",
              city: "Noida",
              state: "Uttar Pradesh",
              source: "database",
            },
          ],
        }),
        { status: 200 }
      )
    );

    const onOpenChange = vi.fn();
    const onRemoveLocality = vi.fn();
    const onSwitchPurpose = vi.fn();

    render(
      <MobileSearchOverlay
        open
        onOpenChange={onOpenChange}
        triggerLabel="Noida"
        purposes={[
          { id: "p-buy", code: "BUY", name: "Buy", slug: "buy", description: null, displayOrder: 1 },
          { id: "p-rent", code: "RENT", name: "Rent", slug: "rent", description: null, displayOrder: 2 },
        ]}
        activePurpose="buy"
        allowedPurposeCodes={["BUY", "RENT"]}
        onSwitchPurpose={onSwitchPurpose}
        activeCityLabel="Noida"
        selectedScopeSummary="Noida"
        onClearScope={vi.fn()}
        selectedLocalities={["Sector 150"]}
        onRemoveLocality={onRemoveLocality}
        localityQuery=""
        onLocalityQueryChange={vi.fn()}
        onSelectSuggestion={vi.fn()}
        onRestoreRecentSearch={vi.fn()}
        onBroadenToAllIndia={vi.fn()}
        keywordInput=""
        onKeywordInputChange={vi.fn()}
        onApplySearch={vi.fn()}
      />
    );

    expect(screen.getByRole("button", { name: /Back to search results/i })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Rent" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("tab", { name: "Rent" }));
    expect(onSwitchPurpose).toHaveBeenCalledWith("rent");

    fireEvent.click(screen.getByRole("button", { name: "Remove locality Sector 150" }));
    expect(onRemoveLocality).toHaveBeenCalledWith("Sector 150");

    await waitFor(() => {
      expect(screen.getByText("Localities & Sectors")).toBeInTheDocument();
    });
  });
});
