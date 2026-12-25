import * as React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { OwnerPropertiesWorkspace } from "@/components/owner/owner-properties-workspace";
import { OwnerPropertyCockpit } from "@/components/owner/owner-property-cockpit";
import {
  buildApprovalStages,
  evaluateListingExpiry,
  getPermittedOwnerLifecycleActions,
} from "@/components/owner/owner-property-lifecycle";
import { PropertyMediaUploader } from "@/components/posting/property-media-uploader";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
  usePathname: () => "/dashboard/owner/properties",
  useSearchParams: () => new URLSearchParams(),
}));

const SAMPLE_ITEMS = [
  {
    id: "prop-1",
    slug: "sunlit-3bhk-indiranagar",
    referenceCode: "P25-OWN-101",
    title: "Sunlit 3 BHK Apartment in Indiranagar",
    status: "ACTIVE" as const,
    version: 2,
    purposeCode: "BUY",
    categoryName: "Residential",
    propertyTypeName: "Apartment",
    city: "Bengaluru",
    locality: "Indiranagar",
    price: 21500000,
    priceFrequency: null,
    coverImageUrl: "/images/categories/residential-apartments.jpg",
    mediaCount: 6,
    viewsTotal: 192,
    uniqueViewsTotal: 138,
    enquiryCount: 5,
    favoriteCount: 14,
    hasPendingRevision: false,
    moderationReason: null,
    isVerified: true,
    updatedAt: "2026-12-15T10:30:00Z",
    publishedAt: "2026-11-28T09:00:00Z",
    expiresAt: "2026-12-22T09:00:00Z",
  },
  {
    id: "prop-2",
    slug: "sarjapur-plot",
    referenceCode: "P25-OWN-102",
    title: "East-Facing Plot off Sarjapur Road",
    status: "CHANGES_REQUESTED" as const,
    version: 1,
    purposeCode: "BUY",
    categoryName: "Plots & Land",
    propertyTypeName: "Residential Plot",
    city: "Bengaluru",
    locality: "Sarjapur Road",
    price: 11200000,
    priceFrequency: null,
    coverImageUrl: null,
    mediaCount: 0,
    viewsTotal: 28,
    uniqueViewsTotal: 16,
    enquiryCount: 0,
    favoriteCount: 0,
    hasPendingRevision: false,
    moderationReason: "Upload clear boundary photographs.",
    isVerified: false,
    updatedAt: "2026-12-14T16:40:00Z",
    publishedAt: null,
  },
];

beforeEach(() => {
  vi.restoreAllMocks();
});

