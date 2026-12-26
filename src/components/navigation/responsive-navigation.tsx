"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Heart, LockKeyhole, Plus, Search } from "lucide-react";
import { BrandIdentity } from "@/components/brand/brand-logo";
import { GlobalNotificationBell } from "@/components/notifications/global-notification-bell";
import { CitySelector, type CitySelectorOption } from "@/components/navigation/city-selector";
import { DesktopNavigation } from "@/components/navigation/mega-menu";
import { MobileNavigationDrawer } from "@/components/navigation/mobile-navigation-drawer";
import { hasPublicDashboardLinks, HeaderAccountMenu } from "@/components/navigation/public-account-navigation";
import { SavedPropertiesControl } from "@/components/navigation/saved-properties-control";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { startNavigationProgress } from "@/components/loading/navigation-progress";
import { BRAND_NAME } from "@/lib/constants/brand";
import { LAUNCH_WAITLIST_OPEN_EVENT } from "@/lib/constants/launch-waitlist";
import {
  activeMarketplaceSection,
  cityChangeHref,
  getMarketplaceNavigation,
  hrefForCity,
  type PublishedHeaderItem,
} from "@/lib/constants/public-navigation";
import {
  canonicalCityName,
  findCity,
  readSelectedCity,
  storeSelectedCity,
} from "@/lib/navigation/selected-city";

export interface ResponsiveNavigationProps {
  defaultCity?: string;
  headerItems?: readonly PublishedHeaderItem[];
  initialCities?: readonly CitySelectorOption[];
  siteName?: string;
  tagline?: string;
  logoUrl?: string | null;
  accountName?: string;
  dashboardHref?: string;
  isAuthenticated?: boolean;
  publicLaunchMode?: boolean;
  publicWaitlistMode?: boolean;
  isAdmin?: boolean;
  showSavedProperties?: boolean;
  /** Guests get a saved-properties entry that signs them in first. */
  showSavedSignIn?: boolean;
  /** Menu destinations whose module is switched off on this deployment. */
  unavailableHrefs?: readonly string[];
}

