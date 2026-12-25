"use client";

import * as React from "react";
import { useSearchParams } from "next/navigation";
import { OwnerPropertiesWorkspace } from "@/components/owner/owner-properties-workspace";
import { OwnerPropertyCockpit } from "@/components/owner/owner-property-cockpit";
import { OwnerRouteSkeleton } from "@/components/owner/owner-route-skeleton";
import { OwnerDashboardShell } from "@/components/owner/owner-shell";
import {
  ListingCompletenessIndicator,
  PropertyListingPreview,
  type PropertyListingPreviewData,
} from "@/components/posting/property-listing-preview";
import { PropertyMediaUploader } from "@/components/posting/property-media-uploader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { PropertyMediaInputItem } from "@/validations/property-posting";

const SYNTHETIC_INVENTORY = {
  items: [
    {
      id: "prop-1",
      slug: "sunlit-3bhk-indiranagar",
      referenceCode: "P25-OWN-101",
      title: "Sunlit 3 BHK Apartment near 100ft Road, Indiranagar",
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
      mediaCount: 8,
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
      slug: "2bhk-koramangala-rent",
      referenceCode: "P25-OWN-102",
      title: "Semi-Furnished 2 BHK Flat in Koramangala 4th Block",
      status: "PENDING_MODERATION" as const,
      version: 1,
      purposeCode: "RENT",
      categoryName: "Residential",
      propertyTypeName: "Apartment",
      city: "Bengaluru",
      locality: "Koramangala",
      price: 54000,
      priceFrequency: "MONTHLY",
      coverImageUrl: "/images/categories/builder-floors.jpg",
      mediaCount: 5,
      viewsTotal: 64,
      uniqueViewsTotal: 42,
      enquiryCount: 2,
      favoriteCount: 4,
      hasPendingRevision: true,
      moderationReason: null,
      isVerified: false,
      updatedAt: "2026-12-16T08:15:00Z",
      publishedAt: null,
    },
    {
      id: "prop-3",
      slug: "corner-plot-sarjapur",
      referenceCode: "P25-OWN-103",
      title: "East-Facing Residential Plot off Sarjapur Road",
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
      moderationReason:
        "Please upload clear boundary photographs and confirm plot dimensions.",
      isVerified: false,
      updatedAt: "2026-12-14T16:40:00Z",
      publishedAt: null,
    },
  ],
  totalCount: 3,
  statusCounts: {
    ACTIVE: 1,
    PENDING_MODERATION: 1,
    CHANGES_REQUESTED: 1,
  },
  page: 1,
  pageSize: 12,
  totalPages: 1,
};

const EMPTY_INVENTORY = {
  items: [],
  totalCount: 0,
  statusCounts: {},
  page: 1,
  pageSize: 12,
  totalPages: 1,
};

const ACTIVE_COCKPIT_DETAIL = {
  id: "prop-1",
  slug: "sunlit-3bhk-indiranagar",
  referenceCode: "P25-OWN-101",
  title: "Sunlit 3 BHK Apartment near 100ft Road, Indiranagar",
  description:
    "Corner east-facing 3 BHK residence with dual balconies, Italian marble flooring, modular kitchen, and two covered basement parking bays.",
  status: "ACTIVE" as const,
  version: 2,
  purposeCode: "BUY",
  categoryName: "Residential",
  propertyTypeName: "Apartment",
  city: "Bengaluru",
  locality: "Indiranagar",
  state: "Karnataka",
  price: 21500000,
  pricePerSqft: 13961,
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
  moderatedAt: "2026-11-28T08:45:00Z",
  submittedAt: "2026-11-27T14:20:00Z",
  publishedAt: "2026-11-28T09:00:00Z",
  pausedAt: null,
  createdAt: "2026-11-27T10:00:00Z",
  updatedAt: "2026-12-15T10:30:00Z",
  pendingRevision: {
    submittedAt: "2026-12-15T10:30:00Z",
    note: "Updated asking price and added new living room photos",
    candidate: {
      title: "Sunlit 3 BHK Corner Residence in Indiranagar",
      price: 22000000,
    },
  },
  analytics: {
    viewsTotal: 192,
    uniqueViewsTotal: 138,
    enquiryCount: 5,
    favoriteCount: 14,
    siteVisitCount: 2,
  },
  media: [
    {
      id: "m-1",
      mediaType: "IMAGE",
      url: "/images/categories/residential-apartments.jpg",
      altText: "Building exterior facade",
      caption: "Main residential tower facade",
      isPrimary: true,
      sortOrder: 0,
      floorPlanTitle: null,
      moderationStatus: "APPROVED",
    },
    {
      id: "m-2",
      mediaType: "IMAGE",
      url: "/images/hero/luxury-living-interior.jpg",
      altText: "Living room interior",
      caption: "Sunlit living area",
      isPrimary: false,
      sortOrder: 1,
      floorPlanTitle: null,
      moderationStatus: "APPROVED",
    },
    {
      id: "m-3",
      mediaType: "FLOOR_PLAN",
      url: "/images/categories/independent-villas.jpg",
      altText: "3 BHK Layout Plan",
      caption: "East-facing unit plan",
      isPrimary: false,
      sortOrder: 2,
      floorPlanTitle: "3 BHK East-Facing Floor Plan",
      moderationStatus: "APPROVED",
    },
  ],
  moderationHistory: [
    {
      id: "mh-1",
      action: "APPROVED",
      fromStatus: "PENDING_MODERATION",
      toStatus: "ACTIVE",
      reason: "Listing details and cover photographs verified.",
      actorName: "Property25 Moderation Team",
      createdAt: "2026-11-28T09:00:00Z",
    },
  ],
  statusHistory: [],
};

