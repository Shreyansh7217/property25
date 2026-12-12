"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { LockKeyhole, Plus, Search } from "lucide-react";
import { BrandIdentity } from "@/components/brand/brand-logo";
import { GlobalNotificationBell } from "@/components/notifications/global-notification-bell";
import { CitySelector, type CitySelectorOption } from "@/components/navigation/city-selector";
import { DesktopNavigation } from "@/components/navigation/mega-menu";
import { MobileNavigationDrawer } from "@/components/navigation/mobile-navigation-drawer";
import { hasPublicDashboardLinks, HeaderAccountMenu } from "@/components/navigation/public-account-navigation";
import { SavedPropertiesControl } from "@/components/navigation/saved-properties-control";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { BRAND_NAME } from "@/lib/constants/brand";
import { LAUNCH_WAITLIST_OPEN_EVENT } from "@/lib/constants/launch-waitlist";
import {
  activeMarketplaceSection, cityChangeHref, getMarketplaceNavigation, hrefForCity, type PublishedHeaderItem,
} from "@/lib/constants/public-navigation";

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
}

function PublicNotificationBell({ showDashboardLinks }: { showDashboardLinks: boolean }) {
  return (
    <GlobalNotificationBell
      showDashboardLinks={showDashboardLinks}
      renderPopover={({ trigger, panel, open, onOpenChange }) => (
        <Popover open={open} onOpenChange={onOpenChange}>
          <PopoverTrigger asChild>{trigger}</PopoverTrigger>
          <PopoverContent align="end" aria-label="Recent notifications" className="w-[min(22rem,calc(100vw-2rem))] p-0 [&_svg]:text-supporting">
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
}: ResponsiveNavigationProps) {
  const pathname = usePathname() ?? "/";
  const searchParams = useSearchParams();
  const router = useRouter();
  const query = searchParams?.toString() ?? "";
  const navigationKey = `${pathname}?${query}`;
  const urlCity = searchParams?.get("city") || defaultCity;
  const [selectedCity, setSelectedCity] = React.useState(urlCity);
  React.useEffect(() => setSelectedCity(urlCity), [urlCity]);
  const visibleHeaderItems = React.useMemo(
    () => publicWaitlistMode
      ? headerItems?.filter(({ href }) => !/^\/(?:login|register|broker\/login|broker\/onboarding)(?:[/?#]|$)/i.test(href))
      : headerItems,
    [headerItems, publicWaitlistMode]
  );
  const sections = React.useMemo(() => getMarketplaceNavigation(visibleHeaderItems), [visibleHeaderItems]);
  const activeId = activeMarketplaceSection(sections, pathname, new URLSearchParams(query));
  const searchHref = selectedCity === "ALL_INDIA" ? "/search" : hrefForCity("/search?intent=buy", selectedCity);
  const postLabel = publicWaitlistMode
    ? "Register Now"
    : publicLaunchMode
      ? "List Your Property"
      : "Post Property";
  const postHref = publicWaitlistMode ? "/register" : "/post-property";
  const openWaitlist = React.useCallback(() => {
    window.dispatchEvent(new Event(LAUNCH_WAITLIST_OPEN_EVENT));
  }, []);
  const account = { name: accountName, destination: dashboardHref, isAuthenticated, publicLaunchMode: publicLaunchMode || publicWaitlistMode, isAdmin };
  const showNotificationBell = isAuthenticated && (!publicLaunchMode || isAdmin);
  const showDashboardLinks = hasPublicDashboardLinks(account);

  return (
    <div className="flex h-[var(--public-header-height,64px)] w-full min-w-0 items-center gap-1 sm:gap-3 xl:gap-4">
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
        notifications={showNotificationBell ? <PublicNotificationBell showDashboardLinks={showDashboardLinks} /> : undefined}
      />
      <BrandIdentity
        href="/"
        variant="header"
        siteName={siteName}
        customLogoUrl={logoUrl}
        className="min-h-11 shrink overflow-hidden max-[359px]:[&>span>span:last-child]:hidden sm:max-w-48"
      />
      {tagline && <span className="sr-only">{tagline}</span>}
      <CitySelector
        selectedCity={selectedCity}
        onSelectCity={(city) => {
          setSelectedCity(city);
          router.push(cityChangeHref(pathname, query, city));
        }}
        initialCities={initialCities}
      />
      <DesktopNavigation city={selectedCity} sections={sections} activeId={activeId} navigationKey={navigationKey} />
      <div className="ml-auto flex shrink-0 items-center gap-1 sm:gap-1.5 xl:gap-2">
        <Button asChild variant="icon" aria-label="Search properties" className="xl:hidden">
          <Link href={searchHref} prefetch={false}>
            <Search size={20} className="text-supporting" aria-hidden="true" />
          </Link>
        </Button>
        {showSavedProperties && <SavedPropertiesControl className="hidden lg:inline-flex" />}
        {showNotificationBell && (
          <div className="hidden md:block">
            <PublicNotificationBell key={navigationKey} showDashboardLinks={showDashboardLinks} />
          </div>
        )}
        <HeaderAccountMenu account={account} navigationKey={navigationKey} />
        {publicWaitlistMode ? (
          <Button type="button" variant="primary" aria-label={postLabel} className="shrink-0 gap-1.5 px-2.5 sm:px-3.5" onClick={openWaitlist}>
            <LockKeyhole size={16} aria-hidden="true" />
            <span className="sm:hidden">Register</span>
            <span className="hidden sm:inline">Register Now</span>
          </Button>
        ) : (
          <Button asChild variant="primary" aria-label={postLabel} className="shrink-0 gap-1.5 px-2.5 sm:px-3.5">
            <Link href={postHref} prefetch={false}>
              <Plus size={17} aria-hidden="true" className="hidden min-[375px]:block" />
              <span className="sm:hidden">Post</span>
              <span className="hidden sm:inline">{postLabel}</span>
            </Link>
          </Button>
        )}
      </div>
    </div>
  );
}
