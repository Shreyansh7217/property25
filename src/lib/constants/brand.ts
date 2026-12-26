/**
 * Canonical Brand Identity Constants — property25
 * Single source of truth for brand naming, visual tokens, and asset paths.
 */

export const BRAND_NAME = "property25" as const;
export const BRAND_UPPERCASE = "PROPERTY25" as const;
export const BRAND_MONOGRAM = "P25" as const;
export const BRAND_TAGLINE = "Real Estate Marketplace" as const;
export const BRAND_SUBTITLE = "Property Technology Platform" as const;

export const BRAND_COLORS = {
  primaryNavy: "#110D10",
  pitchNoir: "#110D10",
  velvetMerlot: "#6B1D2F",
  deepMerlot: "#541524",
  champagneGold: "#D4AF37",
  luminousGold: "#E6CC80",
  silkCream: "#FAF6F0",
  warmCream: "#F3EADA",
  white: "#FFFFFF",
  slate: "#584148",
  softBackground: "#FAF6F0",
} as const;

export const BRAND_ASSETS = {
  primaryLogo: "/branding/land-space-finder-logo.svg",
  primaryLogoWhite: "/branding/land-space-finder-logo-white.svg",
  primaryLogoMonochrome: "/branding/land-space-finder-logo-monochrome.svg",
  symbol: "/branding/land-space-finder-symbol.svg",
  symbolWhite: "/branding/land-space-finder-symbol-white.svg",
  symbolMonochrome: "/branding/land-space-finder-symbol-monochrome.svg",
  /** Small copy of property25-mark.png for the header, footer and other logo sizes. */
  symbolImage: "/branding/property25-mark-256.webp",
  faviconSvg: "/icon.svg?v=p25",
  faviconIco: "/favicon.ico?v=p25",
  favicon16: "/branding/favicon-16x16.png",
  favicon32: "/branding/favicon-32x32.png",
  appleTouchIcon: "/apple-icon.png?v=p25",
  icon192: "/branding/icon-192x192.png",
  icon512: "/branding/icon-512x512.png",
  ogImage: "/branding/property25-og.jpg",
  defaultPropertyCover: "/images/categories/residential-apartments.jpg",
} as const;

/** Saved settings can still name an earlier built-in sharing picture; the current one replaces it. */
export function resolveShareImage(...candidates: Array<string | null | undefined>): string {
  return (
    candidates.find((url) => url && !/bhumisetu|\/branding\/land-space-finder-og\.png/i.test(url)) ?? BRAND_ASSETS.ogImage
  );
}

export function isOfficialBuiltInBrandAsset(url: string | null | undefined): boolean {
  if (!url) return true;
  const clean = url.trim();
  return (
    clean.startsWith("/branding/property25-") ||
    clean.startsWith("/branding/land-space-finder-") ||
    clean.startsWith("/icon.svg") ||
    clean.startsWith("/images/brand/bhumisetu-icon.svg")
  );
}
