import * as React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { BrokerListingsWorkspace, type Inventory } from "@/components/broker/broker-listings-workspace";
import { BrokerPropertyCockpit } from "@/components/broker/broker-property-cockpit";
import {
  classifyPropertyExpiry,
  formatPaymentEntitlementLabel,
  formatPropertyListingStatusLabel,
  formatPropertyPriceSummary,
  type BrokerInventoryProperty,
} from "@/components/broker/broker-property-primitives";
import type { BrokerPropertyDetail } from "@/types/broker-dashboard";

const mockPush = vi.fn();
const mockRefresh = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: mockPush, replace: vi.fn(), refresh: mockRefresh }),
  usePathname: () => "/dashboard/broker/properties",
  useSearchParams: () => new URLSearchParams(),
}));

function makeProperty(
  overrides: Partial<BrokerInventoryProperty> = {}
): BrokerInventoryProperty {
  return {
    id: "prop_1",
    slug: "dlf-phase-5-golf-residence-4bhk",
    referenceCode: "P25-GGM-1042",
    title: "4 BHK Golf-Facing Residence, DLF Phase 5",
    status: "ACTIVE",
    version: 3,
    purposeCode: "SALE",
    categoryName: "Residential",
    propertyTypeName: "Apartment",
    city: "Gurugram",
    locality: "Golf Course Road",
    price: 54000000,
    priceFrequency: "TOTAL",
    coverImageUrl: "/images/properties/dlf-the-camellias.jpg",
    mediaCount: 8,
    viewsTotal: 428,
    uniqueViewsTotal: 312,
    enquiryCount: 19,
    favoriteCount: 34,
    hasPendingRevision: false,
    moderationReason: null,
    isVerified: true,
    updatedAt: "2026-12-16T08:30:00.000Z",
    publishedAt: "2026-12-01T09:00:00.000Z",
    expiresAt: "2026-12-20T09:00:00.000Z",
    organizationId: "org_1",
    organizationName: "Apex Realty Partners",
    assignedToUserId: "ag_1",
    assignedToName: "Meera Kapoor",
    ownerName: "Rajeev Khanna",
    paymentStatus: "PAYMENT_COMPLETED",
    paymentOrderId: "ord_101",
    createdAt: "2026-11-28T09:00:00.000Z",
    ...overrides,
  };
}

function makeInventory(overrides: Partial<Inventory> = {}): Inventory {
  return {
    items: [
      makeProperty(),
      makeProperty({
        id: "prop_2",
        slug: "cyber-hub-grade-a-office",
        referenceCode: "P25-GGM-2091",
        title: "Grade-A Furnished Office Suite, Cyber City",
        status: "PENDING_MODERATION",
        version: 1,
        purposeCode: "LEASE",
        categoryName: "Commercial",
        propertyTypeName: "Office Space",
        city: "Gurugram",
        locality: "DLF Cyber City",
        price: 185000,
        priceFrequency: "MONTHLY",
        coverImageUrl: "/images/categories/retail-showrooms.jpg",
        mediaCount: 5,
        viewsTotal: 64,
        uniqueViewsTotal: 51,
        enquiryCount: 4,
        favoriteCount: 7,
        isVerified: false,
        expiresAt: null,
        paymentStatus: "PENDING_PAYMENT",
        paymentOrderId: null,
      }),
      makeProperty({
        id: "prop_3",
        slug: "sohna-road-corner-plot",
        referenceCode: "P25-GGM-3044",
        title: "320 Sq.Yd. North-East Corner Residential Plot",
        status: "REJECTED",
        version: 2,
        purposeCode: "SALE",
        categoryName: "Land",
        propertyTypeName: "Residential Plot",
        city: "Gurugram",
        locality: "Sector 65",
        price: 38500000,
        priceFrequency: "TOTAL",
        coverImageUrl: null,
        mediaCount: 0,
        viewsTotal: 12,
        uniqueViewsTotal: 10,
        enquiryCount: 0,
        favoriteCount: 1,
        isVerified: false,
        moderationReason: "Upload at least one clear site photograph and verify plot boundary dimensions.",
        expiresAt: null,
        paymentStatus: "PAYMENT_FAILED",
        paymentOrderId: "ord_103",
      }),
    ],
    totalCount: 3,
    statusCounts: {
      ACTIVE: 1,
      PENDING_MODERATION: 1,
      DRAFT: 2,
      REJECTED: 1,
      PAUSED: 0,
      EXPIRED: 0,
    },
    page: 1,
    pageSize: 20,
    totalPages: 1,
    ...overrides,
  };
}

