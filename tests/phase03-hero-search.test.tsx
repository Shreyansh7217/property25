import * as React from "react";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { EarlyAccessPrompt, isAdvertiserPath } from "@/components/auth/early-access-prompt";
import { HeroSearch } from "@/components/search/hero-search";
import { LocationAutocomplete } from "@/components/search/location-autocomplete";
import type { EarlyAccessCampaignConfig } from "@/lib/config/early-access";
import { storeSelectedCity } from "@/lib/navigation/selected-city";
import {
  applyHeroSuggestion,
  buildHeroSearchUrl,
  createHeroState,
  heroAppliedFilters,
  heroFields,
  heroTypeOptions,
  resolveTypedPlace,
  switchHeroCategory,
  type HeroSearchState,
} from "@/lib/search/hero-search-model";
import { clearLocationSuggestionCache } from "@/lib/search/location-cache";
import { validateFiltersAgainstSchema } from "@/modules/search/query-compiler";
import { buildOfflineSearchFilters } from "@/modules/search/filter-resolver";
import type { LocationSuggestionItem } from "@/types";
import { parseAdvancedSearchUrl } from "@/validations/search-config";
import type { SearchIntentValue } from "@/validations/search";

const nav = vi.hoisted(() => ({ pathname: "/", push: vi.fn() }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: nav.push }),
  usePathname: () => nav.pathname,
  useSearchParams: () => new URLSearchParams(),
}));

const url = (input: Partial<HeroSearchState>) => buildHeroSearchUrl(createHeroState(input));
const place = (input: Partial<LocationSuggestionItem>): LocationSuggestionItem => ({
  id: "x",
  city: "Mumbai",
  state: "Maharashtra",
  locality: "Worli",
  source: "database",
  ...input,
});

