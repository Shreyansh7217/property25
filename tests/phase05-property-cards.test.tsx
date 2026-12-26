import * as React from "react";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CompareProvider } from "@/components/compare/compare-context";
import { PropertyCard } from "@/components/property/property-card";
import { PropertyMediaAccessProvider } from "@/components/property/property-media-access";
import { SavedPropertiesProvider, useSavedPropertiesOptional } from "@/components/property/saved-properties-context";
import { formatFloor, formatPostedDate, resolveCardSpecifications } from "@/lib/property/card-specs";
import { protectedPhotoUrl, resolveCardMedia, resolveIllustrationKind } from "@/lib/property/listing-media";
import type { PropertySummary } from "@/types";

const PRIVATE_PHOTO = { url: "/images/illustrations/apartment.webp", altText: "Living room", isIllustration: true };

const HOME: PropertySummary = {
  id: "home-1",
  slug: "home-1",
  referenceCode: "P25-1",
  title: "3 BHK near the lake",
  transactionType: "BUY",
  category: "RESIDENTIAL",
  propertyType: "APARTMENT",
  propertyTypeName: "Apartment",
  status: "ACTIVE",
  price: 12_500_000,
  isPriceNegotiable: false,
  bedrooms: 3,
  floorNumber: 0,
  totalFloors: 12,
  possessionStatus: "READY_TO_MOVE",
  isVerified: false,
  isFeatured: false,
  isExclusive: false,
  location: { id: "l", slug: "l", city: "Pune", state: "Maharashtra", locality: "Baner" },
  media: [
    { id: "m1", isPrimary: true, ...PRIVATE_PHOTO },
    { id: "m2", isPrimary: false, ...PRIVATE_PHOTO },
  ],
  listerName: "Property Owner",
  listerType: "OWNER",
};

const PLOT: PropertySummary = {
  ...HOME,
  id: "plot-1",
  title: "Corner plot",
  category: "PLOT_LAND",
  transactionType: "PLOT",
  propertyType: "RESIDENTIAL_PLOT",
  propertyTypeName: "Residential Plot",
  bedrooms: null,
  floorNumber: null,
  plotAreaSqft: 2400,
  media: [],
};

describe("listing photos", () => {
  it("picks a drawing from the recorded type name before the older enum", () => {
    expect(resolveIllustrationKind(HOME)).toBe("apartment");
    expect(resolveIllustrationKind(PLOT)).toBe("plot");
    expect(resolveIllustrationKind({ ...HOME, propertyTypeName: "Industrial Shed" })).toBe("warehouse");
    expect(resolveIllustrationKind({ ...HOME, propertyTypeName: "Showroom" })).toBe("retail");
    expect(resolveIllustrationKind({ propertyTypeName: null, propertyType: "VILLA" })).toBe("house");
  });

  it("only hands photos to people who may load them", () => {
    expect(resolveCardMedia(HOME.media, "login")).toEqual({ photos: [], lockedCount: 2 });
    expect(resolveCardMedia(HOME.media, "phone").lockedCount).toBe(2);
    expect(resolveCardMedia(HOME.media, "full").photos).toHaveLength(2);
    expect(protectedPhotoUrl("m1", 480)).toBe("/api/property-media/m1?w=480");
  });

  it("tells each visitor why they see a drawing", () => {
    const { rerender } = render(<PropertyCard property={HOME} />);
    expect(screen.getByText("2 photos · Sign in to view")).toBeInTheDocument();
    expect(screen.getByAltText(/Illustration of an apartment building, not a photo of this listing/)).toBeInTheDocument();
    expect(document.querySelector('img[src*="property-media"]')).toBeNull();

    rerender(
      <PropertyMediaAccessProvider access="phone">
        <PropertyCard property={HOME} />
      </PropertyMediaAccessProvider>
    );
    expect(screen.getByText("2 photos · Add your mobile number to view")).toBeInTheDocument();

    rerender(<PropertyCard property={PLOT} />);
    expect(screen.getByText("No photos added yet")).toBeInTheDocument();
  });

  it("loads one real photo at a time for a verified visitor", () => {
    render(
      <PropertyMediaAccessProvider access="full">
        <PropertyCard property={HOME} />
      </PropertyMediaAccessProvider>
    );
    expect(document.querySelectorAll('img[src*="property-media"]')).toHaveLength(1);
    fireEvent.click(screen.getByRole("button", { name: /Next property photo/i }));
    expect(document.querySelector('img[src^="/api/property-media/m2"]')).not.toBeNull();
    fireEvent.error(document.querySelector('img[src^="/api/property-media/m2"]')!);
    expect(screen.getByText("Photo could not be loaded")).toBeInTheDocument();
  });
});