function makeDetail(overrides: Partial<BrokerPropertyDetail> = {}): BrokerPropertyDetail {
  return {
    id: "prop_1",
    slug: "dlf-phase-5-golf-residence-4bhk",
    referenceCode: "P25-GGM-1042",
    title: "4 BHK Golf-Facing Residence, DLF Phase 5",
    description:
      "Corner 4 BHK residence overlooking the championship golf greens with private lift lobby, Italian marble flooring, and 3 covered basement parking bays.",
    status: "ACTIVE",
    version: 3,
    purposeCode: "SALE",
    categoryName: "Residential",
    propertyTypeName: "Apartment",
    city: "Gurugram",
    locality: "Golf Course Road",
    state: "Haryana",
    price: 54000000,
    priceFrequency: "TOTAL",
    bedrooms: 4,
    carpetAreaSqft: 3420,
    isVerified: true,
    moderationReason: null,
    legalOwnerName: "Rajeev Khanna",
    listedByName: "Meera Kapoor",
    organization: {
      id: "org_1",
      name: "Apex Realty Partners",
      status: "VERIFIED",
    },
    canEdit: true,
    canReassign: true,
    activeAssignment: {
      id: "asn_1",
      assignedToUserId: "ag_1",
      assignedToName: "Meera Kapoor",
      assignedToEmail: "meera@apexrealty.in",
      note: "Primary relationship lead for golf-course inventory.",
      assignedAt: "2026-12-01T10:00:00.000Z",
    },
    assignmentHistory: [
      {
        id: "asn_1",
        assignedToName: "Meera Kapoor",
        assignedByName: "Vikram Sethi",
        isActive: true,
        note: "Primary relationship lead for golf-course inventory.",
        createdAt: "2026-12-01T10:00:00.000Z",
        unassignedAt: null,
      },
    ],
    analytics: {
      viewsTotal: 428,
      uniqueViewsTotal: 312,
      enquiryCount: 19,
      favoriteCount: 34,
    },
    media: [
      {
        id: "med_1",
        url: "/images/properties/dlf-the-camellias.jpg",
        altText: "Golf-facing facade view",
        mediaType: "IMAGE",
        isPrimary: true,
        moderationStatus: "APPROVED",
      },
      {
        id: "med_2",
        url: "/images/hero/luxury-living-interior.jpg",
        altText: "Double-height living lounge",
        mediaType: "IMAGE",
        isPrimary: false,
        moderationStatus: "APPROVED",
      },
    ],
    moderationHistory: [
      {
        id: "mod_2",
        action: "APPROVE_LISTING",
        fromStatus: "PENDING_MODERATION",
        toStatus: "ACTIVE",
        reason: "Specifications and media verified against submission.",
        createdAt: "2026-12-01T09:00:00.000Z",
      },
      {
        id: "mod_1",
        action: "SUBMIT_FOR_MODERATION",
        fromStatus: "DRAFT",
        toStatus: "PENDING_MODERATION",
        reason: null,
        createdAt: "2026-11-30T14:20:00.000Z",
      },
    ],
    ...overrides,
  };
}

describe("Phase 32 — Broker Property Management Formatters & Separators", () => {
  it("formats Indian sale prices, recurring rents, and never displays ₹0", () => {
    const sale = formatPropertyPriceSummary(54000000, "TOTAL", "SALE");
    expect(sale.primary).toBe("₹5.4 Cr");
    expect(sale.accessibleFull).toContain("5,40,00,000");

    const rent = formatPropertyPriceSummary(185000, "MONTHLY", "LEASE");
    expect(rent.primary).toBe("₹1.85 Lakh / mo");
    expect(rent.accessibleFull).toContain("per month");

    const missing = formatPropertyPriceSummary(0, "TOTAL", "SALE");
    expect(missing.primary).toBe("Price pending");
    expect(missing.primary).not.toContain("₹0");
  });

  it("strictly separates listing status, payment entitlement, and expiry classification", () => {
    expect(formatPropertyListingStatusLabel("ACTIVE")).toBe("Published");
    expect(formatPropertyListingStatusLabel("PENDING_MODERATION")).toBe("Pending Review");
    expect(formatPropertyListingStatusLabel("CHANGES_REQUESTED")).toBe("Changes Requested");

    expect(formatPaymentEntitlementLabel("PAYMENT_COMPLETED")).toEqual({
      label: "Paid",
      tone: "success",
    });
    expect(formatPaymentEntitlementLabel("PENDING_PAYMENT")).toEqual({
      label: "Payment Pending",
      tone: "warning",
    });
    expect(formatPaymentEntitlementLabel("PAYMENT_FAILED")).toEqual({
      label: "Payment Failed",
      tone: "destructive",
    });
    expect(formatPaymentEntitlementLabel(null)).toBeNull();

    const ref = new Date("2026-12-16T12:00:00.000Z");
    expect(classifyPropertyExpiry("2026-12-15T12:00:00.000Z", ref)).toEqual({
      state: "EXPIRED",
      label: "Expired",
      daysRemaining: 0,
    });
    expect(classifyPropertyExpiry("2026-12-20T12:00:00.000Z", ref)).toEqual({
      state: "EXPIRING_SOON",
      label: "Expires in 4d",
      daysRemaining: 4,
    });
    expect(classifyPropertyExpiry("2027-01-10T12:00:00.000Z", ref)).toEqual({
      state: "ACTIVE",
      label: "Live (25d left)",
      daysRemaining: 25,
    });
  });
});

