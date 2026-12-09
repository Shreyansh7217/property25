"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  ArrowRight,
  BookOpen,
  Calculator,
  Compass,
  GitCompareArrows,
  Info,
  Menu,
  Phone,
  PlusCircle,
  Search,
  UserCheck,
} from "lucide-react";
import { BrandIdentity, BrandLogo } from "@/components/brand/brand-logo";
import { Button } from "@/components/ui/button";
import { BRAND_NAME } from "@/lib/constants/brand";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { PRIMARY_HEADER_NAVIGATION } from "@/lib/constants/navigation";
import { GlobalNotificationBell } from "@/components/notifications/global-notification-bell";
import {
  CitySelector,
  type CitySelectorOption,
} from "@/components/navigation/city-selector";
import {
  NAV_MEGA_MENUS,
  NavMegaMenuItem,
} from "@/components/navigation/mega-menu";
import { AccountMenu } from "@/components/navigation/account-menu";
import { cn } from "@/lib/utils/cn";
import type { CmsNavigationInput } from "@/validations/cms";

type HeaderNavItem = Extract<CmsNavigationInput, { placement: "HEADER" }>["items"][number];

export interface ResponsiveNavigationProps {
  defaultCity?: string;
  headerItems?: HeaderNavItem[];
  initialCities?: readonly CitySelectorOption[];
  siteName?: string;
  tagline?: string;
  logoUrl?: string | null;
  accountName?: string;
  dashboardHref?: string;
  isAuthenticated?: boolean;
  publicLaunchMode?: boolean;
  isAdmin?: boolean;
}

/**
 * ResponsiveNavigation Component (UI-01)
 * - Left: Original property25 Brand Logo + Premium CitySelector
 * - Center: Primary Navigation with polished Buy, Rent, and Explore Mega Menus
 * - Right: Contact, Admin Console (when authenticated admin), and List Your Property CTA
 * - Mobile: Compact city trigger + structured mobile navigation drawer
 */
