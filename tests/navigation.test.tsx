import * as React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: vi.fn(),
  }),
  usePathname: () => "/",
  useSearchParams: () => new URLSearchParams(),
}));

describe("Navigation & Footer Integrity Tests (Prompt 02)", () => {
  it("renders SiteHeader with brand wordmark, city selector, category links, and real account entry points", () => {
    render(<SiteHeader />);

    expect(screen.getByRole("link", { name: "property25 — Home" })).toBeInTheDocument();
    expect(
      screen.getByRole("combobox", { name: "Global City Selector" })
    ).toBeInTheDocument();

    expect(screen.getByRole("link", { name: "Buy" })).toHaveAttribute(
      "href",
      "/search?intent=buy"
    );
    expect(screen.getByRole("link", { name: "Rent" })).toHaveAttribute(
      "href",
      "/search?intent=rent"
    );
    expect(screen.getByRole("link", { name: "New Projects" })).toHaveAttribute(
      "href",
      "/search?intent=projects"
    );
    expect(screen.getByRole("link", { name: "Commercial" })).toHaveAttribute(
      "href",
      "/search?intent=commercial"
    );
    expect(
      screen.getByRole("link", { name: "PG / Co-living" })
    ).toHaveAttribute("href", "/search?intent=pg");
    expect(
      screen.getByRole("link", { name: "Plots / Land" })
    ).toHaveAttribute("href", "/search?intent=plots");
    expect(
      screen.getByRole("link", { name: "Property Services" })
    ).toHaveAttribute("href", "/#property-services");

    expect(screen.getByRole("link", { name: "Log in" })).toHaveAttribute("href", "/login");
    expect(document.querySelector('a[href="/post-property"]')).toBeInTheDocument();
  });

  it("opens the mobile navigation drawer when clicking the mobile menu button", () => {
    render(<SiteHeader />);

    const mobileTrigger = screen.getByRole("button", {
      name: "Open main navigation menu",
    });
    fireEvent.click(mobileTrigger);

    expect(screen.getByRole("navigation", { name: "Mobile Marketplace Navigation" })).toBeInTheDocument();
  });

  it("renders all 5 required footer columns (Explore, Company, Services, Help, Legal)", () => {
    render(<SiteFooter />);

    expect(
      screen.getByRole("heading", { name: "Explore" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Company" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Services" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Help" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Legal" })
    ).toBeInTheDocument();
  });
});
