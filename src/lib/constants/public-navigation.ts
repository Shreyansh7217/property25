import {
  Briefcase,
  Building,
  Building2,
  Calculator,
  Compass,
  Factory,
  GitCompareArrows,
  HelpCircle,
  Home,
  House,
  Landmark,
  LandPlot,
  Layers,
  LogIn,
  MapPin,
  Receipt,
  Sparkles,
  Store,
  TrendingUp,
  Users,
  type LucideIcon,
} from "lucide-react";
import { PRIMARY_HEADER_NAVIGATION } from "./navigation";
import type { CmsNavigationInput } from "@/validations/cms";

export type PublishedHeaderItem = Extract<CmsNavigationInput, { placement: "HEADER" }>["items"][number];

export interface MarketplaceLink {
  label: string;
  href: string;
  icon?: LucideIcon;
  badge?: string;
}

export interface MarketplaceGroup {
  title: string;
  links: readonly MarketplaceLink[];
  /** Short options (BHK, budget) render as compact chips instead of a list. */
  variant?: "chips";
}

export interface MarketplaceFeatureCard extends MarketplaceLink {
  eyebrow?: string;
  ctaLabel?: string;
  description: string;
}

export interface MarketplaceSection {
  id: string;
  label: string;
  href?: string;
  groups: readonly MarketplaceGroup[];
  feature?: MarketplaceFeatureCard;
  /** Popular market shortcuts, shown under the columns. */
  markets?: readonly MarketplaceLink[];
  /** "Browse all" destination when it differs from the top-level link. */
  browse?: MarketplaceLink;
}

const link = (
  label: string,
  href: string,
  icon?: LucideIcon,
  badge?: string,
): MarketplaceLink => ({ label, href, icon, badge });

export const SUPPORT_LINKS = [
  link("Help Center", "/help", HelpCircle),
  link("Contact Us", "/contact"),
] as const;

// Each name must be a city in the location directory; a region such as "Delhi NCR" is not searchable.
const POPULAR_MARKETS = ["Bengaluru", "Mumbai", "Delhi", "Pune", "Hyderabad"] as const;

function markets(prefix: string, base: string) {
  return POPULAR_MARKETS.map((city) =>
    link(`${prefix} ${city}`, `${base}city=${encodeURIComponent(city)}`, MapPin),
  );
}

// `/search` matches bedrooms exactly, so "5+" has to list each value it accepts.
const BHK_CHIPS = ["1", "2", "3", "4", "5,6,7,8,9,10"];

function bhkLinks(intent: "buy" | "rent") {
  return BHK_CHIPS.map((value, index) =>
    link(index === 4 ? "5+ BHK" : `${value} BHK`, `/search?intent=${intent}&bhk=${value}`),
  );
}

type MenuContent = Pick<MarketplaceSection, "groups" | "feature" | "markets" | "browse">;

