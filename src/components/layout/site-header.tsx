"use client";

import * as React from "react";
import { BrandLogo } from "@/components/brand/brand-logo";
import { ResponsiveNavigation } from "@/components/navigation/responsive-navigation";
import type { CitySelectorOption } from "@/components/navigation/city-selector";
import { BRAND_NAME } from "@/lib/constants/brand";
import { cn } from "@/lib/utils/cn";
import type { CmsNavigationInput } from "@/validations/cms";

/**
 * Sticky public marketplace header (MainHeader / SiteHeader)
 * - Clean pure white surface with subtle bottom border and elevation on scroll.
 * - Wraps ResponsiveNavigation in a Suspense boundary to safely support useSearchParams().
 */
type HeaderNavItem = Extract<CmsNavigationInput, { placement: "HEADER" }>["items"][number];

export function SiteHeader({
  headerItems,
  initialCities,
  siteName,
  tagline,
  logoUrl,
  accountName,
  dashboardHref,
  isAuthenticated,
  publicLaunchMode = false,
  isAdmin = false,
}: {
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
}) {
  const [isScrolled, setIsScrolled] = React.useState(false);

  React.useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 8);
    };
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <header
      className={cn(
        "sticky top-0 z-40 w-full border-b bg-surface/95 backdrop-blur-md transition-[box-shadow,border-color] duration-base ease-architectural supports-[backdrop-filter]:bg-surface/95",
        isScrolled
          ? "border-border shadow-architectural"
          : "border-border/80 shadow-none"
      )}
    >
      <div className="mx-auto w-full max-w-[1440px] px-3 min-[375px]:px-4 sm:px-5 2xl:px-8">
        <React.Suspense
          fallback={
            <div className="flex h-[68px] items-center justify-between">
              <BrandLogo
                variant="header"
                siteName={siteName ?? BRAND_NAME}
                customLogoUrl={logoUrl}
              />
            </div>
          }
        >
          <ResponsiveNavigation
            headerItems={headerItems}
            initialCities={initialCities}
            siteName={siteName}
            tagline={tagline}
            logoUrl={logoUrl}
            accountName={accountName}
            dashboardHref={dashboardHref}
            isAuthenticated={isAuthenticated}
            publicLaunchMode={publicLaunchMode}
            isAdmin={isAdmin}
          />
        </React.Suspense>
      </div>
    </header>
  );
}
