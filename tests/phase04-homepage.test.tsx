import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BudgetSection } from "@/components/home/sections/budget-section";
import { ExploreByCategorySection } from "@/components/home/sections/category-section";
import { NeighborhoodDiscoverySection } from "@/components/home/sections/locality-section";
import { NewResidentialProjectsSection } from "@/components/home/sections/project-section";
import { RecentListingsSection } from "@/components/home/sections/recent-listings-section";
import { ReturnVisitSection } from "@/components/home/sections/return-visit-section";
import { FeaturedPropertySpotlight } from "@/components/home/featured-property-spotlight";
import { HomepageFaqSection } from "@/components/home/faq-accordion";
import {
  BUY_BANDS,
  RENT_BANDS,
  budgetBandHref,
  homepageCategories,
  planHomepageInventory,
  summariseInventory,
  type InventoryRow,
} from "@/lib/home/homepage-inventory";
import { readRecentlyViewed, recordRecentlyViewed } from "@/lib/properties/recently-viewed";
import { ISOLATED_SAMPLE_PROPERTY_CARDS } from "@/lib/constants/media-assets";
import { parseAdvancedSearchUrl } from "@/validations/search-config";
import type { ProjectSummary, PropertySummary } from "@/types";

const NOW = new Date("2026-12-26T09:00:00Z");
const home = (id: string, daysAgo: number, extra: Partial<PropertySummary> = {}): PropertySummary => ({
  ...ISOLATED_SAMPLE_PROPERTY_CARDS[0]!,
  id,
  slug: id,
  title: `Home ${id}`,
  isFeatured: false,
  publishedAt: new Date(NOW.getTime() - daysAgo * 86_400_000).toISOString(),
  ...extra,
});
const photo = [{ id: "m", url: "/api/media/file/a.jpg", altText: "", isPrimary: true }] as PropertySummary["media"];

