"use client";

import * as React from "react";
import { PropertyPostingWizard } from "@/components/posting/property-posting-wizard";
import { DEFAULT_POST_PROPERTY_CMS_CONFIG } from "@/validations/property-posting";

const PREVIEW_CATEGORIES = [
  {
    id: "cat-res",
    code: "RESIDENTIAL",
    name: "Residential",
    slug: "residential",
    legacyCategory: "RESIDENTIAL",
    description: null,
    iconName: null,
    sortOrder: 1,
    allowedPurposes: [{ code: "BUY" }, { code: "RENT" }],
    propertyTypes: [
      {
        id: "pt-apt",
        categoryId: "cat-res",
        code: "APARTMENT_FLAT",
        name: "Apartment / Flat",
        slug: "apartment-flat",
        legacyPropertyType: "APARTMENT",
        description: null,
        allowedPurposes: [{ code: "BUY" }, { code: "RENT" }],
        sortOrder: 1,
      },
      {
        id: "pt-villa",
        categoryId: "cat-res",
        code: "INDEPENDENT_VILLA",
        name: "Independent Villa",
        slug: "independent-villa",
        legacyPropertyType: "VILLA",
        description: null,
        allowedPurposes: [{ code: "BUY" }, { code: "RENT" }],
        sortOrder: 2,
      },
    ],
  },
  {
    id: "cat-com",
    code: "COMMERCIAL",
    name: "Commercial",
    slug: "commercial",
    legacyCategory: "COMMERCIAL",
    description: null,
    iconName: null,
    sortOrder: 2,
    allowedPurposes: [{ code: "BUY" }, { code: "RENT" }, { code: "LEASE" }],
    propertyTypes: [
      {
        id: "pt-office",
        categoryId: "cat-com",
        code: "OFFICE_SPACE",
        name: "Office Space",
        slug: "office-space",
        legacyPropertyType: "COMMERCIAL_OFFICE",
        description: null,
        allowedPurposes: [{ code: "BUY" }, { code: "RENT" }, { code: "LEASE" }],
        sortOrder: 1,
      },
      {
        id: "pt-retail",
        categoryId: "cat-com",
        code: "RETAIL_SHOP",
        name: "Retail Shop / Showroom",
        slug: "retail-shop",
        legacyPropertyType: "RETAIL_SHOP",
        description: null,
        allowedPurposes: [{ code: "BUY" }, { code: "RENT" }, { code: "LEASE" }],
        sortOrder: 2,
      },
    ],
  },
  {
    id: "cat-land",
    code: "PLOT_LAND",
    name: "Plots & Land",
    slug: "plots-land",
    legacyCategory: "PLOT_LAND",
    description: null,
    iconName: null,
    sortOrder: 3,
    allowedPurposes: [{ code: "BUY" }, { code: "LEASE" }],
    propertyTypes: [
      {
        id: "pt-plot",
        categoryId: "cat-land",
        code: "RESIDENTIAL_PLOT",
        name: "Residential Plot",
        slug: "residential-plot",
        legacyPropertyType: "RESIDENTIAL_PLOT",
        description: null,
        allowedPurposes: [{ code: "BUY" }],
        sortOrder: 1,
      },
    ],
  },
  {
    id: "cat-pg",
    code: "PG_COLIVING",
    name: "PG & Co-living",
    slug: "pg-coliving",
    legacyCategory: "PG_COLIVING",
    description: null,
    iconName: null,
    sortOrder: 4,
    allowedPurposes: [{ code: "RENT" }],
    propertyTypes: [
      {
        id: "pt-pg",
        categoryId: "cat-pg",
        code: "PG_BED",
        name: "PG / Co-living Room",
        slug: "pg-room",
        legacyPropertyType: "PG_ACCOMMODATION",
        description: null,
        allowedPurposes: [{ code: "RENT" }],
        sortOrder: 1,
      },
    ],
  },
];

const PREVIEW_CITIES = [
  {
    id: "city-ggn",
    name: "Gurugram",
    slug: "gurugram",
    stateCode: "HR",
    stateName: "Haryana",
    isPopular: true,
    isRegionGroup: false,
    localityCount: 2,
    activePropertyCount: 0,
  },
];

const PREVIEW_AMENITIES = [
  { id: "am-1", code: "LIFT", name: "High-Speed Elevators", category: "BUILDING" },
  { id: "am-2", code: "POWER", name: "100% Power Backup", category: "UTILITY" },
  { id: "am-3", code: "SECURITY", name: "24x7 Security & CCTV", category: "SECURITY" },
  { id: "am-4", code: "PARKING", name: "Covered Visitor Parking", category: "PARKING" },
  { id: "am-5", code: "CLUB", name: "Clubhouse & Fitness Studio", category: "LEISURE" },
  { id: "am-6", code: "PARK", name: "Landscaped Central Park", category: "OUTDOOR" },
];

