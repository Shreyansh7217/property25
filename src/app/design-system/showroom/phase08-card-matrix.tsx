"use client";

import * as React from "react";
import { Building2 } from "lucide-react";
import { PropertyCard } from "@/components/property/property-card";
import { ProjectCard } from "@/components/property/project-card";
import {
  ProjectCardSkeleton,
  PropertyCardSkeleton,
} from "@/components/ui/skeleton-patterns";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { ProjectSummary, PropertySummary } from "@/types";

const FIXTURE_CAROUSEL_SALE: PropertySummary = {
  id: "fixture-sale-carousel",
  slug: "3-bhk-corner-residence-indiranagar",
  referenceCode: "FIX-RES-01",
  title: "3 BHK Corner Residence with Landscaped Terrace & Dual Park Views",
  transactionType: "BUY",
  category: "RESIDENTIAL",
  categoryName: "Residential",
  propertyType: "APARTMENT",
  propertyTypeName: "Apartment",
  listingPurposeCode: "BUY",
  status: "ACTIVE",
  price: 24_500_000,
  pricePerSqft: 14_000,
  isPriceNegotiable: true,
  bedrooms: 3,
  bathrooms: 3,
  carpetAreaSqft: 1750,
  furnishingStatus: "SEMI_FURNISHED",
  possessionStatus: "READY_TO_MOVE",
  floorNumber: 9,
  totalFloors: 18,
  facing: "NORTH_EAST",
  coveredParkingCount: 2,
  openParkingCount: 0,
  propertyAgeYears: 2,
  reraRegistrationNo: "PRM/KA/RERA/1251/446",
  isVerified: true,
  isFeatured: true,
  isExclusive: false,
  publishedAt: "2026-12-08T10:00:00Z",
  location: {
    id: "loc-ind",
    slug: "indiranagar-bengaluru",
    city: "Bengaluru",
    state: "Karnataka",
    locality: "Indiranagar",
    subLocality: "HAL 2nd Stage",
  },
  media: [
    {
      id: "m-c1",
      url: "/images/categories/residential-apartments.jpg",
      altText: "Residential apartment facade in daylight",
      isPrimary: true,
    },
    {
      id: "m-c2",
      url: "/images/categories/independent-villas.jpg",
      altText: "Courtyard terrace garden view",
      isPrimary: false,
    },
    {
      id: "m-c3",
      url: "/images/categories/builder-floors.jpg",
      altText: "Contemporary residential streetscape",
      isPrimary: false,
    },
  ],
  amenities: [
    { code: "LIFT", name: "High-Speed Lift" },
    { code: "POWER", name: "Power Backup" },
    { code: "CLUB", name: "Clubhouse" },
  ],
  listerName: "Avenue Realty Partners",
  listerType: "BROKER",
};

const FIXTURE_RENTAL: PropertySummary = {
  id: "fixture-rental-01",
  slug: "2-bhk-furnished-rental-bandra-west",
  referenceCode: "FIX-RENT-02",
  title: "2 BHK Fully Furnished Residence Near Pali Hill",
  transactionType: "RENT",
  category: "RESIDENTIAL",
  categoryName: "Residential",
  propertyType: "APARTMENT",
  propertyTypeName: "Apartment",
  listingPurposeCode: "RENT",
  status: "ACTIVE",
  price: 92_000,
  maintenanceMonthly: 6_500,
  isPriceNegotiable: true,
  bedrooms: 2,
  bathrooms: 2,
  carpetAreaSqft: 980,
  furnishingStatus: "FULLY_FURNISHED",
  possessionStatus: "READY_TO_MOVE",
  floorNumber: 6,
  totalFloors: 14,
  coveredParkingCount: 1,
  openParkingCount: 0,
  reraRegistrationNo: null,
  isVerified: true,
  isFeatured: false,
  isExclusive: false,
  location: {
    id: "loc-ban",
    slug: "bandra-west-mumbai",
    city: "Mumbai",
    state: "Maharashtra",
    locality: "Bandra West",
  },
  media: [
    {
      id: "m-r1",
      url: "/images/categories/builder-floors.jpg",
      altText: "Bandra residential facade",
      isPrimary: true,
    },
  ],
  listerName: "Meera Kulkarni",
  listerType: "OWNER",
};

