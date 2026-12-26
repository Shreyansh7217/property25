import * as React from "react";
import Link from "next/link";
import {
  BRAND_ASSETS,
  BRAND_NAME,
  isOfficialBuiltInBrandAsset,
} from "@/lib/constants/brand";
import { cn } from "@/lib/utils/cn";

export type BrandTone = "default" | "white" | "monochrome";

export type BrandLogoVariant =
  | "header"
  | "mobile-header"
  | "footer"
  | "admin-sidebar"
  | "admin-login"
  | "dark"
  | "icon-only"
  | "monochrome";

export interface BrandSymbolProps {
  className?: string;
  tone?: BrandTone;
  /** Render inside a soft-cream tile for clear separation on dark surfaces. */
  framed?: boolean;
  /** Optional custom logo URL published via CMS Branding Studio */
  customLogoUrl?: string | null;
  alt?: string;
}

/**
 * Shared property25 roof-and-25 mark used at every logo size and surface.
 */
export function BrandSymbol({
  className,
  tone = "default",
  framed = false,
  customLogoUrl,
  alt = BRAND_NAME,
}: BrandSymbolProps) {
  const useCustomImage =
    Boolean(customLogoUrl) && !isOfficialBuiltInBrandAsset(customLogoUrl);

  if (useCustomImage && customLogoUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={customLogoUrl}
        alt={alt}
        className={cn("shrink-0 object-contain", className ?? "h-9 w-9")}
      />
    );
  }

  if (framed) {
    return (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 64 64"
        fill="none"
        role="img"
        aria-label={alt}
        className={cn("shrink-0", className ?? "h-9 w-9")}
      >
        <rect width="64" height="64" rx="14" fill="#FAF6F0" />
        <image
          href={BRAND_ASSETS.symbolImage}
          x="1"
          y="1"
          width="62"
          height="62"
          preserveAspectRatio="xMidYMid meet"
        />
      </svg>
    );
  }

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 48 48"
      fill="none"
      role="img"
      aria-label={alt}
      className={cn("shrink-0", className ?? "h-9 w-9")}
    >
      {tone === "white" ? <rect width="48" height="48" rx="10" fill="#FAF6F0" /> : null}
      <image
        href={BRAND_ASSETS.symbolImage}
        x="0"
        y="0"
        width="48"
        height="48"
        preserveAspectRatio="xMidYMid meet"
          style={{ filter: tone === "monochrome" ? "grayscale(1)" : undefined }}
      />
    </svg>
  );
}

export interface BrandWordmarkProps {
  siteName?: string;
  subtitle?: string | null;
  tone?: BrandTone;
  size?: "sm" | "md" | "lg";
  className?: string;
}

/**
 * Typography wordmark for property25 using Manrope display font.
 * Accents the "25" in the canonical wordmark and supports custom site names.
 */
export function BrandWordmark({
  siteName = BRAND_NAME,
  subtitle,
  tone = "default",
  size = "md",
  className,
}: BrandWordmarkProps) {
  const displayName = siteName?.trim() || BRAND_NAME;
  const isCanonical = displayName.toLowerCase() === "property25";

  const sizeClasses =
    size === "sm"
      ? "text-[13.5px] min-[375px]:text-[15px] leading-none"
      : size === "lg"
        ? "text-xl sm:text-[22px] leading-none"
        : "text-[14px] min-[375px]:text-[15.5px] sm:text-[18px] leading-none";

  const primaryTextClass =
    tone === "white" ? "text-[#F8F4EA]" : "text-foreground";

  const accentTextClass =
    tone === "white"
      ? "text-[#F8F4EA]"
      : tone === "monochrome"
        ? "text-foreground"
        : "text-primary";

  const subtitleClass =
    tone === "white" ? "text-slate-300" : "text-muted-foreground";

  return (
    <span className={cn("flex min-w-0 flex-col", className)}>
      <span
        className={cn(
          "whitespace-nowrap font-display font-extrabold tracking-[-0.025em]",
          sizeClasses,
          primaryTextClass
        )}
      >
        {isCanonical ? (
          <>
            property<span className={accentTextClass}>25</span>
          </>
        ) : (
          displayName
        )}
      </span>{" "}
      {subtitle ? (
        <span
          className={cn(
            "brand-tagline mt-1 truncate text-xs font-semibold uppercase tracking-[0.16em]",
            subtitleClass
          )}
        >
          {subtitle}
        </span>
      ) : null}
    </span>
  );
}

export interface BrandLogoProps {
  variant?: BrandLogoVariant;
  siteName?: string;
  subtitle?: string | null;
  compact?: boolean;
  customLogoUrl?: string | null;
  className?: string;
}

