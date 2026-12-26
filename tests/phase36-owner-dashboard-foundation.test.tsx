import * as React from "react";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { NOTIFICATION_SYNC_EVENT } from "@/components/customer-account/customer-account-utils";
import { OwnerRecentEnquiriesCard } from "@/components/owner/owner-enquiry-preview";
import { OwnerListingPlanBanner } from "@/components/owner/owner-listing-plan-banner";
import {
  buildOwnerNavigationSections,
  resolveActiveOwnerNavId,
  resolveOwnerBreadcrumbs,
} from "@/components/owner/owner-navigation-config";
import { OwnerOverviewView } from "@/components/owner/owner-overview-view";
import { OwnerPropertyCard } from "@/components/owner/owner-property-card";
import { OwnerRouteSkeleton } from "@/components/owner/owner-route-skeleton";
import { OwnerDashboardShell } from "@/components/owner/owner-shell";
import { DEFAULT_OWNER_DASHBOARD_CMS_CONFIG } from "@/validations/owner-dashboard";
import type { OwnerDashboardOverviewDto } from "@/modules/owner/service";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
  usePathname: () => "/dashboard/owner",
  useSearchParams: () => new URLSearchParams(),
}));

const SAMPLE_ACTIVE_PROPERTY = {
  id: "prop-1",
  slug: "sunlit-3bhk-indiranagar",
  referenceCode: "P25-OWN-101",
  title: "Sunlit 3 BHK Residence in Indiranagar",
  status: "ACTIVE" as const,
  version: 2,
  purposeCode: "BUY",
  categoryName: "Residential",
  propertyTypeName: "Apartment",
  city: "Bengaluru",
  locality: "Indiranagar",
  price: 18500000,
  priceFrequency: null,
  coverImageUrl: "/images/categories/residential-apartments.jpg",
  mediaCount: 6,
  viewsTotal: 142,
  uniqueViewsTotal: 98,
  enquiryCount: 4,
  favoriteCount: 11,
  hasPendingRevision: false,
  moderationReason: null,
  isVerified: true,
  updatedAt: "2026-12-15T08:00:00Z",
  publishedAt: "2026-12-01T08:00:00Z",
  expiresAt: "2026-12-31T08:00:00Z",
};

const SAMPLE_DRAFT_PROPERTY = {
  ...SAMPLE_ACTIVE_PROPERTY,
  id: "prop-2",
  slug: "sarjapur-plot",
  title: "East-Facing Plot off Sarjapur Road",
  status: "CHANGES_REQUESTED" as const,
  coverImageUrl: null,
  mediaCount: 0,
  viewsTotal: 0,
  uniqueViewsTotal: 0,
  enquiryCount: 0,
  favoriteCount: 0,
  isVerified: false,
  moderationReason: "Upload clear boundary photographs.",
  publishedAt: null,
  expiresAt: null,
};

const BASE_OVERVIEW: OwnerDashboardOverviewDto = {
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
    publicIdentifier: "aarav-blr",
    showPublicProfile: false,
    publicContactPreference: "ENQUIRY_AND_PHONE",
  },
};

beforeEach(() => {
  vi.restoreAllMocks();
});