export function ResponsiveNavigation({
  defaultCity = "ALL_INDIA",
  headerItems,
  initialCities,
  siteName = BRAND_NAME,
  tagline,
  logoUrl,
  accountName = "My account",
  dashboardHref = "/dashboard",
  isAuthenticated = false,
  publicLaunchMode = false,
  isAdmin = false,
}: ResponsiveNavigationProps) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const router = useRouter();

  const currentIntent = searchParams?.get("intent")?.toLowerCase() ?? null;
  const urlCity = searchParams?.get("city") ?? defaultCity;

  const [selectedCity, setSelectedCity] = React.useState<string>(urlCity);
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);

  const navigationItems =
    headerItems?.map((item) => ({
      ...item,
      intent: ["buy", "rent", "projects", "commercial", "pg", "plots"].includes(
        item.id
      )
        ? item.id
        : undefined,
      isImplemented: item.enabled,
      description: item.label,
    })) ?? PRIMARY_HEADER_NAVIGATION;

  React.useEffect(() => {
    if (urlCity) {
      setSelectedCity(urlCity);
    }
  }, [urlCity]);

  const handleCityChange = React.useCallback(
    (nextCity: string) => {
      setSelectedCity(nextCity);
      const params = new URLSearchParams(searchParams?.toString() ?? "");
      if (nextCity === "ALL_INDIA") {
        params.delete("city");
      } else {
        params.set("city", nextCity);
      }

      if (pathname === "/search") {
        if (!params.get("intent")) params.set("intent", "buy");
        router.push(`/search?${params.toString()}`);
      } else if (pathname === "/properties") {
        const query = params.toString();
        router.push(query ? `/properties?${query}` : "/properties");
      } else if (pathname === "/") {
        params.delete("intent");
        const query = params.toString();
        router.push(query ? `/?${query}` : "/");
      } else {
        const intent = searchParams?.get("intent") ?? "buy";
        const query = new URLSearchParams({ intent });
        if (nextCity !== "ALL_INDIA") query.set("city", nextCity);
        router.push(`/search?${query.toString()}`);
      }
      setMobileMenuOpen(false);
    },
    [pathname, router, searchParams]
  );

  const accountHref = publicLaunchMode
    ? "/admin"
    : isAuthenticated
      ? dashboardHref
      : "/login";
  const accountLabel = publicLaunchMode
    ? "Admin Console"
    : isAuthenticated
      ? "My account"
      : "Log in";
  const showAccountAction = !publicLaunchMode || isAdmin;
  const showNotificationBell = isAuthenticated && (!publicLaunchMode || isAdmin);
  const postCtaLabel = publicLaunchMode ? "List Your Property" : "Post Property";

  return (
    <div className="flex h-[68px] w-full min-w-0 items-center justify-between gap-1.5 min-[375px]:gap-2.5 sm:gap-3 2xl:gap-5">
      {/* LEFT: Original property25 Brand Logo & Premium City Selector */}
      <div className="flex min-w-0 shrink items-center gap-2 sm:shrink-0 sm:gap-2.5 2xl:gap-3.5">
        <BrandIdentity
          href="/"
          variant="header"
          siteName={siteName}
          subtitle={undefined}
          customLogoUrl={logoUrl}
          className="min-w-0 shrink"
        />
        {tagline ? <span className="sr-only">{tagline}</span> : null}

        <span
          aria-hidden="true"
          className="hidden h-5 w-px shrink-0 bg-border sm:inline-block"
        />

        {/* Desktop & Tablet City Selector */}
        <div className="hidden shrink-0 sm:block">
          <CitySelector
            selectedCity={selectedCity}
            onSelectCity={handleCityChange}
            initialCities={initialCities}
            variant="desktop"
            triggerAriaLabel="Global City Selector"
          />
        </div>
      </div>

      {/* CENTER: Primary Marketplace Navigation + Polished Mega Menus */}
      <nav
        aria-label="Primary Marketplace Navigation"
        className="hidden min-w-0 flex-1 items-center justify-center gap-0.5 xl:flex 2xl:gap-1"
      >
        {navigationItems.map((item) => {
          const isActive =
            item.intent !== undefined
              ? pathname === "/search" && currentIntent === item.intent
              : item.href !== "/" &&
                (pathname === item.href ||
                  pathname?.startsWith(`${item.href}/`));

          const resolvedHref =
            item.intent && selectedCity && selectedCity !== "ALL_INDIA"
              ? `/search?intent=${item.intent}&city=${encodeURIComponent(selectedCity)}`
              : item.href;

          if (!item.isImplemented) {
            return (
              <span
                key={item.id}
                aria-disabled="true"
                className="cursor-not-allowed rounded-lg px-2.5 py-2 text-[13px] font-medium text-muted-foreground/60"
              >
                {item.label}
              </span>
            );
          }

          const menuKey =
            item.id === "property-services" || item.href === "/#property-services"
              ? "property-services"
              : item.intent === "buy" || item.id === "buy"
                ? "buy"
                : item.intent === "rent" || item.id === "rent"
                  ? "rent"
                  : null;

          return (
            <NavMegaMenuItem
              key={item.id}
              id={item.id}
              label={item.label}
              href={resolvedHref}
              isActive={isActive}
              selectedCity={selectedCity}
              menuConfig={menuKey ? NAV_MEGA_MENUS[menuKey] : undefined}
              align={menuKey === "property-services" ? "right" : "left"}
            />
          );
        })}
      </nav>

      {/* RIGHT: Contact, Admin/Account (where applicable), and List Your Property CTA */}
      <div className="hidden shrink-0 items-center gap-1.5 xl:flex 2xl:gap-2">
        {!isAuthenticated && !publicLaunchMode && <Link href="/register" className="hidden text-sm font-semibold text-[#6B1D2F] sm:block">Register</Link>}
        {showNotificationBell ? <GlobalNotificationBell /> : null}

        <Link
          href="/contact"
          className="hidden items-center gap-1.5 rounded-lg px-2.5 py-2 text-[13px] font-medium whitespace-nowrap text-primary/80 transition-colors hover:bg-section hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring 2xl:inline-flex"
        >
          <span>Contact</span>
        </Link>

        {isAuthenticated && !publicLaunchMode ? <AccountMenu name={accountName} destination={dashboardHref}/> : showAccountAction ? (
          <Button
            asChild
            variant="ghost"
            size="sm"
            className="h-9 px-2 text-xs font-semibold whitespace-nowrap text-primary hover:bg-section 2xl:px-3 2xl:text-[13px]"
          >
            <Link href={accountHref}>
              <UserCheck
                className="h-4 w-4 shrink-0 text-muted-foreground"
                aria-hidden="true"
              />
              {publicLaunchMode ? (
                <span>
                  Admin<span className="sr-only 2xl:not-sr-only"> Console</span>
                </span>
              ) : (
                <span>{accountLabel}</span>
              )}
            </Link>
          </Button>
        ) : null}

        <Button
          asChild
          variant="accent"
          size="sm"
          className="h-9 gap-1.5 rounded-lg px-3 text-xs font-semibold whitespace-nowrap shadow-subtle 2xl:px-4"
        >
          <Link href="/post-property">
            <PlusCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{postCtaLabel}</span>
          </Link>
        </Button>
      </div>

      {/* MOBILE / TABLET CONTROLS */}
      <div className="flex shrink-0 items-center gap-1 min-[375px]:gap-1.5 sm:gap-2 xl:hidden">
        <div className="sm:hidden">
          <CitySelector
            selectedCity={selectedCity}
            onSelectCity={handleCityChange}
            initialCities={initialCities}
            variant="mobile"
            triggerAriaLabel="Mobile City Selector"
          />
        </div>

        <Button
          asChild
          variant="outline"
          size="icon"
          aria-label="Search properties"
          className="h-10 w-10 shrink-0 border-border bg-surface text-primary hover:border-accent/40 hover:text-accent"
        >
          <Link
            href={
              selectedCity && selectedCity !== "ALL_INDIA"
                ? `/search?intent=buy&city=${encodeURIComponent(selectedCity)}`
                : "/search"
            }
          >
            <Search className="h-4 w-4" aria-hidden="true" />
          </Link>
        </Button>

        {showNotificationBell ? <GlobalNotificationBell /> : null}

        <Button
          asChild
          variant="accent"
          size="sm"
          className="hidden h-10 px-3.5 text-xs font-semibold sm:inline-flex"
        >
          <Link href="/post-property">
            <PlusCircle className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{postCtaLabel}</span>
          </Link>
        </Button>

        <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
          <SheetTrigger asChild>
            <Button
              type="button"
              variant="outline"
              size="icon"
              aria-label="Open main navigation menu"
              className="h-10 w-10 shrink-0 border-border bg-surface text-primary"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </Button>
          </SheetTrigger>

          <SheetContent
            side="right"
            className="overscroll-contain-safe flex h-[100dvh] w-full max-w-xs flex-col justify-between overflow-y-auto bg-surface pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:max-w-sm"
          >
            <div className="space-y-5">
              <SheetHeader className="border-b border-border pb-4">
                <SheetTitle className="flex items-center gap-2 text-left">
                  <BrandLogo
                    variant="mobile-header"
                    siteName={siteName}
                    customLogoUrl={logoUrl}
                  />
                </SheetTitle>
                <SheetDescription className="text-left text-xs">
                  Discover residential, commercial, plots, and project listings across India.
                </SheetDescription>
              </SheetHeader>

              {/* Mobile Navigation Links */}
              <nav
                aria-label="Mobile Marketplace Navigation"
                className="flex flex-col space-y-1"
              >
                <p className="px-3 pb-1 text-[11px] font-bold uppercase tracking-[0.14em] text-muted-foreground">
                  Explore Properties
                </p>
                {navigationItems.map((item) => {
                  const isActive =
                    item.intent !== undefined
                      ? pathname === "/search" && currentIntent === item.intent
                      : item.href !== "/" &&
                        (pathname === item.href ||
                          pathname?.startsWith(`${item.href}/`));
                  const resolvedHref =
                    item.intent &&
                    selectedCity &&
                    selectedCity !== "ALL_INDIA"
                      ? `/search?intent=${item.intent}&city=${encodeURIComponent(selectedCity)}`
                      : item.href;

                  return item.isImplemented ? (
                    <Link
                      key={item.id}
                      href={resolvedHref}
                      aria-current={isActive ? "page" : undefined}
                      onClick={() => setMobileMenuOpen(false)}
                      className={cn(
                        "flex items-center justify-between rounded-lg px-3 py-2.5 transition-colors hover:bg-section",
                        isActive && "bg-accent-subtle text-accent"
                      )}
                    >
                      <span
                        className={cn(
                          "text-sm font-semibold text-primary",
                          isActive && "text-accent"
                        )}
                      >
                        {item.label}
                      </span>
                      <ArrowRight
                        className="h-3.5 w-3.5 text-muted-foreground"
                        aria-hidden="true"
                      />
                    </Link>
                  ) : null;
                })}
              </nav>

              {/* Mobile Quick Resources */}
              <div className="space-y-1 border-t border-border pt-4">
                <p className="px-3 pb-1 text-[11px] font-bold uppercase tracking-[0.14em] text-muted-foreground">
                  Discovery, Tools &amp; Support
                </p>
                <Link
                  href="/cities"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex min-h-[44px] items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-primary hover:bg-section"
                >
                  <Compass className="h-4 w-4 text-accent" aria-hidden="true" />
                  <span>Explore Cities &amp; Localities</span>
                </Link>
                <Link
                  href="/compare"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex min-h-[44px] items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-primary hover:bg-section"
                >
                  <GitCompareArrows className="h-4 w-4 text-accent" aria-hidden="true" />
                  <span>Compare Properties</span>
                </Link>
                <Link
                  href="/resources"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex min-h-[44px] items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-primary hover:bg-section"
                >
                  <Calculator className="h-4 w-4 text-accent" aria-hidden="true" />
                  <span>Property Calculators</span>
                </Link>
                <Link
                  href="/guides"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex min-h-[44px] items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-primary hover:bg-section"
                >
                  <BookOpen className="h-4 w-4 text-accent" aria-hidden="true" />
                  <span>Guides &amp; Market Blog</span>
                </Link>
                <Link
                  href="/about"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex min-h-[44px] items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-primary hover:bg-section"
                >
                  <Info className="h-4 w-4 text-accent" aria-hidden="true" />
                  <span>About property25</span>
                </Link>
                <Link
                  href="/contact"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex min-h-[44px] items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-primary hover:bg-section"
                >
                  <Phone className="h-4 w-4 text-accent" aria-hidden="true" />
                  <span>Contact Us</span>
                </Link>
              </div>
            </div>

            <div className="mt-6 space-y-2.5 border-t border-border pt-4">
              {isAuthenticated && !publicLaunchMode ? <AccountMenu name={accountName} destination={dashboardHref}/> : showAccountAction ? (
                <Button
                  asChild
                  variant="outline"
                  className="w-full justify-center"
                >
                  <Link
                    href={accountHref}
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    <UserCheck className="h-4 w-4" aria-hidden="true" />
                    <span>{accountLabel}</span>
                  </Link>
                </Button>
              ) : null}

              {!isAuthenticated && !publicLaunchMode && <Button asChild variant="outline" className="w-full"><Link href="/register" onClick={()=>setMobileMenuOpen(false)}>Register</Link></Button>}

              <Button
                asChild
                variant="accent"
                className="w-full justify-center font-semibold"
              >
                <Link
                  href="/post-property"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  <PlusCircle className="h-4 w-4" aria-hidden="true" />
                  <span>{postCtaLabel}</span>
                </Link>
              </Button>
            </div>
          </SheetContent>
        </Sheet>
      </div>
    </div>
  );
}