// Every destination below uses a parameter that the target page applies to its query.
const MENUS: Record<string, MenuContent> = {
  buy: {
    groups: [
      {
        title: "Property type",
        links: [
          link("Apartments & Flats", "/search?intent=buy&propertyType=APARTMENT", Building2),
          link("Independent Houses", "/search?intent=buy&propertyType=INDEPENDENT_HOUSE", House),
          link("Independent Villas", "/search?intent=buy&propertyType=VILLA", Home),
          link("Builder Floors", "/search?intent=buy&propertyType=BUILDER_FLOOR", Layers),
          link("Penthouses", "/search?intent=buy&propertyType=PENTHOUSE", Building),
          link("Residential Plots", "/search?intent=plots&propertyType=RESIDENTIAL_PLOT", LandPlot),
        ],
      },
      { title: "Configuration", variant: "chips", links: bhkLinks("buy") },
      {
        title: "Budget",
        variant: "chips",
        links: [
          link("Under ₹50 Lakh", "/search?intent=buy&maxPrice=5000000"),
          link("₹50 Lakh – ₹1 Crore", "/search?intent=buy&minPrice=5000000&maxPrice=10000000"),
          link("₹1 – ₹2 Crore", "/search?intent=buy&minPrice=10000000&maxPrice=20000000"),
          link("₹2 Crore and above", "/search?intent=buy&minPrice=20000000"),
        ],
      },
      {
        title: "Preference",
        links: [
          link("Ready-to-Move Homes", "/search?intent=buy&status=READY_TO_MOVE"),
          link("Under-Construction Homes", "/search?intent=buy&status=UNDER_CONSTRUCTION"),
          link("New Launch Homes", "/search?intent=buy&status=NEW_LAUNCH"),
          link("Owner Properties", "/search?intent=buy&listedBy=OWNER"),
          link("All Properties for Sale", "/search?intent=buy"),
        ],
      },
    ],
    markets: markets("Homes in", "/search?intent=buy&"),
    feature: {
      ...link("Home Loan EMI Calculator", "/resources/emi-calculator", Calculator),
      eyebrow: "Buyer Planning Tool",
      ctaLabel: "Estimate monthly EMI",
      description: "Plan monthly payments, interest breakups, and buying budgets before shortlisting a home.",
    },
  },
  rent: {
    groups: [
      {
        title: "Home type",
        links: [
          link("Apartments for Rent", "/search?intent=rent&propertyType=APARTMENT", Building2),
          link("Independent Houses", "/search?intent=rent&propertyType=INDEPENDENT_HOUSE", House),
          link("Villas for Rent", "/search?intent=rent&propertyType=VILLA", Home),
          link("Builder Floors", "/search?intent=rent&propertyType=BUILDER_FLOOR", Layers),
        ],
      },
      {
        title: "Furnishing",
        links: [
          link("Furnished Homes", "/properties?purpose=rent&category=residential&furnishing=FULLY_FURNISHED"),
          link("Semi-Furnished Homes", "/properties?purpose=rent&category=residential&furnishing=SEMI_FURNISHED"),
          link("Unfurnished Homes", "/properties?purpose=rent&category=residential&furnishing=UNFURNISHED"),
        ],
      },
      {
        title: "Monthly rent",
        variant: "chips",
        links: [
          link("Under ₹10,000", "/search?intent=rent&maxPrice=10000"),
          link("₹10,000 – ₹20,000", "/search?intent=rent&minPrice=10000&maxPrice=20000"),
          link("₹20,000 – ₹35,000", "/search?intent=rent&minPrice=20000&maxPrice=35000"),
          link("₹35,000 – ₹50,000", "/search?intent=rent&minPrice=35000&maxPrice=50000"),
          link("₹50,000 and above", "/search?intent=rent&minPrice=50000"),
        ],
      },
      {
        title: "More rentals",
        links: [
          link("Owner Listings", "/search?intent=rent&listedBy=OWNER"),
          link("Commercial Rentals", "/properties?purpose=rent&category=commercial"),
          link("All Rentals", "/search?intent=rent"),
        ],
      },
    ],
    markets: markets("Rentals in", "/search?intent=rent&"),
    feature: {
      ...link("Rental Yield Calculator", "/resources/rental-yield-calculator", Calculator),
      eyebrow: "Rental Analysis",
      ctaLabel: "Calculate rental yield",
      description: "Compare gross and net annual returns across localities before leasing or investing.",
    },
  },
  commercial: {
    groups: [
      {
        title: "Commercial spaces",
        links: [
          link("Office Spaces", "/properties?category=commercial&type=office-space", Building2),
          link("Retail Shops", "/properties?category=commercial&types=commercial-shop,retail-space", Store),
          link("Showrooms", "/properties?category=commercial&type=showroom", Building),
          link("Commercial Buildings", "/properties?category=commercial&type=commercial-building", Briefcase),
          link("Coworking Spaces", "/properties?category=coworking", Users),
        ],
      },
      {
        title: "Industrial & land",
        links: [
          link("Warehouses", "/properties?category=industrial&type=warehouse", Factory),
          link("Industrial Properties", "/properties?category=industrial", Layers),
          link("Commercial Land", "/properties?category=land-plots&type=commercial-land", LandPlot),
        ],
      },
      {
        title: "By transaction",
        links: [
          link("Buy Commercial Property", "/properties?purpose=buy&category=commercial"),
          link("Rent Commercial Property", "/properties?purpose=rent&category=commercial"),
          link("Lease Commercial Property", "/properties?purpose=lease&category=commercial"),
        ],
      },
    ],
    markets: markets("Commercial in", "/properties?category=commercial&"),
    browse: link("Browse all commercial property", "/properties?category=commercial"),
    feature: {
      ...link("Browse by City", "/cities", MapPin),
      eyebrow: "Market Directory",
      ctaLabel: "Open city directory",
      description: "Explore commercial corridors by market before filtering for office, retail, or industrial inventory.",
    },
  },
  "new-projects": {
    groups: [
      {
        title: "Projects by stage",
        links: [
          link("Explore All Projects", "/projects"),
          link("New Launches", "/projects?status=NEW_LAUNCH"),
          link("Under-Construction Projects", "/projects?status=UNDER_CONSTRUCTION"),
          link("Ready-to-Move Projects", "/projects?status=READY_TO_MOVE"),
        ],
      },
      {
        title: "Discover developments",
        links: [
          link("Verified Builders & Developers", "/developers", Building2),
          link("Residential Societies", "/societies", House),
          link("Cities & Localities", "/cities", MapPin),
        ],
      },
    ],
    markets: markets("Projects in", "/projects?"),
    feature: {
      ...link("Price Trends & Insights", "/market-intelligence/trends", TrendingUp),
      eyebrow: "Market Intelligence",
      ctaLabel: "View price trends",
      description: "Compare historical price movement and residential demand signals across major localities.",
    },
  },
};