describe("Phase 36 — Property Owner Dashboard Foundation", () => {
  it("renders concise owner-specific navigation with zero broker CRM or locked rental routes and syncs unread badges", () => {
    const sections = buildOwnerNavigationSections({
      canPost: true,
      unreadNotifications: 2,
    });
    const allHrefs = sections.flatMap((s) => s.items.map((i) => i.href));
    expect(allHrefs).toContain("/dashboard/owner");
    expect(allHrefs).toContain("/dashboard/owner/properties");
    expect(allHrefs).toContain("/dashboard/owner/enquiries");
    expect(allHrefs).toContain("/dashboard/owner/payments");
    expect(allHrefs).toContain("/dashboard/owner/notifications");
    expect(allHrefs).not.toContain("/dashboard/broker");
    expect(allHrefs).not.toContain("/dashboard/owner/rentals");

    expect(
      resolveActiveOwnerNavId(sections, "/dashboard/owner/listing-checkout")
    ).toBe("owner-payments");
    expect(
      resolveOwnerBreadcrumbs("/dashboard/owner/properties/prop-1/analytics").map(
        (b) => b.label
      )
    ).toEqual(["Owner Workspace", "My Properties", "Listing Performance"]);

    render(
      <OwnerDashboardShell
        fullName="Aarav Mehta"
        email="aarav@example.com"
        emailVerified={true}
        roles={["OWNER"]}
        activeRole="OWNER"
        canPost={true}
        isAdmin={false}
        unreadNotifications={2}
        initialPathname="/dashboard/owner"
      >
        <div>Owner Content</div>
      </OwnerDashboardShell>
    );

    expect(screen.getByText("Property Owner")).toBeTruthy();
    expect(screen.queryByText("Independent Broker")).toBeNull();
    expect(screen.queryByText("Upcoming Capabilities")).toBeNull();
    expect(screen.getByText("Owner Content")).toBeTruthy();

    // Sync unread badge live through NOTIFICATION_SYNC_EVENT
    act(() => {
      window.dispatchEvent(
        new CustomEvent(NOTIFICATION_SYNC_EVENT, { detail: { unreadCount: 5 } })
      );
    });
    expect(screen.getAllByText("5").length).toBeGreaterThan(0);

    // Account menu opens cleanly
    fireEvent.click(screen.getByRole("button", { name: /Open owner account menu$/ }));
    expect(screen.getByText("My Profile")).toBeTruthy();
    expect(screen.getByText("View Public Marketplace")).toBeTruthy();
  });

  it("adapts OwnerOverviewView cleanly for first-time (0), single-property (1), multi-property (2+), and error states", async () => {
    const retryMock = vi.fn();

    const { rerender } = render(
      <OwnerOverviewView initialOverview={BASE_OVERVIEW} />
    );
    expect(screen.getByText(DEFAULT_OWNER_DASHBOARD_CMS_CONFIG.onboardingTitle)).toBeTruthy();
    expect(screen.getByText("Add property details")).toBeTruthy();

    // Single-property spotlight mode
    rerender(
      <OwnerOverviewView
        initialOverview={{
          ...BASE_OVERVIEW,
          summary: { ...BASE_OVERVIEW.summary, totalListings: 1, activeListings: 1, totalViews: 142, totalEnquiries: 4 },
          recentProperties: [SAMPLE_ACTIVE_PROPERTY],
        }}
      />
    );
    expect(screen.getByText("My Properties Preview")).toBeTruthy();
    expect(screen.getByText("Your property listing status, engagement, and quick controls")).toBeTruthy();
    expect(screen.getByText("Sunlit 3 BHK Residence in Indiranagar")).toBeTruthy();

    // Multi-property grid + recoverable error banner
    rerender(
      <OwnerOverviewView
        initialOverview={{
          ...BASE_OVERVIEW,
          summary: {
            ...BASE_OVERVIEW.summary,
            totalListings: 2,
            activeListings: 1,
            changesRequestedListings: 1,
          },
          recentProperties: [SAMPLE_ACTIVE_PROPERTY, SAMPLE_DRAFT_PROPERTY],
          pendingActionProperties: [
            {
              id: "prop-2",
              slug: "sarjapur-plot",
              referenceCode: "P25-OWN-102",
              title: "East-Facing Plot off Sarjapur Road",
              status: "CHANGES_REQUESTED",
              moderationReason: "Upload clear boundary photographs.",
              hasPendingRevision: false,
              mediaCount: 0,
              updatedAt: "2026-12-14T08:00:00Z",
            },
          ],
        }}
        errorMessage="Unable to refresh enquiries right now."
        onRetry={retryMock}
      />
    );

    expect(screen.getByText("Needs Your Attention (1)")).toBeTruthy();
    expect(screen.getByRole("alert")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    await waitFor(() => expect(retryMock).toHaveBeenCalledTimes(1));
  });

  it("renders OwnerPropertyCard with accurate contextual actions, honest fallback imagery, and OwnerListingPlanBanner ₹99/₹149 rules", () => {
    render(
      <div>
        <OwnerListingPlanBanner
          status="ALLOCATED"
          currentProperty={{
            id: "prop-1",
            title: "Sunlit 3 BHK Residence in Indiranagar",
            status: "ACTIVE",
            expiresAt: "2026-12-31T08:00:00Z",
          }}
        />
        <OwnerPropertyCard property={SAMPLE_ACTIVE_PROPERTY} />
        <OwnerPropertyCard property={SAMPLE_DRAFT_PROPERTY} />
      </div>
    );

    // Self-owner pricing rules preserved (₹99 / ₹149, never broker ₹25)
    expect(screen.getByText(/₹99 for a new 30-day property listing/i)).toBeTruthy();
    expect(screen.getByText(/Renew for ₹149/i)).toBeTruthy();
    expect(screen.queryByText(/₹25/)).toBeNull();

    // Honest fallback when no cover photo exists
    expect(screen.getByText("No property photos uploaded yet")).toBeTruthy();
    expect(screen.getByText("6 photos")).toBeTruthy();

    // Active property contextual menu exposes Public Listing & Renewal
    fireEvent.click(
      screen.getByRole("button", {
        name: "More actions for Sunlit 3 BHK Residence in Indiranagar",
      })
    );
    expect(screen.getByText("View Public Listing")).toBeTruthy();
    expect(screen.getByText("Renew 30 Days (₹149)")).toBeTruthy();
  });

  it("protects buyer phone/email privacy in OwnerRecentEnquiriesCard and renders accessible reduced-motion skeletons", () => {
    render(
      <div>
        <OwnerRecentEnquiriesCard
          totalEnquiries={1}
          emptyNotice="No enquiries yet."
          enquiries={[
            {
              id: "enq-1",
              propertyId: "prop-1",
              propertyTitle: "Sunlit 3 BHK Residence in Indiranagar",
              propertySlug: "sunlit-3bhk-indiranagar",
              propertyReferenceCode: "P25-OWN-101",
              senderDisplayName: "Meera Nair",
              senderContactSummary: "+919876543210",
              message: "Interested in scheduling a Saturday site visit.",
              intent: "SITE_VISIT",
              status: "NEW",
              source: "PROPERTY_DETAIL",
              respondedAt: null,
              createdAt: "2026-12-16T07:10:00Z",
            },
          ]}
        />
        <OwnerRouteSkeleton variant="overview" />
      </div>
    );

    expect(screen.getByText("Meera Nair")).toBeTruthy();
    expect(screen.getByText("Site Visit")).toBeTruthy();
    // Must NEVER leak raw buyer phone number on the overview preview card
    expect(screen.queryByText("+919876543210")).toBeNull();
    expect(screen.getByRole("status")).toBeTruthy();
  });
});
