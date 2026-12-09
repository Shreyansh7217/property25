import * as React from "react";
import Link from "next/link";
import {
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
  /** Render inside a crisp deep-navy architectural tile (ideal for app badges & favicons) */
  framed?: boolean;
  /** Optional custom logo URL published via CMS Branding Studio */
  customLogoUrl?: string | null;
  alt?: string;
}

/**
 * Original custom geometric architectural symbol for property25.
 * Combines a precision L-shaped land parcel boundary, interlocking spatial frame,
 * and inner focal space block — legible from 16px favicons to high-DPI hero headers.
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
        <rect width="64" height="64" rx="14" fill="#110D10" />
        <g transform="translate(8 8)">
          <path
            d="M6 9.5C6 7.567 7.567 6 9.5 6H14V34H42V38.5C42 40.433 40.433 42 38.5 42H9.5C7.567 42 6 40.433 6 38.5V9.5Z"
            fill="#FAF6F0"
          />
          <path
            d="M18 6H38.5C40.433 6 42 7.567 42 9.5V30H34V14H18V6Z"
            fill="#6B1D2F"
          />
          <path
            d="M18 21C18 19.343 19.343 18 21 18H30V27C30 28.657 28.657 30 27 30H18V21Z"
            fill="#D4AF37"
          />
        </g>
      </svg>
    );
  }

  const lFill = tone === "white" ? "#FAF6F0" : "#110D10";
  const frameFill =
    tone === "white" ? "#D4AF37" : tone === "monochrome" ? "#110D10" : "#6B1D2F";
  const frameOpacity = tone === "monochrome" ? 0.72 : 1;
  const coreFill =
    tone === "white" ? "#E6CC80" : tone === "monochrome" ? "#110D10" : "#D4AF37";
  const coreOpacity = tone === "monochrome" ? 0.48 : 1;

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 48 48"
      fill="none"
      role="img"
      aria-label={alt}
      className={cn("shrink-0", className ?? "h-9 w-9")}
    >
      <path
        d="M6 9.5C6 7.567 7.567 6 9.5 6H14V34H42V38.5C42 40.433 40.433 42 38.5 42H9.5C7.567 42 6 40.433 6 38.5V9.5Z"
        fill={lFill}
      />
      <path
        d="M18 6H38.5C40.433 6 42 7.567 42 9.5V30H34V14H18V6Z"
        fill={frameFill}
        fillOpacity={frameOpacity}
      />
      <path
        d="M18 21C18 19.343 19.343 18 21 18H30V27C30 28.657 28.657 30 27 30H18V21Z"
        fill={coreFill}
        fillOpacity={coreOpacity}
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
 * Highlights the "Finder" word in Brand Blue on default/white tones when using
 * the canonical "property25" name.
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
    tone === "white" ? "text-[#FAF6F0]" : "text-[#110D10]";

  const accentTextClass =
    tone === "white"
      ? "text-[#E6CC80]"
      : tone === "monochrome"
        ? "text-[#110D10]"
        : "text-[#6B1D2F]";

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
      </span>
      {subtitle ? (
        <span
          className={cn(
            "mt-1 truncate text-[10px] font-semibold uppercase tracking-[0.16em]",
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
      aria-label={`${logoProps.siteName ?? BRAND_NAME} — Home`}
      className={cn(
        "group inline-flex min-w-0 shrink-0 items-center rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
        className
      )}
    >
      <BrandLogo {...logoProps} />
    </Link>
  );
}
