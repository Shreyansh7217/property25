import { AccountInterestTracker } from "@/components/monitoring/account-interest-tracker";
import {capturePotentialLead} from "@/modules/accounts/leads";
import { prisma } from "@/lib/db/client";
import { getAccountDestination } from "@/modules/auth/destination";
import * as React from "react";
import type { Metadata, Viewport } from "next";
import { after } from "next/server";
import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { EarlyAccessPrompt } from "@/components/auth/early-access-prompt";
import { PublicReadOnlyProvider } from "@/components/shared/public-read-only-context";
import { PropertyMediaAccessProvider } from "@/components/property/property-media-access";
import { canReadRestrictedProperty } from "@/modules/accounts/phone";
import { SavedPropertiesProvider, type SaveMode } from "@/components/property/saved-properties-context";
import { LazyToaster } from "@/components/ui/lazy-toaster";
import { getCachedSavedPropertyIds } from "@/modules/properties/saved-property-service";
import { BrowserHistoryGuard } from "@/components/buyer/browser-history-guard";
import { browserHistoryKey } from "@/lib/account/browser-history-key";
import { CompareProvider } from "@/components/compare/compare-context";
import { FloatingCompareTray } from "@/components/compare/floating-compare-tray";
import { WebVitalsReporter } from "@/components/monitoring/web-vitals-reporter";
import { getCachedCurrentActor } from "@/lib/auth/session";
import type { PropertyMediaAccess } from "@/lib/property/listing-media";
import { isAdminActor, isPublicLaunchMode, isPublicWaitlistMode } from "@/lib/config/launch-mode";
import { getEarlyAccessCampaignConfig } from "@/lib/config/early-access";
import { BRAND_ASSETS, resolveShareImage, BRAND_NAME } from "@/lib/constants/brand";
import { BRAND_PALETTE } from "@/lib/constants/design-tokens";
import {
  getCachedPublishedNavigation,
  getCachedPublishedSiteSettings,
} from "@/modules/cms/service";
import { getCachedPublishedBrandingConfiguration } from "@/modules/media/service";
import { isFeatureEnabledServer } from "@/modules/features/service";
import { isHomeLoansModuleEnabled } from "@/modules/home-loans/rollout-gate";
import { isMarketIntelligenceModuleEnabled } from "@/modules/market-intelligence/rollout-gate";
import { getCachedDirectoryCities } from "@/modules/locations/cached-directory";
import {
  getPublishedSeoGlobalConfig,
  isStagingNoindexEnvironment,
} from "@/modules/seo/service";

export const dynamic = "force-dynamic";

export const viewport: Viewport = { themeColor: BRAND_PALETTE.background.hex };