const EXPLORE_GROUPS: readonly MarketplaceGroup[] = [
  {
    title: "Discover",
    links: [
      link("Explore Cities & Localities", "/cities", MapPin),
      link("Property Categories", "/categories", Compass),
      link("Developer Directory", "/developers", Building2),
      link("Residential Societies", "/societies", House),
      link("Compare Properties", "/compare", GitCompareArrows),
      link("Compare Localities", "/localities/compare", TrendingUp),
    ],
  },
  {
    title: "Property tools",
    links: [
      link("Home Loan EMI & Prepayment", "/resources/emi-calculator"),
      link("Affordability Calculator", "/resources/affordability-calculator"),
      link("Land Area Converter", "/resources/area-converter"),
      link("Rental Yield Calculator", "/resources/rental-yield-calculator"),
      link("Buying Cost Calculator", "/resources/buying-cost-calculator"),
      link("Stamp Duty Estimator", "/resources/stamp-duty-calculator"),
      link("Property Calculators", "/resources"),
    ],
  },
  {
    title: "Knowledge",
    links: [
      link("Real Estate Guides", "/guides"),
      link("Market Blog & Articles", "/blog"),
      link("Frequently Asked Questions", "/faq"),
      link("Help Center", "/help"),
      link("Contact Us", "/contact"),
      link("About Property25", "/about"),
    ],
  },
  {
    title: "Professionals",
    links: [
      link("For Property Owners", "/for-owners", House),
      link("For Brokers", "/for-brokers", Users),
      link("For Builders", "/for-builders", Building),
      link("Broker Onboarding", "/broker/onboarding", Briefcase),
      link("Broker Sign In", "/broker/login", LogIn),
      link("Listing Plans & Pricing", "/pricing", Receipt),
      link("Home Loan Assistance", "/home-loans", Landmark),
    ],
  },
];

function sectionId(id: string) {
  if (id === "projects") return "new-projects";
  if (id === "property-services") return "explore";
  return id;
}

const DEFAULT_HEADER_ITEMS = ["buy", "rent", "commercial", "new-projects", "pg", "plots", "property-services"]
  .flatMap((id) => PRIMARY_HEADER_NAVIGATION.filter((item) => item.id === id))
  .map(({ isImplemented, ...item }) => ({ ...item, enabled: isImplemented }));

export interface MarketplaceNavigationOptions {
  /** Destinations whose module is switched off on this deployment. */
  unavailable?: readonly string[];
  /** The selected city's directory page, when it has one. */
  cityPage?: { name: string; slug: string };
}

