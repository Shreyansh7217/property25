import * as React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SiteHeader } from "@/components/layout/site-header";
import { PublicListingRequestForm } from "@/components/posting/public-listing-request-form";
import {
  assertFutureModuleAvailable,
  isAdminActor,
  isPublicLaunchMode,
} from "@/lib/config/launch-mode";
import { publicListingRequestCreateSchema } from "@/validations/crm";

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: vi.fn(),
    refresh: vi.fn(),
  }),
  usePathname: () => "/",
  useSearchParams: () => new URLSearchParams(),
}));

describe("Public Launch Mode (Two-Surface Public Website + Super Admin Panel)", () => {
  const originalLaunchEnv = process.env.TEST_PUBLIC_LAUNCH_MODE;

  afterEach(() => {
    if (originalLaunchEnv === undefined) {
      delete process.env.TEST_PUBLIC_LAUNCH_MODE;
    } else {
      process.env.TEST_PUBLIC_LAUNCH_MODE = originalLaunchEnv;
    }
    vi.restoreAllMocks();
  });

  it("evaluates PUBLIC_LAUNCH_MODE flag and restricts postponed business dashboards to admin only", () => {
    process.env.TEST_PUBLIC_LAUNCH_MODE = "true";
    expect(isPublicLaunchMode()).toBe(true);

    const buyerActor = {
      userId: "u-buyer",
      roles: ["BUYER" as const],
      organizations: [],
      isAuthenticated: true,
      activeRole: "BUYER" as const,
    };
    const superAdminActor = {
      userId: "u-admin",
      roles: ["SUPER_ADMIN" as const],
      organizations: [],
      isAuthenticated: true,
      activeRole: "SUPER_ADMIN" as const,
    };

    expect(isAdminActor(buyerActor)).toBe(false);
    expect(isAdminActor(superAdminActor)).toBe(true);

    expect(() =>
      assertFutureModuleAvailable(buyerActor, "Owner Dashboard")
    ).toThrow(/Owner Dashboard is not enabled in the current public release/i);

    expect(() =>
      assertFutureModuleAvailable(superAdminActor, "Owner Dashboard")
    ).not.toThrow();

    process.env.TEST_PUBLIC_LAUNCH_MODE = "false";
    expect(isPublicLaunchMode()).toBe(false);
    expect(() =>
      assertFutureModuleAvailable(buyerActor, "Owner Dashboard")
    ).not.toThrow();
  });

  it("validates public listing request payloads and normalizes Indian phone numbers", () => {
    const parsed = publicListingRequestCreateSchema.parse({
      fullName: "Ananya Rao",
      email: "Ananya@Example.com",
      phone: "9876543210",
      intention: "SELL",
      propertyType: "Residential Apartment / Flat",
      city: "Bengaluru",
      locality: "Whitefield",
      expectedPriceInr: "₹2.1 Cr",
      message: "3 BHK corner apartment on 12th floor, ready to move, east facing.",
      consentAccepted: true,
      websiteHoneypot: "",
    });

    expect(parsed.phone).toBe("+919876543210");
    expect(parsed.email).toBe("ananya@example.com");
  });

  it("hides public user login in SiteHeader when publicLaunchMode=true and shows Admin Console for admins", () => {
    const { unmount } = render(<SiteHeader publicLaunchMode={true} isAdmin={false} />);
    expect(screen.queryByRole("link", { name: /Log in/i })).not.toBeInTheDocument();
    expect(screen.getAllByText("List Your Property").length).toBeGreaterThan(0);
    unmount();

    render(<SiteHeader publicLaunchMode={true} isAdmin={true} isAuthenticated={true} dashboardHref="/admin" />);
    fireEvent.click(screen.getByRole("button", { name: /Account menu$/ }));
    expect(screen.getAllByRole("link", { name: /Admin Console/i })[0]).toHaveAttribute(
      "href",
      "/admin"
    );
  });

  it("submits PublicListingRequestForm and displays honest verification reference code", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          enquiryId: "enq-lst-1",
          leadId: "lead-lst-1",
          referenceCode: "BHM-LST-20261121-A1B2C3",
          status: "NEW",
          message:
            "Your property listing request has been recorded in our onboarding queue.",
        }),
        { status: 201 }
      )
    );

    render(
      <PublicListingRequestForm
        cities={[{ id: "c1", name: "Bengaluru", slug: "bengaluru" }]}
        propertyTypes={["Residential Apartment / Flat", "Independent House / Villa"]}
      />
    );

    fireEvent.change(screen.getByLabelText(/Full Name/i), {
      target: { value: "Rajesh Mehta" },
    });
    fireEvent.change(screen.getByLabelText(/Mobile Number/i), {
      target: { value: "9876543210" },
    });
    fireEvent.change(screen.getByLabelText(/Email Address/i), {
      target: { value: "rajesh@example.com" },
    });
    fireEvent.change(screen.getByLabelText(/Locality \/ Sector/i), {
      target: { value: "Indiranagar" },
    });
    fireEvent.change(screen.getByLabelText(/Property Details/i), {
      target: { value: "3 BHK apartment with 1850 sqft carpet area and 2 covered car parks." },
    });
    fireEvent.click(
      screen.getByRole("checkbox", {
        name: /I confirm that I am the property owner/i,
      })
    );
    fireEvent.click(
      screen.getByRole("button", { name: /Submit Property Listing Request/i })
    );

    await waitFor(() => {
      expect(
        screen.getByText(/Request Reference: BHM-LST-20261121-A1B2C3/i)
      ).toBeInTheDocument();
    });
  });
});
