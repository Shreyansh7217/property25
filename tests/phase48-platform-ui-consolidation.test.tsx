import * as React from "react";
import fs from "node:fs";
import path from "node:path";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { BrowseByBudget } from "@/components/discovery/category-and-browse-ui";
import { FeatureLockedScreen } from "@/components/shared/feature-locked-screen";

function walkFiles(dir: string, exts: RegExp, out: string[] = []): string[] {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walkFiles(full, exts, out);
    else if (exts.test(entry.name)) out.push(full);
  }
  return out;
}

describe("Phase 48 — Complete Platform UI Consolidation & Visual Brand Guardrails", () => {
  it("consolidates :root base tokens in globals.css to the approved Property25 palette with zero legacy Pitch Noir / Velvet Merlot / Champagne Gold drift", () => {
    const globalsCss = fs.readFileSync(
      path.resolve(process.cwd(), "src/styles/globals.css"),
      "utf8"
    );
    const rootBlock = globalsCss.match(/:root \{([\s\S]*?)\n  \}/)?.[1] ?? "";

    expect(rootBlock).toContain("--primary: var(--brand-primary-hsl);");
    expect(rootBlock).toContain("--secondary: var(--brand-secondary-hsl);");
    expect(rootBlock).toContain("--background: var(--brand-background-hsl);");
    expect(rootBlock).toContain("--foreground: var(--brand-dark-hsl);");
    expect(rootBlock).toContain("--border: var(--brand-neutral-hsl);");

    expect(globalsCss).not.toMatch(/Pitch Noir|Velvet Merlot|Champagne Gold|Silk Cream/i);
    expect(globalsCss).toContain("@media (prefers-reduced-motion: reduce)");
  });

  it("eliminates legacy brand-primary utility drift across src/components and src/app", () => {
    const files = [
      ...walkFiles(path.resolve(process.cwd(), "src/components"), /\.(ts|tsx)$/),
      ...walkFiles(path.resolve(process.cwd(), "src/app"), /\.(ts|tsx)$/),
    ];
    const violations: string[] = [];

    for (const file of files) {
      const content = fs.readFileSync(file, "utf8");
      if (/\b(?:bg|text|border|ring|hover:bg|hover:text|hover:border|focus:border)-brand-primary(?:-hover)?\b/.test(content)) {
        violations.push(path.relative(process.cwd(), file));
      }
    }

    expect(violations).toEqual([]);
  });

  it("renders BrowseByBudget with single-line non-wrapping INR labels and supports compact 2-column split grids", () => {
    const { container } = render(<BrowseByBudget columns={2} />);
    const grid = container.querySelector(".lg\\:grid-cols-2");
    expect(grid).not.toBeNull();

    const expectedLabels = ["Under ₹50 L", "₹50 L – ₹1 Cr", "₹1 Cr – ₹2 Cr", "Above ₹2 Cr"];
    for (const label of expectedLabels) {
      const el = screen.getByText(label);
      expect(el).toBeInTheDocument();
      expect(el.className).toContain("whitespace-nowrap");
      expect(el.className).toContain("tabular-nums");
    }
  });

  it("renders FeatureLockedScreen primary recovery action with unified Property25 Burgundy Prime tokens", () => {
    render(
      <FeatureLockedScreen
        featureKey="ai_chatbot"
        showAdminControls
      />
    );

    const actionLink = screen.getByRole("link", { name: /Open Feature Management/i });
    expect(actionLink.className).toContain("bg-burgundy-700");
    expect(actionLink.className).toContain("hover:bg-burgundy-800");
    expect(actionLink.className).not.toContain("brand-primary");
  });

  it("enforces compact unclipped column geometry on Super Admin Executive Dashboard moderation table", () => {
    const execSource = fs.readFileSync(
      path.resolve(process.cwd(), "src/components/admin/admin-executive-dashboard.tsx"),
      "utf8"
    );
    expect(execSource).toContain('density="compact"');
    expect(execSource).toContain("hidden h-9 w-11 shrink-0");
    expect(execSource).toContain("max-w-[170px] truncate");
  });
});