beforeEach(() => {
  nav.pathname = "/";
  nav.push.mockReset();
  window.localStorage.clear();
  window.sessionStorage.clear();
  clearLocationSuggestionCache();
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => new Response(JSON.stringify({ items: [], dbStatus: "connected" }), { status: 200 })),
  );
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("hero search URLs", () => {
  it("sends each category's own filters", () => {
    expect(url({ intent: "buy", bhk: [3], possession: "READY_TO_MOVE", furnishing: ["SEMI_FURNISHED"], maxBudget: 10_000_000 })).toBe(
      "/properties?purpose=buy&category=residential&maxPrice=10000000&bhk=3&furnishing=semi_furnished&possession=ready_to_move",
    );
    expect(url({ intent: "rent", city: "Pune", types: ["apartment"], postedBy: ["OWNER"] })).toBe(
      "/properties?purpose=rent&category=residential&type=apartment&city=Pune&postedBy=owner",
    );
    expect(url({ intent: "commercial", commercialPurpose: "buy", types: ["office"], minArea: 1000 })).toBe(
      "/properties?purpose=buy&category=commercial&type=office-space&minArea=1000",
    );
    expect(url({ intent: "pg", pgSharing: "TWIN_SHARING", pgGender: "GIRLS" })).toBe(
      "/properties?purpose=rent&category=pg-coliving&pgGender=girls&pgSharing=twin_sharing",
    );
    expect(url({ intent: "plots", minArea: 1000, maxArea: 2500 })).toBe(
      "/properties?purpose=buy&category=land-plots&areaMetric=plot&minArea=1000&maxArea=2500",
    );
    expect(url({ intent: "projects", bhk: [5], possession: "NEW_LAUNCH" })).toBe(
      "/search?intent=projects&bhk=5%2C6%2C7%2C8%2C9%2C10&status=NEW_LAUNCH",
    );
  });

  it("never sends a filter the results page rejects, even from a state holding all of them", () => {
    const everything = createHeroState({
      bhk: [2],
      possession: "READY_TO_MOVE",
      furnishing: ["UNFURNISHED"],
      postedBy: ["BROKER"],
      pgSharing: "PRIVATE_ROOM",
      pgGender: "BOYS",
      minArea: 500,
      verifiedOnly: true,
    });
    const intents: SearchIntentValue[] = ["buy", "rent", "commercial", "pg", "plots"];
    for (const intent of intents) {
      for (const commercialPurpose of ["buy", "rent", "lease"] as const) {
        const target = new URL(buildHeroSearchUrl({ ...everything, intent, commercialPurpose }), "https://x.test");
        const { filters, warnings } = parseAdvancedSearchUrl(Object.fromEntries(target.searchParams));
        const schema = buildOfflineSearchFilters(filters.category, filters.type, filters.purpose?.toUpperCase() as "BUY" | "RENT" | "LEASE" | undefined);
        expect(warnings).toEqual([]);
        expect(validateFiltersAgainstSchema(filters, schema)).toEqual([]);
        // Possession is silently ignored rather than rejected, so check it is only sent where it applies.
        if (filters.possession.length > 0) expect(schema.supportsPossession).toBe(true);
      }
    }
  });

  it("keeps selections that still apply and drops the rest when the category changes", () => {
    const buy = createHeroState({ bhk: [3], minBudget: 5_000_000, types: ["apartment", "farmhouse"], possession: "NEW_LAUNCH" });
    const projects = switchHeroCategory(buy, { intent: "projects" });
    expect(projects).toMatchObject({ bhk: [3], minBudget: 5_000_000, types: ["apartment"], possession: "NEW_LAUNCH" });
    const rent = switchHeroCategory(buy, { intent: "rent" });
    expect(rent).toMatchObject({ bhk: [3], minBudget: undefined, possession: undefined });
    expect(switchHeroCategory(buy, { intent: "plots" })).toMatchObject({ bhk: [], types: [] });
  });

  it("matches commercial types to the chosen purpose", () => {
    const ids = (commercialPurpose: "buy" | "lease") =>
      heroTypeOptions({ intent: "commercial", commercialPurpose }).map((item) => item.id);
    expect(ids("lease")).toContain("coworking");
    expect(ids("buy")).not.toContain("coworking");
    expect(heroFields({ intent: "commercial", commercialPurpose: "lease", types: [] }).possession).toBe(false);
  });

  it("treats a typed city name as the city, not as a locality", () => {
    const typed = createHeroState({ locality: "bombay" });
    const alias = place({ kind: "CITY", slug: "mumbai", locality: "Mumbai", matchedAlias: "Bombay" });
    expect(buildHeroSearchUrl(resolveTypedPlace(typed, [alias]))).toContain("city=mumbai");
    expect(resolveTypedPlace(createHeroState({ locality: "Pune" }), [], ["Pune"])).toMatchObject({ city: "Pune", locality: "" });
    expect(resolveTypedPlace(createHeroState({ locality: "Worli" }), [alias], ["Pune"]).locality).toBe("Worli");
  });

  it("maps suggestions to the right location fields", () => {
    const start = createHeroState({ city: "Pune", locality: "Baner" });
    expect(applyHeroSuggestion(start, place({ kind: "STATE" }))).toMatchObject({ city: "ALL_INDIA", state: "Maharashtra", locality: "" });
    expect(applyHeroSuggestion(start, place({ kind: "LOCALITY" }))).toMatchObject({ city: "Mumbai", locality: "Worli" });
    expect(applyHeroSuggestion(start, place({ kind: "PROJECT", locality: "Lake View" }))).toMatchObject({ city: "Mumbai", locality: "Lake View" });
  });

  it("lists every applied filter with its own removal", () => {
    const state = createHeroState({ bhk: [2, 3], maxBudget: 7_500_000, furnishing: ["UNFURNISHED"], withPhotos: true });
    const items = heroAppliedFilters(state);
    expect(items.map((item) => item.label)).toEqual(["Up to ₹75 Lakh", "2 BHK", "3 BHK", "Unfurnished", "With photos"]);
    expect(items[1]!.remove(state).bhk).toEqual([3]);
    expect(items.reduce((current, item) => item.remove(current), state)).toMatchObject({ bhk: [], furnishing: [], withPhotos: false });
  });
});