describe("Phase 04: homepage inventory", () => {
  it("never repeats a listing between spotlight, rail and recent", () => {
    const featured = [1, 2, 3, 4].map((n) => home(`f${n}`, n, { isFeatured: true, media: photo }));
    const newest = [...featured, ...[5, 6, 7, 8].map((n) => home(`n${n}`, n))];
    const plan = planHomepageInventory(featured, newest, NOW);
    const ids = [plan.spotlight!, ...plan.rail, ...plan.recent].map((item) => item.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(plan.spotlight?.id).toBe("f1");
    expect(plan.railIsFeatured).toBe(true);
    expect(plan.recent.map((item) => item.id)).toEqual(["n5", "n6", "n7", "n8"]);
  });

  it("does not call old listings recent, and folds a short recent list into the row", () => {
    const old = [40, 50, 60, 70].map((n) => home(`o${n}`, n));
    const featured = [1, 2, 3, 4].map((n) => home(`f${n}`, n, { isFeatured: true, media: photo }));
    expect(planHomepageInventory(featured, [...featured, ...old], NOW).recent).toEqual([]);
    const plan = planHomepageInventory(featured, [...featured, home("n1", 2), home("n2", 3)], NOW);
    expect(plan.recent).toEqual([]);
    expect(plan.rail.map((item) => item.id)).toEqual(["f2", "f3", "f4", "n1", "n2"]);
  });

  it("does not claim listings are featured when none are, and skips the spotlight", () => {
    const newest = [1, 2, 3, 4, 5].map((n) => home(`n${n}`, n));
    const plan = planHomepageInventory([], newest, NOW);
    expect(plan.spotlight).toBeNull();
    expect(plan.railIsFeatured).toBe(false);
    expect(plan.rail).toHaveLength(5);
  });

  it("counts listings and averages asking prices only over enough homes for sale", () => {
    const row = (extra: Partial<InventoryRow>): InventoryRow => ({
      city: "Pune", locality: "Baner", price: 9_000_000, carpetAreaSqft: 900, purpose: "BUY", typeSlug: "apartment", ...extra,
    });
    const two = summariseInventory([row({}), row({}), row({ purpose: "RENT", price: 20_000 })]);
    expect(two.byCity).toEqual({ pune: 3 });
    expect(two.byType["apartment:BUY"]).toBe(2);
    expect(two.localities[0]).toMatchObject({ count: 3, homesForSale: 2, averageCarpetRate: null });
    const three = summariseInventory([row({}), row({}), row({ price: 18_000_000 }), row({ typeSlug: "office-space", price: 90_000_000 })]);
    expect(three.localities[0]).toMatchObject({ count: 4, homesForSale: 3, averageCarpetRate: 13333 });
  });

  it("counts a whole-category card by category, so it matches the results it opens", () => {
    const plot = (typeSlug: string): InventoryRow => ({
      city: "Pune", locality: "Baner", price: 5_000_000, carpetAreaSqft: null, purpose: "BUY", typeSlug, category: "PLOT_LAND",
    });
    const { byType } = summariseInventory([plot("residential-plot"), plot("other-land")]);
    const plots = homepageCategories().find((item) => item.id === "plots")!;
    expect(plots.href).toBe("/properties?category=land-plots");
    expect(plots.countKeys.reduce((sum, key) => sum + (byType[key] ?? 0), 0)).toBe(2);
  });

  it("builds links the results page accepts without warnings", () => {
    const urls = [
      ...homepageCategories("Pune").map((item) => item.href),
      ...BUY_BANDS.map((band) => budgetBandHref("buy", band, "Pune")),
      ...RENT_BANDS.map((band) => budgetBandHref("rent", band)),
    ];
    for (const href of urls) {
      const url = new URL(href, "https://x.test");
      expect(url.pathname).toBe("/properties");
      expect(parseAdvancedSearchUrl(Object.fromEntries(url.searchParams)).warnings, href).toEqual([]);
    }
    expect(budgetBandHref("buy", BUY_BANDS[1]!)).toBe(
      "/properties?purpose=buy&category=residential&minPrice=5000000&maxPrice=10000000",
    );
  });
});

describe("Phase 04: homepage sections", () => {
  beforeEach(() => window.localStorage.clear());
  afterEach(() => vi.unstubAllGlobals());

  it("hides categories that are switched off and shows real counts", () => {
    render(<ExploreByCategorySection activeTypeSlugs={["apartment", "office-space"]} typeCounts={{ "apartment:BUY": 4, apartment: 9 }} />);
    expect(screen.getByRole("link", { name: /Apartments.*4 for sale/ })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Offices/ })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /Coworking/ })).not.toBeInTheDocument();
  });

  it("switches budget bands between buying and renting", () => {
    render(<BudgetSection selectedCity="Pune" />);
    expect(screen.getByRole("link", { name: "Under ₹50 Lakh" })).toHaveAttribute("href", expect.stringContaining("purpose=buy"));
    fireEvent.click(screen.getByRole("button", { name: "Rent" }));
    expect(screen.queryByRole("link", { name: "Under ₹50 Lakh" })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Above ₹1 Lakh" })).toHaveAttribute(
      "href",
      "/properties?purpose=rent&category=residential&city=Pune&minPrice=100000",
    );
  });

  it("states the basis of an average price, and says nothing when there is none", () => {
    const place = { city: "Pune", locality: "Baner", count: 4, homesForSale: 3 };
    const { rerender } = render(<NeighborhoodDiscoverySection inventory={[{ ...place, averageCarpetRate: 9500 }]} />);
    expect(screen.getByText("₹9,500 / sq.ft.*")).toBeInTheDocument();
    expect(screen.getByText(/Asking prices are not sale prices/)).toBeInTheDocument();
    rerender(<NeighborhoodDiscoverySection inventory={[{ ...place, averageCarpetRate: null }]} />);
    expect(screen.queryByText(/Asking prices/)).not.toBeInTheDocument();
  });

  it("dates recent listings and shows nothing without any", () => {
    const { container, rerender } = render(<RecentListingsSection properties={[]} now={NOW} />);
    expect(container).toBeEmptyDOMElement();
    rerender(<RecentListingsSection properties={[home("a", 0), home("b", 1), home("c", 12)]} now={NOW} />);
    expect(screen.getByText("Listed today")).toBeInTheDocument();
    expect(screen.getByText("Listed yesterday")).toBeInTheDocument();
    expect(screen.getByText("Listed 12 days ago")).toBeInTheDocument();
  });

  it("leads with a photographed project and lists only facts it has", () => {
    const project = (id: string, extra: Partial<ProjectSummary> = {}): ProjectSummary => ({
      id, slug: id, name: `Project ${id}`, builderName: "Builder", possessionStatus: "NEW_LAUNCH", isVerified: false, isFeatured: false,
      priceRangeMin: 5_000_000, priceRangeMax: 12_000_000,
      location: { id: "l", slug: "l", city: "Pune", state: "Maharashtra", locality: "Baner" } as ProjectSummary["location"],
      ...extra,
    });
    render(
      <NewResidentialProjectsSection
        dataset={{ items: [project("one"), project("two", { coverImageUrl: "/api/media/file/p.jpg", reraRegistrationNo: "P521" })], totalCount: 2, dbStatus: "connected" }}
      />,
    );
    const lead = screen.getByRole("article");
    expect(within(lead).getByRole("heading", { name: "Project two" })).toBeInTheDocument();
    expect(within(lead).getByText("P521")).toBeInTheDocument();
    expect(within(lead).getByText("₹50 Lakh to ₹1.2 Cr")).toBeInTheDocument();
    expect(within(lead).queryByText("Homes")).not.toBeInTheDocument();
  });

  it("labels a stock photograph in the spotlight but not an uploaded one", () => {
    const { rerender } = render(<FeaturedPropertySpotlight property={home("a", 1, { media: photo })} />);
    expect(screen.queryByText("Representative image")).not.toBeInTheDocument();
    rerender(<FeaturedPropertySpotlight property={home("a", 1, { media: [{ ...photo[0]!, url: "/images/properties/x.jpg" }] })} />);
    expect(screen.getByText("Representative image")).toBeInTheDocument();
  });

  it("remembers viewed listings in this browser and asks nothing of the server without history", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ items: [{ id: "1", slug: "two", title: "Two BHK in Baner", price: 7_500_000, listingPurposeCode: "BUY", coverImageUrl: null, location: { locality: "Baner", city: "Pune" } }] }),
    });
    vi.stubGlobal("fetch", fetchMock);
    const { container, unmount } = render(<ReturnVisitSection />);
    expect(container).toBeEmptyDOMElement();
    expect(fetchMock).not.toHaveBeenCalled();
    unmount();

    for (const slug of ["one", "two", "three", "two", "four", "five", "<bad>"]) recordRecentlyViewed(slug);
    expect(readRecentlyViewed()).toEqual(["five", "four", "two", "three", "one"]);
    render(<ReturnVisitSection />);
    await waitFor(() => expect(screen.getByRole("link", { name: /Two BHK in Baner/ })).toHaveAttribute("href", "/property/two"));
    fireEvent.click(screen.getByRole("button", { name: "Clear history" }));
    expect(screen.queryByText("Pick up where you left off")).not.toBeInTheDocument();
    expect(readRecentlyViewed()).toEqual([]);
  });

  it("filters questions by topic", () => {
    render(
      <HomepageFaqSection
        items={[
          { id: "1", question: "Do I need an account?", answer: "No.", categoryName: "Buyers" },
          { id: "2", question: "How do I post?", answer: "Use the form.", categoryName: "Owners" },
        ]}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Owners" }));
    expect(screen.queryByText("Do I need an account?")).not.toBeInTheDocument();
    expect(screen.getByText("Use the form.")).toBeInTheDocument();
  });
});