const CHANGES_COCKPIT_DETAIL = {
  ...ACTIVE_COCKPIT_DETAIL,
  id: "prop-3",
  slug: "corner-plot-sarjapur",
  referenceCode: "P25-OWN-103",
  title: "East-Facing Residential Plot off Sarjapur Road",
  description:
    "Clear-title residential corner plot with 40ft wide approach road, compound boundary, and ready electricity connection.",
  status: "CHANGES_REQUESTED" as const,
  version: 1,
  categoryName: "Plots & Land",
  propertyTypeName: "Residential Plot",
  locality: "Sarjapur Road",
  price: 11200000,
  pricePerSqft: 4667,
  bedrooms: null,
  bathrooms: null,
  carpetAreaSqft: null,
  plotAreaSqft: 2400,
  furnishingStatus: null,
  isVerified: false,
  moderationReason:
    "Please upload clear boundary photographs and confirm plot dimensions before resubmitting.",
  pendingRevision: null,
  analytics: {
    viewsTotal: 0,
    uniqueViewsTotal: 0,
    enquiryCount: 0,
    favoriteCount: 0,
    siteVisitCount: 0,
  },
  media: [],
  moderationHistory: [
    {
      id: "mh-2",
      action: "CHANGES_REQUESTED",
      fromStatus: "PENDING_MODERATION",
      toStatus: "CHANGES_REQUESTED",
      reason:
        "Please upload clear boundary photographs and confirm plot dimensions before resubmitting.",
      actorName: "Property25 Moderation Team",
      createdAt: "2026-12-14T16:40:00Z",
    },
  ],
};

const INITIAL_MEDIA: PropertyMediaInputItem[] = [
  {
    assetId: "asset-1",
    url: "/images/categories/residential-apartments.jpg",
    mediaType: "IMAGE",
    mimeType: "image/jpeg",
    sizeBytes: 265000,
    sortOrder: 0,
    isPrimary: true,
    altText: "Building exterior",
    caption: "Front facade",
    mediaCategory: "Exterior",
    floorPlanTitle: "",
    width: 1200,
    height: 800,
  },
  {
    assetId: "asset-2",
    url: "/images/hero/luxury-living-interior.jpg",
    mediaType: "IMAGE",
    mimeType: "image/jpeg",
    sizeBytes: 201000,
    sortOrder: 1,
    isPrimary: false,
    altText: "Living room",
    caption: "Sunlit living area",
    mediaCategory: "Living Room",
    floorPlanTitle: "",
    width: 1200,
    height: 800,
  },
  {
    assetId: "asset-3",
    url: "/images/categories/builder-floors.jpg",
    mediaType: "FLOOR_PLAN",
    mimeType: "image/jpeg",
    sizeBytes: 239000,
    sortOrder: 2,
    isPrimary: false,
    altText: "3 BHK Layout",
    caption: "1540 sq.ft. carpet layout",
    mediaCategory: "Floor Plans",
    floorPlanTitle: "3 BHK East-Facing Plan",
    width: 1200,
    height: 800,
  },
];