/**
 * Canonical reusable BrandLogo component for property25.
 * Supports header, mobile-header, footer, admin-sidebar, admin-login, dark,
 * monochrome, and icon-only presentations with consistent optical proportions.
 */
export function BrandLogo({
  variant = "header",
  siteName = BRAND_NAME,
  subtitle,
  compact = false,
  customLogoUrl,
  className,
}: BrandLogoProps) {
  const tone: BrandTone =
    variant === "dark"
      ? "white"
      : variant === "monochrome"
        ? "monochrome"
        : "default";

  if (variant === "icon-only" || compact) {
    return (
      <span className={cn("inline-flex shrink-0 items-center", className)}>
        <BrandSymbol
          tone={tone}
          customLogoUrl={customLogoUrl}
          className={variant === "admin-sidebar" ? "h-8 w-8" : "h-9 w-9"}
          alt={siteName}
        />
      </span>
    );
  }

  if (variant === "admin-sidebar") {
    return (
      <span className={cn("inline-flex min-w-0 items-center gap-2.5", className)}>
        <BrandSymbol
          tone="default"
          customLogoUrl={customLogoUrl}
          className="h-8 w-8"
          alt={siteName}
        />
        <BrandWordmark
          siteName={siteName}
          subtitle={subtitle ?? "Admin Console"}
          tone="default"
          size="sm"
        />
      </span>
    );
  }

  if (variant === "admin-login") {
    return (
      <span className={cn("inline-flex min-w-0 items-center gap-3", className)}>
        <BrandSymbol
          tone="default"
          customLogoUrl={customLogoUrl}
          className="h-10 w-10"
          alt={siteName}
        />
        <BrandWordmark
          siteName={siteName}
          subtitle={subtitle ?? "Super Admin Console"}
          tone="default"
          size="lg"
        />
      </span>
    );
  }

  if (variant === "mobile-header") {
    return (
      <span className={cn("inline-flex min-w-0 items-center gap-2", className)}>
        <BrandSymbol
          tone="default"
          customLogoUrl={customLogoUrl}
          className="h-7 w-7"
          alt={siteName}
        />
        <BrandWordmark siteName={siteName} tone="default" size="sm" />
      </span>
    );
  }

  if (variant === "footer") {
    return (
      <span className={cn("inline-flex min-w-0 items-center gap-3", className)}>
        <BrandSymbol
          tone={tone}
          customLogoUrl={customLogoUrl}
          className="h-9 w-9"
          alt={siteName}
        />
        <BrandWordmark
          siteName={siteName}
          subtitle={subtitle}
          tone={tone}
          size="md"
        />
      </span>
    );
  }

  if (variant === "dark") {
    return (
      <span className={cn("inline-flex min-w-0 items-center gap-3", className)}>
        <BrandSymbol
          tone="white"
          customLogoUrl={customLogoUrl}
          className="h-9 w-9"
          alt={siteName}
        />
        <BrandWordmark
          siteName={siteName}
          subtitle={subtitle}
          tone="white"
          size="lg"
        />
      </span>
    );
  }

  // Primary responsive website header lockup (320px -> 1920px safe)
  return (
    <span className={cn("inline-flex min-w-0 items-center gap-1.5 min-[375px]:gap-2 sm:gap-2.5", className)}>
      <BrandSymbol
        tone={tone}
        customLogoUrl={customLogoUrl}
        className="h-6 w-6 min-[375px]:h-7 min-[375px]:w-7 sm:h-8 sm:w-8 md:h-9 md:w-9 transition-transform duration-base ease-architectural group-hover:scale-[1.03]"
        alt={siteName}
      />
      <BrandWordmark
        siteName={siteName}
        subtitle={subtitle}
        tone={tone}
        size="md"
      />
    </span>
  );
}

export interface BrandIdentityProps extends BrandLogoProps {
  href?: string;
  onClick?: () => void;
}

/**
 * Link-wrapped canonical brand identity element with focus rings and clean hover feedback.
 */
export function BrandIdentity({
  href = "/",
  onClick,
  className,
  ...logoProps
}: BrandIdentityProps) {
  return (
    <Link
      href={href}
      onClick={onClick}
      aria-label={`${[logoProps.siteName ?? BRAND_NAME, logoProps.subtitle].filter(Boolean).join(" ")} — Home`}
      className={cn(
        "group inline-flex min-w-0 shrink-0 items-center rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
        className
      )}
    >
      <BrandLogo {...logoProps} />
    </Link>
  );
}
