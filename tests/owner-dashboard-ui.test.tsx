import * as React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AdminOwnersConsole } from "@/components/admin/admin-owners-console";
import { OwnerDashboardCmsEditor } from "@/components/admin/owner-dashboard-cms-editor";
import { SellerPropertiesManager } from "@/components/dashboard/seller-properties-manager";
import { OwnerNotificationsConsole } from "@/components/owner/owner-notifications-console";
import { OwnerOverviewView } from "@/components/owner/owner-overview-view";
import { OwnerProfileEditor } from "@/components/owner/owner-profile-editor";
import { OwnerPropertyAnalyticsView } from "@/components/owner/owner-property-analytics-view";
import { OwnerPropertyCockpit } from "@/components/owner/owner-property-cockpit";
import { DEFAULT_OWNER_DASHBOARD_CMS_CONFIG } from "@/validations/owner-dashboard";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
  usePathname: () => "/dashboard/owner",
  useSearchParams: () => new URLSearchParams(),
}));

beforeEach(() => {
  vi.restoreAllMocks();
});

describe("Owner Dashboard UI Flows", () => {
  it("renders onboarding empty state when owner has zero listings, and live dashboard cards when populated", () => {
    const baseOverview = {
      summary: {
        totalListings: 0,
        activeListings: 0,
        pendingModerationListings: 0,
        draftListings: 0,
        pausedListings: 0,
        changesRequestedListings: 0,
        rejectedListings: 0,
        soldOrRentedListings: 0,
        pendingRevisionListings: 0,
        totalViews: 0,
        totalUniqueViews: 0,
        totalEnquiries: 0,
        totalFavorites: 0,
        unreadNotifications: 0,
      },
      recentProperties: [],
      pendingActionProperties: [],
      recentEnquiries: [],
      analyticsOverview: {
        rangeDays: 30,
        totals: {
          viewsTotal: 0,
          uniqueViewsTotal: 0,
          periodViews: 0,
          periodUniqueViews: 0,
          enquiryCount: 0,
          favoriteCount: 0,
        },
        series: [],
        topProperties: [],
      },
      recentNotifications: [],
      isVerificationPending: false,
      showOwnerAnalytics: true,
      cmsConfig: DEFAULT_OWNER_DASHBOARD_CMS_CONFIG,
      cmsFaqs: [],
      accountSummary: {
        fullName: "Aarav Mehta",
        displayName: "Aarav Mehta",
        email: "aarav@example.com",
        phone: null,
        preferredCity: "Bengaluru",
        ownershipType: "Individual Owner",
        publicIdentifier: null,
        showPublicProfile: false,
        publicContactPreference: "ENQUIRY_AND_PHONE" as const,
      },
    };

    const { rerender } = render(<OwnerOverviewView initialOverview={baseOverview} />);
    expect(screen.getByText(DEFAULT_OWNER_DASHBOARD_CMS_CONFIG.onboardingTitle)).toBeTruthy();
    expect(screen.getByText(DEFAULT_OWNER_DASHBOARD_CMS_CONFIG.onboardingCtaLabel)).toBeTruthy();

    rerender(
      <OwnerOverviewView
        initialOverview={{
          ...baseOverview,
          summary: {
            ...baseOverview.summary,
            totalListings: 2,
            activeListings: 1,
            totalViews: 48,
            unreadNotifications: 1,
          },
          recentProperties: [
            {
              id: "prop-1",
              slug: "indiranagar-flat",
              referenceCode: "BHM-1001",
              title: "3 BHK Residence in Indiranagar",
              status: "ACTIVE",
              version: 2,
              purposeCode: "BUY",
              categoryName: "Residential",
              propertyTypeName: "Apartment",
              city: "Bengaluru",
              locality: "Indiranagar",
              price: 18500000,
              priceFrequency: null,
              coverImageUrl: null,
              mediaCount: 4,
              viewsTotal: 48,
              uniqueViewsTotal: 32,
              enquiryCount: 2,
              favoriteCount: 5,
              hasPendingRevision: true,
              moderationReason: null,
              isVerified: true,
              updatedAt: "2026-11-16T08:00:00Z",
              publishedAt: "2026-11-15T08:00:00Z",
            },
          ],
        }}
      />
    );
    expect(screen.getByText("My Properties Preview")).toBeTruthy();
    expect(screen.getByText("3 BHK Residence in Indiranagar")).toBeTruthy();
    expect(screen.getByText("Revision Pending")).toBeTruthy();
  });

  it("supports Cards vs Table toggle, pending revision indicator, and status tabs in SellerPropertiesManager", () => {
    render(
      <SellerPropertiesManager
        role="OWNER"
        initialData={{
          items: [
            {
              id: "prop-1",
              slug: "indiranagar-flat",
              referenceCode: "BHM-1001",
              title: "Sunlit 3 BHK Flat in Indiranagar",
              status: "ACTIVE",
              version: 2,
              purposeCode: "BUY",
              categoryName: "Residential",
              propertyTypeName: "Apartment",
              city: "Bengaluru",
              locality: "Indiranagar",
              price: 18500000,
              priceFrequency: null,
              coverImageUrl: null,
              mediaCount: 3,
              viewsTotal: 45,
              uniqueViewsTotal: 30,
              enquiryCount: 1,
              favoriteCount: 4,
              hasPendingRevision: true,
              moderationReason: null,
              isVerified: true,
              updatedAt: "2026-11-16T08:00:00Z",
              publishedAt: "2026-11-15T08:00:00Z",
            },
          ],
          totalCount: 1,
          statusCounts: { ACTIVE: 1 },
          page: 1,
          pageSize: 12,
          totalPages: 1,
        }}
      />
    );

    expect(screen.getByText("Revision Pending Review")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Table view" }));
    expect(screen.getByText("Engagement")).toBeTruthy();
    expect(screen.getByText("45 views")).toBeTruthy();
  });

  it("renders OwnerPropertyCockpit timeline + pending revision and allows timeframe toggles on AnalyticsView", async () => {
    render(
      <OwnerPropertyCockpit
        initialDetail={{
          id: "prop-1",
          slug: "indiranagar-flat",
          referenceCode: "BHM-1001",
          title: "Sunlit 3 BHK Flat in Indiranagar",
          description: "Bright corner flat",
          status: "ACTIVE",
          version: 2,
          purposeCode: "BUY",
          categoryName: "Residential",
          propertyTypeName: "Apartment",
          city: "Bengaluru",
          locality: "Indiranagar",
          state: "Karnataka",
          price: 18500000,
          pricePerSqft: 12000,
          priceFrequency: null,
          bedrooms: 3,
          bathrooms: 3,
          carpetAreaSqft: 1540,
          plotAreaSqft: null,
          furnishingStatus: "SEMI_FURNISHED",
          possessionStatus: "READY_TO_MOVE",
          isVerified: true,
          isFeatured: false,
          moderationReason: null,
          moderatedAt: null,
          submittedAt: "2026-11-14T08:00:00Z",
          publishedAt: "2026-11-15T08:00:00Z",
          pausedAt: null,
          createdAt: "2026-11-14T08:00:00Z",
          updatedAt: "2026-11-16T08:00:00Z",
          pendingRevision: {
            submittedAt: "2026-11-16T08:00:00Z",
            note: "Price update",
            candidate: { title: "Updated 3 BHK Flat", price: 19000000 },
          },
          analytics: {
            viewsTotal: 45,
            uniqueViewsTotal: 30,
            enquiryCount: 1,
            favoriteCount: 4,
            siteVisitCount: 0,
          },
          media: [],
          moderationHistory: [
            {
              id: "mh-1",
              action: "APPROVED",
              fromStatus: "PENDING_MODERATION",
              toStatus: "ACTIVE",
              reason: "All media verified",
              actorName: "BhumiSetu Moderation Team",
              createdAt: "2026-11-15T08:00:00Z",
            },
          ],
          statusHistory: [],
        }}
      />
    );

    expect(screen.getByText("Pending Revision Queued for Moderation")).toBeTruthy();
    expect(screen.getByText("Updated 3 BHK Flat")).toBeTruthy();
    expect(screen.getByText("All media verified")).toBeTruthy();

    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          propertyId: "prop-1",
          propertyTitle: "Sunlit 3 BHK Flat",
          propertySlug: "indiranagar-flat",
          referenceCode: "BHM-1001",
          status: "ACTIVE",
          rangeDays: 7,
          totals: {
            viewsTotal: 45,
            uniqueViewsTotal: 30,
            periodViews: 12,
            periodUniqueViews: 9,
            enquiryCount: 1,
            favoriteCount: 4,
            siteVisitCount: 0,
          },
          series: [{ date: "2026-11-16", viewsCount: 12, uniqueViewsCount: 9 }],
        }),
        { status: 200 }
      )
    );

    render(
      <OwnerPropertyAnalyticsView
        initialAnalytics={{
          propertyId: "prop-1",
          propertyTitle: "Sunlit 3 BHK Flat",
          propertySlug: "indiranagar-flat",
          referenceCode: "BHM-1001",
          status: "ACTIVE",
          rangeDays: 30,
          totals: {
            viewsTotal: 45,
            uniqueViewsTotal: 30,
            periodViews: 45,
            periodUniqueViews: 30,
            enquiryCount: 1,
            favoriteCount: 4,
            siteVisitCount: 0,
          },
          series: [{ date: "2026-11-16", viewsCount: 45, uniqueViewsCount: 30 }],
        }}
      />
    );

    fireEvent.click(screen.getByRole("button", { name: "Last 7 Days" }));
    await waitFor(() => {
      expect(screen.getByText("12 / 45")).toBeTruthy();
    });
  });

  it("handles notification read actions, owner profile save, admin owners list, and CMS loading", async () => {
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(new Response(JSON.stringify({ updatedCount: 1 }), { status: 200 }))
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({ items: [], totalCount: 1, unreadCount: 0, page: 1, pageSize: 25, totalPages: 1 }),
          { status: 200 }
        )
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ updated: true, phoneReVerificationRequired: false }), { status: 200 })
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            items: [
              {
                id: "owner-1",
                fullName: "Aarav Mehta",
                email: "aarav@example.com",
                phone: "+919876543210",
                status: "ACTIVE",
                emailVerifiedAt: "2026-11-01T00:00:00Z",
                preferredCity: "Bengaluru",
                ownershipType: "Individual Owner",
                displayName: "Aarav Mehta",
                publicIdentifier: "aarav-blr",
                showPublicProfile: true,
                createdAt: "2026-10-01T00:00:00Z",
                lastLoginAt: null,
                listingCounts: { total: 2, published: 1, pending: 1, drafts: 0, paused: 0 },
              },
            ],
            totalCount: 1,
            page: 1,
            pageSize: 25,
            totalPages: 1,
          }),
          { status: 200 }
        )
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ items: [{ id: "cms-owner-1", slug: "owner-dashboard" }] }), {
          status: 200,
        })
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            id: "cms-owner-1",
            slug: "owner-dashboard",
            title: "Owner Dashboard Configuration",
            summary: "Summary",
            status: "PUBLISHED",
            draftVersion: 1,
            publishedVersion: 1,
            sections: [
              {
                key: "owner-dashboard-config",
                type: "OWNER_DASHBOARD_CONFIG",
                heading: "Owner Portal",
                sortOrder: 0,
                isEnabled: true,
                assetId: null,
                payload: DEFAULT_OWNER_DASHBOARD_CMS_CONFIG,
              },
            ],
          }),
          { status: 200 }
        )
      )
      .mockResolvedValueOnce(new Response(JSON.stringify({ items: [] }), { status: 200 }));

    render(
      <OwnerNotificationsConsole
        initialData={{
          items: [
            {
              id: "n-1",
              type: "LISTING_MODERATION",
              title: "Listing Approved",
              body: "Your listing is live.",
              actionUrl: "/dashboard/owner/properties/prop-1",
              metadata: null,
              readAt: null,
              createdAt: "2026-11-16T08:00:00Z",
            },
          ],
          totalCount: 1,
          unreadCount: 1,
          page: 1,
          pageSize: 25,
          totalPages: 1,
        }}
      />
    );
    fireEvent.click(screen.getByRole("button", { name: "Mark all read" }));
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));

    render(
      <OwnerProfileEditor
        initialProfile={{
          id: "owner-1",
          fullName: "Aarav Mehta",
          email: "aarav@example.com",
          emailVerifiedAt: "2026-11-01T00:00:00Z",
          phone: "+919876543210",
          phoneVerifiedAt: "2026-11-01T00:00:00Z",
          preferredCity: "Bengaluru",
          ownershipType: "Individual Owner",
          displayName: "Aarav Mehta",
          bio: null,
          publicIdentifier: "aarav-blr",
          publicContactPreference: "ENQUIRY_AND_PHONE",
          showPublicProfile: false,
        }}
      />
    );
    fireEvent.click(screen.getByRole("button", { name: "Save Owner Profile" }));
    await waitFor(() => expect(screen.getByText(/Owner profile and public display preferences saved/i)).toBeTruthy());

    render(<AdminOwnersConsole />);
    await waitFor(() => expect(screen.getByText("Aarav Mehta")).toBeTruthy());

    render(<OwnerDashboardCmsEditor />);
    await waitFor(() => expect(screen.getByText("Owner Dashboard Editorial & Modules")).toBeTruthy());
  });
});
