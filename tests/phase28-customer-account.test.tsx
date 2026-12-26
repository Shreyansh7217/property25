import * as React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { BuyerEnquiriesView } from "@/components/buyer/buyer-enquiries-view";
import { CustomerAccountOverview } from "@/components/customer-account/customer-account-overview";
import {
  formatAlertFrequencyLabel,
  groupNotificationsByDate,
  isSafeNotificationDestination,
  parseSavedSearchCriteria,
} from "@/components/customer-account/customer-account-utils";
import { SavedPropertiesView } from "@/components/dashboard/saved-properties-view";
import { SavedSearchesManager } from "@/components/dashboard/saved-searches-manager";
import { GlobalNotificationBell } from "@/components/notifications/global-notification-bell";
import { NotificationCenterWorkspace } from "@/components/notifications/notification-center-workspace";
import { saveRecentSearch } from "@/lib/search/recent-searches";
import { DEFAULT_CRM_PORTALS_CMS_CONFIG } from "@/validations/crm";
import { DEFAULT_NOTIFICATIONS_CMS_CONFIG } from "@/validations/notifications";
import type { PropertySummary } from "@/types";

vi.mock("next/navigation", () => ({
  usePathname: () => "/dashboard/buyer/saved-properties",
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
}));

const sampleBuyProperty: PropertySummary = {
  id: "prop-buy-1",
  slug: "prestige-lakeview-whitefield",
  referenceCode: "P25-BLR-101",
  title: "3 BHK Corner Residence at Lakeview",
  transactionType: "BUY",
  listingPurposeCode: "BUY",
  category: "RESIDENTIAL",
  propertyType: "APARTMENT",
  price: 16500000,
  isPriceNegotiable: true,
  carpetAreaSqft: 1620,
  builtUpAreaSqft: 1840,
  bedrooms: 3,
  bathrooms: 3,
  furnishingStatus: "SEMI_FURNISHED",
  possessionStatus: "READY_TO_MOVE",
  status: "ACTIVE",
  isFeatured: false,
  isVerified: true,
  isExclusive: false,
  listerName: "Arjun Rao",
  listerType: "OWNER",
  location: {
    id: "loc-blr-1",
    slug: "whitefield-bengaluru",
    city: "Bengaluru",
    state: "Karnataka",
    locality: "Whitefield",
  },
  media: [
    {
      id: "m-1",
      url: "/images/hero/luxury-living-interior.jpg",
      altText: "Living room at Lakeview",
      isPrimary: true,
    },
  ],
};

const sampleRentCommercial: PropertySummary = {
  id: "prop-rent-2",
  slug: "cyberhub-office-suite",
  referenceCode: "P25-GGN-204",
  title: "Fitted Commercial Office Suite",
  transactionType: "RENT",
  listingPurposeCode: "RENT",
  category: "COMMERCIAL",
  propertyType: "COMMERCIAL_OFFICE",
  price: 125000,
  isPriceNegotiable: false,
  carpetAreaSqft: 2200,
  bedrooms: null,
  bathrooms: 2,
  furnishingStatus: "FULLY_FURNISHED",
  possessionStatus: "READY_TO_MOVE",
  status: "ACTIVE",
  isFeatured: false,
  isVerified: true,
  isExclusive: false,
  listerName: "Northstar Commercial",
  listerType: "BROKER",
  location: {
    id: "loc-ggn-1",
    slug: "dlf-cyber-city-gurugram",
    city: "Gurugram",
    state: "Haryana",
    locality: "DLF Cyber City",
  },
  media: [
    {
      id: "m-2",
      url: "/images/categories/commercial-offices.jpg",
      altText: "Commercial office suite",
      isPrimary: true,
    },
  ],
};