export async function generateMetadata(): Promise<Metadata> {
  const [settings, globalSeo, branding] = await Promise.all([
    getCachedPublishedSiteSettings(),
    getPublishedSeoGlobalConfig(),
    getCachedPublishedBrandingConfiguration(),
  ]);
  const noindex = isStagingNoindexEnvironment(globalSeo);
  const rawSiteName = settings?.siteName ?? globalSeo.siteName;
  const siteName =
    rawSiteName && !/bhumisetu/i.test(rawSiteName) ? rawSiteName : BRAND_NAME;
  const rawDefaultTitle =
    settings?.defaultSeoTitle && !/bhumisetu/i.test(settings.defaultSeoTitle)
      ? settings.defaultSeoTitle
      : `${siteName} | Buy, Sell & Rent Properties`;
  const defaultTitle = rawDefaultTitle.replace(
    new RegExp(`\\s*\\|\\s*${siteName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i"),
    ""
  );
  const defaultDesc =
    settings?.defaultSeoDescription && !/bhumisetu/i.test(settings.defaultSeoDescription)
      ? settings.defaultSeoDescription
      : globalSeo.defaultMetaDescription;

  const faviconUrl =
    branding?.faviconUrl && !/bhumisetu/i.test(branding.faviconUrl)
      ? branding.faviconUrl
      : settings?.faviconUrl && !/bhumisetu/i.test(settings.faviconUrl)
        ? settings.faviconUrl
        : BRAND_ASSETS.faviconSvg;
  const appleIconUrl =
    branding?.appleTouchIconUrl && !/bhumisetu/i.test(branding.appleTouchIconUrl)
      ? branding.appleTouchIconUrl
      : BRAND_ASSETS.appleTouchIcon;
  const ogImageUrl = resolveShareImage(
    branding?.ogShareImageUrl,
    settings?.ogImageUrl,
    globalSeo.defaultOgImageUrl
  );

  return {
    title: { absolute: defaultTitle, template: `%s | ${siteName}` },
    description: defaultDesc,
    robots: noindex
      ? { index: false, follow: false }
      : { index: true, follow: true },
    icons: {
      icon: [
        { url: faviconUrl, type: faviconUrl.includes(".svg") ? "image/svg+xml" : undefined },
        { url: BRAND_ASSETS.favicon32, type: "image/png", sizes: "32x32" },
        { url: BRAND_ASSETS.favicon16, type: "image/png", sizes: "16x16" },
        { url: BRAND_ASSETS.icon192, type: "image/png", sizes: "192x192" },
      ],
      shortcut: [BRAND_ASSETS.faviconIco],
      apple: [{ url: appleIconUrl, sizes: "180x180" }],
    },
    openGraph: {
      siteName,
      title: defaultTitle,
      description: defaultDesc,
      images: [
        {
          url: ogImageUrl,
          width: 1200,
          height: 630,
          alt: `${siteName} — Real Estate Marketplace`,
        },
      ],
    },
  };
}

export default async function PublicLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // Reads that depend on the account start as soon as it is known, alongside the shared ones.
  const accountReads = getCachedCurrentActor().then(async (actor) => {
    const [account, dashboardHref, canSeePhotos, savedIds] = await Promise.all([
      actor.userId
        ? prisma.user.findUnique({ where: { id: actor.userId }, select: { fullName: true } })
        : null,
      getAccountDestination(actor),
      canReadRestrictedProperty(actor),
      getCachedSavedPropertyIds(actor),
    ]);
    const mediaAccess: PropertyMediaAccess = canSeePhotos ? "full" : actor.isAuthenticated ? "phone" : "login";
    return { actor, account, dashboardHref, mediaAccess, savedIds };
  });
  const [
    headerMenu,
    footerMenu,
    siteSettings,
    branding,
    { actor, account, dashboardHref, mediaAccess, savedIds },
    supportedCities,
    earlyAccessCampaign,
    savedModules,
  ] = await Promise.all([
    getCachedPublishedNavigation("HEADER"),
    getCachedPublishedNavigation("FOOTER"),
    getCachedPublishedSiteSettings(),
    getCachedPublishedBrandingConfiguration(),
    accountReads,
    getCachedDirectoryCities({ popularOnly: false, limit: 30 }).catch(() => ({ items: [] })),
    getEarlyAccessCampaignConfig(),
    Promise.all([
      isFeatureEnabledServer("buyer_dashboard"),
      isFeatureEnabledServer("tenant_dashboard"),
    ]),
  ]);
  const visitorId = actor.userId;
  if (visitorId) {
    // Written once the page is on its way; nothing on the page depends on it.
    after(() =>
      capturePotentialLead(visitorId).catch(() => {
        console.error("[leads] The visit could not be recorded.");
      })
    );
  }
  const launchMode = isPublicLaunchMode();
  const isAdmin = isAdminActor(actor);
  const waitlistMode = isPublicWaitlistMode() && !isAdmin;
  const canUseSavedProperties = actor.isAuthenticated && !dashboardHref.startsWith("/account/") && (!launchMode || isAdmin);
  const savedModuleEnabled = savedModules.some(Boolean);
  const showSavedProperties = canUseSavedProperties && (isAdmin || savedModuleEnabled);
  const showSavedSignIn = !actor.isAuthenticated && !launchMode && !waitlistMode && savedModuleEnabled;
  const saveMode: SaveMode =
    waitlistMode || (launchMode && !isAdmin) || !(savedModuleEnabled || isAdmin)
      ? "off"
      : actor.isAuthenticated
        ? "account"
        : "guest";
  // Keep switched-off modules out of the menus: their pages return 404.
  const unavailableHrefs = [
    ...(isHomeLoansModuleEnabled() ? [] : ["/home-loans"]),
    ...(isMarketIntelligenceModuleEnabled() ? [] : ["/market-intelligence/trends"]),
  ];
  const initialCities = supportedCities.items.map((city) => ({
    id: city.id,
    kind: city.kind,
    name: city.name,
    slug: city.slug,
    stateName: city.stateName,
    isPopular: city.isPopular,
    aliases: city.aliases,
  }));
  return (
    <CompareProvider>
      {actor.userId ? <BrowserHistoryGuard accountKey={browserHistoryKey(actor.userId)} /> : null}
      <PropertyMediaAccessProvider access={mediaAccess}>
      <SavedPropertiesProvider mode={saveMode} initialIds={savedIds}>
      <PublicReadOnlyProvider enabled={waitlistMode}>
      <div className="property25-theme flex min-h-screen flex-col bg-background text-foreground">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[var(--z-toast)] focus:rounded-md focus:bg-primary focus:px-4 focus:py-3 focus:text-primary-foreground"
        >
          Skip to main content
        </a>
        <WebVitalsReporter />
        <React.Suspense><AccountInterestTracker enabled={actor.isAuthenticated}/></React.Suspense>
        <SiteHeader
          headerItems={headerMenu?.placement === "HEADER" ? headerMenu.items : undefined}
          initialCities={initialCities}
          siteName={siteSettings?.siteName}
          tagline={siteSettings?.tagline}
          logoUrl={branding?.headerLogoUrl}
          accountName={account?.fullName}
          dashboardHref={dashboardHref}
          isAuthenticated={actor.isAuthenticated}
          publicLaunchMode={launchMode}
          publicWaitlistMode={waitlistMode}
          isAdmin={isAdmin}
          showSavedProperties={showSavedProperties}
          showSavedSignIn={showSavedSignIn}
          unavailableHrefs={unavailableHrefs}
        />
        <main id="main-content" tabIndex={-1} className="flex-1">
          {children}
        </main>
        <React.Suspense fallback={null}>
          <EarlyAccessPrompt
            enabled={!isAdmin && earlyAccessCampaign.enabled}
            config={earlyAccessCampaign}
            cityOptions={[...new Set(initialCities.map((city) => city.name))]}
          />
        </React.Suspense>
        <FloatingCompareTray />
        <LazyToaster viewportClassName="sm:bottom-24" />
        <SiteFooter
          footerColumns={footerMenu?.placement === "FOOTER" ? footerMenu.columns : undefined}
          siteName={siteSettings?.siteName}
          tagline={siteSettings?.tagline}
          logoUrl={branding?.footerLogoUrl}
          description={siteSettings?.footerDescription}
          copyrightLabel={siteSettings?.copyrightLabel}
          contactEmail={waitlistMode ? null : process.env.NEXT_PUBLIC_SUPPORT_EMAIL ?? null}
          contactPhone={waitlistMode ? null : process.env.NEXT_PUBLIC_SUPPORT_PHONE ?? null}
          publicLaunchMode={launchMode}
        />
      </div>
      </PublicReadOnlyProvider>
      </SavedPropertiesProvider>
      </PropertyMediaAccessProvider>
    </CompareProvider>
  );
}
