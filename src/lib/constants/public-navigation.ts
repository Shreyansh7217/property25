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

const MENUS: Record<string, Pick<MarketplaceSection, "groups" | "feature">> = {
  buy: {
    groups: [
      {
        title: "Residential types",
        links: [
          link("Apartments & Flats", "/search?intent=buy&propertyType=APARTMENT", Building2),
          link("Independent Houses", "/search?intent=buy&propertyType=INDEPENDENT_HOUSE,BUILDER_FLOOR", House),
          link("Builder Floors", "/search?intent=buy&propertyType=BUILDER_FLOOR", Layers),
          link("Independent Villas", "/search?intent=buy&propertyType=VILLA", Home),
          link("Residential Plots", "/search?intent=plots&propertyType=RESIDENTIAL_PLOT", LandPlot),
        ],
      },
      {
        title: "Buying preferences",
        links: [
          link("Ready-to-Move Homes", "/search?intent=buy&status=READY_TO_MOVE"),
          link("Under-Construction Homes", "/search?intent=buy&status=UNDER_CONSTRUCTION"),
          link("New Residential Projects", "/projects"),
          link("All Properties for Sale", "/search?intent=buy"),
          link("Affordability Calculator", "/resources/affordability-calculator"),
        ],
      },
      {
        title: "Popular buy markets",
        links: [
          link("Homes in Bengaluru", "/search?intent=buy&city=Bengaluru", MapPin),
          link("Homes in Mumbai", "/search?intent=buy&city=Mumbai", MapPin),
          link("Homes in Delhi NCR", "/search?intent=buy&city=Delhi%20NCR", MapPin),
          link("Homes in Pune", "/search?intent=buy&city=Pune", MapPin),
          link("Homes in Hyderabad", "/search?intent=buy&city=Hyderabad", MapPin),
        ],
      },
    ],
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
        title: "Residential rentals",
        links: [
          link("Apartments for Rent", "/search?intent=rent&propertyType=APARTMENT", Building2),
          link("Independent Houses", "/search?intent=rent&propertyType=INDEPENDENT_HOUSE,BUILDER_FLOOR", House),
          link("Builder Floors", "/search?intent=rent&propertyType=BUILDER_FLOOR", Layers),
          link("Villas for Rent", "/search?intent=rent&propertyType=VILLA", Home),
        ],
      },
      {
        title: "Furnishing & rental options",
        links: [
          link("Furnished Homes", "/properties?purpose=rent&category=residential&furnishing=FULLY_FURNISHED"),
          link("Semi-Furnished Homes", "/properties?purpose=rent&category=residential&furnishing=SEMI_FURNISHED"),
          link("Unfurnished Homes", "/properties?purpose=rent&category=residential&furnishing=UNFURNISHED"),
          link("Commercial Rentals", "/properties?purpose=rent&category=commercial"),
        ],
      },
      {
        title: "Popular rental markets",
        links: [
          link("Rentals in Bengaluru", "/search?intent=rent&city=Bengaluru", MapPin),
          link("Rentals in Mumbai", "/search?intent=rent&city=Mumbai", MapPin),
          link("Rentals in Delhi NCR", "/search?intent=rent&city=Delhi%20NCR", MapPin),
          link("Rentals in Pune", "/search?intent=rent&city=Pune", MapPin),
          link("Rentals in Hyderabad", "/search?intent=rent&city=Hyderabad", MapPin),
        ],
      },
    ],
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
        title: "Commercial property types",
        links: [
          link("Office Spaces", "/search?intent=commercial&propertyType=COMMERCIAL_OFFICE", Building2),
          link("Retail Shops", "/search?intent=commercial&propertyType=RETAIL_SHOP", Store),
          link("Showrooms", "/properties?category=commercial&type=showroom", Building),
          link("Warehouses", "/search?intent=commercial&propertyType=WAREHOUSE", Factory),
          link("Industrial Properties", "/properties?category=industrial", Layers),
          link("Coworking Spaces", "/search?intent=commercial&propertyType=CO_WORKING", Users),
          link("Commercial Land", "/properties?category=land-plots&type=commercial-land", LandPlot),
        ],
      },
      {
        title: "Transaction intent",
        links: [
          link("Buy Commercial Property", "/properties?purpose=buy&category=commercial"),
          link("Rent Commercial Property", "/properties?purpose=rent&category=commercial"),
          link("Lease Commercial Property", "/properties?purpose=lease&category=commercial"),
          link("All Commercial Properties", "/search?intent=commercial"),
        ],
      },
      {
        title: "Major commercial hubs",
        links: [
          link("Commercial in Bengaluru", "/search?intent=commercial&city=Bengaluru", MapPin),
          link("Commercial in Mumbai", "/search?intent=commercial&city=Mumbai", MapPin),
          link("Commercial in Delhi NCR", "/search?intent=commercial&city=Delhi%20NCR", MapPin),
          link("Commercial in Pune", "/search?intent=commercial&city=Pune", MapPin),
          link("Commercial in Hyderabad", "/search?intent=commercial&city=Hyderabad", MapPin),
        ],
      },
    ],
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
          link("New Launches", "/projects?status=NEW_LAUNCH"),
          link("Under-Construction Projects", "/projects?status=UNDER_CONSTRUCTION"),
          link("Ready-to-Move Projects", "/projects?status=READY_TO_MOVE"),
          link("All Residential Projects", "/projects"),
        ],
      },
      {
        title: "Discover developments",
        links: [
          link("Developer Directory", "/developers", Building2),
          link("Residential Societies", "/societies", House),
          link("Cities & Localities", "/cities", MapPin),
        ],
      },
      {
        title: "Projects by city",
        links: [
          link("Projects in Bengaluru", "/projects?city=Bengaluru", MapPin),
          link("Projects in Mumbai", "/projects?city=Mumbai", MapPin),
          link("Projects in Delhi NCR", "/projects?city=Delhi%20NCR", MapPin),
          link("Projects in Pune", "/projects?city=Pune", MapPin),
          link("Projects in Hyderabad", "/projects?city=Hyderabad", MapPin),
        ],
      },
    ],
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
    title: "Discover locations",
    links: [
      link("Explore Cities & Localities", "/cities", MapPin),
      link("Property Categories", "/categories", Compass),
      link("Residential Societies", "/societies", House),
      link("Compare Properties", "/compare", GitCompareArrows),
      link("Compare Localities", "/localities/compare", TrendingUp),
    ],
  },
  {
    title: "Property calculators",
    links: [
      link("Property Calculators", "/resources"),
      link("Home Loan EMI & Prepayment", "/resources/emi-calculator"),
      link("Buying Cost & Stamp Duty", "/resources/buying-cost-calculator"),
      link("Stamp Duty Estimator", "/resources/stamp-duty-calculator"),
      link("Affordability Calculator", "/resources/affordability-calculator"),
      link("Land Area Converter", "/resources/area-converter"),
      link("Rental Yield Calculator", "/resources/rental-yield-calculator"),
    ],
  },
  {
    title: "Guides & support",
    links: [
      link("Real Estate Guides", "/guides"),
      link("Market Blog & Articles", "/blog"),
      link("Help Center", "/help"),
      link("Contact Us", "/contact"),
      link("Frequently Asked Questions", "/faq"),
      link("About Property25", "/about"),
    ],
  },
  {
    title: "For professionals",
    links: [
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

export function getMarketplaceNavigation(published?: readonly PublishedHeaderItem[]): MarketplaceSection[] {
  const items = published ?? DEFAULT_HEADER_ITEMS;
  // The account section is the entry for protected destinations.
  const visible = items.filter(({ enabled, href }) => enabled && !/^\/(?:admin|dashboard)(?:[/?#]|$)/.test(href));
  const publishedHrefs = new Set(visible.map(({ href }) => href));
  const disabledHrefs = new Set(items.filter(({ enabled, href }) => !enabled && !publishedHrefs.has(href)).map(({ href }) => href));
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
  const exploreGroups = EXPLORE_GROUPS.map((group) => ({
    ...group,
    links: group.links.filter(({ href }) => !knownHrefs.has(href)),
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
  if (/^\/(cities|categories|compare|localities|market-intelligence|resources|guides|blog|help|faq|contact|home-loans|pricing|tools)(?:\/|$)/.test(pathname)) return "explore";

  return sections.find((section) =>
    (section.href && isCurrentMarketplaceLink(section.href, pathname, query)) ||
    section.groups.some(({ links }) => links.some(({ href }) => isCurrentMarketplaceLink(href, pathname, query)))
  )?.id;
}
