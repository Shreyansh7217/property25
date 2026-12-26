import * as React from "react";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SiteHeader } from "@/components/layout/site-header";
import { SavedPropertiesProvider } from "@/components/property/saved-properties-context";
import { SavedPropertiesControl } from "@/components/navigation/saved-properties-control";
import { getMarketplaceNavigation } from "@/lib/constants/public-navigation";
import { resolveAccountDestination } from "@/modules/auth/destination";
import { storeSelectedCity } from "@/lib/navigation/selected-city";
import { notifySavedPropertiesChanged } from "@/lib/properties/saved-events";
import { buildOfflineSearchFilters } from "@/modules/search/filter-resolver";
import { compileAdvancedPropertyWhere, resolveSearchLocationScope } from "@/modules/search/query-compiler";
import { parseAdvancedSearchUrl } from "@/validations/search-config";

const route = vi.hoisted(() => ({ pathname: "/about", query: "" }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
  usePathname: () => route.pathname,
  useSearchParams: () => new URLSearchParams(route.query),
}));

beforeEach(() => {
  route.pathname = "/about";
  route.query = "";
  window.localStorage.clear();
});
afterEach(() => vi.unstubAllGlobals());

const allLinks = (sections: ReturnType<typeof getMarketplaceNavigation>) =>
  sections.flatMap((section) => [
    ...section.groups.flatMap((group) => group.links),
    ...(section.markets ?? []),
    ...(section.feature ? [section.feature] : []),
  ]);

const openBuyMenu = () => {
  fireEvent.click(screen.getByRole("button", { name: "Buy menu" }));
  return within(screen.getByRole("region", { name: "Buy options" }));
};

describe("Phase 02 navigation", () => {
  it("drops links to switched-off modules and adds the selected city's directory page", () => {
    const off = ["/home-loans", "/market-intelligence/trends"];
    const links = allLinks(
      getMarketplaceNavigation(undefined, { unavailable: off, cityPage: { name: "Pune", slug: "pune" } }),
    ).map(({ href }) => href);
    expect(links.filter((href) => off.includes(href))).toEqual([]);
    expect(links).toContain("/cities/pune");
  });

  it("points market shortcuts at cities, never at a region the search cannot resolve", () => {
    const hrefs = allLinks(getMarketplaceNavigation()).map(({ href }) => href);
    expect(hrefs).toContain("/search?intent=buy&city=Delhi");
    expect(hrefs.some((href) => href.includes("NCR"))).toBe(false);
  });

  it("keeps the chosen city on pages whose URL carries none, but not on a results page", async () => {
    storeSelectedCity("Pune");
    const { unmount } = render(<SiteHeader />);
    await waitFor(() =>
      expect(openBuyMenu().getByRole("link", { name: "Ready-to-Move Homes" })).toHaveAttribute(
        "href",
        "/search?intent=buy&status=READY_TO_MOVE&city=Pune",
      ),
    );
    unmount();

    route.pathname = "/search";
    route.query = "intent=buy";
    render(<SiteHeader />);
    expect(openBuyMenu().getByRole("link", { name: "Ready-to-Move Homes" })).toHaveAttribute(
      "href",
      "/search?intent=buy&status=READY_TO_MOVE",
    );
  });

  it("opens a desktop menu from the keyboard and focuses its first link", async () => {
    render(<SiteHeader />);
    fireEvent.keyDown(screen.getByRole("button", { name: "Buy menu" }), { key: "ArrowDown" });
    const menu = within(await screen.findByRole("region", { name: "Buy options" }));
    await waitFor(() => expect(menu.getByRole("link", { name: "Apartments & Flats" })).toHaveFocus());
  });

  it.each([
    ["/search", "intent=rent&city=Pune", "/search?intent=rent&city=Pune"],
    ["/about", "", "/properties"],
  ])("sends a guest's saved entry through sign-in to a page login honours (%s)", (pathname, query, expected) => {
    route.pathname = pathname;
    route.query = query;
    render(<SiteHeader showSavedSignIn />);
    const href = screen.getByRole("link", { name: "Saved properties — log in to view" }).getAttribute("href") ?? "";
    const returnTo = new URL(href, "http://localhost").searchParams.get("redirectTo") ?? "";
    expect(returnTo).toBe(expected);
    const viewer = { roles: ["BUYER"], activeRole: "BUYER", accountType: "BUYER", phoneProvided: true };
    expect(resolveAccountDestination(viewer, returnTo)).toBe(expected);
  });

  it("shows the saved count and refreshes it after a save elsewhere", async () => {
    render(
      <SavedPropertiesProvider mode="account" initialIds={["one", "two"]}>
        <SavedPropertiesControl showCount />
      </SavedPropertiesProvider>,
    );
    expect(screen.getByText("2")).toBeInTheDocument();
    act(() => notifySavedPropertiesChanged({ propertyId: "three", saved: true }));
    expect(screen.getByText("3")).toBeInTheDocument();
    act(() => notifySavedPropertiesChanged({ propertyId: "one", saved: false }));
    expect(screen.getByText("2")).toBeInTheDocument();
  });

  it.each([
    ["buy", "COMMERCIAL"],
    ["lease", "COMMERCIAL"],
  ])("uses the legacy type for %s only when a listing records no purpose", async (purpose, legacy) => {
    const filters = parseAdvancedSearchUrl({ purpose, category: "commercial" }).filters;
    const where = compileAdvancedPropertyWhere(
      filters,
      await resolveSearchLocationScope(filters),
      buildOfflineSearchFilters("commercial", null, purpose === "buy" ? "BUY" : "LEASE"),
    );
    const serialized = JSON.stringify(where);
    expect(serialized).toContain(`{"transactionType":"${legacy}","listingPurposeCode":null}`);
    expect(serialized).not.toContain(`{"transactionType":"${legacy}"}`);
  });
});