/**
 * Dev-only showroom harness for inspecting PropertyPostingWizard across viewports
 * without creating real database records or altering production routes.
 */
export function Phase24WizardPreview() {
  return (
    <div className="property25-theme min-h-screen bg-section pb-16">
      <section className="border-b border-border bg-surface py-5">
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-primary">
            Development Showroom Preview · Zero DB Writes
          </p>
          <h1 className="mt-1 font-display text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
            Post Property Multi-Step Wizard Studio
          </h1>
        </div>
      </section>

      <section className="mx-auto mt-6 max-w-[1280px] px-4 sm:px-6 lg:px-8">
        <PropertyPostingWizard
          categories={PREVIEW_CATEGORIES as never}
          cities={PREVIEW_CITIES as never}
          amenities={PREVIEW_AMENITIES}
          limits={{
            maxImages: 15,
            maxFloorPlans: 5,
            maxVideos: 2,
            maxBrochures: 2,
            maxImageSizeMb: 10,
            maxVideoSizeMb: 50,
            maxDocumentSizeMb: 15,
            requireCoverImage: true,
            reReviewOnCriticalEdit: true,
            allowedPurposes: ["BUY", "RENT", "LEASE"],
          }}
          storageStatus={{
            provider: null,
            available: true,
            modeLabel: "Verified Storage Ready",
            reason: null,
          }}
          cmsConfig={DEFAULT_POST_PROPERTY_CMS_CONFIG}
          userContext={{
            fullName: "Rohan Malhotra",
            activeRole: "OWNER",
            roles: ["OWNER"],
            organizations: [],
          }}
          initialDraft={{
            id: "",
            slug: "",
            referenceCode: "",
            status: "DRAFT",
            version: 1,
            listingPurposeCode: "BUY",
            categoryDefinitionId: "cat-res",
            propertyTypeDefinitionId: "pt-apt",
            cityId: "city-ggn",
            localityId: "loc-55",
            subLocalityId: null,
            societyName: "Emerald Heights",
            privateAddress: "Tower B, Flat 1104, Sector 55, Gurugram",
            pincode: "122011",
            latitude: null,
            longitude: null,
            title: "Sunlit 3 BHK Corner Apartment near Rapid Metro",
            description:
              "Spacious north-east facing corner apartment with abundant natural light, modular kitchen, two wide balconies, covered parking, and direct access to Golf Course Extension Road.",
            highlightsText: ["5 mins to Sector 55-56 Rapid Metro", "Park-facing corner unit"],
            price: 24500000,
            priceFrequency: "ONE_TIME",
            securityDeposit: null,
            maintenanceMonthly: 6500,
            isPriceNegotiable: true,
            bedrooms: 3,
            bathrooms: 3,
            balconies: 2,
            carpetAreaSqft: 1650,
            builtUpAreaSqft: 1890,
            superBuiltUpAreaSqft: 2150,
            plotAreaSqft: 2400,
            floorNumber: 11,
            totalFloors: 22,
            coveredParkingCount: 2,
            openParkingCount: 0,
            furnishingStatus: "SEMI_FURNISHED",
            facing: "NORTH_EAST",
            possessionStatus: "READY_TO_MOVE",
            availableFrom: "",
            propertyAgeYears: 3,
            reraRegistrationNo: "HRERA-GGM-2025-1102",
            contactPreference: "PLATFORM_ENQUIRY",
            advertiserDisplayName: "Rohan Malhotra",
            organizationId: null,
            amenityIds: ["am-1", "am-2", "am-3", "am-4"],
            dynamicAttributes: {},
            media: [
              {
                assetId: "sample-1",
                url: "/images/hero/luxury-living-interior.jpg",
                mediaType: "IMAGE",
                mimeType: "image/jpeg",
                sizeBytes: 240000,
                sortOrder: 0,
                isPrimary: true,
                altText: "Living room interior",
                caption: "Sunlit main living room with balcony view",
                mediaCategory: "Living Room",
              },
              {
                assetId: "sample-2",
                url: "/images/categories/residential-apartments.jpg",
                mediaType: "IMAGE",
                mimeType: "image/jpeg",
                sizeBytes: 190000,
                sortOrder: 1,
                isPrimary: false,
                altText: "Building facade",
                caption: "Tower exterior and landscaped entrance",
                mediaCategory: "Exterior",
              },
            ],
          }}
        />
      </section>
    </div>
  );
}
