import { readFileSync } from "node:fs";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import Link from "next/link";
import { describe, expect, it, vi } from "vitest";
import { DesktopNavigation } from "@/components/navigation/mega-menu";
import { getMarketplaceNavigation } from "@/lib/constants/public-navigation";
import { Button } from "@/components/ui/button";
import { Field, FieldError, Label, OtpInput } from "@/components/ui/field";
import { Switch } from "@/components/ui/switch";
import { MediaFrame } from "@/components/ui/media-frame";
import { AccordionItem } from "@/components/ui/accordion";
import DesignSystemPage from "@/app/design-system/page";
import { BRAND_PALETTE, hexToHslChannels } from "@/lib/constants/design-tokens";

const css = readFileSync("src/styles/globals.css", "utf8");
const rootTokens = css.match(/:root \{([^}]+)\}/)?.[1] ?? "";
const publicTokens = css.match(/:is\(\.property25-theme, body:has\(\.property25-theme\)\) \{([^}]+)\}/)?.[1] ?? "";
const brandChannels = Object.fromEntries(Object.entries(BRAND_PALETTE).map(([role, { hex }]) => [
  `brand-${role}-hsl`, hexToHslChannels(hex),
]));

function luminance(token: string): number {
  const value = publicTokens.match(new RegExp(`--${token}: ([^;]+);`))?.[1]
    ?? rootTokens.match(new RegExp(`--${token}: ([^;]+);`))?.[1]
    ?? brandChannels[token];
  if (!value) throw new Error(`Missing color token ${token}`);

  const reference = value.match(/^var\(--([\w-]+)\)$/)?.[1];
  if (reference) return luminance(reference);

  const [hue = NaN, saturation = NaN, lightness = NaN] = value.split(" ").map(parseFloat);
  const level = lightness / 100;
  const chroma = (saturation / 100) * Math.min(level, 1 - level);
  const weights = [[0, 0.2126], [8, 0.7152], [4, 0.0722]] as const;
  return weights.reduce((total, [offset, weight]) => {
    const position = (offset + hue / 30) % 12;
    const channel = level - chroma * Math.max(-1, Math.min(position - 3, 9 - position, 1));
    const linear = channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
    return total + linear * weight;
  }, 0);
}

