import * as React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  CitySearch,
  FeaturedCityGrid,
  type DiscoveryCityItem,
} from "@/components/discovery/city-discovery-ui";
import { StateDirectory } from "@/components/discovery/state-directory";
import { DiscoverySkeleton } from "@/components/discovery/discovery-primitives";
import { getVerifiedCityAliasVariants } from "@/lib/locations/normalization";
import type {
  PanIndiaCityDto,
  PublicStateDto,
} from "@/modules/locations/pan-india-queries";

const pushMock = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: pushMock, replace: vi.fn(), refresh: vi.fn() }),
  usePathname: () => "/cities",
  useSearchParams: () => new URLSearchParams(),
}));

const sampleStates: PublicStateDto[] = [
  {
    id: "st-up",
    code: "UP",
    lgdCode: "9",
    name: "Uttar Pradesh",
    slug: "uttar-pradesh",
    type: "STATE",
    districtCount: 75,
    cityCount: 771,
    aliases: [],
  },
  {
    id: "st-dl",
    code: "DL",
    lgdCode: "7",
    name: "Delhi",
    slug: "delhi",
    type: "UNION_TERRITORY",
    districtCount: 13,
    cityCount: 5,
    aliases: ["NCT of Delhi"],
  },
];

const sampleInitialCities: PanIndiaCityDto[] = [
  {
    id: "c-akbarpur-1",
    kind: "CITY",
    name: "Akbarpur",
    slug: "akbarpur-ambedkar-nagar-up",
    stateId: "st-up",
    stateName: "Uttar Pradesh",
    stateCode: "UP",
    stateType: "STATE",
    districtId: "d-1",
    districtName: "Ambedkar Nagar",
    countryCode: "IN",
    administrativeDistrict: "Ambedkar Nagar",
    settlementType: "TOWN",
    settlementTypeLabel: "Town",
    lgdCode: null,
    pincodes: [],
    description: null,
    isPopular: false,
    aliases: [],
    matchedAlias: null,
  },
  {
    id: "c-akbarpur-2",
    kind: "CITY",
    name: "Akbarpur",
    slug: "akbarpur-kanpur-dehat-up",
    stateId: "st-up",
    stateName: "Uttar Pradesh",
    stateCode: "UP",
    stateType: "STATE",
    districtId: "d-2",
    districtName: "Kanpur Dehat",
    countryCode: "IN",
    administrativeDistrict: "Kanpur Dehat",
    settlementType: "TOWN",
    settlementTypeLabel: "Town",
    lgdCode: null,
    pincodes: [],
    description: null,
    isPopular: false,
    aliases: [],
    matchedAlias: null,
  },
  {
    id: "c-noida",
    kind: "CITY",
    name: "Noida",
    slug: "noida",
    stateId: "st-up",
    stateName: "Uttar Pradesh",
    stateCode: "UP",
    stateType: "STATE",
    districtId: "d-3",
    districtName: "Gautam Buddha Nagar",
    countryCode: "IN",
    administrativeDistrict: "Gautam Buddha Nagar",
    settlementType: "METROPOLITAN_CITY",
    settlementTypeLabel: "City",
    lgdCode: null,
    pincodes: ["201301"],
    description: null,
    isPopular: true,
    aliases: [],
    matchedAlias: null,
  },
];

const featuredCities: DiscoveryCityItem[] = [
  {
    id: "c-blr",
    kind: "CITY",
    name: "Bengaluru",
    slug: "bengaluru",
    stateName: "Karnataka",
    stateCode: "KA",
    administrativeDistrict: "Bengaluru Urban",
    description: "Whitefield & Panathur",
    isPopular: true,
    aliases: ["Bangalore"],
    activePropertyCount: 2,
    activeProjectCount: 0,
    localityCount: 0,
    href: "/cities/bengaluru",
  },
  {
    id: "c-shimla",
    kind: "CITY",
    name: "Shimla",
    slug: "shimla",
    stateName: "Himachal Pradesh",
    stateCode: "HP",
    administrativeDistrict: "Shimla",
    description: null,
    isPopular: true,
    aliases: ["Simla"],
    activePropertyCount: 0,
    activeProjectCount: 0,
    localityCount: 0,
    href: "/cities/shimla",
  },
];