describe("Phase 32 — BrokerListingsWorkspace Inventory Operations", () => {
  beforeEach(() => {
    window.localStorage.clear();
    mockPush.mockReset();
    mockRefresh.mockReset();
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("renders real server statusCounts summary strip, Shopify status tabs, and switches Table/Grid + optional columns", async () => {
    render(<BrokerListingsWorkspace initial={makeInventory()} />);

    // Real server aggregates: 1 ACTIVE + 1 PENDING + 2 DRAFT + 1 REJECTED = 5 total
    const summarySection = screen.getByLabelText("Property inventory summary");
    expect(within(summarySection).getByText("Total Inventory")).toBeTruthy();
    expect(within(summarySection).getByText("5")).toBeTruthy();
    expect(within(summarySection).getByText("Published Live")).toBeTruthy();
    expect(within(summarySection).getByText("Pending Review")).toBeTruthy();
    expect(within(summarySection).getByText("Drafts & Revisions")).toBeTruthy();

    // Primary status tabs
    const tablist = screen.getByRole("tablist", { name: "Filter inventory by listing status" });
    expect(within(tablist).getByRole("tab", { name: /All Properties/i })).toBeTruthy();
    expect(within(tablist).getByRole("tab", { name: /Published/i })).toBeTruthy();
    expect(within(tablist).getByRole("tab", { name: /Pending Review/i })).toBeTruthy();

    // Desktop table renders property identity, payment badge, and expiry link
    const table = screen.getByRole("table");
    expect(within(table).getByText("4 BHK Golf-Facing Residence, DLF Phase 5")).toBeTruthy();
    expect(within(table).getByText("Paid")).toBeTruthy();
    expect(within(table).getByText("Payment Pending")).toBeTruthy();
    expect(within(table).getByText("Payment Failed")).toBeTruthy();
    expect(within(table).getByText("Renew ₹49")).toBeTruthy();

    // Toggle optional column via Columns popover
    expect(screen.getByRole("columnheader", { name: "Location" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: /Columns/i }));
    const locationCheckbox = await screen.findByLabelText("Location");
    fireEvent.click(locationCheckbox);
    expect(screen.queryByRole("columnheader", { name: "Location" })).toBeNull();
    expect(JSON.parse(window.localStorage.getItem("p25.broker.propertyColumns") ?? "{}")).toMatchObject({
      location: false,
    });

    // Switch to Grid View
    fireEvent.click(screen.getByRole("button", { name: /^Grid$/i }));
    expect(screen.getByTestId("desktop-property-grid")).toBeTruthy();
    expect(window.localStorage.getItem("p25.broker.propertyView")).toBe("grid");
  });

  it("triggers server sort, status filter, debounced search, active filter chips, and clear all", async () => {
    const baseInventory = makeInventory();
    const rejectedItem = baseInventory.items[2]!;
    const fetchMock = vi.fn(async (params: URLSearchParams) => {
      return makeInventory({
        items: params.get("status") === "REJECTED" ? [rejectedItem] : baseInventory.items,
        totalCount: params.get("status") === "REJECTED" ? 1 : 3,
      });
    });

    render(<BrokerListingsWorkspace initial={makeInventory()} onFetchInventory={fetchMock} />);

    // Sort by Most Viewed
    const sortSelect = screen.getByLabelText("Sort properties");
    fireEvent.change(sortSelect, { target: { value: "views_desc" } });
    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalled();
    });
    const lastSortCall = fetchMock.mock.calls.at(-1)?.[0];
    expect(lastSortCall?.get("sort")).toBe("views_desc");
    expect(screen.getByText("Sort: Most Viewed")).toBeTruthy();

    // Filter by status dropdown
    const statusSelect = screen.getByLabelText("Filter by lifecycle or payment status");
    fireEvent.change(statusSelect, { target: { value: "REJECTED" } });
    await waitFor(() => {
      expect(fetchMock.mock.calls.at(-1)?.[0]?.get("status")).toBe("REJECTED");
    });
    expect(screen.getByText("Status: Rejected")).toBeTruthy();

    // Search via searchbox + Enter
    const searchInput = screen.getByRole("searchbox", { name: "Search properties" });
    fireEvent.change(searchInput, { target: { value: "P25-GGM-1042" } });
    fireEvent.keyDown(searchInput, { key: "Enter" });
    await waitFor(() => {
      expect(fetchMock.mock.calls.at(-1)?.[0]?.get("q")).toBe("P25-GGM-1042");
    });

    // Clear all resets status, q, and sort
    fireEvent.click(screen.getByRole("button", { name: "Clear all" }));
    await waitFor(() => {
      const resetParams = fetchMock.mock.calls.at(-1)?.[0];
      expect(resetParams?.get("status")).toBe("ALL");
      expect(resetParams?.get("sort")).toBe("updated_desc");
      expect(resetParams?.get("q")).toBeNull();
    });
  });

  it("opens confirmation dialog for Pause Visibility and executes status command cleanly", async () => {
    const fetchMock = vi.fn(async () => makeInventory());
    const statusCommandMock = vi.fn<
      (property: BrokerInventoryProperty, command: string) => Promise<void>
    >(async () => undefined);

    render(
      <BrokerListingsWorkspace
        initial={makeInventory()}
        onFetchInventory={fetchMock}
        onExecuteStatusCommand={statusCommandMock}
      />
    );

    const menuButton = screen.getByRole("button", {
      name: "More actions for 4 BHK Golf-Facing Residence, DLF Phase 5",
    });
    fireEvent.keyDown(menuButton, { key: "Enter" });

    const pauseItem = await screen.findByText("Pause Visibility");
    fireEvent.click(pauseItem);

    // Confirmation AlertDialog opens before executing mutation
    expect(await screen.findByText("Pause public visibility?")).toBeTruthy();
    expect(statusCommandMock).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "Pause Listing" }));
    await waitFor(() => {
      expect(statusCommandMock).toHaveBeenCalledTimes(1);
    });
    expect(statusCommandMock.mock.calls[0]?.[0]?.id).toBe("prop_1");
    expect(statusCommandMock.mock.calls[0]?.[1]).toBe("PAUSE");
    expect(await screen.findByRole("status")).toHaveTextContent(/Updated/i);
  });

  it("renders honest empty state with Add New Property + ₹25 Listing Checkout and recovers from API error", async () => {
    const failingFetch = vi
      .fn<() => Promise<Inventory>>()
      .mockRejectedValueOnce(new Error("Temporary database timeout"))
      .mockResolvedValueOnce(makeInventory());

    render(
      <BrokerListingsWorkspace
        initial={makeInventory({ items: [], totalCount: 0, statusCounts: { ACTIVE: 0 } })}
        onFetchInventory={failingFetch}
      />
    );

    expect(screen.getByText("No properties in your inventory yet")).toBeTruthy();
    expect(screen.getByRole("link", { name: /Add New Property/i })).toHaveAttribute(
      "href",
      "/dashboard/broker/properties/new"
    );
    expect(screen.getAllByRole("link", { name: /₹25 Listing Checkout/i })[0]).toHaveAttribute(
      "href",
      "/dashboard/broker/listing-checkout"
    );

    // Trigger error via tab click and verify Retry button recovers
    fireEvent.click(screen.getByRole("tab", { name: /Published/i }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Temporary database timeout");

    fireEvent.click(screen.getByRole("button", { name: /Retry/i }));
    await waitFor(() => {
      expect(screen.getByText("4 BHK Golf-Facing Residence, DLF Phase 5")).toBeTruthy();
    });
  });
});