describe("Phase 37 — Owner Property Management", () => {
  it("computes accurate permitted lifecycle actions, approval stages, and expiry states", () => {
    const activeSaleActions = getPermittedOwnerLifecycleActions("ACTIVE", "BUY").map(
      (a) => a.action
    );
    expect(activeSaleActions).toEqual(["PAUSE", "MARK_SOLD", "ARCHIVE"]);

    const activeRentActions = getPermittedOwnerLifecycleActions("ACTIVE", "RENT").map(
      (a) => a.action
    );
    expect(activeRentActions).toEqual(["PAUSE", "MARK_RENTED", "ARCHIVE"]);

    const changesActions = getPermittedOwnerLifecycleActions(
      "CHANGES_REQUESTED",
      "BUY"
    ).map((a) => a.action);
    expect(changesActions).toEqual(["RESUBMIT", "REOPEN_DRAFT", "ARCHIVE"]);

    const stages = buildApprovalStages("CHANGES_REQUESTED");
    expect(stages[2]?.state).toBe("attention");
    expect(stages[2]?.label).toBe("Changes Required");

    const expired = evaluateListingExpiry("2025-01-01T00:00:00Z", "EXPIRED");
    expect(expired.kind).toBe("expired");
  });

  it("renders OwnerPropertiesWorkspace grid & compact list, filters by status, handles errors, and confirms lifecycle mutations", async () => {
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            items: [SAMPLE_ITEMS[0]],
            totalCount: 1,
            statusCounts: { ACTIVE: 1, CHANGES_REQUESTED: 1 },
            page: 1,
            pageSize: 12,
            totalPages: 1,
          }),
          { status: 200 }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({ id: "prop-1", slug: "sunlit-3bhk-indiranagar", status: "PAUSED", version: 3 }),
          { status: 200 }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            items: [],
            totalCount: 0,
            statusCounts: { PAUSED: 1, CHANGES_REQUESTED: 1 },
            page: 1,
            pageSize: 12,
            totalPages: 1,
          }),
          { status: 200 }
        )
      );

    render(
      <OwnerPropertiesWorkspace
        initialData={{
          items: SAMPLE_ITEMS,
          totalCount: 2,
          statusCounts: { ACTIVE: 1, CHANGES_REQUESTED: 1 },
          page: 1,
          pageSize: 12,
          totalPages: 1,
        }}
        initialError="Temporary sync hiccup"
      />
    );

    expect(screen.getByText("My properties")).toBeTruthy();
    expect(screen.getByRole("alert")).toBeTruthy();
    expect(screen.getByText("Sunlit 3 BHK Apartment in Indiranagar")).toBeTruthy();

    // Switch to Compact List view
    fireEvent.click(screen.getByRole("button", { name: "Compact List" }));
    expect(screen.getByText("East-Facing Plot off Sarjapur Road")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Cards" }));

    // Filter by Published status tab
    fireEvent.click(screen.getByRole("button", { name: /Published/i }));
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));

    // Open contextual menu & trigger Pause -> AlertDialog confirmation required
    fireEvent.click(
      screen.getByRole("button", {
        name: "More actions for Sunlit 3 BHK Apartment in Indiranagar",
      })
    );
    fireEvent.click(screen.getByRole("button", { name: "Pause Listing" }));
    expect(screen.getByText("Pause public visibility?")).toBeTruthy();

    // Confirm Pause mutation
    fireEvent.click(screen.getByRole("button", { name: "Pause Listing" }));
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(3));
  });

  it("renders OwnerPropertyCockpit approval stages, plot-safe specs, fullscreen lightbox, and 409 conflict refresh", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          message: "Listing changed in another session. Refresh before changing its status.",
        }),
        { status: 409 }
      )
    );

    render(
      <OwnerPropertyCockpit
        initialDetail={{
          id: "prop-plot",
          slug: "sarjapur-plot",
          referenceCode: "P25-OWN-102",
          title: "East-Facing Plot off Sarjapur Road",
          description: "Clear title corner plot.",
          status: "CHANGES_REQUESTED",
          version: 1,
          purposeCode: "BUY",
          categoryName: "Plots & Land",
          propertyTypeName: "Residential Plot",
          city: "Bengaluru",
          locality: "Sarjapur Road",
          state: "Karnataka",
          price: 11200000,
          pricePerSqft: 4667,
          priceFrequency: null,
          bedrooms: 3, // Must NOT render BHK for Plots & Land
          bathrooms: 2,
          carpetAreaSqft: null,
          plotAreaSqft: 2400,
          furnishingStatus: null,
          possessionStatus: "READY_TO_MOVE",
          isVerified: false,
          isFeatured: false,
          moderationReason: "Upload clear boundary photographs.",
          moderatedAt: "2026-12-14T16:40:00Z",
          submittedAt: "2026-12-14T10:00:00Z",
          publishedAt: null,
          pausedAt: null,
          createdAt: "2026-12-14T09:00:00Z",
          updatedAt: "2026-12-14T16:40:00Z",
          pendingRevision: null,
          analytics: {
            viewsTotal: 0,
            uniqueViewsTotal: 0,
            enquiryCount: 0,
            favoriteCount: 0,
            siteVisitCount: 0,
          },
          media: [
            {
              id: "m-1",
              mediaType: "FLOOR_PLAN",
              url: "/images/categories/builder-floors.jpg",
              altText: "Plot sketch",
              isPrimary: false,
              floorPlanTitle: "Corner Plot Sketch",
              moderationStatus: "APPROVED",
            },
          ],
          moderationHistory: [],
          statusHistory: [],
        }}
      />
    );

    expect(screen.getByText("Approval & Visibility Progress")).toBeTruthy();
    expect(screen.getByText("Changes Requested by Moderation Team")).toBeTruthy();
    expect(screen.queryByText("3 BHK")).toBeNull();
    expect(screen.getByText("Floor Plans (1)")).toBeTruthy();

    // Open fullscreen lightbox and close with Escape
    fireEvent.click(screen.getByText("Corner Plot Sketch"));
    expect(screen.getByText(/Item 1 of 1/i)).toBeTruthy();
    fireEvent.keyDown(document, { key: "Escape" });

    // Trigger Resubmit -> 409 surfaces Refresh Latest Version recovery button
    fireEvent.click(screen.getByRole("button", { name: "Resubmit for Review" }));
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Refresh Latest Version" })).toBeTruthy()
    );
  });

  it("opens full-screen photo & floor plan preview cleanly in PropertyMediaUploader", () => {
    const onChange = vi.fn();
    render(
      <PropertyMediaUploader
        media={[
          {
            assetId: "a-1",
            url: "/images/categories/builder-floors.jpg",
            mediaType: "FLOOR_PLAN",
            mimeType: "image/jpeg",
            sizeBytes: 120000,
            sortOrder: 0,
            isPrimary: false,
            altText: "3 BHK Layout",
            caption: "",
            mediaCategory: "Floor Plans",
            floorPlanTitle: "3 BHK Plan",
          },
        ]}
        onChange={onChange}
        storageStatus={{ available: true, provider: "LOCAL_DEV", modeLabel: "Ready", reason: null }}
        limits={{
          maxImages: 20,
          maxFloorPlans: 5,
          maxVideos: 2,
          maxBrochures: 2,
          maxImageSizeMb: 10,
          maxVideoSizeMb: 50,
          maxDocumentSizeMb: 15,
          requireCoverImage: true,
        }}
      />
    );

    fireEvent.click(screen.getByRole("button", { name: "Preview 3 BHK Plan" }));
    expect(screen.getByText("Floor plan displayed in full without cropping.")).toBeTruthy();
  });
});
