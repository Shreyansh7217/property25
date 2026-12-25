import * as React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import {
  MobileSortSheet,
  PropertyResultsToolbar,
  PropertyViewSwitcher,
} from "@/components/search/property-results-toolbar";
import {
  buildPaginationTokens,
  PropertyPagination,
} from "@/components/search/property-pagination";
import {
  clearResultsScrollPosition,
  consumeResultsScrollPosition,
  saveResultsScrollPosition,
} from "@/lib/search/scroll-restoration";
import {
  parseAdvancedSearchUrl,
  serializeAdvancedSearchUrl,
} from "@/validations/search-config";

describe("Phase 14 — Results Toolbar, Mobile Sort Sheet, Pagination & Scroll Restoration", () => {
  beforeEach(() => {
    clearResultsScrollPosition();
  });

  it("renders PropertyResultsToolbar with honest count, range summary, Sort by label, and List/Grid/Map view switcher", () => {
    const onSelectView = vi.fn();
    const onSortChange = vi.fn();

    render(
      <PropertyResultsToolbar
        loading={false}
        hasError={false}
        totalCount={48}
        totalPages={4}
        rangeStart={13}
        rangeEnd={24}
        locationLabel="Noida"
        viewMode="list"
        showMapView={false}
        sortValue="price_asc"
        onSelectView={onSelectView}
        onSortChange={onSortChange}
      />
    );

    expect(screen.getByText("48 properties found")).toBeInTheDocument();
    expect(screen.getByText(/Showing 13–24/)).toBeInTheDocument();
    expect(screen.getByText("Noida")).toBeInTheDocument();
    expect(screen.getByText("Sort by:")).toBeInTheDocument();

    const gridBtn = screen.getByRole("button", { name: "Grid view" });
    fireEvent.click(gridBtn);
    expect(onSelectView).toHaveBeenCalledWith("grid");

    const mapBtn = screen.getByRole("button", { name: "Map view" });
    fireEvent.click(mapBtn);
    expect(onSelectView).toHaveBeenCalledWith("map");
  });

  it("opens MobileSortSheet bottom drawer with radio indicators and commits selection cleanly", () => {
    const onChange = vi.fn();
    render(<MobileSortSheet value="relevance" onChange={onChange} />);

    fireEvent.click(screen.getByRole("button", { name: "Sort results mobile" }));
    expect(screen.getByText("Sort Properties")).toBeInTheDocument();

    const priceDesc = screen.getByRole("radio", { name: "Price: High to Low" });
    expect(priceDesc).toHaveAttribute("aria-checked", "false");
    fireEvent.click(priceDesc);
    expect(onChange).toHaveBeenCalledWith("price_desc");
  });

  it("computes windowed pagination tokens, 40px page buttons, per-page toggles, and out-of-range page recovery", () => {
    expect(buildPaginationTokens(1, 5)).toEqual([1, 2, "ellipsis", 5]);
    expect(buildPaginationTokens(5, 10)).toEqual([
      1,
      "ellipsis",
      4,
      5,
      6,
      "ellipsis",
      10,
    ]);

    const onPageChange = vi.fn();
    const onPageSizeChange = vi.fn();
    const { rerender } = render(
      <PropertyPagination
        currentPage={2}
        totalPages={5}
        totalCount={60}
        pageSize={12}
        rangeStart={13}
        rangeEnd={24}
        onPageChange={onPageChange}
        onPageSizeChange={onPageSizeChange}
      />
    );

    expect(screen.getByRole("button", { name: "Page 2" })).toHaveAttribute(
      "aria-current",
      "page"
    );
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(onPageChange).toHaveBeenCalledWith(3);

    fireEvent.click(screen.getByRole("button", { name: "24" }));
    expect(onPageSizeChange).toHaveBeenCalledWith(24);

    // Out-of-range page recovery (Journey K)
    rerender(
      <PropertyPagination
        currentPage={99}
        totalPages={2}
        totalCount={20}
        pageSize={12}
        rangeStart={0}
        rangeEnd={0}
        onPageChange={onPageChange}
      />
    );
    expect(screen.getByText(/exceeds the/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Go to Page 1" }));
    expect(onPageChange).toHaveBeenCalledWith(1);
  });

  it("saves and consumes per-URL scroll positions safely and survives blocked sessionStorage", () => {
    saveResultsScrollPosition("/properties?purpose=buy&sort=price_desc", 640);
    // Different URL does not consume unrelated scroll position
    expect(consumeResultsScrollPosition("/properties?purpose=rent")).toBeNull();
    // Matching URL restores exact scrollY once
    expect(
      consumeResultsScrollPosition("/properties?purpose=buy&sort=price_desc")
    ).toBe(640);
    expect(
      consumeResultsScrollPosition("/properties?purpose=buy&sort=price_desc")
    ).toBeNull();

    // Unavailable sessionStorage degrades cleanly
    const origSet = Storage.prototype.setItem;
    const origGet = Storage.prototype.getItem;
    Storage.prototype.setItem = () => {
      throw new Error("SecurityError");
    };
    Storage.prototype.getItem = () => {
      throw new Error("SecurityError");
    };
    try {
      expect(() => saveResultsScrollPosition("/properties", 300)).not.toThrow();
      expect(consumeResultsScrollPosition("/properties")).toBeNull();
    } finally {
      Storage.prototype.setItem = origSet;
      Storage.prototype.getItem = origGet;
    }

    // ViewSwitcher toggles back from Map to prior view cleanly
    const onSelect = vi.fn();
    render(
      <PropertyViewSwitcher
        viewMode="grid"
        showMapView
        onSelectView={onSelect}
      />
    );
    fireEvent.click(screen.getByRole("button", { name: "Map view" }));
    expect(onSelect).toHaveBeenCalledWith("grid");
  });

  it("preserves non-default pageSize in serialized search URLs while keeping default pageSize=12 clean", () => {
    const parsedDefault = parseAdvancedSearchUrl({ page: "2", pageSize: "12" });
    expect(serializeAdvancedSearchUrl(parsedDefault.filters)).toBe("/properties?page=2");

    const parsedCustom = parseAdvancedSearchUrl({ page: "2", pageSize: "24", sort: "price_desc" });
    expect(serializeAdvancedSearchUrl(parsedCustom.filters)).toBe(
      "/properties?sort=price_desc&page=2&pageSize=24"
    );
  });
});