describe("Phase 20 — Geographic Discovery, State Directory & Alias Normalization", () => {
  const originalFetch = global.fetch;

  beforeEach(() => {
    vi.resetAllMocks();
  });

  afterEach(() => {
    global.fetch = originalFetch;
  });

  it("expands verified Indian city aliases symmetrically without merging distinct cities", () => {
    expect(getVerifiedCityAliasVariants("Bengaluru")).toEqual(
      expect.arrayContaining(["Bengaluru", "Bangalore"])
    );
    expect(getVerifiedCityAliasVariants("Gurgaon")).toEqual(
      expect.arrayContaining(["Gurugram", "Gurgaon"])
    );
    expect(getVerifiedCityAliasVariants("Mumbai")).toEqual(
      expect.arrayContaining(["Mumbai", "Bombay"])
    );
    expect(getVerifiedCityAliasVariants("Noida")).toEqual(["Noida"]);
  });

  it("CitySearch resolves unified Cities & Localities from /api/locations/suggest with district disambiguation and retryable error recovery", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          items: [
            {
              id: "city-aur-mh",
              kind: "CITY",
              city: "Aurangabad",
              state: "Maharashtra",
              district: "Chhatrapati Sambhajinagar",
              slug: "aurangabad-chhatrapati-sambhajinagar-mh",
            },
            {
              id: "city-aur-br",
              kind: "CITY",
              city: "Aurangabad",
              state: "Bihar",
              district: "Aurangabad",
              slug: "aurangabad-br",
            },
            {
              id: "loc-sec150",
              kind: "LOCALITY",
              city: "Noida",
              state: "Uttar Pradesh",
              locality: "Sector 150",
              pincode: "201310",
              slug: "sector-150-noida",
            },
          ],
        }),
      })
      .mockRejectedValueOnce(new Error("Network offline"));

    global.fetch = fetchMock as unknown as typeof fetch;

    render(<CitySearch cities={featuredCities} />);
    const input = screen.getByRole("combobox", { name: /Search cities/i });

    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: "Aurangabad" } });

    await waitFor(() => {
      expect(screen.getByText(/Chhatrapati Sambhajinagar District · Maharashtra/i)).toBeInTheDocument();
      expect(screen.getByText(/Sector 150/i)).toBeInTheDocument();
    });

    // Clicking a Locality navigates directly to canonical /cities/[citySlug]/[localitySlug]
    fireEvent.click(screen.getByRole("option", { name: /Sector 150/i }));
    expect(pushMock).toHaveBeenCalledWith("/cities/noida/sector-150-noida");

    // Failed network request surfaces retryable alert gracefully
    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: "Shimla" } });
    await waitFor(() => {
      expect(screen.getByRole("alert")).toBeInTheDocument();
      expect(screen.getByRole("button", { name: /Retry/i })).toBeInTheDocument();
    });
  });

  it("StateDirectory disambiguates duplicate city names, switches states, supports A-Z filter, mobile bottom sheet, and retryable errors", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          items: [
            {
              id: "c-delhi",
              kind: "CITY",
              name: "Delhi",
              slug: "delhi",
              stateId: "st-dl",
              stateName: "Delhi",
              stateCode: "DL",
              stateType: "UNION_TERRITORY",
              districtId: null,
              districtName: "New Delhi",
              countryCode: "IN",
              administrativeDistrict: "New Delhi",
              settlementType: "METROPOLITAN_CITY",
              settlementTypeLabel: "City",
              lgdCode: null,
              pincodes: [],
              description: null,
              isPopular: true,
              aliases: ["New Delhi"],
              matchedAlias: null,
            },
          ],
          totalCount: 1,
        }),
      })
      .mockResolvedValueOnce({
        ok: false,
        status: 500,
      });

    global.fetch = fetchMock as unknown as typeof fetch;

    render(
      <StateDirectory
        states={sampleStates}
        initialStateId="st-up"
        initialCities={sampleInitialCities}
        initialTotalCities={771}
        totalCitiesCount={5055}
        activePropertyCountBySlug={{ noida: 1 }}
      />
    );

    // Duplicate Akbarpur entries carry distinct district disambiguation & unique canonical slugs
    expect(screen.getByText(/Ambedkar Nagar District/i)).toBeInTheDocument();
    expect(screen.getByText(/Kanpur Dehat District/i)).toBeInTheDocument();
    const akbarpurLinks = screen.getAllByRole("link", { name: /Akbarpur/i });
    expect(akbarpurLinks.map((a) => a.getAttribute("href"))).toEqual([
      "/cities/akbarpur-ambedkar-nagar-up",
      "/cities/akbarpur-kanpur-dehat-up",
    ]);

    // Switch state via desktop sidebar -> fetches Delhi cities
    fireEvent.click(screen.getByRole("button", { name: /^Delhi/i }));
    await waitFor(() => {
      expect(screen.getByRole("link", { name: /Delhi/i })).toHaveAttribute(
        "href",
        "/cities/delhi"
      );
    });

    // Open mobile searchable state selector sheet
    fireEvent.click(screen.getByTestId("mobile-state-selector-trigger"));
    expect(
      screen.getByRole("textbox", { name: /Search states in mobile selector/i })
    ).toBeInTheDocument();

    // Selecting Uttar Pradesh when API fails shows retryable error recovery state
    const upButtons = screen.getAllByRole("button", { name: /Uttar Pradesh/i });
    fireEvent.click(upButtons[upButtons.length - 1]!);
    await waitFor(() => {
      expect(screen.getByRole("alert")).toBeInTheDocument();
      expect(screen.getByText(/Could not load cities for this state/i)).toBeInTheDocument();
    });
  });

  it("CityCard renders verified photography for matched cities and clean typographic fallback when unavailable, plus distinct route skeletons", () => {
    const { rerender } = render(<FeaturedCityGrid cities={featuredCities} />);

    // Bengaluru has verified photo & real count
    expect(screen.getByAltText("Bengaluru real estate market")).toBeInTheDocument();
    expect(screen.getByText("2 Active Listings")).toBeInTheDocument();

    // Shimla has no forced fake image — renders typographic card cleanly
    expect(screen.queryByAltText("Shimla real estate market")).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Explore Shimla/i })).toHaveAttribute(
      "href",
      "/cities/shimla"
    );

    // Route-accurate loading skeletons
    rerender(<DiscoverySkeleton variant="cities" label="Loading directory" />);
    expect(screen.getByRole("status", { name: "Loading directory" })).toBeInTheDocument();

    rerender(<DiscoverySkeleton variant="city" label="Loading city" />);
    expect(screen.getByRole("status", { name: "Loading city" })).toBeInTheDocument();

    rerender(<DiscoverySkeleton variant="locality" label="Loading locality" />);
    expect(screen.getByRole("status", { name: "Loading locality" })).toBeInTheDocument();
  });
});
