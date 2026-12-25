import * as React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import {
  completeNavigationProgress,
  GlobalNavigationProgress,
  InlineLoader,
  LoadingButton,
  LoadingErrorState,
  PropertyDetailsSkeleton,
  SearchResultsLoadingState,
  startNavigationProgress,
} from "@/components/loading";
import {
  resetSmartPrefetchCache,
  shouldAllowSmartPrefetch,
} from "@/lib/navigation/smart-prefetch";

vi.mock("next/navigation", () => ({
  usePathname: () => "/properties",
  useSearchParams: () => new URLSearchParams(""),
}));

describe("Property25 Global Loading System, Navigation Progress & Smart Prefetch", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    resetSmartPrefetchCache();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("shows GlobalNavigationProgress immediately on startNavigationProgress and clears on completeNavigationProgress", () => {
    render(<GlobalNavigationProgress />);
    expect(screen.queryByTestId("global-navigation-progress")).not.toBeInTheDocument();

    act(() => {
      startNavigationProgress("/property/lodha-world-towers");
    });

    const bar = screen.getByTestId("global-navigation-progress");
    expect(bar).toBeInTheDocument();
    expect(bar).toHaveAttribute("role", "progressbar");
    expect(bar).toHaveAttribute("aria-busy", "true");

    act(() => {
      completeNavigationProgress();
      vi.advanceTimersByTime(250);
    });

    expect(screen.queryByTestId("global-navigation-progress")).not.toBeInTheDocument();
  });

  it("renders PropertyDetailsSkeleton and SearchResultsLoadingState with accessible status and delayed slow-network banner", () => {
    const { rerender } = render(<PropertyDetailsSkeleton />);
    const pdpSkeleton = screen.getByTestId("property-details-skeleton");
    expect(pdpSkeleton).toHaveAttribute("role", "status");
    expect(pdpSkeleton).toHaveAttribute("aria-busy", "true");
    // Delayed banner stays hidden initially to prevent fast-load flicker
    expect(screen.queryByTestId("delayed-loading-banner")).not.toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(900);
    });
    expect(screen.getByTestId("delayed-loading-banner")).toHaveTextContent(
      /Loading property details/i
    );

    rerender(<SearchResultsLoadingState cardCount={3} />);
    expect(screen.getByTestId("search-results-loading-state")).toHaveAttribute(
      "aria-busy",
      "true"
    );
  });

  it("renders LoadingButton with duplicate-click lock, InlineLoader, and accessible LoadingErrorState", () => {
    const onClick = vi.fn();
    const onRetry = vi.fn();
    render(
      <div>
        <LoadingButton loading loadingText="Saving…" onClick={onClick}>
          Save Property
        </LoadingButton>
        <InlineLoader label="Updating results…" />
        <LoadingErrorState onRetry={onRetry} />
      </div>
    );

    const btn = screen.getByRole("button", { name: "Saving…" });
    expect(btn).toBeDisabled();
    expect(btn).toHaveAttribute("aria-busy", "true");
    fireEvent.click(btn);
    expect(onClick).not.toHaveBeenCalled();

    expect(screen.getByText("Updating results…")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Try Again" }));
    expect(onRetry).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("link", { name: "Browse Properties" })).toHaveAttribute(
      "href",
      "/properties"
    );
  });

  it("respects Save-Data and 2G network conditions in shouldAllowSmartPrefetch", () => {
    const nav = window.navigator as Navigator & {
      connection?: { saveData?: boolean; effectiveType?: string };
    };
    const origConn = nav.connection;
    try {
      Object.defineProperty(nav, "connection", {
        configurable: true,
        value: { saveData: false, effectiveType: "4g" },
      });
      expect(shouldAllowSmartPrefetch()).toBe(true);

      Object.defineProperty(nav, "connection", {
        configurable: true,
        value: { saveData: true, effectiveType: "4g" },
      });
      expect(shouldAllowSmartPrefetch()).toBe(false);

      Object.defineProperty(nav, "connection", {
        configurable: true,
        value: { saveData: false, effectiveType: "2g" },
      });
      expect(shouldAllowSmartPrefetch()).toBe(false);
    } finally {
      Object.defineProperty(nav, "connection", {
        configurable: true,
        value: origConn,
      });
    }
  });
});