const FIXTURE_COMMERCIAL: PropertySummary = {
  id: "fixture-commercial-01",
  slug: "grade-a-fitted-office-cyber-city-gurugram",
  referenceCode: "FIX-COM-03",
  title: "Grade-A Fitted Corporate Office Suite in DLF Cyber City",
  transactionType: "COMMERCIAL",
  category: "COMMERCIAL",
  categoryName: "Commercial",
  propertyType: "COMMERCIAL_OFFICE",
  propertyTypeName: "Office Space",
  listingPurposeCode: "COMMERCIAL",
  status: "ACTIVE",
  price: 54_000_000,
  pricePerSqft: 16_875,
  isPriceNegotiable: false,
  bedrooms: null,
  bathrooms: 2,
  carpetAreaSqft: 3200,
  furnishingStatus: "FULLY_FURNISHED",
  possessionStatus: "READY_TO_MOVE",
  floorNumber: 11,
  totalFloors: 24,
  coveredParkingCount: 4,
  openParkingCount: 0,
  publicSpecs: { workstations: 45 },
  reraRegistrationNo: "RC/REP/HARERA/GGM/542",
  isVerified: true,
  isFeatured: false,
  isExclusive: false,
  location: {
    id: "loc-ggn",
    slug: "dlf-cyber-city-gurugram",
    city: "Gurugram",
    state: "Haryana",
    locality: "DLF Cyber City",
  },
  media: [
    {
      id: "m-com1",
      url: "/images/categories/commercial-offices.jpg",
      altText: "Grade-A commercial office tower",
      isPrimary: true,
    },
  ],
  listerName: "Crest Commercial Advisory",
  listerType: "BROKER",
};

const FIXTURE_PLOT: PropertySummary = {
  id: "fixture-plot-01",
  slug: "east-facing-corner-plot-sarjapur-road",
  referenceCode: "FIX-PLT-04",
  title: "East-Facing Corner Residential Plot in Gated Layout",
  transactionType: "PLOT",
  category: "PLOT_LAND",
  categoryName: "Plot / Land",
  propertyType: "RESIDENTIAL_PLOT",
  propertyTypeName: "Residential Plot",
  listingPurposeCode: "PLOT",
  status: "ACTIVE",
  price: 18_000_000,
  pricePerSqft: 7_500,
  isPriceNegotiable: true,
  bedrooms: null,
  bathrooms: null,
  plotAreaSqft: 2400,
  furnishingStatus: null,
  possessionStatus: "READY_TO_MOVE",
  facing: "EAST",
  publicSpecs: { roadWidthFt: 40 },
  reraRegistrationNo: null,
  isVerified: false,
  isFeatured: false,
  isExclusive: false,
  location: {
    id: "loc-sarj",
    slug: "sarjapur-road-bengaluru",
    city: "Bengaluru",
    state: "Karnataka",
    locality: "Sarjapur Road",
  },
  media: [
    {
      id: "m-plt1",
      url: "/images/categories/land-plots.jpg",
      altText: "Plotted residential community avenue",
      isPrimary: true,
    },
  ],
  listerName: "Srinivas Rao",
  listerType: "OWNER",
};

const FIXTURE_MISSING_AND_LONG: PropertySummary = {
  id: "fixture-edge-missing-long",
  slug: "ultra-spacious-duplex-penthouse-long-title",
  referenceCode: "FIX-EDG-05",
  title:
    "4 BHK Corner Duplex Sky Penthouse With Private Landscaped Wrap-Around Deck Overlooking Central Greens & Golf Course Fairway",
  transactionType: "BUY",
  category: "RESIDENTIAL",
  categoryName: "Residential",
  propertyType: "PENTHOUSE",
  propertyTypeName: "Penthouse",
  listingPurposeCode: "BUY",
  status: "ACTIVE",
  price: 125_000_000,
  pricePerSqft: 27_778,
  isPriceNegotiable: false,
  bedrooms: 4,
  bathrooms: 5,
  carpetAreaSqft: 4500,
  furnishingStatus: "SEMI_FURNISHED",
  possessionStatus: "UNDER_CONSTRUCTION",
  floorNumber: 29,
  totalFloors: 30,
  reraRegistrationNo: null,
  isVerified: false,
  isFeatured: false,
  isExclusive: false,
  location: {
    id: "loc-long",
    slug: "golf-course-extension-sector-65-gurugram",
    city: "Gurugram",
    state: "Haryana",
    locality: "Golf Course Extension Road Sector 65",
    subLocality: "Southern Peripheral Corridor Phase 2",
  },
  media: [],
  listerName: "Northbridge Luxury Estates Pvt. Ltd.",
  listerType: "BROKER",
};

