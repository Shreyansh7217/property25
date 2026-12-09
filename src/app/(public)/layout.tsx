import { AccountInterestTracker } from "@/components/monitoring/account-interest-tracker";
import {capturePotentialLead} from "@/modules/accounts/leads";
import { prisma } from "@/lib/db/client";
import { getAccountDestination } from "@/modules/auth/destination";
import * as React from "react";
import type { Metadata } from "next";
import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { CompareProvider } from "@/components/compare/compare-context";
import { FloatingCompareTray } from "@/components/compare/floating-compare-tray";
import { WebVitalsReporter } from "@/components/monitoring/web-vitals-reporter";
import { getCachedCurrentActor } from "@/lib/auth/session";
import { isAdminActor, isPublicLaunchMode } from "@/lib/config/launch-mode";
import { BRAND_ASSETS, BRAND_NAME } from "@/lib/constants/brand";
import {
  getCachedPublishedNavigation,
  getCachedPublishedSiteSettings,
} from "@/modules/cms/service";
import { getCachedPublishedBrandingConfiguration } from "@/modules/media/service";
import { searchCities } from "@/modules/locations/service";
import {
  getPublishedSeoGlobalConfig,
  isStagingNoindexEnvironment,
} from "@/modules/seo/service";

export const dynamic = "force-dynamic";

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
  const ogImageUrl =
    branding?.ogShareImageUrl && !/bhumisetu/i.test(branding.ogShareImageUrl)
      ? branding.ogShareImageUrl
      : settings?.ogImageUrl && !/bhumisetu/i.test(settings.ogImageUrl)
        ? settings.ogImageUrl
        : globalSeo.defaultOgImageUrl || BRAND_ASSETS.ogImage;

  return {
    title: { default: defaultTitle, template: `%s | ${siteName}` },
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
  const [headerMenu, footerMenu, siteSettings, branding, actor, supportedCities] = await Promise.all([
    getCachedPublishedNavigation("HEADER"),
    getCachedPublishedNavigation("FOOTER"),
    getCachedPublishedSiteSettings(),
    getCachedPublishedBrandingConfiguration(),
    getCachedCurrentActor(),
    searchCities("", { includeRegions: true, limit: 30 }).catch(() => ({
      items: [],
      totalCount: 0,
      dbStatus: "unreachable" as const,
    })),
  ]);
  if(actor.userId)await capturePotentialLead(actor.userId);
  const account = actor.userId ? await prisma.user.findUnique({where:{id:actor.userId},select:{fullName:true}}) : null;
  const dashboardHref = await getAccountDestination(actor);
  const launchMode = isPublicLaunchMode();
  const isAdmin = isAdminActor(actor);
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
      <div className="flex min-h-screen flex-col">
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
          isAdmin={isAdmin}
        />
        <main className="flex-1">{children}</main>
        <FloatingCompareTray />
        <SiteFooter
          footerColumns={footerMenu?.placement === "FOOTER" ? footerMenu.columns : undefined}
          siteName={siteSettings?.siteName}
          tagline={siteSettings?.tagline}
          logoUrl={branding?.footerLogoUrl}
          description={siteSettings?.footerDescription}
          copyrightLabel={siteSettings?.copyrightLabel}
          contactEmail={process.env.NEXT_PUBLIC_SUPPORT_EMAIL ?? null}
          contactPhone={process.env.NEXT_PUBLIC_SUPPORT_PHONE ?? null}
          publicLaunchMode={launchMode}
        />
      </div>
    </CompareProvider>
  );
}