describe("card facts", () => {
  it("names the lister once and hides move-in status where it means nothing", () => {
    const { rerender } = render(<PropertyCard property={HOME} />);
    expect(screen.getByText("Listed by owner")).toBeInTheDocument();
    expect(screen.queryByText("Property Owner")).not.toBeInTheDocument();
    expect(screen.getByText("Ready to Move")).toBeInTheDocument();

    rerender(<PropertyCard property={PLOT} />);
    expect(screen.queryByText("Ready to Move")).not.toBeInTheDocument();

    rerender(
      <PropertyCard
        property={{ ...HOME, listerType: "BUILDER", listerName: "Acme", organizationName: "Acme", organizationSlug: "acme" }}
      />
    );
    expect(screen.getByRole("link", { name: "Acme" })).toHaveAttribute("href", "/developers/acme");
    expect(screen.getByText("Developer")).toBeInTheDocument();
  });

  it("formats floors and dates in plain words", () => {
    expect(formatFloor(0, 12)).toBe("Ground Floor");
    expect(formatFloor(-1)).toBe("Basement");
    expect(formatFloor(4, 12)).toBe("Floor 4 of 12");
    expect(resolveCardSpecifications(HOME).find((spec) => spec.key === "floor")?.value).toBe("Ground Floor");
    const now = new Date("2026-12-26T10:00:00Z");
    expect(formatPostedDate("2026-12-26T01:00:00Z", now)).toBe("Posted today");
    expect(formatPostedDate("2026-12-23T01:00:00Z", now)).toBe("Posted 3 days ago");
    expect(formatPostedDate("2026-10-01T01:00:00Z", now)).toBe("Posted 1 Oct 2026");
    expect(formatPostedDate(null, now)).toBeNull();
  });
});

describe("saving and comparing", () => {
  beforeEach(() => window.localStorage.clear());
  afterEach(() => vi.restoreAllMocks());

  function Count() {
    return <output>{useSavedPropertiesOptional()?.count}</output>;
  }

  it("puts the heart back when the server refuses the save", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response("{}", { status: 500 }));
    render(
      <SavedPropertiesProvider mode="account">
        <PropertyCard property={HOME} />
        <Count />
      </SavedPropertiesProvider>
    );
    fireEvent.click(screen.getByRole("button", { name: `Save ${HOME.title}` }));
    expect(screen.getByRole("status")).toHaveTextContent("1");
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("0"));
    expect(screen.getByRole("button", { name: `Save ${HOME.title}` })).toHaveAttribute("aria-pressed", "false");
  });

  it("sends one request for rapid clicks", async () => {
    const request = vi.spyOn(globalThis, "fetch").mockImplementation(async () => new Response("{}", { status: 201 }));
    render(
      <SavedPropertiesProvider mode="account">
        <PropertyCard property={HOME} />
      </SavedPropertiesProvider>
    );
    const heart = screen.getByRole("button", { name: `Save ${HOME.title}` });
    fireEvent.click(heart);
    fireEvent.click(heart);
    await act(async () => {});
    expect(request).toHaveBeenCalledTimes(1);
  });

  it("moves a guest's saved homes to the account after sign-in, once", async () => {
    const guest = render(
      <CompareProvider>
        <SavedPropertiesProvider mode="guest">
          <PropertyCard property={HOME} />
          <Count />
        </SavedPropertiesProvider>
      </CompareProvider>
    );
    fireEvent.click(screen.getByRole("button", { name: `Save ${HOME.title}` }));
    expect(screen.getByRole("status")).toHaveTextContent("1");
    guest.unmount();
    // Nothing private is left in the browser: the stored picture is the drawing.
    expect(window.localStorage.getItem("lsf_browser_shortlist_v1")).not.toContain("property-media");

    const request = vi.spyOn(globalThis, "fetch").mockImplementation(async () => new Response("{}", { status: 201 }));
    render(
      <CompareProvider>
        <SavedPropertiesProvider mode="account">
          <Count />
        </SavedPropertiesProvider>
      </CompareProvider>
    );
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("1"));
    expect(request).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(window.localStorage.getItem("lsf_browser_shortlist_v1")).toBe("[]"));
  });

  it("shares one compare list between cards and offers no heart when saving is off", () => {
    render(
      <CompareProvider>
        <SavedPropertiesProvider mode="off">
          <PropertyCard property={HOME} />
          <PropertyCard property={HOME} variant="list" />
        </SavedPropertiesProvider>
      </CompareProvider>
    );
    fireEvent.click(screen.getAllByRole("button", { name: `Add ${HOME.title} to comparison` })[0]!);
    expect(screen.getAllByRole("button", { name: `Remove ${HOME.title} from comparison` })).toHaveLength(2);
    expect(screen.queryByRole("button", { name: `Save ${HOME.title}` })).not.toBeInTheDocument();
  });
});