const FIXTURE_SOLD: PropertySummary = {
  ...FIXTURE_RENTAL,
  id: "fixture-edge-sold",
  slug: "sold-garden-villa-whitefield",
  referenceCode: "FIX-SLD-06",
  title: "4 BHK Garden Villa in Whitefield Gated Enclave",
  transactionType: "BUY",
  listingPurposeCode: "BUY",
  propertyType: "VILLA",
  propertyTypeName: "Villa",
  status: "SOLD",
  price: 45_000_000,
  pricePerSqft: 14_516,
  maintenanceMonthly: null,
  isPriceNegotiable: false,
  bedrooms: 4,
  bathrooms: 4,
  carpetAreaSqft: 3100,
  isVerified: false,
  location: {
    id: "loc-wf",
    slug: "whitefield-bengaluru",
    city: "Bengaluru",
    state: "Karnataka",
    locality: "Whitefield",
  },
  media: [
    {
      id: "m-sld1",
      url: "/images/categories/independent-villas.jpg",
      altText: "Villa exterior",
      isPrimary: true,
    },
  ],
  listerName: "Property Owner",
  listerType: "OWNER",
};

const FIXTURE_PROJECT_PRIMARY: ProjectSummary = {
  id: "fixture-proj-01",
  slug: "veranda-courtyard-residences-whitefield",
  name: "Veranda Courtyard Residences",
  builderName: "Prestige Urban Developments",
  status: "ACTIVE",
  possessionStatus: "NEW_LAUNCH",
  priceRangeMin: 18_500_000,
  priceRangeMax: 34_000_000,
  totalTowers: 4,
  totalUnits: 380,
  reraRegistrationNo: "PRM/KA/RERA/1251/446/PR/260412",
  isVerified: true,
  isFeatured: true,
  coverImageUrl: "/images/categories/residential-apartments.jpg",
  location: {
    id: "loc-proj-1",
    slug: "whitefield-bengaluru",
    city: "Bengaluru",
    state: "Karnataka",
    locality: "Whitefield",
  },
};

const FIXTURE_PROJECT_FALLBACK: ProjectSummary = {
  id: "fixture-proj-02",
  slug: "skyline-park-towers-baner",
  name: "Skyline Park Towers",
  builderName: "Sahyadri Infrastructure Group",
  status: "ACTIVE",
  possessionStatus: "UNDER_CONSTRUCTION",
  priceRangeMin: 11_200_000,
  priceRangeMax: 21_500_000,
  totalTowers: 2,
  totalUnits: 196,
  reraRegistrationNo: "P52100048291",
  isVerified: false,
  isFeatured: false,
  coverImageUrl: null,
  location: {
    id: "loc-proj-2",
    slug: "baner-pune",
    city: "Pune",
    state: "Maharashtra",
    locality: "Baner",
  },
};

