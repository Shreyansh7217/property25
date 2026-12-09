import { render, screen, fireEvent } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import PropertyDetailErrorBoundary from "@/app/(public)/property/[slug]/error";
it("keeps database diagnostics private while allowing retry", () => {
  const reset = vi.fn();
  render(<PropertyDetailErrorBoundary error={new Error("internal database host and connection diagnostics")} reset={reset} />);
  expect(screen.queryByText(/internal database host/)).toBeNull();
  expect(screen.getByText(/This listing could not be loaded right now/)).toBeVisible();
  fireEvent.click(screen.getByRole("button", { name: "Reload Listing" }));
  expect(reset).toHaveBeenCalledOnce();
  expect(screen.getByRole("link", { name: "Browse Properties" })).toHaveAttribute("href", "/properties");
});
