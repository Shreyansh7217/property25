import * as React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { AuthFlowForm } from "@/components/auth/auth-flow-form";
import { DemoListingPreviewPanel } from "@/components/property/demo-listing-preview";
import {
  ExploreByCategorySection,
  PopularLocalitiesSection,
} from "@/components/property/discovery-sections";
import {
  MARKETPLACE_MEDIA_CATALOG,
  resolveCategoryImage,
  resolveCityImage,
} from "@/lib/constants/media-assets";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
  usePathname: () => "/",
  useSearchParams: () => new URLSearchParams(),
}));

describe("UI/UX Transformation & Curated Media Integrity Tests", () => {
  it("verifies every asset in MARKETPLACE_MEDIA_CATALOG exists on disk under public/", () => {
    for (const asset of MARKETPLACE_MEDIA_CATALOG) {
      const filePath = path.join(process.cwd(), "public", asset.url);
      expect(fs.existsSync(filePath), `Missing image asset: ${asset.url}`).toBe(true);
    }
  });

  it("maps categories and supported Indian cities cleanly while honoring custom overrides and refusing unrelated fallbacks", () => {
    expect(resolveCategoryImage("residential")).toBe("/images/categories/residential-apartments.jpg");
    expect(resolveCategoryImage("commercial")).toBe("/images/categories/commercial-offices.jpg");
    expect(resolveCategoryImage("residential", "https://example.com/custom.jpg")).toBe(
      "https://example.com/custom.jpg"
    );

    expect(resolveCityImage("gurugram")).toBe("/images/cities/gurugram.jpg");
    expect(resolveCityImage("gurgaon")).toBe("/images/cities/gurugram.jpg");
    expect(resolveCityImage("bengaluru")).toBe("/images/cities/bengaluru.jpg");
    expect(resolveCityImage("unknown-small-town")).toBeNull();
  });

  it("renders homepage category and popular city cards with curated architectural images", () => {
    const { container } = render(
      <>
        <ExploreByCategorySection />
        <PopularLocalitiesSection
          dataset={{ items: [], totalCount: 0, dbStatus: "connected" }}
        />
      </>
    );

    // Each photograph sits inside a link that already names it, so its alt text is empty.
    expect(container.querySelectorAll("a img").length).toBeGreaterThanOrEqual(8);
  });

  it("renders interactive role selection cards in AuthFlowForm registration mode", () => {
    render(
      <AuthFlowForm
        mode="register"
        title="Create your account"
        summary="Unified test summary"
      />
    );

    fireEvent.click(screen.getByRole("button", {name:/Property Lister Post properties/}));
    const brokerRadio = screen.getByRole("radio", { name: /Broker/i });
    const ownerRadio = screen.getByRole("radio", { name: /Self Owner/i });

    expect(screen.queryByRole("radio", { name: /Buyer/i })).not.toBeInTheDocument();
    expect(screen.getAllByRole("radio")).toHaveLength(2);
    expect(brokerRadio).toHaveAttribute("aria-checked", "false");
    fireEvent.click(brokerRadio);
    expect(brokerRadio).toHaveAttribute("aria-checked", "true");
    expect(screen.getByPlaceholderText("+91 98765 43210")).toBeInTheDocument();
    expect(screen.getByLabelText(/Agency name/i)).toBeInTheDocument();

    fireEvent.click(ownerRadio);
    expect(ownerRadio).toHaveAttribute("aria-checked", "true");
    expect(screen.getByLabelText(/Preferred city/i)).toBeInTheDocument();
  });

  it("keeps isolated demo cards hidden behind explicit toggle with disabled enquiries", () => {
    render(<DemoListingPreviewPanel />);
    const toggle = screen.getByRole("button", { name: /Preview Card Design/i });
    expect(screen.queryByText(/Sample \/ Demo Preview/i)).not.toBeInTheDocument();

    fireEvent.click(toggle);
    expect(screen.getAllByText(/Sample \/ Demo Preview/i).length).toBe(6);
    expect(screen.getAllByText("Inspect Sample Card").length).toBe(6);
    expect(screen.queryByRole("button", { name: /Save/i })).not.toBeInTheDocument();
  });
});
