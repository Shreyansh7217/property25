"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Building,
  Building2,
  Calculator,
  Castle,
  ChevronDown,
  Compass,
  HelpCircle,
  Home,
  LandPlot,
  MapPin,
  Store,
  Users,
} from "lucide-react";
import { cn } from "@/lib/utils/cn";

export interface MegaMenuLinkItem {
  label: string;
  description: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  preserveCity?: boolean;
}

export interface MegaMenuGroup {
  title: string;
  items: readonly MegaMenuLinkItem[];
}

export interface MegaMenuConfig {
  groups: readonly MegaMenuGroup[];
  callout?: {
    eyebrow: string;
    title: string;
    description: string;
    ctaLabel: string;
    href: string;
  };
}

export const NAV_MEGA_MENUS: Record<string, MegaMenuConfig> = {
  buy: {
    groups: [
      {
        title: "Residential Property Types",
        items: [
          {
            label: "Apartments & Flats",
            description: "High-rise & gated community residences",
            href: "/search?intent=buy&propertyType=APARTMENT",
            icon: Building2,
            preserveCity: true,
          },
          {
            label: "Independent Villas",
            description: "Private row villas & estate residences",
            href: "/search?intent=buy&propertyType=VILLA",
            icon: Castle,
            preserveCity: true,
          },
          {
            label: "Independent Houses",
            description: "Standalone homes & builder floors",
            href: "/search?intent=buy&propertyType=INDEPENDENT_HOUSE,BUILDER_FLOOR",
            icon: Home,
            preserveCity: true,
          },
          {
            label: "Residential Plots",
            description: "Freehold plots & plotted layouts",
            href: "/search?intent=plots&propertyType=RESIDENTIAL_PLOT",
            icon: LandPlot,
            preserveCity: true,
          },
        ],
      },
      {
        title: "Popular Discovery Filters",
        items: [
          {
            label: "Ready to Move Homes",
            description: "Immediate possession residences",
            href: "/search?intent=buy&status=READY_TO_MOVE",
            icon: Building,
            preserveCity: true,
          },
          {
            label: "New Residential Projects",
            description: "Upcoming towers & township launches",
            href: "/projects",
            icon: Compass,
            preserveCity: true,
          },
          {
            label: "All Properties for Sale",
            description: "Explore full verified residential feed",
            href: "/search?intent=buy",
            icon: MapPin,
            preserveCity: true,
          },
        ],
      },
    ],
    callout: {
      eyebrow: "Planning Tool",
      title: "Estimate Monthly EMI",
      description:
        "Calculate your home loan EMI, interest outgo, and budget before shortlisting.",
      ctaLabel: "Open EMI Calculator",
      href: "/resources/emi-calculator",
    },
  },
  rent: {
    groups: [
      {
        title: "Homes & Workspaces for Rent",
        items: [
          {
            label: "Apartments for Rent",
            description: "1, 2, 3 & 4 BHK flats in connected corridors",
            href: "/search?intent=rent&propertyType=APARTMENT",
            icon: Building2,
            preserveCity: true,
          },
          {
            label: "Independent Houses",
            description: "Standalone houses & builder floors",
            href: "/search?intent=rent&propertyType=INDEPENDENT_HOUSE,BUILDER_FLOOR",
            icon: Home,
            preserveCity: true,
          },
          {
            label: "Commercial Rentals",
            description: "Office suites, retail shops & workspaces",
            href: "/search?intent=commercial",
            icon: Store,
            preserveCity: true,
          },
          {
            label: "PG & Co-living",
            description: "Managed shared & studio accommodations",
            href: "/search?intent=pg",
            icon: Users,
            preserveCity: true,
          },
        ],
      },
    ],
    callout: {
      eyebrow: "Rental Analysis",
      title: "Rental Yield Calculator",
      description:
        "Evaluate gross and net rental returns across residential and commercial properties.",
      ctaLabel: "Calculate Yield",
      href: "/resources/rental-yield-calculator",
    },
  },
  "property-services": {
    groups: [
      {
        title: "Property Calculators & Tools",
        items: [
          {
            label: "Home Loan EMI & Prepayment",
            description: "EMI, amortization & prepayment savings",
            href: "/resources/emi-calculator",
            icon: Calculator,
          },
          {
            label: "Buying Cost & Stamp Duty",
            description: "Total purchase cost & verified state rules",
            href: "/resources/buying-cost-calculator",
            icon: Building,
          },
          {
            label: "Stamp Duty Estimator",
            description: "Verified Maharashtra, Karnataka & Delhi rules",
            href: "/resources/stamp-duty-calculator",
            icon: Calculator,
          },
          {
            label: "Affordability & Down Payment",
            description: "Indicative budget & upfront equity planning",
            href: "/resources/affordability-calculator",
            icon: Calculator,
          },
          {
            label: "Area Converter & Price/Sq.Ft.",
            description: "Exact units, regional Bigha/Gaj & rates",
            href: "/resources/area-converter",
            icon: LandPlot,
          },
          {
            label: "Rental Yield & Loan Compare",
            description: "Gross/net yield & manual loan comparison",
            href: "/resources/rental-yield-calculator",
            icon: Building,
          },
        ],
      },
      {
        title: "Guides, Insights & Support",
        items: [
          {
            label: "Popular Cities Directory",
            description: "Explore major Indian urban markets",
            href: "/cities",
            icon: MapPin,
          },
          {
            label: "Real Estate Guides",
            description: "Buyer checklists & inspection workflows",
            href: "/guides",
            icon: BookOpen,
          },
          {
            label: "Market Blog & Articles",
            description: "Research, RERA & rental insights",
            href: "/blog",
            icon: Compass,
          },
          {
            label: "Help Center & FAQs",
            description: "Answers on searching & listing requests",
            href: "/help",
            icon: HelpCircle,
          },
        ],
      },
    ],
  },
};

