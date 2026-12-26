import * as React from "react";
import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { GlobalNavigationProgress } from "@/components/loading/navigation-progress";
import { BRAND_ASSETS, BRAND_NAME } from "@/lib/constants/brand";
import "@/styles/globals.css";

const inter = localFont({
  src: "./fonts/Inter-Variable.woff2",
  weight: "400 700",
  variable: "--font-sans",
  display: "swap",
});

const manrope = localFont({
  src: "./fonts/Manrope-Variable.woff2",
  weight: "500 800",
  variable: "--font-display",
  display: "swap",
});

const rawAppName = process.env.NEXT_PUBLIC_APP_NAME?.trim();
const appName =
  rawAppName && !/bhumisetu|sasti properties|land space finder/i.test(rawAppName) ? rawAppName : BRAND_NAME;
const defaultDescription =
  "Discover residential and commercial properties with property25. Explore property listings, compare options and connect with advertisers.";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"),
  title: {
    default: `${appName} | Buy, Sell & Rent Properties`,
    template: `%s | ${appName}`,
  },
  description: defaultDescription,
  keywords: [
    "property25",
    "Indian real estate marketplace",
    "buy property in India",
    "rent apartment",
    "commercial office space",
    "RERA registered projects",
    "residential plots",
    "land and spaces",
  ],
  icons: {
    icon: [
      { url: BRAND_ASSETS.faviconSvg, type: "image/svg+xml" },
      { url: BRAND_ASSETS.favicon32, type: "image/png", sizes: "32x32" },
      { url: BRAND_ASSETS.favicon16, type: "image/png", sizes: "16x16" },
      { url: BRAND_ASSETS.icon192, type: "image/png", sizes: "192x192" },
    ],
    shortcut: [BRAND_ASSETS.faviconIco],
    apple: [{ url: BRAND_ASSETS.appleTouchIcon, sizes: "180x180" }],
  },
  openGraph: {
    type: "website",
    locale: "en_IN",
    siteName: appName,
    title: `${appName} | Buy, Sell & Rent Properties`,
    description: defaultDescription,
    images: [
      {
        url: BRAND_ASSETS.ogImage,
        width: 1200,
        height: 630,
        alt: `${appName} — Real Estate Marketplace`,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: `${appName} | Buy, Sell & Rent Properties`,
    description: defaultDescription,
    images: [BRAND_ASSETS.ogImage],
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#1E2936",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en-IN" className={`${inter.variable} ${manrope.variable}`}>
      <body className="flex min-h-screen min-h-[100dvh] flex-col bg-background text-foreground font-sans antialiased">
        <React.Suspense fallback={null}>
          <GlobalNavigationProgress />
        </React.Suspense>
        {children}
      </body>
    </html>
  );
}
