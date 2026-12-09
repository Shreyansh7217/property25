import { ISOLATED_SAMPLE_PROPERTY_CARDS } from "@/lib/constants/media-assets";
import {
  buildPropertyBreadcrumbs,
  buildPropertyHighlights,
  categorizePropertyMedia,
} from "@/lib/property/detail-helpers";
import type { PropertySummary } from "@/types";
import type {
  PropertyAmenityItem,
  PropertyDetailDto,
  PropertyDetailMediaItem,
  PropertyDynamicSpecSection,
  PublicAdvertiserSummary,
} from "@/types/property-detail";

export function isDemoPreviewEnabled(): boolean {
  return (
    process.env.NODE_ENV !== "production" ||
    process.env.NEXT_PUBLIC_ENABLE_DEMO_PREVIEW === "true"
  );
}

interface DemoEnrichment {
  description: string;
  balconies?: number | null;
  extraPhotos: Array<{
    id: string;
    url: string;
    altText: string;
    mediaCategory: string;
    caption: string;
  }>;
  dynamicAttributeSections: PropertyDynamicSpecSection[];
  amenities: PropertyAmenityItem[];
  advertiser: PublicAdvertiserSummary;
}

const DEMO_ENRICHMENT_BY_SLUG: Record<string, DemoEnrichment> = {
  "sample-apartment-gurugram-design-preview": {
    description:
      "Illustrative design template showcasing how a 3 BHK residential apartment listing is presented on property25. Notice the separation between structural measurements (carpet vs super built-up area), dynamic category-aware specifications, categorized gallery filters, and non-fabricated verification indicators. Real active apartments from verified owners, brokers, and builders will populate here once listings are published.",
    balconies: 3,
    extraPhotos: [
      {
        id: "demo-apt-living",
        url: "/images/hero/luxury-living-interior.jpg",
        altText: "Sample sunlit living room interior layout",
        mediaCategory: "Living Room",
        caption: "Illustrative living & dining preview image",
      },
      {
        id: "demo-apt-exterior",
        url: "/images/categories/residential-apartments.jpg",
        altText: "Sample apartment residential tower elevation",
        mediaCategory: "Exterior",
        caption: "Illustrative residential facade preview image",
      },
      {
        id: "demo-apt-neighbourhood",
        url: "/images/cities/gurugram.jpg",
        altText: "Sample Gurugram skyline corridor overview",
        mediaCategory: "Neighbourhood",
        caption: "Illustrative Golf Course Road skyline context",
      },
    ],
    dynamicAttributeSections: [
      {
        sectionName: "Rooms & Configuration",
        fields: [
          { key: "bhk", label: "Configuration", displayValue: "3 BHK + Study Nook" },
          { key: "bathrooms", label: "Bathrooms", displayValue: "3 Attached" },
          { key: "balconies", label: "Balconies", displayValue: "3 Park-Facing" },
          { key: "servant_room", label: "Utility / Servant Room", displayValue: "Yes" },
        ],
      },
      {
        sectionName: "Floor & Structure",
        fields: [
          { key: "floor_number", label: "Unit Floor", displayValue: "11th of 24 Floors" },
          { key: "lifts", label: "Passenger + Service Lifts", displayValue: "3 High-Speed Lifts" },
          { key: "flooring", label: "Primary Flooring", displayValue: "Italian Marble & Wooden Bedroom Finish" },
          { key: "power_backup", label: "Power Backup", displayValue: "100% Full DG Backup" },
        ],
      },
      {
        sectionName: "Ownership & Statutory",
        fields: [
          { key: "ownership_type", label: "Ownership", displayValue: "Freehold (Sample)" },
          { key: "rera_note", label: "Statutory Disclosure", displayValue: "Template Demo — Not Registered Inventory" },
        ],
      },
    ],
    amenities: [
      { id: "demo-am-1", code: "CLUBHOUSE", name: "Residents Clubhouse", category: "Leisure", iconName: "building" },
      { id: "demo-am-2", code: "POWER_BACKUP", name: "24x7 Power Backup", category: "Utilities", iconName: "zap" },
      { id: "demo-am-3", code: "SECURITY", name: "3-Tier Gated Security", category: "Safety", iconName: "shield" },
      { id: "demo-am-4", code: "GYM", name: "Fitness Studio", category: "Sports & Wellness", iconName: "dumbbell" },
      { id: "demo-am-5", code: "PARK", name: "Landscaped Central Green", category: "Outdoors", iconName: "trees" },
      { id: "demo-am-6", code: "EV_CHARGING", name: "EV Charging Bays", category: "Mobility", iconName: "car" },
    ],
    advertiser: {
      roleType: "BROKER",
      roleLabel: "Sample Broker Template",
      displayName: "Illustrative Partner Agency (Demo)",
      organizationName: "Sample Real Estate Advisory",
      isBusinessVerified: false,
      isOrganizationVerified: false,
      verificationBadgeText: null,
      reraRegistrationNo: null,
      headquartersCity: "Gurugram",
      establishedYear: null,
      activeListingsCount: 0,
      logoUrl: null,
    },
  },
  "sample-villa-bengaluru-design-preview": {
    description:
      "Illustrative design template demonstrating how an independent villa or duplex home detail page highlights private lawn area, multi-level built-up dimensions, parking allocation, and neighbourhood context.",
    balconies: 2,
    extraPhotos: [
      {
        id: "demo-villa-ext",
        url: "/images/categories/independent-villas.jpg",
        altText: "Sample contemporary villa elevation",
        mediaCategory: "Exterior",
        caption: "Illustrative independent villa architecture",
      },
      {
        id: "demo-villa-int",
        url: "/images/hero/luxury-living-interior.jpg",
        altText: "Sample villa living interior",
        mediaCategory: "Living Room",
        caption: "Illustrative double-height living room view",
      },
      {
        id: "demo-villa-city",
        url: "/images/cities/bengaluru.jpg",
        altText: "Sample Bengaluru avenue corridor",
        mediaCategory: "Neighbourhood",
        caption: "Illustrative Indiranagar streetscape reference",
      },
    ],
    dynamicAttributeSections: [
      {
        sectionName: "Rooms & Configuration",
        fields: [
          { key: "bhk", label: "Configuration", displayValue: "4 BHK Duplex Villa" },
          { key: "private_garden", label: "Private Lawn / Courtyard", displayValue: "Yes" },
        ],
      },
      {
        sectionName: "Land & Structure",
        fields: [
          { key: "floors_in_unit", label: "Villa Levels", displayValue: "Ground + 2 Floors" },
          { key: "gated_enclave", label: "Gated Community", displayValue: "Yes" },
        ],
      },
    ],
    amenities: [
      { id: "demo-v-1", code: "GARDEN", name: "Private Landscaped Lawn", category: "Outdoors", iconName: "trees" },
      { id: "demo-v-2", code: "SOLAR", name: "Solar Water Heating", category: "Sustainability", iconName: "sun" },
      { id: "demo-v-3", code: "SECURITY", name: "CCTV & Perimeter Security", category: "Safety", iconName: "shield" },
      { id: "demo-v-4", code: "PARKING", name: "Dual Covered Car Bays", category: "Mobility", iconName: "car" },
    ],
    advertiser: {
      roleType: "OWNER",
      roleLabel: "Sample Owner Template",
      displayName: "Illustrative Homeowner (Demo)",
      organizationName: null,
      isBusinessVerified: false,
      isOrganizationVerified: false,
      verificationBadgeText: null,
      reraRegistrationNo: null,
      headquartersCity: "Bengaluru",
      establishedYear: null,
      activeListingsCount: 0,
      logoUrl: null,
    },
  },
  "sample-independent-house-pune-preview": {
    description:
      "Illustrative design template for low-rise independent houses and builder floors, showcasing plot footprint alongside built-up floor details.",
    balconies: 2,
    extraPhotos: [
      {
        id: "demo-house-ext",
        url: "/images/categories/builder-floors.jpg",
        altText: "Sample low-rise independent home facade",
        mediaCategory: "Exterior",
        caption: "Illustrative independent house facade",
      },
      {
        id: "demo-house-city",
        url: "/images/cities/pune.jpg",
        altText: "Sample Pune residential avenue",
        mediaCategory: "Neighbourhood",
        caption: "Illustrative Koregaon Park vicinity",
      },
    ],
    dynamicAttributeSections: [
      {
        sectionName: "Floor & Structure",
        fields: [
          { key: "water_supply", label: "Water Supply", displayValue: "Municipal + Borewell" },
          { key: "terrace_access", label: "Private Terrace", displayValue: "Included" },
        ],
      },
    ],
    amenities: [
      { id: "demo-h-1", code: "TERRACE", name: "Open Terrace Access", category: "Outdoors", iconName: "sun" },
      { id: "demo-h-2", code: "WATER_STORAGE", name: "Overhead & Sump Storage", category: "Utilities", iconName: "droplets" },
    ],
    advertiser: {
      roleType: "OWNER",
      roleLabel: "Sample Owner Template",
      displayName: "Illustrative Property Owner (Demo)",
      organizationName: null,
      isBusinessVerified: false,
      isOrganizationVerified: false,
      verificationBadgeText: null,
      reraRegistrationNo: null,
      headquartersCity: "Pune",
      establishedYear: null,
      activeListingsCount: 0,
      logoUrl: null,
    },
  },
  "sample-commercial-office-mumbai-design-preview": {
    description:
      "Illustrative Grade-A corporate office layout demonstrating how commercial detail pages adapt away from residential BHK terminology to highlight workstations, conference cabins, carpet area efficiency, wet pantry, and Grade-A building compliance.",
    balconies: null,
    extraPhotos: [
      {
        id: "demo-off-ext",
        url: "/images/categories/commercial-offices.jpg",
        altText: "Sample corporate glass commercial tower",
        mediaCategory: "Exterior",
        caption: "Illustrative commercial workspace building",
      },
      {
        id: "demo-off-work",
        url: "/images/categories/coworking-spaces.jpg",
        altText: "Sample fitted corporate workstation zone",
        mediaCategory: "Workspace",
        caption: "Illustrative fitted workstation interior",
      },
      {
        id: "demo-off-city",
        url: "/images/cities/mumbai.jpg",
        altText: "Sample Mumbai business district skyline",
        mediaCategory: "Neighbourhood",
        caption: "Illustrative Lower Parel commercial hub",
      },
    ],
    dynamicAttributeSections: [
      {
        sectionName: "Commercial Readiness",
        fields: [
          { key: "workstations", label: "Workstation Capacity", displayValue: "45 Ergonomic Seats" },
          { key: "cabins", label: "Executive Cabins", displayValue: "3 Glass-Partition Cabins" },
          { key: "conference_rooms", label: "Conference Rooms", displayValue: "1 (12-Seater AV Ready)" },
          { key: "washrooms", label: "Washrooms", displayValue: "2 Private + Floor Common" },
          { key: "pantry", label: "Pantry", displayValue: "Dry & Wet Breakroom Pantry" },
        ],
      },
      {
        sectionName: "Lease & Statutory",
        fields: [
          { key: "lock_in_months", label: "Typical Lock-in Period", displayValue: "36 Months" },
          { key: "oc_status", label: "Occupancy Certificate", displayValue: "Template Placeholder" },
        ],
      },
    ],
    amenities: [
      { id: "demo-c-1", code: "HVAC", name: "Central Chilled-Water HVAC", category: "Building Systems", iconName: "wind" },
      { id: "demo-c-2", code: "FIRE_NOC", name: "Sprinklers & Fire Compliance", category: "Safety", iconName: "shield" },
      { id: "demo-c-3", code: "LIFTS", name: "Destination-Control Elevators", category: "Building Systems", iconName: "building" },
      { id: "demo-c-4", code: "CAFETERIA", name: "Multi-Cuisine Business Food Court", category: "Campus", iconName: "utensils" },
    ],
    advertiser: {
      roleType: "BUILDER",
      roleLabel: "Sample Commercial Developer Template",
      displayName: "Illustrative Commercial REIT (Demo)",
      organizationName: "Sample Business Parks India",
      isBusinessVerified: false,
      isOrganizationVerified: false,
      verificationBadgeText: null,
      reraRegistrationNo: null,
      headquartersCity: "Mumbai",
      establishedYear: null,
      activeListingsCount: 0,
      logoUrl: null,
    },
  },
  "sample-residential-plot-noida-preview": {
    description:
      "Illustrative plot/land listing page demonstrating how residential plots omit bedrooms, floor numbers, and furnishing while foregrounding plot dimensions in sq.ft. / sq.yd., road width, boundary demarcation, facing direction, and authority allotment status.",
    balconies: null,
    extraPhotos: [
      {
        id: "demo-plot-land",
        url: "/images/categories/land-plots.jpg",
        altText: "Sample plotted residential land parcel with paved internal road",
        mediaCategory: "Site Overview",
        caption: "Illustrative gated residential plot layout",
      },
      {
        id: "demo-plot-city",
        url: "/images/cities/noida.jpg",
        altText: "Sample Noida Expressway urban corridor",
        mediaCategory: "Neighbourhood",
        caption: "Illustrative Sector 150 corridor context",
      },
    ],
    dynamicAttributeSections: [
      {
        sectionName: "Land & Plot Specifications",
        fields: [
          { key: "road_width_ft", label: "Facing Road Width", displayValue: "60 Feet" },
          { key: "corner_plot", label: "Corner Plot", displayValue: "Yes (Two-Side Open)" },
          { key: "boundary_wall", label: "Boundary Wall Constructed", displayValue: "Yes" },
          { key: "floors_allowed", label: "Permitted Floors Construction", displayValue: "Stilt + 4 Floors" },
        ],
      },
      {
        sectionName: "Ownership & Statutory",
        fields: [
          { key: "ownership_type", label: "Ownership", displayValue: "Freehold" },
          { key: "authority", label: "Development Authority", displayValue: "Illustrative Masterplan Zone" },
        ],
      },
    ],
    amenities: [
      { id: "demo-p-1", code: "BLACKTOP_ROAD", name: "Wide Concrete Internal Roads", category: "Infrastructure", iconName: "road" },
      { id: "demo-p-2", code: "UNDERGROUND_ELEC", name: "Underground Electrical Ducting", category: "Utilities", iconName: "zap" },
      { id: "demo-p-3", code: "STREET_LIGHTS", name: "LED Avenue Lighting", category: "Safety", iconName: "sun" },
    ],
    advertiser: {
      roleType: "BROKER",
      roleLabel: "Sample Plot Advisor Template",
      displayName: "Illustrative Land Advisory (Demo)",
      organizationName: "Sample NCR Plots Network",
      isBusinessVerified: false,
      isOrganizationVerified: false,
      verificationBadgeText: null,
      reraRegistrationNo: null,
      headquartersCity: "Noida",
      establishedYear: null,
      activeListingsCount: 0,
      logoUrl: null,
    },
  },
  "sample-pg-coliving-bengaluru-preview": {
    description:
      "Illustrative PG & Co-living accommodation page highlighting monthly bed tariff, refundable security deposit, occupancy options, included meal plans, notice period, and house amenities cleanly tailored for working professionals and students.",
    balconies: 1,
    extraPhotos: [
      {
        id: "demo-pg-room",
        url: "/images/categories/pg-coliving.jpg",
        altText: "Sample furnished twin-sharing co-living room",
        mediaCategory: "Rooms",
        caption: "Illustrative furnished PG bedroom setup",
      },
      {
        id: "demo-pg-city",
        url: "/images/cities/bengaluru.jpg",
        altText: "Sample Bengaluru HSR Layout neighbourhood",
        mediaCategory: "Neighbourhood",
        caption: "Illustrative HSR Layout neighbourhood",
      },
    ],
    dynamicAttributeSections: [
      {
        sectionName: "PG / Co-living Rules & Meals",
        fields: [
          { key: "pg_gender", label: "Resident Preference", displayValue: "Co-Ed / Professionals" },
          { key: "pg_sharing", label: "Room Sharing", displayValue: "Twin Sharing" },
          { key: "food_included", label: "Meals Included", displayValue: "Yes (Breakfast & Dinner)" },
          { key: "notice_period", label: "Notice Period", displayValue: "30 Days" },
          { key: "visitor_policy", label: "Visitors Policy", displayValue: "Common Lounge Permitted" },
        ],
      },
    ],
    amenities: [
      { id: "demo-pg-1", code: "WIFI", name: "High-Speed Fiber Wi-Fi", category: "Connectivity", iconName: "wifi" },
      { id: "demo-pg-2", code: "LAUNDRY", name: "Washing Machine & Housekeeping", category: "Services", iconName: "sparkles" },
      { id: "demo-pg-3", code: "MEALS", name: "Hygienic Dining Pantry", category: "Dining", iconName: "utensils" },
      { id: "demo-pg-4", code: "BIOMETRIC", name: "Biometric Entry Access", category: "Safety", iconName: "shield" },
    ],
    advertiser: {
      roleType: "OWNER",
      roleLabel: "Sample Co-living Operator Template",
      displayName: "Illustrative Co-living Residence (Demo)",
      organizationName: "Sample Urban Stays",
      isBusinessVerified: false,
      isOrganizationVerified: false,
      verificationBadgeText: null,
      reraRegistrationNo: null,
      headquartersCity: "Bengaluru",
      establishedYear: null,
      activeListingsCount: 0,
      logoUrl: null,
    },
  },
};

