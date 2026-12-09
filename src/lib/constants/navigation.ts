/**
 * Central Navigation Configuration (Updated for Prompt 02)
 *
 * ARCHITECTURAL RULE (Section 03 & Section 12):
 * - Desktop CENTER navigation: Buy, Rent, New Projects, Commercial, PG / Co-living, Plots / Land, Property Services
 * - Footer columns: Explore, Company, Services, Help, Legal
 * - All clickable links lead to real implemented destinations (/search?... or homepage sections).
 */

export interface NavigationItem {
  id: string;
  label: string;
  href: string;
  intent?: string;
  description: string;
  isImplemented: boolean;
  plannedPhase?: string;
}

export const PRIMARY_HEADER_NAVIGATION: readonly NavigationItem[] = [
  {
    id: "buy",
    label: "Buy",
    href: "/search?intent=buy",
    intent: "buy",
    description:
      "Explore residential apartments, villas, and independent homes for purchase.",
    isImplemented: true,
  },
  {
    id: "rent",
    label: "Rent",
    href: "/search?intent=rent",
    intent: "rent",
    description:
      "Browse residential rentals, builder floors, and serviced apartments.",
    isImplemented: true,
  },
  {
    id: "new-projects",
    label: "New Projects",
    href: "/search?intent=projects",
    intent: "projects",
    description:
      "New residential townships and multi-tower developments.",
    isImplemented: true,
  },
  {
    id: "commercial",
    label: "Commercial",
    href: "/search?intent=commercial",
    intent: "commercial",
    description:
      "Search office spaces, retail units, coworking centres, and warehouses.",
    isImplemented: true,
  },
  {
    id: "pg",
    label: "PG / Co-living",
    href: "/search?intent=pg",
    intent: "pg",
    description:
      "Managed paying guest accommodations and professional co-living spaces.",
    isImplemented: true,
  },
  {
    id: "plots",
    label: "Plots / Land",
    href: "/search?intent=plots",
    intent: "plots",
    description:
      "Residential plots, gated plotted layouts, and land parcels.",
    isImplemented: true,
  },
  {
    id: "property-services",
    label: "Property Services",
    href: "/#property-services",
    description:
      "Home loan calculators, property guides, seller assistance, and marketing.",
    isImplemented: true,
  },
] as const;

export interface HeaderActionConfig {
  id: "login" | "post-property";
  label: string;
  href?: string;
  isImplemented: boolean;
  plannedPhase: string;
  phaseSummary: string;
}

export const HEADER_ACTIONS: Record<"login" | "postProperty", HeaderActionConfig> = {
  login: {
    id: "login",
    label: "Login / Account",
    isImplemented: true,
    plannedPhase: "Authentication & RBAC Module",
    phaseSummary: "Sign in to your secure property25 account.",
  },
  postProperty: {
    id: "post-property",
    label: "Post Property",
    href: "/post-property",
    isImplemented: true,
    plannedPhase: "Post Property Wizard Module",
    phaseSummary:
      "Post residential, commercial, PG, or plot properties with guided verification.",
  },
};

export interface FooterColumn {
  id: string;
  title: string;
  links: readonly {
    label: string;
    href?: string;
    isImplemented: boolean;
    plannedPhase?: string;
  }[];
}

/**
 * SECTION 12: Footer organized into Explore, Company, Services, Help, Legal
 */
export const FOOTER_COLUMNS: readonly FooterColumn[] = [
  {
    id: "explore",
    title: "Explore",
    links: [
      { label: "Explore Cities", href: "/cities", isImplemented: true },
      { label: "Browse Property Categories", href: "/categories", isImplemented: true },
      { label: "Buy Residential Properties", href: "/search?intent=buy", isImplemented: true },
      { label: "Rent Homes & Flats", href: "/search?intent=rent", isImplemented: true },
      { label: "New Residential Projects", href: "/projects", isImplemented: true },
      { label: "Commercial Properties", href: "/search?intent=commercial", isImplemented: true },
      { label: "PG & Co-living", href: "/search?intent=pg", isImplemented: true },
      { label: "Plots & Land", href: "/search?intent=plots", isImplemented: true },
    ],
  },
  {
    id: "company",
    title: "Company",
    links: [
      { label: "About property25", href: "/about", isImplemented: true },
      { label: "How It Works", href: "/how-it-works", isImplemented: true },
      { label: "Contact Us", href: "/contact", isImplemented: true },
      { label: "Careers", href: "/careers", isImplemented: true },
      { label: "Real Estate Blog", href: "/blog", isImplemented: true },
      { label: "Real Estate Guides", href: "/guides", isImplemented: true },
      { label: "System Health & API Status", href: "/api/health", isImplemented: true },
    ],
  },
  {
    id: "services",
    title: "Services",
    links: [
      { label: "Post Your Property", href: "/post-property", isImplemented: true },
      { label: "Resources & Calculators Hub", href: "/resources", isImplemented: true },
      { label: "Home Loan EMI Calculator", href: "/resources/emi-calculator", isImplemented: true },
      { label: "Affordability Calculator", href: "/resources/affordability-calculator", isImplemented: true },
      { label: "Land Area Converter", href: "/resources/area-converter", isImplemented: true },
      { label: "Rental Yield Calculator", href: "/resources/rental-yield-calculator", isImplemented: true },
    ],
  },
  {
    id: "help",
    title: "Help",
    links: [
      { label: "Help Center & Knowledge Base", href: "/help", isImplemented: true },
      { label: "Frequently Asked Questions", href: "/faq", isImplemented: true },
      { label: "Customer Support Desk", href: "/support", isImplemented: true },
      { label: "Report a Listing", href: "/report-listing", isImplemented: true },
      { label: "For Buyers & Tenants", href: "/for-buyers", isImplemented: true },
      { label: "For Property Owners", href: "/for-owners", isImplemented: true },
      { label: "For Brokers & Agencies", href: "/for-brokers", isImplemented: true },
      { label: "For Builders", href: "/for-builders", isImplemented: true },
    ],
  },
  {
    id: "legal",
    title: "Legal",
    links: [
      { label: "Privacy Policy", href: "/privacy-policy", isImplemented: true },
      { label: "Terms & Conditions", href: "/terms-and-conditions", isImplemented: true },
      { label: "Cookie Policy", href: "/cookie-policy", isImplemented: true },
      { label: "Disclaimer", href: "/disclaimer", isImplemented: true },
      { label: "Listing & Moderation Policy", href: "/listing-policy", isImplemented: true },
      { label: "Grievance Redressal", href: "/grievance-redressal", isImplemented: true },
    ],
  },
] as const;
