import { expect, test } from "@playwright/test";

test.describe("BE-05 Phase 45 — Real Interactive Property Maps, Locality Maps, Compare & Failure Recovery", () => {
  test("Journey A & B — /search & /properties switch to real Leaflet street map, display published markers, preview & polygon draw control", async ({
    page,
  }) => {
    // 1. Open /search and switch to Map View
    await page.goto("/search?intent=buy", { waitUntil: "networkidle" });
    await page.getByRole("button", { name: "Map view" }).click();

    const searchMap = page.getByTestId("lsf-leaflet-map");
    await expect(searchMap).toBeVisible({ timeout: 15000 });
    await expect(page.locator(".leaflet-tile").first()).toBeVisible({ timeout: 15000 });

    // Verify published property preview card renders & links to real Property Detail
    const preview = page.getByTestId("property-map-preview");
    await expect(preview).toBeVisible({ timeout: 10000 });
    await expect(preview.getByRole("link", { name: /View Details/i })).toBeVisible();

    // 2. Open /properties with Map View and verify draw polygon control + zoom controls
    await page.goto("/properties?view=map", { waitUntil: "networkidle" });
    await expect(page.getByTestId("lsf-leaflet-map")).toBeVisible({ timeout: 15000 });

    // Start polygon draw mode -> guidance appears -> cancel cleanly
    const drawBtn = page.getByRole("button", { name: /Draw search area on map/i });
    await drawBtn.click();
    await expect(page.getByText(/Tap map to add area points/i)).toBeVisible();
    await page.getByRole("button", { name: /^Cancel$/i }).click();
    await expect(page.getByText(/Tap map to add area points/i)).toHaveCount(0);

    // Return cleanly to List View preserving listings
    await page.getByRole("button", { name: /List View/i }).first().click();
    await expect(page.locator('[data-view-mode="list"]')).toBeVisible();
  });

  test("Journey C & D — Locality real street map + honest POI provider notice & Property Detail privacy zone map", async ({
    page,
  }) => {
    // Locality Intelligence Map
    await page.goto("/cities/bengaluru/whitefield-bengaluru", {
      waitUntil: "networkidle",
    });
    await expect(page.getByTestId("lsf-leaflet-map")).toBeVisible({ timeout: 15000 });
    await expect(page.getByText("Approximate Locality Precision")).toBeVisible();

    // Toggling Transit shows honest unconfigured notice (zero fabricated stations)
    await page.getByRole("button", { name: /^Transit/i }).first().click();
    await expect(
      page.getByText(/require a licensed places\/transit provider and are not simulated/i)
    ).toBeVisible();

    // Property Detail Map with ~450m privacy zone
    await page.goto("/property/4-bhk-contemporary-garden-villa-whitefield-bengaluru", {
      waitUntil: "networkidle",
    });
    await expect(page.getByTestId("lsf-leaflet-map")).toBeVisible({ timeout: 15000 });
    await expect(page.getByText(/Shaded ~450 m zone/i)).toBeVisible();

    // Expand & collapse larger map
    await page.getByRole("button", { name: /View Larger Map/i }).click();
    await expect(page.getByRole("button", { name: /Compact Map/i })).toBeVisible();
  });

  test("Journey F — Simulated map tile CDN failure degrades gracefully while keeping List View usable", async ({
    page,
  }) => {
    await page.route("https://*.basemaps.cartocdn.com/**", (route) => route.abort());
    await page.route("https://api.maptiler.com/**", (route) => route.abort());
    await page.route("https://tile.openstreetmap.org/**", (route) => route.abort());

    await page.goto("/properties?view=map", { waitUntil: "networkidle" });
    await expect(page.getByTestId("lsf-leaflet-map")).toBeVisible({ timeout: 15000 });
    await expect(page.getByTestId("map-tile-fallback-banner")).toBeVisible({
      timeout: 15000,
    });

    // User can still switch back to List View and browse genuine listings seamlessly
    await page.getByRole("button", { name: /List View/i }).first().click();
    await expect(page.locator('[data-view-mode="list"]')).toBeVisible();
  });
});
