// @vitest-environment jsdom
import React from "react";
import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { safeRedirectPath } from "@/validations/auth";
import {
  DashboardSkeleton,
  EditorialHubSkeleton,
  FormWizardSkeleton,
  MediaLibrarySkeleton,
  PropertyCardSkeleton,
  PropertyDetailSkeleton,
  PropertySearchSkeleton,
  TableSkeleton,
} from "@/components/ui/skeleton-patterns";

describe("Pre-Deployment Stabilization — Security, CSRF, Redirects & Loading UX", () => {
  const originalAppUrl = process.env.NEXT_PUBLIC_APP_URL;
  const originalTrustProxy = process.env.AUTH_TRUST_PROXY_HEADERS;

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    process.env.NEXT_PUBLIC_APP_URL = originalAppUrl;
    process.env.AUTH_TRUST_PROXY_HEADERS = originalTrustProxy;
  });

  it("enforces strict same-origin CSRF checks while supporting configured public app origin and trusted proxies", () => {
    process.env.NEXT_PUBLIC_APP_URL = "https://bhumisetu.in";
    process.env.AUTH_TRUST_PROXY_HEADERS = "true";

    // Reject missing origin
    expect(() =>
      assertSameOrigin(new Request("http://localhost:3000/api/admin/cms/pages", { method: "POST" }))
    ).toThrow(/could not be verified/i);

    // Reject cross-site evil origin
    expect(() =>
      assertSameOrigin(
        new Request("http://localhost:3000/api/admin/cms/pages", {
          method: "POST",
          headers: { origin: "https://evil.example", "sec-fetch-site": "cross-site" },
        })
      )
    ).toThrow(/could not be verified/i);

    // Allow exact local origin
    expect(() =>
      assertSameOrigin(
        new Request("http://localhost:3000/api/admin/cms/pages", {
          method: "POST",
          headers: { origin: "http://localhost:3000" },
        })
      )
    ).not.toThrow();

    // Allow configured production origin behind proxy (internal request.url differs from public origin)
    expect(() =>
      assertSameOrigin(
        new Request("http://127.0.0.1:3000/api/admin/cms/pages", {
          method: "POST",
          headers: {
            origin: "https://bhumisetu.in",
            "x-forwarded-host": "bhumisetu.in",
            "x-forwarded-proto": "https",
          },
        })
      )
    ).not.toThrow();
  });

  it("blocks open redirect payloads in safeRedirectPath", () => {
    expect(safeRedirectPath("/dashboard/owner")).toBe("/dashboard/owner");
    expect(safeRedirectPath("/property/3-bhk-whitefield?tab=specs")).toBe(
      "/property/3-bhk-whitefield?tab=specs"
    );
    expect(safeRedirectPath("https://evil.example/phish")).toBe("/dashboard");
    expect(safeRedirectPath("//evil.example/phish")).toBe("/dashboard");
    expect(safeRedirectPath("javascript:alert(1)")).toBe("/dashboard");
  });

  it("renders accessible layout-matched skeleton loaders without errors", () => {
    const { unmount: u1 } = render(<PropertyCardSkeleton variant="grid" />);
    u1();
    const { unmount: u2 } = render(<PropertyCardSkeleton variant="list" />);
    u2();
    const { unmount: u3 } = render(<PropertySearchSkeleton cardCount={2} />);
    expect(screen.getByRole("status", { name: /loading property search/i })).toBeTruthy();
    u3();
    const { unmount: u4 } = render(<PropertyDetailSkeleton />);
    expect(screen.getByRole("status", { name: /loading property details/i })).toBeTruthy();
    u4();
    const { unmount: u5 } = render(<DashboardSkeleton metricCount={4} tableRows={3} />);
    expect(screen.getAllByRole("status").length).toBeGreaterThan(0);
    u5();
    const { unmount: u6 } = render(<TableSkeleton rows={3} columns={4} />);
    expect(screen.getByRole("status", { name: /loading records/i })).toBeTruthy();
    u6();
    const { unmount: u7 } = render(<MediaLibrarySkeleton itemCount={4} />);
    expect(screen.getByRole("status", { name: /loading media library/i })).toBeTruthy();
    u7();
    const { unmount: u8 } = render(<EditorialHubSkeleton cardCount={3} />);
    expect(screen.getByRole("status", { name: /loading editorial content/i })).toBeTruthy();
    u8();
    const { unmount: u9 } = render(<FormWizardSkeleton />);
    expect(screen.getByRole("status", { name: /loading property workspace/i })).toBeTruthy();
    u9();
  });
});