function mapSampleCardToDetailDto(
  card: PropertySummary
): PropertyDetailDto | null {
  const enrichment = DEMO_ENRICHMENT_BY_SLUG[card.slug];
  if (!enrichment) return null;

  const photos: PropertyDetailMediaItem[] = enrichment.extraPhotos.map(
    (photo, idx) => ({
      id: photo.id,
      url: photo.url,
      altText: photo.altText,
      caption: photo.caption,
      mediaType: "IMAGE",
      mediaCategory: photo.mediaCategory,
      isPrimary: idx === 0,
      sortOrder: idx,
      width: 1200,
      height: 800,
    })
  );

  const categorizedMedia = categorizePropertyMedia(photos);
  const category = card.category ?? "RESIDENTIAL";
  const highlights = buildPropertyHighlights({
    transactionType: card.transactionType,
    category,
    propertyType: card.propertyType,
    bedrooms: card.bedrooms,
    bathrooms: card.bathrooms,
    balconies: enrichment.balconies,
    carpetAreaSqft: card.carpetAreaSqft,
    builtUpAreaSqft: card.builtUpAreaSqft,
    superBuiltUpAreaSqft: card.superBuiltUpAreaSqft,
    plotAreaSqft: card.plotAreaSqft,
    floorNumber: card.floorNumber,
    totalFloors: card.totalFloors,
    coveredParkingCount: card.coveredParkingCount,
    openParkingCount: card.openParkingCount,
    furnishingStatus: card.furnishingStatus,
    facing: card.facing,
    possessionStatus: card.possessionStatus,
    availableFrom: card.availableFrom,
    securityDeposit: card.securityDeposit,
    propertyAgeYears: card.propertyAgeYears,
    reraRegistrationNo: null,
    publicSpecs: card.publicSpecs,
  });

  const breadcrumbs = buildPropertyBreadcrumbs({
    title: card.title,
    transactionType: card.transactionType,
    category,
    propertyType: card.propertyType,
    categoryName: card.categoryName,
    propertyTypeName: card.propertyTypeName,
    listingPurposeCode: card.listingPurposeCode,
    city: card.location.city,
    locality: card.location.locality,
  });

  return {
    ...card,
    isVerified: false,
    reraRegistrationNo: null,
    description: enrichment.description,
    status: "ACTIVE",
    balconies: enrichment.balconies ?? null,
    fieldSchemaVersion: null,
    expiresAt: null,
    updatedAt: card.publishedAt ?? new Date().toISOString(),
    isPreviewMode: false,
    isDemoPreview: true,
    location: {
      city: card.location.city,
      citySlug: card.location.city.toLowerCase().replace(/\s+/g, "-"),
      state: card.location.state,
      locality: card.location.locality,
      localitySlug: card.location.locality.toLowerCase().replace(/\s+/g, "-"),
      subLocality: card.location.subLocality ?? null,
      subLocalitySlug: null,
      pincode: card.location.pincode ?? null,
      latitude: null,
      longitude: null,
      hasCoordinates: false,
    },
    project: null,
    media: photos,
    categorizedMedia,
    highlights,
    dynamicAttributeSections: enrichment.dynamicAttributeSections,
    amenities: enrichment.amenities,
    advertiser: enrichment.advertiser,
    breadcrumbs,
    initialIsSaved: false,
  };
}

export function getDemoPropertyDetailBySlug(
  slug: string
): PropertyDetailDto | null {
  if (!isDemoPreviewEnabled()) return null;
  const match = ISOLATED_SAMPLE_PROPERTY_CARDS.find(
    (card) => card.slug === slug
  );
  if (!match) return null;
  return mapSampleCardToDetailDto(match);
}

export function getDemoRelatedProperties(slug: string, limit = 3): PropertySummary[] {
  if (!isDemoPreviewEnabled()) return [];
  return ISOLATED_SAMPLE_PROPERTY_CARDS.filter((item) => item.slug !== slug).slice(
    0,
    Math.max(1, limit)
  );
}

export function listAllDemoPropertyDetails(): PropertyDetailDto[] {
  if (!isDemoPreviewEnabled()) return [];
  return ISOLATED_SAMPLE_PROPERTY_CARDS.map(mapSampleCardToDetailDto).filter(
    (item): item is PropertyDetailDto => item !== null
  );
}
