"use client";

import * as React from "react";
import {
  PropertyContactModal,
  type ContactModalTab,
  type ContactViewerPrefill,
} from "@/components/property/detail/property-contact-modal";
import type { PropertySummary } from "@/types";
import type { PropertyDetailDto } from "@/types/property-detail";

export interface CardContactAdvertiserModalProps {
  property: PropertySummary | null;
  open: boolean;
  initialTab?: ContactModalTab;
  onClose: () => void;
  viewerPrefill?: ContactViewerPrefill | null;
}

const ROLE_LABELS: Record<PropertySummary["listerType"], string> = {
  OWNER: "Direct Owner",
  BROKER: "Channel Partner",
  BUILDER: "Builder Direct",
};

/**
 * Maps a public PropertySummary card record into the typed PropertyDetailDto
 * required by the database-persisted PropertyContactModal (`POST /api/enquiries`).
 * Never fabricates phone numbers, verification states, or private metadata.
 */
function adaptSummaryToDetail(property: PropertySummary): PropertyDetailDto {
  const { location, amenities, ...rest } = property;

  return {
    ...rest,
    description: "",
    status: property.status,
    updatedAt: property.publishedAt ?? new Date(0).toISOString(),
    isPreviewMode: false,
    isDemoPreview: false,
    location: {
      city: location.city,
      state: location.state,
      locality: location.locality,
      subLocality: location.subLocality ?? null,
      pincode: location.pincode ?? null,
      latitude: location.latitude ?? null,
      longitude: location.longitude ?? null,
      hasCoordinates:
        location.latitude !== null &&
        location.latitude !== undefined &&
        location.longitude !== null &&
        location.longitude !== undefined,
    },
    project: null,
    categorizedMedia: {
      photos: [],
      floorPlans: [],
      videos: [],
      virtualTours: [],
      brochures: [],
      photoCategories: [],
      totalCount: property.media.length,
    },
    highlights: [],
    dynamicAttributeSections: [],
    amenities: (amenities ?? []).map((item) => ({
      id: item.code,
      code: item.code,
      name: item.name,
      category: "GENERAL",
    })),
    advertiser: {
      roleType: property.listerType,
      roleLabel: ROLE_LABELS[property.listerType],
      displayName: property.listerName,
      organizationName:
        property.listerType === "OWNER" ? null : property.listerName,
      isBusinessVerified: false,
      isOrganizationVerified: false,
      reraRegistrationNo: property.reraRegistrationNo ?? null,
      activeListingsCount: 0,
    },
    breadcrumbs: [],
    initialIsSaved: false,
  };
}

/**
 * Reusable Contact Advertiser Modal for Property Search Results Cards (UI-02).
 * Connects directly to `/api/enquiries` with validation, idempotency, and consent.
 */
export function CardContactAdvertiserModal({
  property,
  open,
  initialTab = "enquiry",
  onClose,
  viewerPrefill = null,
}: CardContactAdvertiserModalProps) {
  const detailDto = React.useMemo(
    () => (property ? adaptSummaryToDetail(property) : null),
    [property]
  );

  if (!open || !detailDto) return null;

  return (
    <PropertyContactModal
      open={open}
      initialTab={initialTab}
      onClose={onClose}
      property={detailDto}
      viewerPrefill={viewerPrefill}
    />
  );
}
