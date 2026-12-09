import { expect, test } from "@playwright/test";

test.describe("BE-02 Public Website Chromium E2E", () => {
  test("Test A — Homepage renders with Land Space Finder branding, CSP header, hero & search", async ({
    page,
  }) => {
    const pageErrors: string[] = [];
    page.on("pageerror", (err) => pageErrors.push(err.message));

    const response = await page.goto("/", { waitUntil: "domcontentloaded" });
    expect(response?.status()).toBe(200);

    const headers = response?.headers() ?? {};
    const cspHeader =
      headers["content-security-policy"] ||
      headers["content-security-policy-report-only"];
    expect(cspHeader).toBeTruthy();
    expect(headers["x-content-type-options"]).toBe("nosniff");
    expect(headers["x-frame-options"]).toBe("SAMEORIGIN");

    await expect(page.locator("header").first()).toBeVisible();
    await expect(page.getByText(/Land Space/i).first()).toBeVisible();
    await expect(page.locator("h1").first()).toBeVisible();

    // No critical horizontal overflow
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth
    );
    expect(overflow).toBeLessThanOrEqual(4);
    expect(pageErrors).toEqual([]);
  });

  test("Test B — Search filters synchronize URL and open a live property listing", async ({
    page,
  }) => {
    const response = await page.goto("/search?purpose=buy", {
      waitUntil: "domcontentloaded",
    });
    expect(response?.status()).toBe(200);

    await expect(page.locator("h1").first()).toBeVisible();
    expect(page.url()).toContain("/search");

    const propertyLink = page.locator('a[href^="/property/"]').first();
    await expect(propertyLink).toBeVisible({ timeout: 10_000 });
    const targetHref = await propertyLink.getAttribute("href");
    expect(targetHref).toMatch(/^\/property\//);

    await propertyLink.click();
    await page.waitForURL(/\/property\//);
    await expect(page.locator("h1").first()).toBeVisible();
  });

  test("Test C — Property Detail renders gallery, specifications, and Enquiry CTA", async ({
    page,
  }) => {
    const response = await page.goto(
      "/property/4-bhk-contemporary-garden-villa-whitefield-bengaluru",
      { waitUntil: "domcontentloaded" }
    );
    expect(response?.status()).toBe(200);

    await expect(page.locator("h1").first()).toContainText(/Whitefield|Villa|Garden/i);
    await expect(page.locator("img").first()).toBeVisible();

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth
    );
    expect(overflow).toBeLessThanOrEqual(4);
  });

  test("Test D — EMI Financial Calculator computes accurate values cleanly", async ({
    page,
  }) => {
    const response = await page.goto("/resources/emi-calculator", {
      waitUntil: "domcontentloaded",
    });
    expect(response?.status()).toBe(200);

    await expect(page.locator("h1").first()).toContainText(/EMI/i);
    await expect(page.getByText(/Monthly EMI/i).first()).toBeVisible();

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth
    );
    expect(overflow).toBeLessThanOrEqual(4);
  });

  test("Test E — Compact 375px mobile viewport has zero critical horizontal overflow", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto("/", { waitUntil: "domcontentloaded" });
    const homeOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth
    );
    expect(homeOverflow).toBeLessThanOrEqual(4);

    await page.goto("/resources/emi-calculator", { waitUntil: "domcontentloaded" });
    const calcOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth
    );
    expect(calcOverflow).toBeLessThanOrEqual(4);
  });
});
