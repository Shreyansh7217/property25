import * as React from "react";
import fs from "node:fs";
import path from "node:path";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { metadata as adminLayoutMetadata } from "@/app/admin/layout";
import { generateMetadata as generateCmsSlugMetadata } from "@/app/(public)/[slug]/page";
import AdminErrorBoundary from "@/app/admin/error";
import GlobalErrorBoundary from "@/app/error";
import { buildOrganizationAndWebSiteJsonLd } from "@/modules/seo/structured-data";
import { AdminEmptyState, AdminKpiCard } from "@/components/admin/admin-primitives";
import { DEFAULT_SEO_GLOBAL_CONFIG } from "@/validations/seo";

function walkTsFiles(dir: string, out: string[] = []): string[] {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walkTsFiles(full, out);
    else if (/\.(ts|tsx)$/.test(entry.name)) out.push(full);
  }
  return out;
}

describe("UI-08 — Production UI Readiness, Contrast, Branding, Security & SEO Regressions", () => {
  it("prevents low-contrast text-secondary (near-white surface token) and invalid Tailwind v4 utilities across src/", () => {
    const files = walkTsFiles(path.resolve(process.cwd(), "src"));
    const lowContrastViolations: string[] = [];
    const invalidTailwindViolations: string[] = [];

    for (const file of files) {
      const content = fs.readFileSync(file, "utf8");
      if (/\btext-secondary\b(?!-foreground)/.test(content)) {
        lowContrastViolations.push(path.relative(process.cwd(), file));
      }
      if (/\b(backdrop-blur-xs|rounded-xs|shadow-xs|outline-hidden)\b/.test(content)) {
        invalidTailwindViolations.push(path.relative(process.cwd(), file));
      }
    }

    expect(lowContrastViolations).toEqual([]);
    expect(invalidTailwindViolations).toEqual([]);
  });

  it("sanitizes legacy BhumiSetu strings out of live Organization & WebSite JSON-LD", () => {
    const jsonLd = buildOrganizationAndWebSiteJsonLd(
      {
        ...DEFAULT_SEO_GLOBAL_CONFIG,
        siteName: "BhumiSetu Legacy",
        organizationLegalName: "BhumiSetu Realty Pvt Ltd",
        organizationContactEmail: "support@bhumisetu.in",
        defaultMetaDescription: "Search homes on BhumiSetu across India.",
      },
      "https://landspacefinder.in"
    );

    const serialized = JSON.stringify(jsonLd);
    expect(serialized).not.toMatch(/bhumisetu/i);
    expect(serialized).toContain("property25");
  });

  it("enforces noindex, nofollow on all Super Admin routes via admin layout metadata", () => {
    expect(adminLayoutMetadata.robots).toEqual({
      index: false,
      follow: false,
    });
  });

  it("returns clean non-duplicated noindex metadata for missing/reserved catch-all CMS slugs", async () => {
    const meta = await generateCmsSlugMetadata({
      params: Promise.resolve({ slug: "home" }),
      searchParams: Promise.resolve({}),
    });

    expect(meta.title).toEqual({ absolute: "Page Not Found | property25" });
    expect(meta.robots).toEqual({ index: false, follow: false });
  });

  it("never leaks raw internal error messages in public or admin error boundaries", () => {
    const reset = vi.fn();
    const internalError = Object.assign(
      new Error("MongoServerError: E11000 duplicate key error collection"),
      { digest: "ERR-DIGEST-8812" }
    );

    const { unmount } = render(<GlobalErrorBoundary error={internalError} reset={reset} />);
    expect(screen.queryByText(/MongoServerError/i)).not.toBeInTheDocument();
    expect(screen.getByText(/ERR-DIGEST-8812/)).toBeInTheDocument();
    unmount();

    render(<AdminErrorBoundary error={internalError} reset={reset} />);
    expect(screen.queryByText(/MongoServerError/i)).not.toBeInTheDocument();
    expect(screen.getByText(/ERR-DIGEST-8812/)).toBeInTheDocument();
  });

  it("ships official synchronized property25 favicon and icon assets (no default Next.js icon)", () => {
    const root = process.cwd();
    const appIco = fs.readFileSync(path.join(root, "src/app/favicon.ico"));
    const pubIco = fs.readFileSync(path.join(root, "public/favicon.ico"));
    const svg = fs.readFileSync(path.join(root, "src/app/icon.svg"), "utf8");
    const png = fs.readFileSync(path.join(root, "src/app/icon.png"));

    expect(appIco.length).toBeGreaterThan(500);
    expect(Buffer.compare(appIco, pubIco)).toBe(0);
    expect(png.length).toBeGreaterThan(500);
    expect(svg).toContain("property25");
  });

  it("prevents passing raw component functions as icon props from admin Server Components to Client Components", () => {
    const adminFiles = walkTsFiles(path.resolve(process.cwd(), "src/app/admin"));
    const violations: string[] = [];

    for (const file of adminFiles) {
      const content = fs.readFileSync(file, "utf8");
      if (/^["']use client["']/.test(content.trim())) continue;
      if (/\bicon=\{[A-Z][A-Za-z0-9_]*\}/.test(content)) {
        violations.push(path.relative(process.cwd(), file));
      }
    }

    expect(violations).toEqual([]);

    const { unmount } = render(
      <AdminKpiCard
        label="Live Properties"
        value={12}
        icon={<span data-testid="element-icon">★</span>}
      />
    );
    expect(screen.getByTestId("element-icon")).toBeInTheDocument();
    unmount();

    render(
      <AdminEmptyState
        title="No records"
        description="Empty test"
        icon={<span data-testid="empty-element-icon">☆</span>}
      />
    );
    expect(screen.getByTestId("empty-element-icon")).toBeInTheDocument();
  });
});