describe("public design system", () => {
  it("uses the five approved brand swatches", () => {
    expect(Object.fromEntries(Object.values(BRAND_PALETTE).map(({ name, hex }) => [name, hex]))).toEqual({
      "Burgundy Prime": "#6B0F29",
      "Slate Blue": "#2F4A64",
      "Soft Gray": "#D5D9DD",
      "Ivory Creme": "#F8F4EA",
      "Deep Slate": "#1E2936",
    });
  });

  it("maintains AA token contrast for text, controls and status surfaces", () => {
    const textPairs = [
      ["foreground", "background"],
      ["foreground", "surface"],
      ["muted-foreground", "surface-muted"],
      ["muted-foreground", "background"],
      ["primary-foreground", "primary"],
      ["primary-foreground", "primary-hover"],
      ["primary-foreground", "primary-active"],
      ["primary", "primary-subtle"],
      ["secondary-foreground", "secondary"],
      ["secondary-foreground", "secondary-hover"],
      ["secondary-foreground", "secondary-active"],
      ["secondary", "secondary-subtle"],
      ["supporting", "surface"],
      ["inverse-foreground", "inverse"],
      ["disabled-foreground", "disabled"],
      ["success", "surface-muted"],
      ["warning", "surface-muted"],
      ["destructive", "surface-muted"],
      ["destructive-foreground", "destructive"],
      ["info", "surface-muted"],
    ] as const;
    const pairs = [
      ...textPairs.map(([foreground, background]) => ({ foreground, background, minimum: 4.5 })),
      { foreground: "input", background: "surface-muted", minimum: 3 },
      { foreground: "input", background: "surface", minimum: 3 },
      { foreground: "input", background: "background", minimum: 3 },
      { foreground: "ring", background: "background", minimum: 3 },
    ];

    for (const { foreground, background, minimum } of pairs) {
      const luminances = [luminance(foreground), luminance(background)];
      const ratio = (Math.max(...luminances) + 0.05) / (Math.min(...luminances) + 0.05);
      expect(ratio, `${foreground} on ${background}`).toBeGreaterThanOrEqual(minimum);
    }
  });

  it("keeps the active slotted link and prevents a busy button from navigating", () => {
    const onClick = vi.fn();
    const { rerender } = render(
      <Button asChild trailingIcon={<span data-testid="icon" />}>
        <Link href="/properties" onClick={onClick}>Open listings</Link>
      </Button>
    );
    const link = screen.getByRole("link", { name: "Open listings" });
    expect(link).toHaveAttribute("href", "/properties");
    expect(within(link).getByTestId("icon")).toBeInTheDocument();

    rerender(
      <Button asChild isLoading loadingText="Loading">
        <Link href="/properties" onClick={onClick}>Open listings</Link>
      </Button>
    );
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
    const button = screen.getByRole("button", { name: "Loading" });
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute("aria-busy", "true");
    fireEvent.click(button);
    expect(onClick).not.toHaveBeenCalled();
  });

  it("restores focus to the marketplace disclosure on Escape", () => {
    render(<DesktopNavigation sections={getMarketplaceNavigation()} city="ALL_INDIA" navigationKey="/" />);

    const trigger = screen.getByRole("button", { name: "Buy menu" });
    act(() => trigger.focus());
    fireEvent.click(trigger);
    const firstOption = screen.getByRole("link", { name: /Apartments & Flats/ });
    expect(trigger).toHaveFocus();
    expect(trigger).toHaveAttribute("aria-expanded", "true");
    act(() => firstOption.focus());
    fireEvent.keyDown(firstOption, { key: "Escape" });
    expect(firstOption).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });

  it("preserves native input names, validation descriptions and switch values", () => {
    render(
      <form aria-label="Example form">
        <Field>
          <Label htmlFor="preview-code">Verification code</Label>
          <OtpInput id="preview-code" name="code" aria-invalid="true" aria-describedby="preview-error" maxLength={10} />
          <FieldError id="preview-error">Enter the latest code.</FieldError>
        </Field>
        <Label htmlFor="photo-setting">Show photos</Label>
        <Switch id="photo-setting" name="showPhotos" value="enabled" />
      </form>
    );
    const otp = screen.getByRole("textbox", { name: "Verification code" });
    expect(otp).toHaveAccessibleDescription("Enter the latest code.");
    expect(otp).toHaveAttribute("autocomplete", "one-time-code");
    expect(otp).toHaveAttribute("maxlength", "10");

    const toggle = screen.getByRole("switch", { name: "Show photos" });
    fireEvent.click(toggle);
    expect(toggle).toBeChecked();
    const form = screen.getByRole<HTMLFormElement>("form", { name: "Example form" });
    expect(new FormData(form).get("showPhotos")).toBe("enabled");
  });

  it("presents a named disclosure and an explicit unavailable image state", () => {
    render(
      <>
        <AccordionItem label="About area">Prices use the recorded area.</AccordionItem>
        <MediaFrame alt="Listing media" fallbackLabel="No listing photos available" />
      </>
    );
    expect(screen.getByText("About area").tagName).toBe("SUMMARY");
    expect(screen.getByText("No listing photos available")).toBeVisible();
  });

  it("uses the Next.js not-found guard in production", async () => {
    vi.stubEnv("NODE_ENV", "production");
    try {
      await expect(DesignSystemPage()).rejects.toMatchObject({ digest: "NEXT_HTTP_ERROR_FALLBACK;404" });
    } finally {
      vi.unstubAllEnvs();
    }
  });
});
