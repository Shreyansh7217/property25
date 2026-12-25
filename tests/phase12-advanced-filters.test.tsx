import * as React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ActiveFilterChips } from "@/components/search/active-filter-chips";
import { AdvancedFilterPanel } from "@/components/search/advanced-filter-panel";
import { AreaRangeFilter } from "@/components/search/area-range-filter";
import { BudgetRangeFilter } from "@/components/search/budget-range-filter";
import {
  BUY_BUDGET_QUICK_RANGES,
  RENT_BUDGET_QUICK_RANGES,
  buildOfflineSearchFilters,
} from "@/modules/search/filter-resolver";
import type { PublicPropertyTypeDto } from "@/modules/taxonomy/service";
import { parseAdvancedSearchUrl } from "@/validations/search-config";

const samplePropertyTypes: PublicPropertyTypeDto[] = [
  {
    id: "pt-apt",
    categoryId: "cat-res",
    categoryCode: "RESIDENTIAL",
    categorySlug: "residential",
    categoryName: "Residential",
    code: "APARTMENT",
    name: "Apartment / Flat",
    slug: "apartment",
    description: null,
    icon: "Building2",
    imageUrl: null,
    legacyPropertyType: "APARTMENT",
    supportsNewProjects: true,
    schemaVersion: 1,
    displayOrder: 1,
    contextCategoryCodes: [],
    allowedPurposes: [],
  },
  {
    id: "pt-villa",
    categoryId: "cat-res",
    categoryCode: "RESIDENTIAL",
    categorySlug: "residential",
    categoryName: "Residential",
    code: "VILLA",
    name: "Independent Villa",
    slug: "villa",
    description: null,
    icon: "Home",
    imageUrl: null,
    legacyPropertyType: "VILLA",
    supportsNewProjects: true,
    schemaVersion: 1,
    displayOrder: 2,
    contextCategoryCodes: [],
    allowedPurposes: [],
  },
];

