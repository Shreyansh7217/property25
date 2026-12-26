import { readFileSync } from "node:fs";
import * as React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ConfirmDialog } from "@/components/ui/alert-dialog";
import { CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import { NetworkErrorState, UnauthorizedState } from "@/components/ui/error-state";
import { FormField } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { PropertyStatusBadge } from "@/components/property/property-status-badge";
import { buildAreaBreakdown } from "@/lib/property/detail-helpers";
import { resolveRateBasis, resolveRateBasisLabel, resolveRateForArea } from "@/lib/property/rate-basis";

// Figures from a live listing whose stored rate is the super built-up rate.
const listing = {
  price: 34_500_000,
  pricePerSqft: 20_499,
  carpetAreaSqft: 1_180,
  builtUpAreaSqft: 1_450,
  superBuiltUpAreaSqft: 1_683,
};

describe("price per sq.ft. basis", () => {
  it("identifies the area the stored rate was calculated from", () => {
    expect(resolveRateBasis(listing)).toBe("SUPER_BUILT_UP");
    expect(resolveRateBasisLabel(listing)).toBe("Super Built-up basis");
    expect(resolveRateBasis({ ...listing, pricePerSqft: 29_237 })).toBe("CARPET");
    expect(resolveRateBasis({ price: 5_000_000, pricePerSqft: 5_000, plotAreaSqft: 1_000 })).toBe("PLOT");
  });

  it("states no basis when the disclosed areas do not explain the rate", () => {
    expect(resolveRateBasis({ ...listing, pricePerSqft: 12_000 })).toBeNull();
    expect(resolveRateBasis({ price: 34_500_000, pricePerSqft: 20_499 })).toBeNull();
    expect(resolveRateBasis({ ...listing, price: 0 })).toBeNull();
    expect(resolveRateBasis({ ...listing, pricePerSqft: null })).toBeNull();
  });

  it("recomputes the rate for an area the stored figure does not belong to", () => {
    expect(resolveRateForArea(listing.price, 1_180, listing.pricePerSqft)).toBe(29_237);
    expect(resolveRateForArea(listing.price, 1_683, listing.pricePerSqft)).toBe(20_499);
  });

  it("gives every area row its own rate", () => {
    const rows = buildAreaBreakdown({ ...listing, transactionType: "BUY" });
    expect(rows.map((row) => [row.basisLabel, row.rateLabel])).toEqual([
      ["Carpet basis", "₹29,237 / sq.ft."],
      ["Built-up basis", "₹23,793 / sq.ft."],
      ["Super Built-up basis", "₹20,499 / sq.ft."],
    ]);
  });
});

describe("shared component foundation", () => {
  it("lets a caller's card padding apply at every breakpoint", () => {
    render(
      <>
        <CardHeader data-testid="header" className="px-5 py-4" />
        <CardContent data-testid="content" className="p-0" />
        <CardFooter data-testid="footer" className="py-3" />
      </>
    );
    for (const id of ["header", "content", "footer"]) {
      expect(screen.getByTestId(id).className).not.toMatch(/\bsm:p[a-z]?-/);
    }
    expect(screen.getByTestId("footer")).toHaveClass("py-3");
    expect(screen.getByTestId("footer")).not.toHaveClass("pt-0");
    expect(screen.getByTestId("content").className).not.toContain("px-[");
  });

  it("links field help, errors and success to the control", () => {
    const { rerender } = render(
      <FormField id="phone" label="Mobile" description="10 digits" required>
        <Input id="phone" />
      </FormField>
    );
    const input = screen.getByRole("textbox", { name: /Mobile/ });
    expect(input).toHaveAccessibleDescription("10 digits");
    expect(input).toHaveAttribute("aria-required", "true");
    expect(input).not.toHaveAttribute("aria-invalid");

    rerender(
      <FormField id="phone" label="Mobile" description="10 digits" error="Enter 10 digits">
        <Input id="phone" />
      </FormField>
    );
    expect(input).toHaveAccessibleDescription("Enter 10 digits");
    expect(input).toBeInvalid();

    rerender(
      <FormField id="phone" label="Mobile" success="Number confirmed">
        <Input id="phone" aria-describedby="external" />
      </FormField>
    );
    expect(screen.getByRole("status")).toHaveTextContent("Number confirmed");
    expect(input).toHaveAttribute("aria-describedby", "external");
  });

  it("locks a confirmation while its action is pending", () => {
    const onConfirm = vi.fn();
    const onOpenChange = vi.fn();
    const props = {
      open: true,
      onOpenChange,
      onConfirm,
      title: "Remove listing?",
      description: "Buyers will no longer see it.",
      confirmLabel: "Remove listing",
      tone: "destructive" as const,
    };
    const { rerender } = render(<ConfirmDialog {...props} />);
    expect(screen.getByRole("alertdialog", { name: "Remove listing?" })).toHaveAccessibleDescription(
      "Buyers will no longer see it."
    );
    expect(screen.getByRole("button", { name: "Cancel" })).toHaveFocus();
    fireEvent.click(screen.getByRole("button", { name: "Remove listing" }));
    expect(onConfirm).toHaveBeenCalledOnce();

    rerender(<ConfirmDialog {...props} pending />);
    expect(screen.getByRole("button", { name: "Remove listing" })).toBeDisabled();
    fireEvent.keyDown(screen.getByRole("alertdialog"), { key: "Escape" });
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it("offers recovery from network and access failures", () => {
    const onRetry = vi.fn();
    render(
      <>
        <NetworkErrorState subject="search results" onRetry={onRetry} />
        <UnauthorizedState description="Saved properties are private." signInHref="/login" />
      </>
    );
    expect(screen.getByRole("alert")).toHaveTextContent("We could not load search results");
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(onRetry).toHaveBeenCalledOnce();
    expect(screen.getByRole("link", { name: "Sign in" })).toHaveAttribute("href", "/login");
  });

  it("presents a RERA number as a disclosure, not a verification", () => {
    render(<PropertyStatusBadge reraRegistrationNo="UPRERAPRJ000000" />);
    expect(screen.getByText("RERA No. Disclosed")).toBeInTheDocument();
    expect(screen.queryByText(/registered|verified/i)).toBeNull();
  });

  it("defines the skeleton once, below the utilities layer", () => {
    const globals = readFileSync("src/styles/globals.css", "utf8");
    const entry = readFileSync("src/design-system/styles/index.css", "utf8");
    expect(globals.match(/^\s*\.p25-skeleton \{/gm)).toHaveLength(1);
    expect(globals.indexOf(".p25-skeleton {")).toBeLessThan(globals.indexOf("@layer utilities {"));
    expect(entry).not.toMatch(/@import .*components\.css/);
  });
});

describe("Phase 01: no unearned verification claims", () => {
  it("does not call listings, photos, prices or advertisers verified in static public copy", () => {
    const publicFiles = [
      "src/components/home/curated-properties-explorer.tsx",
      "src/components/property/detail/property-media-showcase.tsx",
      "src/components/property/detail/property-advertiser-sidebar.tsx",
      "src/components/discovery/location-explorer.tsx",
      "src/app/(public)/properties/page.tsx",
      "src/app/not-found.tsx",
    ];
    for (const file of publicFiles) {
      expect(readFileSync(file, "utf8"), file).not.toMatch(
        /verified (inventory|listings by|listings across|properties in|property photographs|pricing|advertiser or)/i
      );
    }
  });
});
