import { readFileSync } from "node:fs";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import {
  BRAND_PALETTE,
  CONTAINER_WIDTHS,
  ELEVATION_SCALE,
  LAYER_Z_INDEX,
  MARKETPLACE_ICONS,
  PRIMITIVE_COLORS,
  SEMANTIC_COLORS,
  TAILWIND_V4_TO_V3_NORMALIZATION_MAP,
  TYPOGRAPHY_TOKENS,
  hexContrastRatio,
  hexToHslChannels,
} from "@/design-system";
import { Container, Inline, PageShell, ResponsiveGrid, Section, Stack, VisuallyHidden } from "@/design-system/foundations/layout";

describe("Property25 production design system (Phase 04)", () => {
  it("preserves all five permanently approved brand base colors", () => {
    expect(BRAND_PALETTE.primary.hex).toBe("#6B0F29");
    expect(BRAND_PALETTE.secondary.hex).toBe("#2F4A64");
    expect(BRAND_PALETTE.neutral.hex).toBe("#D5D9DD");
    expect(BRAND_PALETTE.background.hex).toBe("#F8F4EA");
    expect(BRAND_PALETTE.dark.hex).toBe("#1E2936");

    expect(PRIMITIVE_COLORS.burgundyScale[700]).toBe("#6B0F29");
    expect(PRIMITIVE_COLORS.slateBlueScale[700]).toBe("#2F4A64");
    expect(PRIMITIVE_COLORS.neutralScale[200]).toBe("#D5D9DD");
    expect(PRIMITIVE_COLORS.ivoryScale[100]).toBe("#F8F4EA");
    expect(PRIMITIVE_COLORS.neutralScale[900]).toBe("#1E2936");
  });

  it("produces valid HSL channels and meets WCAG 2.2 AA contrast on core semantic pairs", () => {
    expect(hexToHslChannels("#6B0F29")).toMatch(/^\d+\.\d+ \d+\.\d+% \d+\.\d+%$/);
    expect(hexContrastRatio(SEMANTIC_COLORS.text.primary, SEMANTIC_COLORS.surface.page)).toBeGreaterThanOrEqual(4.5);
    expect(hexContrastRatio(SEMANTIC_COLORS.text.primary, SEMANTIC_COLORS.surface.warm)).toBeGreaterThanOrEqual(4.5);
    expect(hexContrastRatio(SEMANTIC_COLORS.text.muted, SEMANTIC_COLORS.surface.warm)).toBeGreaterThanOrEqual(4.5);
    expect(hexContrastRatio(SEMANTIC_COLORS.action.primaryForeground, SEMANTIC_COLORS.action.primary)).toBeGreaterThanOrEqual(4.5);
    expect(hexContrastRatio(SEMANTIC_COLORS.action.secondaryForeground, SEMANTIC_COLORS.action.secondary)).toBeGreaterThanOrEqual(4.5);
    expect(hexContrastRatio(SEMANTIC_COLORS.border.strong, SEMANTIC_COLORS.surface.warm)).toBeGreaterThanOrEqual(3);
  });

  it("exports typography, layout, elevation, layer, icon, and normalization foundations", () => {
    expect(TYPOGRAPHY_TOKENS.scale.displayL.desktop).toBe("3rem");
    expect(CONTAINER_WIDTHS.standard).toBe("80rem");
    expect(CONTAINER_WIDTHS.wide).toBe("87.5rem");
    expect(ELEVATION_SCALE[0]).toBe("none");
    expect(LAYER_Z_INDEX.toast).toBeGreaterThan(LAYER_Z_INDEX.dialog);
    expect(Object.keys(MARKETPLACE_ICONS)).toContain("location");
    expect(TAILWIND_V4_TO_V3_NORMALIZATION_MAP["shadow-xs"]).toBe("shadow-subtle");
  });

  it("imports src/design-system/styles/index.css cleanly inside globals.css", () => {
    const globals = readFileSync("src/styles/globals.css", "utf8");
    expect(globals).toContain('@import "../design-system/styles/index.css";');
  });

  it("renders reusable layout foundations cleanly", () => {
    render(
      <PageShell density="efficient">
        <Section surface="warm" spacing="compact">
          <Container width="wide">
            <Stack gap="lg">
              <Inline gap="sm">
                <span>Filters</span>
                <VisuallyHidden>Accessible context</VisuallyHidden>
              </Inline>
              <ResponsiveGrid preset="3-col">
                <div>Card 1</div>
              </ResponsiveGrid>
            </Stack>
          </Container>
        </Section>
      </PageShell>
    );
    expect(screen.getByText("Filters")).toBeInTheDocument();
    expect(screen.getByText("Accessible context")).toHaveClass("sr-only");
    expect(screen.getByText("Card 1")).toBeInTheDocument();
  });
});
