import * as React from "react";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { PropertyAdvertiserSidebar } from "@/components/property/detail/property-advertiser-sidebar";
import { resolveRoleContactCopy } from "@/components/property/detail/property-contact-identity";
import { DEFAULT_PROPERTY_DETAIL_CMS_CONFIG } from "@/validations/property-detail";
import { DEFAULT_CONTACT_ADVERTISER_CMS_CONFIG } from "@/validations/crm";
import type { PropertyDetailDto } from "@/types/property-detail";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
  usePathname: () => "/property/lodha-world-towers-worli-mumbai",
  useSearchParams: () => new URLSearchParams(),
}));

function buildProperty(overrides?: Partial<PropertyDetailDto>): PropertyDetailDto {
  return {
    id: "prop-p19-1",
    slug: "lodha-world-towers-worli-mumbai",
    referenceCode: "P25-1901",
    title: "Lodha World Towers — 4 BHK Sea-View Residence",
    description: "Sea-view residence in Upper Worli.",
    status: "ACTIVE",
    transactionType: "BUY",
    category: "RESIDENTIAL",
    categoryName: "Residential",
    propertyType: "APARTMENT",
    propertyTypeName: "Apartment",
    listingPurposeCode: "BUY",
    price: 148_500_000,
    pricePerSqft: 67_500,
    securityDeposit: null,
    maintenanceMonthly: 22_000,
    isPriceNegotiable: true,
    bedrooms: 4,
    bathrooms: 4,
    balconies: 2,
    carpetAreaSqft: 2200,
    builtUpAreaSqft: 2640,
    superBuiltUpAreaSqft: 2950,
    plotAreaSqft: null,
    floorNumber: 34,
    totalFloors: 76,
    coveredParkingCount: 3,
    openParkingCount: 0,
    furnishingStatus: "SEMI_FURNISHED",
    facing: "WEST",
    possessionStatus: "READY_TO_MOVE",
    availableFrom: null,
    propertyAgeYears: 3,
    reraRegistrationNo: "P51900008345",
    isVerified: true,
    isFeatured: true,
    isExclusive: false,
    publishedAt: "2026-12-03T10:00:00.000Z",
    expiresAt: null,
    updatedAt: "2026-12-03T10:00:00.000Z",
    isPreviewMode: false,
    isDemoPreview: false,
    requiresPhoneVerification: false,
    listerName: "Rajesh Mehta",
    listerType: "OWNER",
    location: {
      city: "Mumbai",
      citySlug: "mumbai",
      state: "Maharashtra",
      locality: "Worli",
      localitySlug: "worli",
      subLocality: null,
      subLocalitySlug: null,
      pincode: "400018",
      latitude: 19.002,
      longitude: 72.818,
      hasCoordinates: true,
      exactAddress: null,
    },
    project: null,
    media: [],
    categorizedMedia: {
      photos: [],
      floorPlans: [],
      videos: [],
      virtualTours: [],
      brochures: [],
      photoCategories: [],
      totalCount: 0,
    },
    highlights: [],
    dynamicAttributeSections: [],
    amenities: [],
    advertiser: {
      roleType: "OWNER",
      roleLabel: "Property Owner",
      displayName: "Rajesh Mehta",
      organizationName: null,
      organizationSlug: null,
      isBusinessVerified: true,
      isOrganizationVerified: false,
      verificationBadgeText: "Identity Verified",
      reraRegistrationNo: null,
      headquartersCity: "Mumbai",
      establishedYear: null,
      activeListingsCount: 1,
      logoUrl: null,
    },
    breadcrumbs: [{ label: "Home", href: "/" }],
    initialIsSaved: false,
    ...overrides,
  };
}

beforeEach(() => {
  vi.restoreAllMocks();
});

