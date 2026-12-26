import * as React from "react";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { SavedPropertiesControl } from "@/components/navigation/saved-properties-control";
import { activeMarketplaceSection, cityChangeHref, getMarketplaceNavigation, hrefForCity } from "@/lib/constants/public-navigation";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
  usePathname: () => "/",
  useSearchParams: () => new URLSearchParams(),
}));

afterEach(() => vi.unstubAllGlobals());

describe("Property25 public navigation", () => {
  it("provides brand, city, discovery, account and seller entry points", () => {
    render(<SiteHeader />);
    const desktop = within(screen.getByRole("navigation", { name: "Primary Marketplace Navigation" }));
    expect(screen.getByRole("link", { name: "property25 — Home" })).toHaveAttribute("href", "/");
    expect(screen.getByRole("button", { name: "Global City Selector" })).toBeInTheDocument();
    expect(desktop.getByRole("link", { name: "Buy" })).toHaveAttribute("href", "/search?intent=buy");
    expect(desktop.getByRole("link", { name: "Rent" })).toHaveAttribute("href", "/search?intent=rent");
    expect(desktop.getByRole("link", { name: "Commercial" })).toHaveAttribute("href", "/search?intent=commercial");
    expect(desktop.getByRole("link", { name: "New Projects" })).toHaveAttribute("href", "/search?intent=projects");
    expect(screen.getByRole("link", { name: "Post Property" })).toHaveAttribute("href", "/post-property");

    fireEvent.click(screen.getByRole("button", { name: "Account menu" }));
    const account = within(screen.getByRole("dialog", { name: "Account" }));
    expect(account.getByRole("link", { name: "Sign In" })).toHaveAttribute("href", "/login");
    expect(account.getByRole("link", { name: "Create Account" })).toHaveAttribute("href", "/register");
  });

  it("opens one desktop panel at a time and preserves real destinations with city scope", () => {
    render(<SiteHeader defaultCity="Pune" />);
    fireEvent.click(screen.getByRole("button", { name: "Buy menu" }));
    const buy = within(screen.getByRole("region", { name: "Buy options" }));
    expect(buy.getByRole("link", { name: "Plots / Land" })).toHaveAttribute("href", "/search?intent=plots&city=Pune");
    expect(buy.getByRole("link", { name: "Ready-to-Move Homes" })).toHaveAttribute("href", "/search?intent=buy&status=READY_TO_MOVE&city=Pune");

    fireEvent.click(screen.getByRole("button", { name: "Rent menu" }));
    expect(screen.queryByRole("region", { name: "Buy options" })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "PG / Co-living" })).toHaveAttribute("href", "/search?intent=pg&city=Pune");
    expect(screen.getByRole("link", { name: "Furnished Homes" })).toHaveAttribute("href", "/properties?purpose=rent&category=residential&furnishing=FULLY_FURNISHED&city=Pune");
    fireEvent.pointerDown(document.body);
    expect(screen.queryByRole("region", { name: "Rent options" })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Commercial menu" }));
    expect(screen.getByRole("link", { name: "Office Spaces" })).toHaveAttribute("href", "/properties?category=commercial&type=office-space&city=Pune");
    fireEvent.click(screen.getByRole("button", { name: "New Projects menu" }));
    expect(screen.getByRole("link", { name: "New Launches" })).toHaveAttribute("href", "/projects?status=NEW_LAUNCH&city=Pune");
  });

  it("shares category and service links with the mobile drawer", async () => {
    render(<SiteHeader />);
    const trigger = screen.getByRole("button", { name: "Open main navigation menu" });
    fireEvent.click(trigger);

    const drawer = within(screen.getByRole("dialog", { name: "Browse property25" }));
    const navigation = within(drawer.getByRole("navigation", { name: "Mobile Marketplace Navigation" }));
    expect(navigation.getByRole("link", { name: "Buy" })).toHaveAttribute("href", "/search?intent=buy");
    fireEvent.click(navigation.getByRole("button", { name: "Explore" }));
    expect(navigation.getByRole("link", { name: "Compare Properties" })).toHaveAttribute("href", "/compare");
    expect(navigation.getByRole("link", { name: "Property Services" })).toHaveAttribute("href", "/#property-services");
    expect(drawer.getByRole("link", { name: "Post Property" })).toHaveAttribute("href", "/post-property");
    fireEvent.keyDown(navigation.getByRole("button", { name: "Explore" }), { key: "Escape" });
    expect(screen.queryByRole("dialog", { name: "Browse property25" })).not.toBeInTheDocument();
    await waitFor(() => expect(trigger).toHaveFocus());
  });

  it("preserves published overrides, query filters, and active sections across search routes", () => {
    const menu = getMarketplaceNavigation([
      { id: "buy", label: "Find homes", href: "/search?intent=buy&propertyType=APARTMENT", enabled: true },
      { id: "cities", label: "Browse our cities", href: "/cities", enabled: true },
      { id: "constructor", label: "Local guides", href: "/guides", enabled: true },
      { id: "retired", label: "Retired", href: "/faq", enabled: false },
      { id: "private", label: "Private", href: "/dashboard/owner", enabled: true },
    ]);
    expect(menu[0]).toMatchObject({ label: "Find homes", href: "/search?intent=buy&propertyType=APARTMENT" });
    const additionalLinks = menu.flatMap(({ groups }) => groups.flatMap(({ links }) => links));
    expect(additionalLinks.find(({ href }) => href === "/cities")?.label).toBe("Browse our cities");
    expect(additionalLinks.filter(({ href }) => href === "/guides")).toHaveLength(1);
    expect(additionalLinks.some(({ label }) => label === "Retired" || label === "Private")).toBe(false);
    expect(additionalLinks.some(({ href }) => href === "/faq")).toBe(false);
    expect(hrefForCity("/search?intent=buy&propertyType=APARTMENT", "Delhi NCR")).toBe("/search?intent=buy&propertyType=APARTMENT&city=Delhi%20NCR");
    expect(hrefForCity("/search?intent=buy&city=Pune", "Mumbai")).toBe("/search?intent=buy&city=Pune");
    expect(cityChangeHref("/properties", "purpose=rent&furnishing=FULLY_FURNISHED&city=Pune", "Mumbai")).toBe("/properties?purpose=rent&furnishing=FULLY_FURNISHED&city=Mumbai");
    expect(cityChangeHref("/projects", "status=NEW_LAUNCH&city=Pune", "ALL_INDIA")).toBe("/projects?status=NEW_LAUNCH");
    expect(activeMarketplaceSection(getMarketplaceNavigation(), "/properties", new URLSearchParams("purpose=lease&category=commercial"))).toBe("commercial");
    expect(activeMarketplaceSection(getMarketplaceNavigation(), "/search", new URLSearchParams("intent=pg"))).toBe("rent");
    expect(activeMarketplaceSection(getMarketplaceNavigation(), "/developers/example", new URLSearchParams())).toBe("new-projects");
  });

  it("uses the existing saved-properties results and links only available listings", async () => {
    const request = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        dbStatus: "connected",
        items: [{ id: "one", slug: "a-published-home", title: "A published home" }],
        unavailableItems: [{ propertyId: "two", statusLabel: "Listing removed" }],
        totalCount: 1,
      }),
    });
    vi.stubGlobal("fetch", request);

    render(<SavedPropertiesControl />);
    expect(request).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Saved properties" }));
    expect(await screen.findByRole("link", { name: "A published home" })).toHaveAttribute("href", "/property/a-published-home");
    expect(screen.getByText("Listing removed")).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Listing removed" })).not.toBeInTheDocument();
    expect(request).toHaveBeenCalledWith("/api/account/saved-properties", expect.objectContaining({ cache: "no-store" }));
  });

  it("renders all 5 footer columns and the legal links", () => {
    render(<SiteFooter />);

    expect(
      screen.getByRole("heading", { name: "Explore" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Company" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Owners and partners" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Help" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Tools and guides" })
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Cookie Policy" })).toHaveAttribute("href", "/cookie-policy");
  });

  it("renders structured popular market shortcuts, professional entries, and authenticated role menus", () => {
    const { rerender } = render(
      <SiteHeader
        defaultCity="Pune"
        isAuthenticated={true}
        accountName="Aarav Sharma"
        dashboardHref="/dashboard/broker"
        showSavedProperties={true}
      />
    );

    // Authenticated header exposes saved properties & initials avatar with role workspace links
    expect(screen.getByRole("button", { name: "Saved properties" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Account menu" }));
    const brokerAccount = within(screen.getByRole("dialog", { name: "Account" }));
    expect(brokerAccount.getByText("Aarav Sharma")).toBeInTheDocument();
    expect(brokerAccount.getByText("Verified Broker")).toBeInTheDocument();
    expect(brokerAccount.getByRole("link", { name: "Broker dashboard" })).toHaveAttribute("href", "/dashboard/broker");
    expect(brokerAccount.getByRole("link", { name: "Leads" })).toHaveAttribute("href", "/dashboard/broker/leads");
    fireEvent.click(screen.getByRole("button", { name: "Account menu" }));
    expect(screen.queryByRole("dialog", { name: "Account" })).not.toBeInTheDocument();

    // Buy mega menu preserves explicit popular market links while scoping type links to active city
    fireEvent.click(screen.getByRole("button", { name: "Buy menu" }));
    const buyMenu = within(screen.getByRole("region", { name: "Buy options" }));
    expect(buyMenu.getByRole("link", { name: "Homes in Bengaluru" })).toHaveAttribute("href", "/search?intent=buy&city=Bengaluru");
    expect(buyMenu.getByRole("link", { name: "Apartments & Flats" })).toHaveAttribute("href", "/search?intent=buy&propertyType=APARTMENT&city=Pune");
    expect(buyMenu.getByText("Pune", { selector: "strong" })).toBeInTheDocument();

    // Explore mega menu provides professional and tool destinations
    fireEvent.click(screen.getByRole("button", { name: "Explore" }));
    const exploreMenu = within(screen.getByRole("region", { name: "Explore options" }));
    expect(exploreMenu.getByRole("link", { name: "Broker Onboarding" })).toHaveAttribute("href", "/broker/onboarding");
    expect(exploreMenu.getByRole("link", { name: "Listing Plans & Pricing" })).toHaveAttribute("href", "/pricing");

    // Owner role workspace links
    rerender(
      <SiteHeader
        isAuthenticated={true}
        accountName="Meera Nair"
        dashboardHref="/dashboard/owner"
      />
    );
    fireEvent.click(screen.getByRole("button", { name: "Account menu" }));
    const ownerAccount = within(screen.getByRole("dialog", { name: "Account" }));
    expect(ownerAccount.getByText("Property Owner")).toBeInTheDocument();
    expect(ownerAccount.getByRole("link", { name: "Owner dashboard" })).toHaveAttribute("href", "/dashboard/owner");
    expect(ownerAccount.getByRole("link", { name: "Listing enquiries" })).toHaveAttribute("href", "/dashboard/owner/enquiries");

    // Active section routing covers newly mapped discovery routes
    const nav = getMarketplaceNavigation();
    expect(activeMarketplaceSection(nav, "/societies", new URLSearchParams())).toBe("new-projects");
    expect(activeMarketplaceSection(nav, "/market-intelligence/trends", new URLSearchParams())).toBe("explore");
    expect(activeMarketplaceSection(nav, "/home-loans", new URLSearchParams())).toBe("explore");
    expect(activeMarketplaceSection(nav, "/pricing", new URLSearchParams())).toBe("explore");
  });
});