const PREVIEW_DATA: PropertyListingPreviewData = {
  purpose: "BUY",
  transactionType: "BUY",
  category: "RESIDENTIAL",
  propertyType: "APARTMENT",
  categoryName: "Residential",
  subtypeName: "Apartment",
  cityName: "Bengaluru",
  localityName: "Indiranagar",
  societyName: "Prestige Lakeside Enclave",
  pincode: "560038",
  title: "Sunlit 3 BHK Apartment near 100ft Road, Indiranagar",
  price: 21500000,
  priceFrequency: "ONE_TIME",
  isPriceNegotiable: true,
  computedRateLabel: "₹13,961 / sq.ft.",
  possessionStatus: "READY_TO_MOVE",
  reraNo: "PRM/KA/RERA/1251/446/PR/2105",
  bedrooms: "3",
  bathrooms: "3",
  carpetAreaSqft: "1540",
  builtUpAreaSqft: "1820",
  floorNumber: "7",
  totalFloors: "14",
  furnishingStatus: "SEMI_FURNISHED",
  facing: "East",
  amenitiesCount: 9,
  media: INITIAL_MEDIA,
  advertiserDisplayName: "Aarav Mehta (Owner)",
  hasPrivateAddress: true,
  hasDescription: true,
};

export function OwnerPropertyMgmtPreviewClient() {
  const searchParams = useSearchParams();
  const view = searchParams.get("view") ?? "inventory";
  const [media, setMedia] = React.useState<PropertyMediaInputItem[]>(INITIAL_MEDIA);

  const activePath =
    view === "cockpit" || view === "changes"
      ? "/dashboard/owner/properties/prop-1"
      : view === "media"
        ? "/dashboard/owner/properties/prop-1/edit"
        : view === "preview"
          ? "/dashboard/owner/properties/prop-1/preview"
          : "/dashboard/owner/properties";

  return (
    <OwnerDashboardShell
      fullName="Aarav Mehta"
      email="aarav.mehta@example.com"
      emailVerified={true}
      roles={["OWNER"]}
      activeRole="OWNER"
      canPost={true}
      isAdmin={false}
      unreadNotifications={2}
      initialPathname={activePath}
    >
      {view === "skeleton" ? (
        <OwnerRouteSkeleton variant="properties" />
      ) : view === "empty" ? (
        <OwnerPropertiesWorkspace initialData={EMPTY_INVENTORY} />
      ) : view === "error" ? (
        <OwnerPropertiesWorkspace
          initialData={SYNTHETIC_INVENTORY}
          initialError="Unable to reach property inventory service. Your last confirmed list remains visible."
        />
      ) : view === "list" ? (
        <OwnerPropertiesWorkspace
          initialData={SYNTHETIC_INVENTORY}
          initialViewMode="list"
        />
      ) : view === "cockpit" ? (
        <OwnerPropertyCockpit initialDetail={ACTIVE_COCKPIT_DETAIL} />
      ) : view === "changes" ? (
        <OwnerPropertyCockpit initialDetail={CHANGES_COCKPIT_DETAIL} />
      ) : view === "media" ? (
        <div className="space-y-6">
          <div className="border-b border-border/80 pb-5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-primary">
              Edit Property · Media Manager
            </p>
            <h1 className="mt-1 font-display text-2xl font-bold text-foreground sm:text-[28px]">
              Photos, cover image &amp; floor plans
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Upload daytime photos, select your cover image, reorder photos, and inspect full-screen previews.
            </p>
          </div>
          <Card className="rounded-2xl border-border bg-surface shadow-subtle">
            <CardContent className="p-5 sm:p-6">
              <PropertyMediaUploader
                media={media}
                onChange={setMedia}
                storageStatus={{
                  available: true,
                  provider: "LOCAL_DEV",
                  modeLabel: "Verified Storage Ready",
                  reason: null,
                }}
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
            </CardContent>
          </Card>
        </div>
      ) : view === "preview" ? (
        <div className="space-y-6">
          <div className="border-b border-border/80 pb-5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-primary">
              Live Owner Listing Preview
            </p>
            <h1 className="mt-1 font-display text-2xl font-bold text-foreground sm:text-[28px]">
              How seekers see your property card
            </h1>
          </div>
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
            <Card className="rounded-2xl border-border bg-surface shadow-subtle">
              <CardHeader className="border-b border-border/80 px-5 py-4">
                <CardTitle className="font-display text-base">
                  Listing Completeness Checklist
                </CardTitle>
              </CardHeader>
              <CardContent className="p-5">
                <ListingCompletenessIndicator
                  data={PREVIEW_DATA}
                  requireCoverImage={true}
                  onJumpToStep={() => {}}
                />
              </CardContent>
            </Card>
            <PropertyListingPreview data={PREVIEW_DATA} />
          </div>
        </div>
      ) : (
        <OwnerPropertiesWorkspace initialData={SYNTHETIC_INVENTORY} />
      )}
    </OwnerDashboardShell>
  );
}