describe("HeroSearch", () => {
  const renderSearch = (props: Partial<React.ComponentProps<typeof HeroSearch>> = {}) => {
    const onSearchNavigate = vi.fn();
    render(<HeroSearch initialDbStatus="connected" availableCities={["Pune", "Mumbai"]} onSearchNavigate={onSearchNavigate} {...props} />);
    return onSearchNavigate;
  };
  const submit = () => fireEvent.click(screen.getByRole("button", { name: "Search" }));

  it("counts, shows and removes filters set in the panel", () => {
    const go = renderSearch();
    fireEvent.click(screen.getByRole("button", { name: "More filters" }));
    fireEvent.click(screen.getByRole("button", { name: "Furnished" }));
    fireEvent.click(screen.getByRole("button", { name: "Owner" }));
    fireEvent.click(screen.getByRole("button", { name: "Apply filters" }));
    expect(screen.getByRole("button", { name: "More filters (2)" })).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(screen.getByRole("button", { name: "Remove Posted by owner" }));
    submit();
    expect(go).toHaveBeenCalledWith("/properties?purpose=buy&category=residential&furnishing=fully_furnished");
  });

  it("resets filters but keeps the category and city", () => {
    const go = renderSearch({ defaultIntent: "rent", defaultCity: "Pune", defaultBedrooms: [2], defaultLocality: "Baner" });
    fireEvent.click(screen.getByRole("button", { name: "Reset" }));
    submit();
    expect(go).toHaveBeenCalledWith("/properties?purpose=rent&category=residential&city=Pune");
  });

  it("offers buy, rent and lease for commercial", () => {
    const go = renderSearch();
    fireEvent.click(screen.getByRole("tab", { name: "Commercial" }));
    const purpose = within(screen.getByRole("group", { name: "Commercial purpose" }));
    expect(purpose.getByRole("button", { name: "Lease" })).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(purpose.getByRole("button", { name: "Rent" }));
    submit();
    expect(go).toHaveBeenCalledWith("/properties?purpose=rent&category=commercial");
  });

  it("filters from the phone drawer", () => {
    const go = renderSearch();
    fireEvent.click(screen.getByRole("button", { name: "Filters" }));
    const drawer = within(screen.getByRole("dialog", { name: "Filters for Buy" }));
    fireEvent.click(drawer.getByRole("button", { name: "Villa" }));
    fireEvent.click(drawer.getByRole("button", { name: "4 BHK" }));
    expect(drawer.getByText("2 applied.")).toBeInTheDocument();
    fireEvent.click(drawer.getByRole("button", { name: "Apply filters" }));
    submit();
    expect(go).toHaveBeenCalledWith("/properties?purpose=buy&category=residential&type=villa&bhk=4");
  });

  it("follows the header city on the homepage and restores the last search on return", async () => {
    window.localStorage.setItem("property25_selected_city", "Pune");
    const go = vi.fn();
    const first = render(<HeroSearch initialDbStatus="connected" availableCities={["Pune", "Mumbai"]} remember onSearchNavigate={go} />);
    await waitFor(() => expect(screen.getByRole("combobox", { name: "Select City" })).toHaveTextContent("Pune"));
    fireEvent.click(screen.getByRole("button", { name: "2 BHK" }));
    submit();
    expect(go).toHaveBeenCalledWith("/properties?purpose=buy&category=residential&city=Pune&bhk=2");
    first.unmount();

    render(<HeroSearch initialDbStatus="connected" availableCities={["Pune", "Mumbai"]} remember onSearchNavigate={go} />);
    await waitFor(() => expect(screen.getByRole("button", { name: "2 BHK" })).toHaveAttribute("aria-pressed", "true"));
    act(() => storeSelectedCity("Mumbai"));
    expect(screen.getByRole("combobox", { name: "Select City" })).toHaveTextContent("Mumbai");
  });
});