export function getMarketplaceNavigation(
  published?: readonly PublishedHeaderItem[],
  { unavailable = [], cityPage }: MarketplaceNavigationOptions = {},
): MarketplaceSection[] {
  const items = published ?? DEFAULT_HEADER_ITEMS;
  // The account section is the entry for protected destinations.
  const visible = items.filter(({ enabled, href }) => enabled && !/^\/(?:admin|dashboard)(?:[/?#]|$)/.test(href));
  const publishedHrefs = new Set(visible.map(({ href }) => href));
  const disabledHrefs = new Set(items.filter(({ enabled, href }) => !enabled && !publishedHrefs.has(href)).map(({ href }) => href));
  for (const href of unavailable) disabledHrefs.add(href);
  const sections = new Map<string, MarketplaceSection>();
  const supportingLinks: MarketplaceLink[] = [];
  const groupedLinks = new Map<string, MarketplaceLink>();

  for (const item of visible) {
    const id = sectionId(item.id);
    const menu = Object.hasOwn(MENUS, id) ? MENUS[id] : undefined;
    if (id === "pg" || id === "plots") {
      groupedLinks.set(id, { label: item.label, href: item.href, icon: id === "pg" ? Users : LandPlot });
    } else if (menu && !sections.has(id)) {
      sections.set(id, { id, label: item.label, href: item.href, ...menu });
    } else if (!supportingLinks.some(({ href }) => href === item.href)) {
      supportingLinks.push({ label: item.label, href: item.href, icon: Sparkles });
    }
  }

  for (const [id, parent] of [["plots", "buy"], ["pg", "rent"]] as const) {
    const entry = groupedLinks.get(id);
    const section = sections.get(parent);
    if (entry && section) {
      section.groups = section.groups.map((group, index) => index === 0 && !group.links.some(({ href }) => href === entry.href)
        ? { ...group, links: [...group.links, entry] }
        : group);
    } else if (entry) {
      supportingLinks.push(entry);
    }
  }

  const customExplore = visible.find((item) => sectionId(item.id) === "explore");
  const knownHrefs = new Set(supportingLinks.map(({ href }) => href));
  const exploreGroups = EXPLORE_GROUPS.map((group, index) => ({
    ...group,
    links: [
      ...(index === 0 && cityPage
        ? [link(`Localities in ${cityPage.name}`, `/cities/${cityPage.slug}`, MapPin)]
        : []),
      ...group.links,
    ].filter(({ href }) => !knownHrefs.has(href)),
  })).filter(({ links }) => links.length > 0);
  if (supportingLinks.length) {
    // Merge supporting items cleanly into the first group if there are already 4 groups so desktop grid stays balanced (max 4 columns)
    if (exploreGroups.length >= 4 && exploreGroups[0]) {
      exploreGroups[0] = {
        ...exploreGroups[0],
        links: [...supportingLinks, ...exploreGroups[0].links],
      };
    } else {
      exploreGroups.push({ title: "More destinations", links: supportingLinks });
    }
  }

  const allSections = [...sections.values(), {
    id: "explore",
    label: customExplore && customExplore.label !== "Property Services" ? customExplore.label : "Explore",
    groups: exploreGroups,
  }];

  return allSections.map((section) => ({
    ...section,
    feature: section.feature && !disabledHrefs.has(section.feature.href) ? section.feature : undefined,
    groups: section.groups.map((group) => ({
      ...group,
      links: group.links.filter(({ href }) => !disabledHrefs.has(href)),
    })).filter(({ links }) => links.length > 0),
  }));
}

export function hrefForCity(href: string, city: string) {
  if (!city || city === "ALL_INDIA" || !/^\/(search|properties|projects)(?:[?#]|$)/.test(href)) return href;
  const [route = href, fragment] = href.split("#", 2);
  const queryStart = route.indexOf("?");
  const query = queryStart >= 0 ? route.slice(queryStart + 1) : "";
  if (new URLSearchParams(query).has("city")) return href;
  const separator = query ? "&" : route.endsWith("?") ? "" : "?";
  return `${route}${separator}city=${encodeURIComponent(city)}${fragment ? `#${fragment}` : ""}`;
}

export function cityChangeHref(pathname: string, query: string, city: string) {
  const scopedPage = ["/", "/search", "/properties", "/projects"].includes(pathname);
  const current = new URLSearchParams(query);
  const path = scopedPage ? pathname : "/search";
  const params = scopedPage ? current : new URLSearchParams({ intent: current.get("intent") ?? "buy" });

  if (city === "ALL_INDIA") params.delete("city");
  else params.set("city", city);
  if (path === "/search" && !params.get("intent")) params.set("intent", "buy");
  if (path === "/") params.delete("intent");

  return params.size > 0 ? `${path}?${params.toString()}` : path;
}

export function isCurrentMarketplaceLink(href: string, pathname: string, query: URLSearchParams) {
  if (!href.startsWith("/") || href.startsWith("//") || href.includes("#")) return false;
  const [path, search] = href.split("?", 2);
  return path === pathname && [...new URLSearchParams(search)].every(([name, value]) => query.getAll(name).includes(value));
}

export function activeMarketplaceSection(sections: readonly MarketplaceSection[], pathname: string, query: URLSearchParams) {
  if (pathname === "/search" || pathname === "/properties") {
    const category = query.get("category");
    const purpose = query.get("purpose");
    const intent = query.get("intent")?.toLowerCase();
    const commercial = ["commercial", "industrial", "coworking"].includes(category ?? "") || query.get("type") === "commercial-land";
    let id = "buy";
    if (pathname === "/search") {
      if (intent === "commercial" || intent === "rent") id = intent;
      if (intent === "pg") id = "rent";
      if (intent === "projects") id = "new-projects";
    } else if (commercial || purpose === "lease") {
      id = "commercial";
    } else if (purpose === "rent" || category === "pg-coliving") {
      id = "rent";
    }
    if (sections.some((section) => section.id === id)) return id;
  }

  if (/^\/(projects|developers|societies)(?:\/|$)/.test(pathname) && sections.some(({ id }) => id === "new-projects")) return "new-projects";
  if (/^\/(cities|categories|compare|localities|market-intelligence|resources|guides|blog|help|faq|contact|home-loans|pricing|tools|about|for-owners|for-brokers|for-builders)(?:\/|$)/.test(pathname)) return "explore";

  return sections.find((section) =>
    (section.href && isCurrentMarketplaceLink(section.href, pathname, query)) ||
    section.groups.some(({ links }) => links.some(({ href }) => isCurrentMarketplaceLink(href, pathname, query)))
  )?.id;
}