describe("Phase 12 — Advanced Property Filtering, Budget, Area, Property Types & Active Chips", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("BudgetRangeFilter validates inverted min > max without emitting invalid ranges and supports SALE & RENT presets", async () => {
    const onChange = vi.fn();
    const { rerender } = render(
      <BudgetRangeFilter
        isRental={false}
        minPrice={undefined}
        maxPrice={undefined}
        quickSelectRanges={BUY_BUDGET_QUICK_RANGES}
        idPrefix="test-sale"
        onChange={onChange}
      />
    );

    expect(screen.getByText("Any purchase budget")).toBeInTheDocument();

    // Selecting a preset commits exact INR bounds immediately
    fireEvent.click(screen.getByRole("button", { name: "₹1 Cr – ₹2 Cr" }));
    expect(onChange).toHaveBeenCalledWith({
      minPrice: 10_000_000,
      maxPrice: 20_000_000,
    });

    // Inverted manual numeric input triggers accessible alert and does NOT commit invalid range
    onChange.mockClear();
    const minInput = screen.getByLabelText("Minimum budget in INR");
    const maxInput = screen.getByLabelText("Maximum budget in INR");
    fireEvent.change(minInput, { target: { value: "30000000" } });
    fireEvent.change(maxInput, { target: { value: "10000000" } });

    expect(
      screen.getByRole("alert")
    ).toHaveTextContent(/Maximum budget must be greater than or equal to minimum budget/i);
    expect(screen.getByText("₹3 Cr")).toBeInTheDocument();
    expect(screen.getByText("₹1 Cr")).toBeInTheDocument();

    // Wait past debounce window to ensure invalid range was never committed
    await new Promise((r) => setTimeout(r, 420));
    expect(onChange).not.toHaveBeenCalled();

    // Rental domain switches to monthly tariff wording & presets
    rerender(
      <BudgetRangeFilter
        isRental={true}
        minPrice={15_000}
        maxPrice={35_000}
        quickSelectRanges={RENT_BUDGET_QUICK_RANGES}
        idPrefix="test-rent"
        onChange={onChange}
      />
    );
    expect(screen.getByText("₹15,000/mo – ₹35,000/mo")).toBeInTheDocument();
  });

  it("AreaRangeFilter converts non-SQFT units transparently and locks Plot Area basis for plots", () => {
    const onChange = vi.fn();
    const { rerender } = render(
      <AreaRangeFilter
        supportsPlot={false}
        areaMetric="carpet"
        areaUnit="SQYD"
        minArea={200}
        maxArea={400}
        quickSelectRanges={[]}
        onChange={onChange}
      />
    );

    // 200 Sq. Yd. * 9 = 1,800 sq.ft., 400 * 9 = 3,600 sq.ft.
    expect(screen.getByText(/Equivalent: 1,800 – 3,600 sq\.ft\./i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Built-up Area" }));
    expect(onChange).toHaveBeenCalledWith({ areaMetric: "built_up" });

    // Plot mode locks measurement basis to Plot Area and exposes Hectares
    rerender(
      <AreaRangeFilter
        supportsPlot={true}
        areaMetric="plot"
        areaUnit="SQFT"
        minArea={undefined}
        maxArea={undefined}
        quickSelectRanges={[]}
        onChange={onChange}
      />
    );
    expect(screen.getByText("Basis: Plot Area")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Hectares" })).toBeInTheDocument();
  });

  it("AdvancedFilterPanel supports multi-select Property Types, individual group reset, Level 3 disclosure, and schema error recovery", async () => {
    const onChange = vi.fn();
    const onRetrySchema = vi.fn();
    const initialFilters = parseAdvancedSearchUrl({
      purpose: "buy",
      category: "residential",
      bhk: "3",
    }).filters;
    const schema = buildOfflineSearchFilters("residential", null, "BUY");

    render(
      <AdvancedFilterPanel
        filters={initialFilters}
        schema={schema}
        propertyTypes={samplePropertyTypes}
        idPrefix="unit-desktop"
        schemaError="Could not refresh category filters."
        onRetrySchema={onRetrySchema}
        onChange={onChange}
      />
    );

    // Recoverable schema error banner renders retry control
    fireEvent.click(screen.getByRole("button", { name: /Retry loading category filters/i }));
    expect(onRetrySchema).toHaveBeenCalledTimes(1);

    // Multi-select Property Type checkbox emits `types: ["apartment"]`
    fireEvent.click(screen.getByText("Apartment / Flat"));
    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({ types: ["apartment"], page: 1 })
    );

    // Resetting ONLY BHK Configuration leaves other criteria untouched
    onChange.mockClear();
    fireEvent.click(screen.getByRole("button", { name: "Reset BHK Configuration" }));
    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({ bhk: [], page: 1 })
    );

    // Progressive Level 3 disclosure expands advanced filters (e.g., Amenities & Facilities)
    expect(screen.queryByText("Amenities & Facilities")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /More Filters/i }));
    await waitFor(() => {
      expect(screen.getByText("Amenities & Facilities")).toBeInTheDocument();
    });
  });

  it("ActiveFilterChips truncates overflow cleanly via +N more and supports individual chip removal", () => {
    const onRemoveChip = vi.fn();
    const onClearAll = vi.fn();
    const chips = [
      { id: "c1", key: "city", label: "Gurugram" },
      { id: "c2", key: "types", value: "apartment", label: "Apartment" },
      { id: "c3", key: "budget", label: "₹1 Cr – ₹2 Cr" },
      { id: "c4", key: "bhk:3", key2: "bhk", label: "3 BHK" },
      { id: "c5", key: "furnishing:SEMI_FURNISHED", label: "Semi Furnished" },
    ].map((c) => ({ id: c.id, key: c.key, value: c.value, label: c.label }));

    render(
      <ActiveFilterChips
        chips={chips}
        maxVisibleChips={3}
        onRemoveChip={onRemoveChip}
        onClearAll={onClearAll}
      />
    );

    expect(screen.getByText("Active (5)")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "+2 more" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Remove Semi Furnished filter" })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "+2 more" }));
    expect(screen.getByRole("button", { name: "Remove Semi Furnished filter" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Remove Semi Furnished filter" }));
    expect(onRemoveChip).toHaveBeenCalledWith(chips[4]);
  });
});
