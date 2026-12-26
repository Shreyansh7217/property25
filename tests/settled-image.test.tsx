import { render, screen, waitFor } from "@testing-library/react";
import * as React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useSettledImage } from "@/components/ui/use-settled-image";

function Photo() {
  const [state, setState] = React.useState("waiting");
  const ref = useSettledImage("/photo.jpg", {
    onLoad: () => setState("loaded"),
    onError: () => setState("failed"),
  });
  return (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img ref={ref} src="/photo.jpg" alt="" />
      <p>{state}</p>
    </>
  );
}

function pretend(complete: boolean, naturalWidth: number) {
  vi.spyOn(HTMLImageElement.prototype, "complete", "get").mockReturnValue(complete);
  vi.spyOn(HTMLImageElement.prototype, "naturalWidth", "get").mockReturnValue(naturalWidth);
  Object.defineProperty(HTMLImageElement.prototype, "currentSrc", { configurable: true, get: () => "http://localhost/photo.jpg" });
}

afterEach(() => vi.restoreAllMocks());

describe("photos that finish before the page is interactive", () => {
  it.each([
    [true, 0, "failed"],
    [true, 800, "loaded"],
    [false, 0, "waiting"],
  ])("complete=%s width=%s is reported as %s", async (complete, width, expected) => {
    pretend(complete, width);
    render(<Photo />);
    await waitFor(() => expect(screen.getByText(expected)).toBeInTheDocument());
  });
});