describe("Phase 32 — BrokerPropertyCockpit Detail, Media, Approval & RBAC", () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("renders architectural header, 4 separated engagement metrics, completeness checklist, media lightbox, and moderation timeline", async () => {
    render(
      <BrokerPropertyCockpit
        initialDetail={makeDetail()}
        eligibleAgents={[
          { userId: "ag_1", fullName: "Meera Kapoor", roleLabel: "Senior Agent" },
          { userId: "ag_2", fullName: "Vikram Sethi", roleLabel: "Agency Manager" },
        ]}
        disableDocumentationFetch={true}
      />
    );

    // Header & verified badge (only because isVerified: true)
    expect(
      screen.getByRole("heading", { name: "4 BHK Golf-Facing Residence, DLF Phase 5" })
    ).toBeTruthy();
    expect(screen.getByText("Verified Listing")).toBeTruthy();
    expect(screen.getByRole("link", { name: /Live Listing/i })).toHaveAttribute(
      "href",
      "/property/dlf-phase-5-golf-residence-4bhk"
    );

    // 4 real engagement cards (Views vs Unique Visitors separated)
    const perfSection = screen.getByLabelText("Property performance snapshot");
    expect(within(perfSection).getByText("Total Views")).toBeTruthy();
    expect(within(perfSection).getByText("428")).toBeTruthy();
    expect(within(perfSection).getByText("Unique Visitors")).toBeTruthy();
    expect(within(perfSection).getByText("312")).toBeTruthy();
    expect(within(perfSection).getByText("Property Enquiries")).toBeTruthy();
    expect(within(perfSection).getByText("Saved Favorites")).toBeTruthy();

    // Honest Listing Completeness checklist (no fake AI score)
    expect(screen.getByText("Listing Completeness")).toBeTruthy();
    expect(screen.getByText("6 / 6 fields")).toBeTruthy();

    // Switch to Media tab and open Lightbox Preview
    fireEvent.click(screen.getByRole("tab", { name: /Media \(2\)/i }));
    expect(screen.getByTestId("cockpit-media-panel")).toBeTruthy();
    expect(screen.getByText("Cover")).toBeTruthy();
    fireEvent.click(screen.getByAltText("Golf-facing facade view"));
    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByText(/Cover Photograph/i)).toBeTruthy();
    fireEvent.keyDown(dialog, { key: "Escape" });

    // Switch to Approval & Timeline tab and inspect real moderation history
    fireEvent.click(screen.getByRole("tab", { name: /Approval & Timeline \(2\)/i }));
    expect(screen.getByTestId("cockpit-approval-panel")).toBeTruthy();
    expect(screen.getByText(/APPROVE LISTING/i)).toBeTruthy();
    expect(screen.getByText("Specifications and media verified against submission.")).toBeTruthy();
  });

  it("renders moderation rejection alert, respects RBAC/owner privacy, and confirms Resubmit action", async () => {
    const refreshedDetail = makeDetail({
      status: "PENDING_MODERATION",
      isVerified: false,
      canReassign: false,
      legalOwnerName: "Property Owner (Private)",
      moderationReason: null,
    });
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const url = typeof input === "string" ? input : input.toString();
      if (url.includes("/status")) {
        return new Response(JSON.stringify({ status: "PENDING_MODERATION" }), {
          status: 200,
          headers: { "content-type": "application/json" },
        });
      }
      return new Response(JSON.stringify(refreshedDetail), {
        status: 200,
        headers: { "content-type": "application/json" },
      });
    });

    render(
      <BrokerPropertyCockpit
        initialDetail={makeDetail({
          status: "REJECTED",
          isVerified: false,
          canReassign: false,
          legalOwnerName: "Property Owner (Private)",
          moderationReason: "Clarify super built-up vs carpet area and upload exterior front photo.",
        })}
        eligibleAgents={[]}
        disableDocumentationFetch={true}
      />
    );

    // No verified badge & no Live Listing button when REJECTED
    expect(screen.queryByText("Verified Listing")).toBeNull();
    expect(screen.queryByRole("link", { name: /Live Listing/i })).toBeNull();

    // Legal owner privacy respected
    expect(screen.getByText("Property Owner (Private)")).toBeTruthy();

    // Moderation rejection callout displayed
    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent(
      "Clarify super built-up vs carpet area and upload exterior front photo."
    );

    // Confirm Resubmit via AlertDialog
    fireEvent.click(within(alert).getByRole("button", { name: "Resubmit" }));
    expect(await screen.findByText("Resubmit listing for moderation review?")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Resubmit Listing" }));

    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledWith(
        "/api/account/properties/prop_1/status",
        expect.objectContaining({
          method: "PATCH",
        })
      );
    });

    // Team tab hides reassignment form for non-managers
    fireEvent.click(screen.getByRole("tab", { name: /Team & Assignment/i }));
    expect(screen.queryByRole("button", { name: /Save Assignment/i })).toBeNull();
    expect(
      screen.getByText(/Only Agency Owners or Managers can reassign inventory/i)
    ).toBeTruthy();
  });
});