function PublicNotificationBell({ showDashboardLinks }: { showDashboardLinks: boolean }) {
  return (
    <GlobalNotificationBell
      showDashboardLinks={showDashboardLinks}
      renderPopover={({ trigger, panel, open, onOpenChange }) => (
        <Popover open={open} onOpenChange={onOpenChange}>
          <PopoverTrigger asChild>{trigger}</PopoverTrigger>
          <PopoverContent
            align="end"
            aria-label="Recent notifications"
            className="w-[min(22rem,calc(100vw-2rem))] rounded-xl border-border p-0 shadow-floating [&_svg]:text-slate-blue-700"
          >
            {panel}
          </PopoverContent>
        </Popover>
      )}
    />
  );
}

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
  publicWaitlistMode = false,
  isAdmin = false,
  showSavedProperties = false,
  showSavedSignIn = false,
  unavailableHrefs,
}: ResponsiveNavigationProps) {
  const pathname = usePathname() ?? "/";
  const searchParams = useSearchParams();
  const router = useRouter();
  const query = searchParams?.toString() ?? "";
  const navigationKey = `${pathname}?${query}`;
  const routeCity = React.useMemo(() => {
    const slug = pathname.match(/^\/cities\/([^/?#]+)/i)?.[1];
    return slug ? decodeURIComponent(slug).toLowerCase() : null;
  }, [pathname]);
  const rawUrlCity = searchParams?.get("city") || routeCity;
  const urlCity = rawUrlCity ? canonicalCityName(rawUrlCity, initialCities) : null;
  // A results page without `city` really is All India, so memory must not override it.
  const isResultsPage = ["/search", "/properties", "/projects"].includes(pathname);
  const [remembered, setRemembered] = React.useState<string | null>(null);
  const [pending, setPending] = React.useState<string | null>(null);
  const previous = React.useRef<{ results: boolean; city: string | null } | null>(null);

  React.useEffect(() => {
    if (urlCity) storeSelectedCity(urlCity);
    // Removing the city filter on a results page is a choice too.
    else if (isResultsPage && previous.current?.results && previous.current.city) storeSelectedCity(null);
    previous.current = { results: isResultsPage, city: urlCity };
    setRemembered(readSelectedCity());
  }, [urlCity, isResultsPage, navigationKey]);
  React.useEffect(() => setPending(null), [navigationKey]);

  const selectedCity =
    pending ?? urlCity ?? (isResultsPage ? defaultCity : remembered ?? defaultCity);
  const cityEntry = selectedCity === "ALL_INDIA" ? undefined : findCity(selectedCity, initialCities);
  const cityPage =
    cityEntry && cityEntry.kind === "CITY" ? { name: cityEntry.name, slug: cityEntry.slug } : undefined;
  const selectCity = (city: string) => {
    storeSelectedCity(city);
    setPending(city);
    const nextHref = cityChangeHref(pathname, query, city);
    startNavigationProgress(nextHref);
    router.push(nextHref);
  };
  const visibleHeaderItems = React.useMemo(
    () =>
      publicWaitlistMode
        ? headerItems?.filter(
            ({ href }) =>
              !/^\/(?:login|register|broker\/login|broker\/onboarding)(?:[/?#]|$)/i.test(href),
          )
        : headerItems,
    [headerItems, publicWaitlistMode],
  );
  const sections = React.useMemo(
    () =>
      getMarketplaceNavigation(visibleHeaderItems, {
        unavailable: unavailableHrefs,
        cityPage: cityPage && { name: cityPage.name, slug: cityPage.slug },
      }),
    // The city page is rebuilt each render; its two fields are what matter.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [visibleHeaderItems, unavailableHrefs, cityPage?.name, cityPage?.slug],
  );
  const activeId = activeMarketplaceSection(
    sections,
    pathname,
    new URLSearchParams(query),
  );
  // Login only returns people to property and result pages (see resolveAccountDestination),
  // so go back to this one, where the header heart then opens the saved list.
  const savedSignInHref = `/login?redirectTo=${encodeURIComponent(
    /^\/(property\/|properties$|search$)/.test(pathname) ? `${pathname}${query ? `?${query}` : ""}` : "/properties",
  )}`;
  const searchHref =
    selectedCity === "ALL_INDIA"
      ? "/search"
      : hrefForCity("/search?intent=buy", selectedCity);
  const postLabel = publicWaitlistMode
    ? "Register Now"
    : publicLaunchMode
      ? "List Your Property"
      : "Post Property";
  const postHref = publicWaitlistMode ? "/register" : "/post-property";
  const openWaitlist = React.useCallback(() => {
    window.dispatchEvent(new Event(LAUNCH_WAITLIST_OPEN_EVENT));
  }, []);
  const account = {
    name: accountName,
    destination: dashboardHref,
    isAuthenticated,
    publicLaunchMode: publicLaunchMode || publicWaitlistMode,
    isAdmin,
    savedEnabled: showSavedProperties,
  };
  const showNotificationBell = isAuthenticated && (!publicLaunchMode || isAdmin);
  const showDashboardLinks = hasPublicDashboardLinks(account);

  return (
    <div className="flex h-[var(--public-header-height,64px)] w-full min-w-0 items-center gap-1.5 sm:gap-3 xl:gap-4">
      <MobileNavigationDrawer
        city={selectedCity}
        sections={sections}
        activeId={activeId}
        navigationKey={navigationKey}
        account={account}
        showSavedProperties={showSavedProperties}
        postLabel={postLabel}
        postHref={postHref}
        postLocked={publicWaitlistMode}
        onRegisterClick={openWaitlist}
        searchHref={searchHref}
        siteName={siteName}
        logoUrl={logoUrl}
        cities={initialCities}
        onSelectCity={selectCity}
        savedSignInHref={showSavedSignIn ? savedSignInHref : undefined}
        notifications={
          showNotificationBell ? (
            <PublicNotificationBell showDashboardLinks={showDashboardLinks} />
          ) : undefined
        }
      />

      <BrandIdentity
        href="/"
        variant="header"
        siteName={siteName}
        customLogoUrl={logoUrl}
        className="min-h-11 shrink-0 max-[339px]:[&>span>span:last-child]:hidden"
      />
      {tagline ? <span className="sr-only">{tagline}</span> : null}

      <span
        aria-hidden="true"
        className="hidden h-6 w-px shrink-0 bg-border sm:block"
      />

      <CitySelector
        selectedCity={selectedCity}
        onSelectCity={selectCity}
        initialCities={initialCities}
      />

      <DesktopNavigation
        city={selectedCity}
        sections={sections}
        activeId={activeId}
        navigationKey={navigationKey}
      />

      <div className="ml-auto flex shrink-0 items-center gap-1.5 sm:gap-2">
        <Button
          asChild
          variant="icon"
          aria-label="Search properties"
          className="hidden h-10 min-h-0 w-10 rounded-[10px] hover:bg-warm sm:inline-flex xl:hidden"
        >
          <Link href={searchHref} prefetch={false}>
            <Search size={18} className="text-slate-blue-700" aria-hidden="true" />
          </Link>
        </Button>

        {showSavedProperties ? (
          <SavedPropertiesControl showCount className="hidden lg:inline-flex" />
        ) : showSavedSignIn ? (
          <Button
            asChild
            variant="icon"
            className="hidden h-10 min-h-0 w-10 rounded-[10px] hover:bg-warm lg:inline-flex"
          >
            <Link
              href={savedSignInHref}
              prefetch={false}
              aria-label="Saved properties — log in to view"
              title="Saved properties"
            >
              <Heart size={17} className="text-slate-blue-700" aria-hidden="true" />
            </Link>
          </Button>
        ) : null}

        {showNotificationBell ? (
          <div className="hidden md:block">
            <PublicNotificationBell
              key={navigationKey}
              showDashboardLinks={showDashboardLinks}
            />
          </div>
        ) : null}

        <HeaderAccountMenu account={account} navigationKey={navigationKey} />

        {publicWaitlistMode ? (
          <Button
            type="button"
            variant="primary"
            aria-label={postLabel}
            className="h-10 min-h-0 shrink-0 gap-1.5 rounded-[10px] px-3 text-[13.5px] font-semibold shadow-subtle sm:px-4"
            onClick={openWaitlist}
          >
            <LockKeyhole size={15} aria-hidden="true" />
            <span className="sm:hidden">Register</span>
            <span className="hidden sm:inline">Register Now</span>
          </Button>
        ) : (
          <Button
            asChild
            variant="primary"
            aria-label={postLabel}
            className="h-10 min-h-0 shrink-0 gap-1.5 rounded-[10px] px-3 text-[13.5px] font-semibold shadow-subtle sm:px-4"
          >
            <Link href={postHref} prefetch={false}>
              <Plus size={16} aria-hidden="true" className="hidden min-[375px]:block" />
              <span className="sm:hidden">Post</span>
              <span className="hidden sm:inline">{postLabel}</span>
            </Link>
          </Button>
        )}
      </div>
    </div>
  );
}