export interface NavMegaMenuItemProps {
  id: string;
  label: string;
  href: string;
  isActive: boolean;
  selectedCity: string;
  menuConfig?: MegaMenuConfig;
  align?: "left" | "right";
}

function appendCityParam(href: string, selectedCity: string, preserveCity?: boolean): string {
  if (!preserveCity || !selectedCity || selectedCity === "ALL_INDIA") {
    return href;
  }
  if (!href.startsWith("/search") && !href.startsWith("/properties")) {
    return href;
  }
  const separator = href.includes("?") ? "&" : "?";
  return `${href}${separator}city=${encodeURIComponent(selectedCity)}`;
}

/**
 * Accessible desktop navigation item with optional hover/keyboard MegaMenu panel.
 * Clicking the primary link navigates directly; hovering or toggling the chevron opens the menu.
 */
export function NavMegaMenuItem({
  id,
  label,
  href,
  isActive,
  selectedCity,
  menuConfig,
  align = "left",
}: NavMegaMenuItemProps) {
  const [open, setOpen] = React.useState(false);
  const closeTimeoutRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const wrapperRef = React.useRef<HTMLDivElement>(null);

  const clearTimer = () => {
    if (closeTimeoutRef.current) {
      clearTimeout(closeTimeoutRef.current);
      closeTimeoutRef.current = null;
    }
  };

  const handleOpen = () => {
    clearTimer();
    setOpen(true);
  };

  const handleDelayedClose = () => {
    clearTimer();
    closeTimeoutRef.current = setTimeout(() => {
      setOpen(false);
    }, 140);
  };

  React.useEffect(() => {
    if (!open) return;
    const handleOutside = (event: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [open]);

  React.useEffect(() => () => clearTimer(), []);

  if (!menuConfig) {
    return (
      <Link
        href={href}
        aria-current={isActive ? "page" : undefined}
        className={cn(
          "relative shrink-0 rounded-lg px-2 py-1.5 text-[12px] font-medium whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring 2xl:px-3 2xl:py-2 2xl:text-[13.5px]",
          isActive
            ? "bg-accent-subtle text-accent font-semibold"
            : "text-primary/85 hover:bg-section hover:text-primary"
        )}
      >
        {label}
      </Link>
    );
  }

  const hasTwoColumns = menuConfig.groups.length > 1 || Boolean(menuConfig.callout);

  return (
    <div
      ref={wrapperRef}
      className="relative"
      onMouseEnter={handleOpen}
      onMouseLeave={handleDelayedClose}
    >
      <div className="flex shrink-0 items-center">
        <Link
          href={href}
          aria-current={isActive ? "page" : undefined}
          onClick={() => setOpen(false)}
          className={cn(
            "inline-flex shrink-0 items-center gap-0.5 rounded-lg px-2 py-1.5 text-[12px] font-medium whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring 2xl:gap-1 2xl:px-3 2xl:py-2 2xl:text-[13.5px]",
            isActive || open
              ? "bg-accent-subtle text-accent font-semibold"
              : "text-primary/85 hover:bg-section hover:text-primary"
          )}
        >
          <span>{label}</span>
          <ChevronDown
            className={cn(
              "h-3 w-3 shrink-0 opacity-70 transition-transform duration-150 2xl:h-3.5 2xl:w-3.5",
              open && "rotate-180 opacity-100"
            )}
            aria-hidden="true"
          />
        </Link>
      </div>

      {open ? (
        <div
          id={`mega-menu-${id}`}
          role="region"
          aria-label={`${label} options`}
          className={cn(
            "lsf-dropdown-panel absolute top-[calc(100%+8px)] z-50 overflow-hidden p-4",
            hasTwoColumns ? "w-[620px] max-w-[calc(100vw-3rem)]" : "w-[360px] max-w-[calc(100vw-3rem)]",
            align === "right" ? "right-0" : "left-0"
          )}
        >
          <div
            className={cn(
              "grid gap-5",
              menuConfig.callout
                ? menuConfig.groups.length > 1
                  ? "grid-cols-12"
                  : "grid-cols-12"
                : menuConfig.groups.length > 1
                  ? "grid-cols-2"
                  : "grid-cols-1"
            )}
          >
            {menuConfig.groups.map((group) => (
              <div
                key={group.title}
                className={cn(
                  "space-y-2.5",
                  menuConfig.callout
                    ? menuConfig.groups.length > 1
                      ? "col-span-4"
                      : "col-span-7"
                    : ""
                )}
              >
                <p className="px-2 text-[11px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
                  {group.title}
                </p>
                <ul className="space-y-1">
                  {group.items.map((entry) => {
                    const Icon = entry.icon;
                    return (
                      <li key={entry.label}>
                        <Link
                          href={appendCityParam(entry.href, selectedCity, entry.preserveCity)}
                          onClick={() => setOpen(false)}
                          className="group flex items-start gap-2.5 rounded-lg p-2 transition-colors hover:bg-section focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-border bg-surface text-accent shadow-subtle transition-colors group-hover:border-accent/30 group-hover:bg-accent-subtle">
                            <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                          </span>
                          <span className="min-w-0">
                            <span className="block text-xs font-semibold text-primary group-hover:text-accent">
                              {entry.label}
                            </span>
                            <span className="block text-[11px] leading-snug text-muted-foreground">
                              {entry.description}
                            </span>
                          </span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}

            {menuConfig.callout ? (
              <div
                className={cn(
                  "flex flex-col justify-between rounded-xl border border-border bg-section p-4",
                  menuConfig.groups.length > 1 ? "col-span-4" : "col-span-5"
                )}
              >
                <div className="space-y-1.5">
                  <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-accent">
                    {menuConfig.callout.eyebrow}
                  </p>
                  <p className="font-display text-sm font-bold text-primary">
                    {menuConfig.callout.title}
                  </p>
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    {menuConfig.callout.description}
                  </p>
                </div>
                <Link
                  href={menuConfig.callout.href}
                  onClick={() => setOpen(false)}
                  className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-accent hover:text-accent-hover"
                >
                  <span>{menuConfig.callout.ctaLabel}</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}
