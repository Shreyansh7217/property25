import * as React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AdminSeoWorkspace } from "@/components/admin/admin-seo-workspace";
import { AdminPerformanceWorkspace } from "@/components/admin/admin-performance-workspace";
import { DEFAULT_SEO_GLOBAL_CONFIG } from "@/validations/seo";

vi.mock("next/navigation", () => ({
  usePathname: () => "/admin/seo",
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    refresh: vi.fn(),
  }),
}));

describe("Prompt 18 Admin SEO & System Performance UI Consoles", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("renders AdminSeoWorkspace with live SEO Audit, Global CMS, Template SERP Preview, Location Overrides, and Safe Redirects", async () => {
    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const url = typeof input === "string" ? input : input.toString();
      if (url.includes("/api/admin/seo/overview")) {
        return new Response(
          JSON.stringify({
            data: {
              audit: {
                generatedAt: new Date().toISOString(),
                gscStatus: {
                  connected: false,
                  siteUrl: null,
                  guidance: "Google Search Console API is in Internal Audit Mode.",
                },
                summary: {
                  publishedCmsPagesCount: 24,
                  cmsPagesMissingSeoDescription: 0,
                  cmsPagesMissingCanonical: 0,
                  activePropertiesCount: 8,
                  demoPropertiesCount: 7,
                  propertyImagesMissingAltCount: 0,
                  publishedArticlesCount: 9,
                  articlesMissingSeoDescription: 0,
                  activeRedirectsCount: 3,
                  brokenOrCyclicRedirectsCount: 0,
                  duplicateTitlesCount: 0,
                  locationSeoPublishedCount: 6,
                },
                structuredDataValidation: [
                  {
                    scope: "Homepage (Organization + WebSite + SearchAction)",
                    valid: true,
                    schemaTypes: ["Organization", "WebSite"],
                    errors: [],
                  },
                  {
                    scope: "Property Detail (RealEstateListing + BreadcrumbList)",
                    valid: true,
                    schemaTypes: ["RealEstateListing", "BreadcrumbList"],
                    errors: [],
                  },
                ],
                issues: [],
              },
              workspace: {
                globalConfig: DEFAULT_SEO_GLOBAL_CONFIG,
                globalDraft: null,
                version: 2,
                publishedVersion: 2,
                locations: [
                  {
                    id: "loc_gurugram",
                    targetType: "CITY",
                    targetSlug: "gurugram",
                    targetLabel: "Gurugram",
                    seoTitle: "Properties for Sale & Rent in Gurugram | BhumiSetu",
                    metaDescription: "Explore verified Gurugram properties.",
                    h1Heading: "Verified Properties in Gurugram",
                    introContent: "Gurugram residential and commercial market.",
                    featuredImageUrl: "/images/cities/gurugram.jpg",
                    featuredImageAlt: "Gurugram skyline",
                    isIndexable: true,
                    status: "PUBLISHED",
                    version: 1,
                    publishedVersion: 1,
                  },
                ],
                redirects: [
                  {
                    id: "red_1",
                    sourcePath: "/gurgaon-properties",
                    destinationPath: "/properties?purpose=buy&city=gurugram",
                    statusCode: 308,
                    isActive: true,
                    reason: "City alias redirect",
                    updatedAt: new Date().toISOString(),
                  },
                ],
                revisions: [
                  {
                    id: "rev_1",
                    scopeType: "GLOBAL",
                    scopeKey: "default",
                    version: 2,
                    event: "PUBLISHED",
                    changeNote: "Initial SEO publish",
                    createdAt: new Date().toISOString(),
                  },
                ],
                allowedVariables: ["propertyType", "bhkLabel", "purpose", "locality", "city", "price"],
              },
            },
          }),
          { status: 200 }
        );
      }
      return new Response(
        JSON.stringify({ data: { unreadCount: 0, latestItems: [] } }),
        { status: 200 }
      );
    });

    render(<AdminSeoWorkspace initialTab="OVERVIEW" />);

    await waitFor(() => {
      expect(
        screen.getByText(/Live JSON-LD Structured Data Validation/i)
      ).toBeInTheDocument();
    });
    expect(screen.getByText("Zero Fabricated Rankings Policy")).toBeInTheDocument();

    // Switch to Templates tab and verify live SERP preview
    fireEvent.click(screen.getByRole("tab", { name: /Property & Category Templates/i }));
    expect(
      screen.getByText(/Live Search Engine Snippet Preview/i)
    ).toBeInTheDocument();
    expect(
      screen.getAllByText(/3 BHK Apartment for Sale in Golf Course Road, Gurugram/i).length
    ).toBeGreaterThanOrEqual(1);

    // Switch to City & Category SEO Overrides tab
    fireEvent.click(screen.getByRole("tab", { name: /City & Category SEO Overrides/i }));
    expect(
      screen.getByText(/Properties for Sale & Rent in Gurugram \| BhumiSetu/i)
    ).toBeInTheDocument();

    // Switch to Redirects tab
    fireEvent.click(screen.getByRole("tab", { name: /Redirects & URL Rules/i }));
    expect(screen.getByText("/gurgaon-properties")).toBeInTheDocument();
  });

  it("renders AdminPerformanceWorkspace with PostgreSQL ping latency, Core Web Vitals field distributions, and Route Latency percentiles", async () => {
    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const url = typeof input === "string" ? input : input.toString();
      if (url.includes("/api/admin/system/performance")) {
        return new Response(
          JSON.stringify({
            data: {
              health: {
                status: "HEALTHY",
                timestamp: new Date().toISOString(),
                database: { connected: true, pingMs: 1.85 },
                mediaStorage: { mode: "LOCAL_PUBLIC_STORAGE", cloudinaryConfigured: false },
              },
              telemetryConnected: true,
              summary: {
                totalTelemetryEvents: 18,
                routeLatencySamples: 12,
                webVitalSamples: 6,
                serverErrorCount: 0,
                pendingOutboxJobs: 0,
                failedOutboxJobs: 0,
                scheduledRemindersCount: 3,
              },
              webVitals: [
                {
                  metricName: "LCP",
                  unit: "ms",
                  targetThreshold: "≤ 2500ms",
                  count: 4,
                  p50: 1120,
                  p95: 1680,
                  avg: 1240,
                  max: 1680,
                  goodCount: 4,
                  needsImprovementCount: 0,
                  poorCount: 0,
                },
              ],
              routeLatencies: [
                {
                  kind: "ROUTE_LATENCY",
                  routeOrOperation: "/properties",
                  count: 6,
                  p50: 42.5,
                  p95: 78.2,
                  avg: 49.1,
                  max: 78.2,
                },
              ],
              recentErrors: [],
              databaseStats: {
                activeProperties: 8,
                totalUsers: 12,
                totalLeads: 9,
                totalNotifications: 27,
                cmsPages: 24,
                mediaAssets: 36,
              },
            },
          }),
          { status: 200 }
        );
      }
      return new Response(
        JSON.stringify({ data: { unreadCount: 0, latestItems: [] } }),
        { status: 200 }
      );
    });

    render(<AdminPerformanceWorkspace />);

    await waitFor(() => {
      expect(screen.getByText("1.85 ms")).toBeInTheDocument();
    });
    expect(
      screen.getByText(/Real-User Core Web Vitals Field Telemetry/i)
    ).toBeInTheDocument();
    expect(screen.getByText("1120 ms")).toBeInTheDocument();
    expect(screen.getByText("/properties")).toBeInTheDocument();
    expect(
      screen.getByText(/Zero unhandled server exceptions recorded in telemetry/i)
    ).toBeInTheDocument();
  });
});