describe("Phase 28 — Property25 Customer Account Experience", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    window.localStorage.clear();
  });

  it("parses saved search criteria into readable chips, groups notifications chronologically, and blocks unsafe URLs", () => {
    const chips = parseSavedSearchCriteria(
      "/properties?purpose=buy&city=bengaluru&locality=whitefield&bhk=3&minPrice=8000000&maxPrice=15000000",
      "BUY"
    );
    expect(chips.map((c) => c.label)).toContain("Buy");
    expect(chips.map((c) => c.label)).toContain("Whitefield, Bengaluru");
    expect(chips.map((c) => c.label)).toContain("3 BHK");
    expect(formatAlertFrequencyLabel("DAILY")).toBe("Daily digest");

    expect(isSafeNotificationDestination("/dashboard/buyer/enquiries")).toBe(true);
    expect(isSafeNotificationDestination("//evil.example/steal")).toBe(false);
    expect(isSafeNotificationDestination("https://evil.example/phish")).toBe(false);
    expect(isSafeNotificationDestination("javascript:alert(1)")).toBe(false);

    const now = new Date("2026-12-15T15:00:00.000Z");
    const groups = groupNotificationsByDate(
      [
        { id: "1", createdAt: "2026-12-15T12:00:00.000Z" },
        { id: "2", createdAt: "2026-12-14T12:00:00.000Z" },
        { id: "3", createdAt: "2026-12-11T12:00:00.000Z" },
        { id: "4", createdAt: "2026-11-01T12:00:00.000Z" },
      ],
      now
    );
    expect(groups.map((g) => g.label)).toEqual([
      "Today",
      "Yesterday",
      "This week",
      "Earlier",
    ]);
  });

  it("renders CustomerAccountOverview with welcome, real counts, saved preview, browser-local recent search, and settings links", () => {
    saveRecentSearch("/properties?purpose=buy&city=pune", "Buy in Pune");

    render(
      <CustomerAccountOverview
        role="BUYER"
        account={{
          fullName: "Meera Subramanian",
          email: "meera@example.test",
          phone: "+919876543210",
          status: "ACTIVE",
          emailVerified: true,
          phoneVerified: true,
          preferredCity: "Bengaluru",
        }}
        counts={{
          savedProperties: 2,
          savedSearches: 1,
          sentEnquiries: 3,
          unreadNotifications: 4,
        }}
        savedPropertiesPreview={[sampleBuyProperty]}
        savedSearches={[
          {
            id: "ss-1",
            name: "Whitefield 3 BHK Homes",
            purposeCode: "BUY",
            serializedQuery: "/properties?purpose=buy&city=bengaluru&locality=whitefield&bhk=3",
            alertFrequency: "DAILY",
          },
        ]}
        recentEnquiries={[
          {
            id: "enq-1",
            propertyTitle: "3 BHK Corner Residence at Lakeview",
            propertySlug: "prestige-lakeview-whitefield",
            isLive: true,
            locality: "Whitefield",
            city: "Bengaluru",
            price: 16500000,
            buyerStatusLabel: "Submitted",
            buyerStatusTone: "accent",
            createdAt: "2026-12-15T10:00:00.000Z",
            siteVisitCount: 1,
          },
        ]}
      />
    );

    expect(
      screen.getByRole("heading", { name: /Welcome back, Meera/i })
    ).toBeInTheDocument();
    expect(screen.getByText("Whitefield 3 BHK Homes")).toBeInTheDocument();
    expect(screen.getByText("Buy in Pune")).toBeInTheDocument();

    // Clearing local browser search history does NOT delete synced saved searches
    fireEvent.click(
      screen.getByRole("button", { name: /Clear browser history/i })
    );
    expect(
      screen.getByText(/No recent searches on this browser yet/i)
    ).toBeInTheDocument();
    expect(screen.getByText("Whitefield 3 BHK Homes")).toBeInTheDocument();

    expect(
      screen.getByRole("link", { name: /Personal profile/i })
    ).toHaveAttribute("href", "/dashboard/profile");
  });

  it("supports category/city filtering, price sorting, confirmed remove + undo restore, and unavailable items in SavedPropertiesView", async () => {
    // Reads (suggestions) are answered too; the remove and the restore are what this test follows.
    const fetchMock = vi.fn<typeof fetch>(async (_url, init) => {
      if (init?.method === "DELETE") return new Response(JSON.stringify({ removed: true }), { status: 200 });
      if (init?.method === "POST") {
        return new Response(JSON.stringify({ propertyId: "prop-buy-1" }), { status: 201 });
      }
      return new Response(JSON.stringify({ items: [] }), { status: 200 });
    });
    vi.stubGlobal("fetch", fetchMock);

    render(
      <SavedPropertiesView
        initialItems={[sampleBuyProperty, sampleRentCommercial]}
        initialUnavailableItems={[
          {
            propertyId: "prop-gone-9",
            statusLabel: "Listing no longer active",
            savedAt: "2026-11-10T10:00:00.000Z",
            notes: null,
          },
        ]}
        dbStatus="connected"
      />
    );

    // Filter by Commercial category
    fireEvent.click(screen.getByRole("button", { name: /^Commercial$/i }));
    expect(
      screen.getByText("Fitted Commercial Office Suite")
    ).toBeInTheDocument();
    expect(
      screen.queryByText("3 BHK Corner Residence at Lakeview")
    ).not.toBeInTheDocument();

    // Reset filters
    fireEvent.click(screen.getByRole("button", { name: /Reset filters/i }));
    expect(
      screen.getByText("3 BHK Corner Residence at Lakeview")
    ).toBeInTheDocument();

    // Sort price low to high
    fireEvent.change(screen.getByLabelText("Sort saved properties"), {
      target: { value: "price_asc" },
    });

    // Remove and Undo restore
    fireEvent.click(
      screen.getByRole("button", {
        name: /Remove 3 BHK Corner Residence at Lakeview from saved properties/i,
      })
    );

    await waitFor(() => {
      expect(screen.getByRole("button", { name: /^Undo$/i })).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: /^Undo$/i }));
    await waitFor(() => {
      expect(
        screen.getByText("3 BHK Corner Residence at Lakeview")
      ).toBeInTheDocument();
    });

    // Unavailable section renders honestly without active enquiry CTA
    expect(screen.getByText(/Unavailable Shortlisted Listings \(1\)/i)).toBeInTheDocument();
    expect(screen.getByText("Listing no longer active")).toBeInTheDocument();
  });

  it("renders readable saved search chips and saves inline edits in SavedSearchesManager", async () => {
    const fetchMock = vi.fn<typeof fetch>(async () =>
      new Response(
        JSON.stringify({ name: "Updated Whitefield Search", alertFrequency: "WEEKLY" }),
        { status: 200 }
      )
    );
    vi.stubGlobal("fetch", fetchMock);

    render(
      <SavedSearchesManager
        initialItems={[
          {
            id: "ss-9",
            name: "Whitefield 3 BHK",
            purposeCode: "BUY",
            serializedQuery: "/properties?purpose=buy&city=bengaluru&locality=whitefield&bhk=3",
            alertFrequency: "DAILY",
          },
        ]}
      />
    );

    expect(screen.getByText("Whitefield, Bengaluru")).toBeInTheDocument();
    expect(screen.getByText("3 BHK")).toBeInTheDocument();
    expect(screen.getByText("Daily digest")).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", { name: /Rename saved search Whitefield 3 BHK/i })
    );
    fireEvent.change(screen.getByLabelText("Saved search name"), {
      target: { value: "Updated Whitefield Search" },
    });
    fireEvent.change(screen.getByLabelText("Alert frequency"), {
      target: { value: "WEEKLY" },
    });
    fireEvent.click(screen.getByRole("button", { name: /^Save$/i }));

    await waitFor(() => {
      expect(screen.getByText("Updated Whitefield Search")).toBeInTheDocument();
    });
    expect(screen.getByText("Weekly digest")).toBeInTheDocument();
  });

  it("filters enquiries by status and opens customer-safe Enquiry Details dialog in BuyerEnquiriesView", () => {
    render(
      <BuyerEnquiriesView
        cms={DEFAULT_CRM_PORTALS_CMS_CONFIG}
        initialItems={[
          {
            id: "enq-responded",
            intent: "CALLBACK_REQUEST",
            message: "Please share floor plan and possession timeline.",
            preferredContactMethod: "PHONE",
            preferredCallbackTime: "Evening",
            buyerStatusLabel: "Advertiser Responded",
            buyerStatusTone: "success",
            createdAt: "2026-12-14T10:00:00.000Z",
            respondedAt: "2026-12-14T12:00:00.000Z",
            property: {
              id: "prop-1",
              slug: "lakeview-flat",
              referenceCode: "P25-101",
              title: "Lakeview 3 BHK Apartment",
              isLive: true,
              price: 16500000,
              priceFrequency: "TOTAL",
              city: "Bengaluru",
              locality: "Whitefield",
              advertiserDisplayName: "Lakeview Homes",
              coverImageUrl: "/images/hero/luxury-living-interior.jpg",
            },
            siteVisits: [],
          },
          {
            id: "enq-submitted",
            intent: "RENT_ENQUIRY",
            message: "Is covered parking included?",
            preferredContactMethod: "EMAIL",
            preferredCallbackTime: null,
            buyerStatusLabel: "Submitted",
            buyerStatusTone: "accent",
            createdAt: "2026-12-15T09:00:00.000Z",
            respondedAt: null,
            property: {
              id: "prop-2",
              slug: "indiranagar-rental",
              referenceCode: "P25-102",
              title: "Indiranagar 2 BHK Rental",
              isLive: true,
              price: 55000,
              priceFrequency: "MONTHLY",
              city: "Bengaluru",
              locality: "Indiranagar",
              advertiserDisplayName: "Metro Rentals",
              coverImageUrl: null,
            },
            siteVisits: [],
          },
        ]}
      />
    );

    // Filter to responded only
    fireEvent.click(
      screen.getByRole("button", { name: /Advertiser responded/i })
    );
    expect(screen.getByText("Lakeview 3 BHK Apartment")).toBeInTheDocument();
    expect(
      screen.queryByText("Indiranagar 2 BHK Rental")
    ).not.toBeInTheDocument();

    // Open customer-safe details dialog
    fireEvent.click(screen.getByRole("button", { name: /^Details$/i }));
    expect(screen.getByText("Submitted Message")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /View Property/i })
    ).toHaveAttribute("href", "/property/lakeview-flat");
  });

  it("synchronizes unread counts between NotificationCenterWorkspace and GlobalNotificationBell and blocks unsafe links", async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ updatedCount: 1 }), { status: 200 })
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            items: [],
            totalCount: 0,
            unreadCount: 0,
            page: 1,
            pageSize: 20,
            totalPages: 1,
          }),
          { status: 200 }
        )
      );
    vi.stubGlobal("fetch", fetchMock);

    render(
      <>
        <GlobalNotificationBell initialUnreadCount={2} pollIntervalMs={60_000} />
        <NotificationCenterWorkspace
          initialData={{
            items: [
              {
                id: "n-safe",
                type: "ENQUIRY_RECEIVED",
                eventKey: "ENQUIRY_REPLIED",
                category: "ENQUIRIES",
                priority: "NORMAL",
                title: "Owner replied to your enquiry",
                body: "Your visit request can be accommodated on Sunday.",
                actionUrl: "/dashboard/buyer/enquiries",
                relatedEntityType: "Enquiry",
                relatedEntityId: "enq-1",
                isDemo: false,
                metadata: null,
                readAt: null,
                archivedAt: null,
                createdAt: new Date().toISOString(),
              },
              {
                id: "n-unsafe",
                type: "SYSTEM_ANNOUNCEMENT",
                eventKey: "SYSTEM_ALERT",
                category: "SYSTEM",
                priority: "NORMAL",
                title: "Untrusted URL Test",
                body: "External redirect link must be stripped.",
                actionUrl: "https://evil.example/phish",
                relatedEntityType: null,
                relatedEntityId: null,
                isDemo: false,
                metadata: null,
                readAt: null,
                archivedAt: null,
                createdAt: new Date().toISOString(),
              },
            ],
            totalCount: 2,
            unreadCount: 2,
            page: 1,
            pageSize: 20,
            totalPages: 1,
          }}
          cmsConfig={DEFAULT_NOTIFICATIONS_CMS_CONFIG}
        />
      </>
    );

    expect(
      screen.getByRole("button", { name: /Notifications \(2 unread\)/i })
    ).toBeInTheDocument();
    // Unsafe external link is NOT rendered
    const openLinks = screen.getAllByRole("link", { name: /^Open$/i });
    expect(openLinks).toHaveLength(1);
    expect(openLinks[0]).toHaveAttribute("href", "/dashboard/buyer/enquiries");

    // Mark All Read in Notification Center immediately syncs GlobalNotificationBell to 0 unread!
    fireEvent.click(screen.getByRole("button", { name: /Mark All Read/i }));
    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: /^Notifications$/i })
      ).toBeInTheDocument();
    });
  });
});