export function Phase08CardMatrix() {
  const [savedMap, setSavedMap] = React.useState<Record<string, boolean>>({
    "fixture-rental-01": true,
  });

  const handleToggle = (id: string, nextSaved: boolean) => {
    setSavedMap((prev) => ({ ...prev, [id]: nextSaved }));
  };

  return (
    <section
      id="phase08-property-cards"
      className="space-y-8 rounded-2xl border border-border bg-surface p-5 shadow-subtle sm:p-8"
    >
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border/80 pb-5">
        <div className="space-y-1.5">
          <p className="font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-slate-blue-700">
            13 · Phase 08 Production Property & Project Card Matrix
          </p>
          <h2 className="font-display text-xl font-extrabold text-foreground sm:text-2xl">
            Concept D Signature Cards, Multi-Image Carousel, Category Variants & Edge States
          </h2>
          <p className="max-w-3xl text-sm text-muted-foreground">
            Renders the actual production PropertyCard, ProjectCard, and layout-matched Skeleton components across Residential Sale, Rental, Commercial, Plot, Project, Saved, Missing Image, Long Text, Sold, Loading, Empty, and Error states.
          </p>
        </div>
        <Badge variant="warning" className="shrink-0">
          Illustrative Verification Fixtures — Not Live Inventory
        </Badge>
      </div>

      {/* Group 1: Category Variants + Multi-Image Carousel + Saved State */}
      <div id="phase08-variants-grid" className="space-y-3">
        <h3 className="font-display text-base font-bold text-foreground">
          A. Residential Sale (3-Photo Carousel), Rental (Saved), Commercial (No BHK) & Plot (No BHK/Furnishing)
        </h3>
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <PropertyCard
            property={FIXTURE_CAROUSEL_SALE}
            variant="featured"
            isSaved={Boolean(savedMap[FIXTURE_CAROUSEL_SALE.id])}
            onToggleSave={handleToggle}
          />
          <PropertyCard
            property={FIXTURE_RENTAL}
            variant="grid"
            isSaved={Boolean(savedMap[FIXTURE_RENTAL.id])}
            onToggleSave={handleToggle}
          />
          <PropertyCard
            property={FIXTURE_COMMERCIAL}
            variant="grid"
            isSaved={Boolean(savedMap[FIXTURE_COMMERCIAL.id])}
            onToggleSave={handleToggle}
          />
          <PropertyCard
            property={FIXTURE_PLOT}
            variant="grid"
            isSaved={Boolean(savedMap[FIXTURE_PLOT.id])}
            onToggleSave={handleToggle}
          />
        </div>
      </div>

      {/* Group 2: New Residential Project Cards */}
      <div id="phase08-projects-grid" className="space-y-3 border-t border-border/80 pt-6">
        <h3 className="font-display text-base font-bold text-foreground">
          B. New Residential Project Cards (With Elevation Photo & Fallback Media)
        </h3>
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <ProjectCard project={FIXTURE_PROJECT_PRIMARY} />
          <ProjectCard project={FIXTURE_PROJECT_FALLBACK} />
        </div>
      </div>

      {/* Group 3: Missing Image + Long Title + Sold + List Variant */}
      <div id="phase08-edge-cases" className="space-y-3 border-t border-border/80 pt-6">
        <h3 className="font-display text-base font-bold text-foreground">
          C. Edge Cases: Missing Photo + Long Title/Location, Sold Status & Horizontal List Variant
        </h3>
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <PropertyCard
            property={FIXTURE_MISSING_AND_LONG}
            variant="grid"
            isSaved={Boolean(savedMap[FIXTURE_MISSING_AND_LONG.id])}
            onToggleSave={handleToggle}
          />
          <PropertyCard property={FIXTURE_SOLD} variant="grid" />
        </div>
        <PropertyCard
          property={FIXTURE_CAROUSEL_SALE}
          variant="list"
          isSaved={Boolean(savedMap[FIXTURE_CAROUSEL_SALE.id])}
          onToggleSave={handleToggle}
        />
      </div>

      {/* Group 4: Loading Skeletons, Empty State & Error State */}
      <div id="phase08-loading-empty-error" className="space-y-4 border-t border-border/80 pt-6">
        <h3 className="font-display text-base font-bold text-foreground">
          D. Layout-Matched Loading Skeletons, Empty State & Error State
        </h3>
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <PropertyCardSkeleton variant="grid" />
          <ProjectCardSkeleton />
        </div>
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <EmptyState
            icon={Building2}
            badge="No Exact Match"
            title="No properties match this quick filter"
            description="Try selecting All Cities or Any BHK, or open the full search workspace to browse active listings."
            actions={
              <Button type="button" variant="primary" size="sm">
                Reset Filters
              </Button>
            }
          />
          <ErrorState
            title="Featured Properties are temporarily unavailable"
            description="Property listings could not be loaded right now. Please try again shortly."
          />
        </div>
      </div>
    </section>
  );
}