describe("directory suggestions", () => {
  it("groups builders and property references and opens them instead of filling the field", async () => {
    const onSelect = vi.fn();
    const onChange = vi.fn();
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        new Response(
          JSON.stringify({
            dbStatus: "connected",
            items: [
              place({ id: "b", kind: "BUILDER", locality: "Lake Builders", city: "", state: "", href: "/developers/lake" }),
              place({ id: "p", kind: "PROPERTY", locality: "LSF-2026-1", href: "/property/one" }),
            ],
          }),
          { status: 200 },
        ),
      ),
    );
    render(<LocationAutocomplete directory value="lake" onChange={onChange} onSelectSuggestion={onSelect} />);
    fireEvent.focus(screen.getByRole("combobox"));
    expect(await screen.findByRole("group", { name: "Property Reference" })).toBeInTheDocument();
    expect(String(vi.mocked(fetch).mock.calls[0]![0])).toContain("include=directory");
    fireEvent.click(within(screen.getByRole("group", { name: "Builders" })).getByRole("option"));
    expect(onSelect).toHaveBeenCalledWith(expect.objectContaining({ href: "/developers/lake" }));
    expect(onChange).not.toHaveBeenCalled();
    expect(window.localStorage.getItem("lsf_recent_locations")).toBeNull();
  });
});

describe("early access offer placement", () => {
  const config: EarlyAccessCampaignConfig = {
    enabled: true,
    campaignEnabled: true,
    displayDelayMs: 2_000,
    repeatFrequencyDays: 0,
    headline: "Offer",
    offerPrice: 25,
    ctaText: "Unlock ₹25 Offer",
    campaignId: "phase03",
    startsAt: null,
    endsAt: null,
  };
  const wait = (ms: number) => act(async () => void (await vi.advanceTimersByTimeAsync(ms)));
  // The dialog loads after the page. Each test lets it arrive before it starts counting time.
  const dialogLoaded = async () => {
    await import("@/components/auth/launch-waitlist-gate");
    await wait(5_000);
    await wait(0);
  };

  it("treats listing pages as advertiser pages, and public profiles as buyer pages", () => {
    expect(isAdvertiserPath("/post-property")).toBe(true);
    expect(isAdvertiserPath("/broker/onboarding")).toBe(true);
    for (const path of ["/", "/search", "/properties", "/property/x", "/broker/some-id", "/owner/some-id"]) {
      expect(isAdvertiserPath(path)).toBe(false);
    }
  });

  it("does not open by itself on the homepage, but still opens on request", async () => {
    vi.useFakeTimers();
    render(<EarlyAccessPrompt enabled config={config} />);
    await dialogLoaded();
    await wait(60_000);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    act(() => void window.dispatchEvent(new CustomEvent("property25:open-launch-waitlist")));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("opens once loaded when the button is pressed before the dialog has arrived", async () => {
    vi.useFakeTimers();
    render(<EarlyAccessPrompt enabled config={config} />);
    act(() => void window.dispatchEvent(new CustomEvent("property25:open-launch-waitlist")));
    await dialogLoaded();
    expect(screen.getAllByRole("dialog")).toHaveLength(1);
  });

  it("waits on advertiser pages while someone is typing, then opens once", async () => {
    vi.useFakeTimers();
    nav.pathname = "/post-property";
    render(
      <>
        <input aria-label="Title" />
        <EarlyAccessPrompt enabled config={config} />
      </>,
    );
    screen.getByLabelText("Title").focus();
    await dialogLoaded();
    await wait(10_000);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    screen.getByLabelText("Title").blur();
    await wait(2_100);
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });
});