describe("Phase 19 — Property Conversion Experience, Role Identity, Validation, Reveal & Recovery", () => {
  it("adapts contact identity & primary CTA strictly to Owner, Broker, and Builder roles (including developer link & sold availability state)", () => {
    expect(
      resolveRoleContactCopy({ roleType: "OWNER", roleLabel: "Property Owner", displayName: "A" })
        .visiblePrimaryLabel
    ).toBe("Contact Owner");
    expect(
      resolveRoleContactCopy({ roleType: "BROKER", roleLabel: "Real Estate Broker", displayName: "B" })
        .visiblePrimaryLabel
    ).toBe("Contact Broker");
    expect(
      resolveRoleContactCopy({ roleType: "BUILDER", roleLabel: "Builder / Developer", displayName: "C" })
        .visiblePrimaryLabel
    ).toBe("Enquire Now");

    // Broker listing shows Contact Broker & Agency RERA
    const brokerProp = buildProperty({
      advertiser: {
        roleType: "BROKER",
        roleLabel: "Real Estate Broker",
        displayName: "Horizon Realty Partners",
        organizationName: "Horizon Advisory Pvt Ltd",
        organizationSlug: null,
        isBusinessVerified: true,
        isOrganizationVerified: true,
        verificationBadgeText: "Verified Channel Partner",
        reraRegistrationNo: "A51900012345",
        headquartersCity: "Mumbai",
        establishedYear: 2014,
        activeListingsCount: 18,
        logoUrl: null,
      },
    });
    const { rerender } = render(
      <PropertyAdvertiserSidebar
        property={brokerProp}
        config={DEFAULT_PROPERTY_DETAIL_CMS_CONFIG}
        contactCms={DEFAULT_CONTACT_ADVERTISER_CMS_CONFIG}
      />
    );
    expect(screen.getByTestId("desktop-primary-contact-button")).toHaveTextContent(/Contact Broker/i);
    expect(screen.getByText("A51900012345")).toBeInTheDocument();

    // Builder listing shows Enquire Now + /developers/[slug] link
    const builderProp = buildProperty({
      advertiser: {
        roleType: "BUILDER",
        roleLabel: "Builder / Developer",
        displayName: "Aravalli Urban Realty",
        organizationName: "Aravalli Urban Realty",
        organizationSlug: "aravalli-urban-realty",
        isBusinessVerified: true,
        isOrganizationVerified: true,
        verificationBadgeText: "Verified Developer",
        reraRegistrationNo: "GGM/DEV/2023",
        headquartersCity: "Gurugram",
        establishedYear: 2004,
        activeListingsCount: 9,
        logoUrl: null,
      },
    });
    rerender(
      <PropertyAdvertiserSidebar
        property={builderProp}
        config={DEFAULT_PROPERTY_DETAIL_CMS_CONFIG}
        contactCms={DEFAULT_CONTACT_ADVERTISER_CMS_CONFIG}
      />
    );
    expect(screen.getByTestId("desktop-primary-contact-button")).toHaveTextContent(/Enquire Now/i);
    expect(screen.getByRole("link", { name: /View Developer Profile/i })).toHaveAttribute(
      "href",
      "/developers/aravalli-urban-realty"
    );

    // Sold listing renders PropertyAvailabilityState and disables enquiries
    rerender(
      <PropertyAdvertiserSidebar
        property={buildProperty({ status: "SOLD" })}
        config={DEFAULT_PROPERTY_DETAIL_CMS_CONFIG}
        contactCms={DEFAULT_CONTACT_ADVERTISER_CMS_CONFIG}
      />
    );
    expect(screen.getByTestId("property-availability-state")).toHaveTextContent(/Marked as Sold/i);
    expect(screen.getByTestId("desktop-primary-contact-button")).toBeDisabled();
  });

  it("enforces field-level validation (Indian phone, email, unchecked consent), synchronous duplicate prevention, loading label, and accurate success state", async () => {
    let resolvePost!: (res: Response) => void;
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockImplementation(
      () =>
        new Promise<Response>((resolve) => {
          resolvePost = resolve;
        })
    );

    render(
      <PropertyAdvertiserSidebar
        property={buildProperty()}
        config={DEFAULT_PROPERTY_DETAIL_CMS_CONFIG}
        contactCms={DEFAULT_CONTACT_ADVERTISER_CMS_CONFIG}
      />
    );

    fireEvent.click(screen.getByTestId("desktop-primary-contact-button"));
    const dialog = screen.getByTestId("property-contact-dialog");

    // 1. Submit blank form -> shows accessible field-level validation & zero network call
    fireEvent.click(within(dialog).getByTestId("enquiry-submit-button"));
    expect(within(dialog).getByText(/minimum 2 characters/i)).toBeInTheDocument();
    expect(within(dialog).getByText(/valid 10-digit Indian mobile number/i)).toBeInTheDocument();
    expect(within(dialog).getByText(/valid email address/i)).toBeInTheDocument();
    expect(within(dialog).getByText(/accept the contact consent checkbox/i)).toBeInTheDocument();
    expect(fetchSpy).not.toHaveBeenCalled();

    // 2. Fill valid details (pasted phone with spaces/dashes) & check mandatory consent
    fireEvent.change(within(dialog).getByLabelText(/Your Full Name/i), {
      target: { value: "Ananya Verma" },
    });
    fireEvent.change(within(dialog).getByLabelText(/Mobile Number/i), {
      target: { value: "+91 98111-22334" },
    });
    fireEvent.change(within(dialog).getByLabelText(/Email Address/i), {
      target: { value: "ananya@example.com" },
    });
    const consentBox = dialog.querySelector("#crm-consent-checkbox") as HTMLInputElement;
    expect(consentBox.checked).toBe(false);
    fireEvent.click(consentBox);

    // 3. Rapid double-click submits strictly ONCE with immediate pending label
    const submitBtn = within(dialog).getByTestId("enquiry-submit-button");
    fireEvent.click(submitBtn);
    fireEvent.click(submitBtn);
    expect(submitBtn).toHaveTextContent(/Sending enquiry/i);
    expect(submitBtn).toBeDisabled();
    expect(fetchSpy).toHaveBeenCalledTimes(1);

    const requestInit = fetchSpy.mock.calls[0]?.[1];
    const sentBody = JSON.parse(String(requestInit?.body));
    expect(sentBody.phone).toBe("+919811122334");
    expect(sentBody.consentAccepted).toBe(true);
    expect(sentBody.whatsappOptIn).toBe(false);

    // 4. Backend confirms 201 -> shows accurate success panel & stays on page
    resolvePost(
      new Response(
        JSON.stringify({
          enquiryId: "enq-safe-1",
          deduplicated: false,
          message: "Your enquiry has been routed securely to the property owner.",
        }),
        { status: 201, headers: { "Content-Type": "application/json" } }
      )
    );

    const successPanel = await within(dialog).findByTestId("enquiry-success-state");
    expect(successPanel).toHaveTextContent(/routed securely/i);
  });

  it("handles Site Visit request date validation, authorized Contact Desk Reveal (tel: & safe WhatsApp), auth prefill, and recoverable network errors", async () => {
    let enquiryAttempts = 0;
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockImplementation(async (input) => {
        const url = typeof input === "string" ? input : input.toString();
        if (url.includes("/contact-reveal")) {
          return new Response(
            JSON.stringify({
              available: true,
              displayName: "Worli Luxury Desk",
              phone: "+919822222222",
            }),
            { status: 200, headers: { "Content-Type": "application/json" } }
          );
        }
        if (url.includes("/api/enquiries")) {
          enquiryAttempts += 1;
          if (enquiryAttempts === 1) {
            throw new Error("Network down");
          }
          return new Response(
            JSON.stringify({
              enquiryId: "enq-visit-1",
              siteVisitId: "visit-1",
              message: "Site visit request sent.",
            }),
            { status: 201, headers: { "Content-Type": "application/json" } }
          );
        }
        return new Response(JSON.stringify({ ok: true }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        });
      });

    render(
      <PropertyAdvertiserSidebar
        property={buildProperty()}
        config={DEFAULT_PROPERTY_DETAIL_CMS_CONFIG}
        contactCms={DEFAULT_CONTACT_ADVERTISER_CMS_CONFIG}
        viewerPrefill={{
          isAuthenticated: true,
          fullName: "Kabir Singh",
          email: "kabir@example.com",
          phone: "+919876543210",
        }}
      />
    );

    // Open Site Visit directly from sidebar
    fireEvent.click(screen.getAllByRole("button", { name: /Schedule Site Visit/i })[0]!);
    const dialog = screen.getByTestId("property-contact-dialog");

    // Authenticated prefill notice appears & consent remains UNCHECKED
    expect(within(dialog).getByText(/prefilled from your signed-in account/i)).toBeInTheDocument();
    const consentBox = dialog.querySelector("#crm-consent-checkbox") as HTMLInputElement;
    expect(consentBox.checked).toBe(false);

    // Reveal phone blocked before consent
    fireEvent.click(
      within(dialog).getByRole("button", { name: /View Authorized Phone Desk/i })
    );
    expect(within(dialog).getByText(/accept the contact consent checkbox first/i)).toBeInTheDocument();

    // Accept consent -> reveal phone -> renders clickable tel: and safe WhatsApp link
    fireEvent.click(consentBox);
    fireEvent.click(
      within(dialog).getByRole("button", { name: /View Authorized Phone Desk/i })
    );

    const revealed = await within(dialog).findByTestId("revealed-contact-desk");
    expect(within(revealed).getByRole("link", { name: /Call Desk/i })).toHaveAttribute(
      "href",
      "tel:+919822222222"
    );
    const waHref = within(revealed)
      .getByRole("link", { name: /WhatsApp/i })
      .getAttribute("href");
    expect(waHref).toContain("https://wa.me/919822222222");
    expect(waHref).toContain("P25-1901");
    expect(waHref).not.toContain("kabir@example.com");

    // Past visit date rejected client-side
    fireEvent.change(within(dialog).getByLabelText(/Custom Date/i), {
      target: { value: "2020-01-01" },
    });
    fireEvent.click(within(dialog).getByTestId("enquiry-submit-button"));
    expect(within(dialog).getByText(/today or an upcoming visit date/i)).toBeInTheDocument();

    // Pick "Tomorrow" quick chip -> network error preserves inputs -> retry succeeds
    fireEvent.click(within(dialog).getByRole("button", { name: /Tomorrow/i }));
    fireEvent.click(within(dialog).getByTestId("enquiry-submit-button"));

    const errorPanel = await within(dialog).findByTestId("enquiry-error-state");
    expect(errorPanel).toHaveTextContent(/details are preserved/i);
    expect((within(dialog).getByLabelText(/Your Full Name/i) as HTMLInputElement).value).toBe(
      "Kabir Singh"
    );

    fireEvent.click(within(errorPanel).getByRole("button", { name: /Retry submission/i }));
    const success = await within(dialog).findByTestId("enquiry-success-state");
    expect(success).toHaveTextContent(/Pending Advertiser Confirmation/i);
    await waitFor(() => expect(enquiryAttempts).toBe(2));
    expect(fetchSpy).toHaveBeenCalled();
  });

  it("displays auth gate preserving property redirectTo when guest enquiries are disabled", () => {
    render(
      <PropertyAdvertiserSidebar
        property={buildProperty()}
        config={DEFAULT_PROPERTY_DETAIL_CMS_CONFIG}
        contactCms={DEFAULT_CONTACT_ADVERTISER_CMS_CONFIG}
        allowGuestEnquiries={false}
        viewerPrefill={{ isAuthenticated: false }}
      />
    );

    fireEvent.click(screen.getByTestId("desktop-primary-contact-button"));
    const authGate = screen.getByTestId("enquiry-auth-gate");
    expect(within(authGate).getByRole("link", { name: /Sign in to Continue/i })).toHaveAttribute(
      "href",
      "/login?redirectTo=%2Fproperty%2Flodha-world-towers-worli-mumbai"
    );
  });
});
