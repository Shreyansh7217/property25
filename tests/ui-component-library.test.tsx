import * as React from "react";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import ComponentShowroomPage from "@/app/design-system/showroom/page";
import { Button } from "@/components/ui/button";
import { IconButton } from "@/components/ui/icon-button";
import { OtpInputGroup } from "@/components/ui/otp-input-group";
import { SearchableCombobox } from "@/components/ui/searchable-combobox";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { AccordionGroup } from "@/components/ui/accordion-group";
import {
  AdvancedFilterPanelFoundation,
  BudgetRange,
  ConfigurationSelector,
  FilterChipBar,
  TransactionTabs,
} from "@/components/filters";
import { EnquiryFormFoundation } from "@/components/forms";
import {
  FullscreenGallery,
  ImageCarousel,
  PropertyPrice,
  PropertySpecificationList,
  WishlistButton,
} from "@/components/marketplace";
import {
  MarketplaceLocationAutocomplete,
  type MarketplaceLocationOption,
} from "@/components/search/marketplace-location-autocomplete";

describe("Property25 reusable UI component library (Phase 05)", () => {
  it("enforces Button loading/disabled safety and IconButton active semantics", () => {
    const onClick = vi.fn();
    render(
      <>
        <Button variant="primary" size="search" loading loadingText="Searching..." onClick={onClick}>
          Search
        </Button>
        <IconButton label="Save property" active onClick={onClick}>
          <span>Heart</span>
        </IconButton>
      </>
    );

    const busyBtn = screen.getByRole("button", { name: "Searching..." });
    expect(busyBtn).toBeDisabled();
    expect(busyBtn).toHaveAttribute("aria-busy", "true");
    fireEvent.click(busyBtn);
    expect(onClick).not.toHaveBeenCalled();

    const iconBtn = screen.getByRole("button", { name: "Save property" });
    expect(iconBtn).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(iconBtn);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("handles OtpInputGroup 6-digit paste distribution, numeric filtering, and completion", () => {
    const onComplete = vi.fn();
    render(<OtpInputGroup length={6} onComplete={onComplete} />);

    const firstSlot = screen.getByRole("textbox", { name: "Digit 1 of 6" });
    fireEvent.paste(firstSlot, {
      clipboardData: { getData: () => "48-29-15" },
    });

    expect(screen.getByRole("textbox", { name: "Digit 1 of 6" })).toHaveValue("4");
    expect(screen.getByRole("textbox", { name: "Digit 6 of 6" })).toHaveValue("5");
    expect(onComplete).toHaveBeenCalledWith("482915");
  });

  it("supports SearchableCombobox keyboard Arrow/Enter selection and Escape close", () => {
    const onChange = vi.fn();
    render(
      <SearchableCombobox
        ariaLabel="Property type"
        options={[
          { value: "APARTMENT", label: "Residential Apartment" },
          { value: "VILLA", label: "Independent Villa" },
          { value: "PLOT", label: "Residential Plot" },
        ]}
        onValueChange={onChange}
      />
    );

    const input = screen.getByRole("combobox", { name: "Property type" });
    fireEvent.focus(input);
    fireEvent.keyDown(input, { key: "ArrowDown" });
    fireEvent.keyDown(input, { key: "Enter" });
    expect(onChange).toHaveBeenCalledWith("VILLA", expect.objectContaining({ value: "VILLA" }));

    fireEvent.focus(input);
    expect(screen.getByRole("listbox")).toBeInTheDocument();
    fireEvent.keyDown(input, { key: "Escape" });
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
  });

  it("prevents stale async responses from overwriting fresh MarketplaceLocationAutocomplete results", async () => {
    vi.useFakeTimers();
    try {
      let resolveSlow!: (rows: readonly MarketplaceLocationOption[]) => void;
      let resolveFast!: (rows: readonly MarketplaceLocationOption[]) => void;

      const fetchSuggestions = vi.fn((query: string) => {
        if (query === "Ben") {
          return new Promise<readonly MarketplaceLocationOption[]>((res) => {
            resolveSlow = res;
          });
        }
        return new Promise<readonly MarketplaceLocationOption[]>((res) => {
          resolveFast = res;
        });
      });

      const onSelected = vi.fn();
      render(
        <MarketplaceLocationAutocomplete
          fetchSuggestions={fetchSuggestions}
          debounceMs={50}
          onSelectedLocationsChange={onSelected}
        />
      );

      const input = screen.getByRole("combobox", { name: "Search property location" });
      fireEvent.focus(input);
      fireEvent.change(input, { target: { value: "Ben" } });
      await act(async () => {
        vi.advanceTimersByTime(60);
      });

      fireEvent.change(input, { target: { value: "Wor" } });
      await act(async () => {
        vi.advanceTimersByTime(60);
      });

      // Fast newer response resolves first
      await act(async () => {
        resolveFast([
          { id: "loc-worli", name: "Worli", secondaryContext: "Mumbai", entityType: "LOCALITY" },
        ]);
      });
      expect(screen.getByText("Worli")).toBeInTheDocument();

      // Stale older response resolves late — MUST NOT overwrite fresh results
      await act(async () => {
        resolveSlow([
          { id: "loc-blr", name: "Bengaluru", secondaryContext: "Karnataka", entityType: "CITY" },
        ]);
      });
      expect(screen.getByText("Worli")).toBeInTheDocument();
      expect(screen.queryByText("Bengaluru")).not.toBeInTheDocument();

      // Select Worli chip
      fireEvent.mouseDown(screen.getByRole("option", { name: /Worli/ }));
      expect(onSelected).toHaveBeenCalledWith([
        expect.objectContaining({ id: "loc-worli", name: "Worli" }),
      ]);
    } finally {
      vi.useRealTimers();
    }
  });

  it("validates BudgetRange min > max and isolates SALE vs RENT units", () => {
    const onValueChange = vi.fn();
    const { rerender } = render(
      <BudgetRange
        mode="SALE"
        value={{ min: 5_000_000, max: 10_000_000 }}
        onValueChange={onValueChange}
      />
    );

    const minInput = screen.getByLabelText("Minimum budget in INR");
    fireEvent.change(minInput, { target: { value: "25000000" } });
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Minimum budget cannot exceed maximum budget."
    );
    expect(onValueChange).not.toHaveBeenCalled();

    rerender(<BudgetRange mode="RENT" value={{ min: 20_000, max: 40_000 }} />);
    expect(screen.getByText("Under ₹20k/mo")).toBeInTheDocument();
  });

  it("hides residential ConfigurationSelector for Commercial/Land and supports chip removal + mobile filter sheet", () => {
    const onRemove = vi.fn();
    const onApply = vi.fn();
    const onReset = vi.fn();
    const { rerender } = render(
      <>
        <ConfigurationSelector category="COMMERCIAL" />
        <FilterChipBar
          chips={[{ id: "c1", category: "Location", label: "Whitefield" }]}
          onRemoveChip={onRemove}
        />
        <AdvancedFilterPanelFoundation
          presentation="sheet"
          triggerLabel="Open Filters"
          activeCount={1}
          onApply={onApply}
          onReset={onReset}
        >
          <p>Drawer Filter Body</p>
        </AdvancedFilterPanelFoundation>
      </>
    );

    expect(screen.queryByRole("group", { name: "Property configuration (BHK)" })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Remove Location Whitefield filter" }));
    expect(onRemove).toHaveBeenCalledWith("c1");

    fireEvent.click(screen.getByRole("button", { name: /Open Filters/ }));
    expect(screen.getByText("Drawer Filter Body")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Apply Filters" }));
    expect(onApply).toHaveBeenCalledTimes(1);

    rerender(<ConfigurationSelector key="res" category="RESIDENTIAL" defaultValue={["2_BHK"]} />);
    expect(screen.getByRole("button", { name: "2 BHK" })).toHaveAttribute("aria-pressed", "true");
  });

  it("validates EnquiryFormFoundation with un-preselected consent and blocks invalid submissions", async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    render(<EnquiryFormFoundation onSubmitEnquiry={onSubmit} />);

    const consentCheckbox = screen.getByRole("checkbox");
    expect(consentCheckbox).not.toBeChecked();

    fireEvent.click(screen.getByRole("button", { name: "Send Enquiry" }));
    expect(await screen.findByText(/enter your full name/i)).toBeInTheDocument();
    expect(screen.getByText(/confirm consent/i)).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText(/Full Name/i), { target: { value: "Aarav Sharma" } });
    fireEvent.change(screen.getByLabelText(/Mobile Number/i), { target: { value: "9876543210" } });
    fireEvent.click(consentCheckbox);
    fireEvent.click(screen.getByRole("button", { name: "Send Enquiry" }));

    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
    expect(screen.getByText("Enquiry details captured")).toBeInTheDocument();
  });

  it("navigates ImageCarousel + FullscreenGallery and surfaces WishlistButton error honestly", async () => {
    const images = [
      { id: "1", url: "/images/properties/prestige-lakeside-habitat.jpg", alt: "Photo 1" },
      { id: "2", url: "/images/properties/dlf-the-camellias.jpg", alt: "Photo 2" },
    ];
    const failingToggle = vi.fn().mockRejectedValue(new Error("Sign in required"));

    function Harness() {
      const [open, setOpen] = React.useState(false);
      return (
        <>
          <ImageCarousel images={images} onOpenFullscreen={() => setOpen(true)} />
          <FullscreenGallery images={images} open={open} onOpenChange={setOpen} />
          <WishlistButton saved={false} onToggle={failingToggle} />
        </>
      );
    }

    render(<Harness />);
    expect(screen.getByText("1 / 2")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Next image" }));
    expect(screen.getByText("2 / 2")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Open fullscreen image gallery" }));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());

    fireEvent.click(screen.getByRole("button", { name: "Save property to wishlist" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Sign in required");
  });

  it("renders PropertyPrice, category-guarded PropertySpecificationList, SegmentedControl, TransactionTabs, and AccordionGroup", () => {
    render(
      <>
        <PropertyPrice amountInr={13_500_000} maxAmountInr={29_500_000} />
        <PropertyPrice priceOnRequest />
        <PropertySpecificationList
          category="COMMERCIAL"
          items={[
            { key: "bhk", label: "Bedrooms", value: "3 BHK", icon: "bedrooms" },
            { key: "zero", label: "Parking", value: 0, icon: "parking" },
            { key: "area", label: "Area", value: "3,400 sq.ft.", icon: "area" },
          ]}
        />
        <SegmentedControl
          ariaLabel="View"
          options={[{ value: "list", label: "List" }, { value: "grid", label: "Grid" }]}
        />
        <TransactionTabs defaultValue="BUY" />
        <AccordionGroup
          items={[{ id: "a1", title: "RERA Info", content: "Recorded from verified data." }]}
        />
      </>
    );

    expect(screen.getByText("₹1.35 Cr – ₹2.95 Cr")).toBeInTheDocument();
    expect(screen.getByText("Price on Request")).toBeInTheDocument();
    expect(screen.getByText("3,400 sq.ft.")).toBeInTheDocument();
    expect(screen.queryByText("3 BHK")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "RERA Info" }));
    expect(screen.getByText("Recorded from verified data.")).toBeInTheDocument();
  });

  it("guards /design-system/showroom with Next.js notFound() in production", async () => {
    vi.stubEnv("NODE_ENV", "production");
    try {
      await expect(ComponentShowroomPage()).rejects.toMatchObject({
        digest: "NEXT_HTTP_ERROR_FALLBACK;404",
      });
    } finally {
      vi.unstubAllEnvs();
    }
  });
});
