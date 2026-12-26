"use client";

import * as React from "react";
import Image from "next/image";
import { Building2, ImageIcon, MapPin, ShieldCheck } from "lucide-react";
import { useSettledImage } from "@/components/ui/use-settled-image";
import { cn } from "@/lib/utils/cn";

export interface MediaFallbackSurfaceProps {
  variant?: "property" | "category" | "city" | "avatar" | "brand";
  label?: string;
  className?: string;
}

/**
 * Refined architectural visual fallback for missing property, category, city, or avatar imagery.
 * Replaces dull empty boxes with crisp geometric hierarchy while honestly indicating image status.
 */
export function MediaFallbackSurface({
  variant = "property",
  label,
  className,
}: MediaFallbackSurfaceProps) {
  const Icon =
    variant === "city"
      ? MapPin
      : variant === "category"
        ? Building2
        : variant === "brand"
          ? ShieldCheck
          : ImageIcon;

  return (
    <div
      className={cn(
        "relative flex h-full w-full flex-col items-center justify-center overflow-hidden bg-surface-muted p-4 text-center",
        className
      )}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.45]"
        style={{
          backgroundImage:
            "radial-gradient(circle at 1px 1px, rgb(148 163 184 / 0.3) 1px, transparent 0)",
          backgroundSize: "18px 18px",
        }}
      />
      <div className="relative flex h-11 w-11 items-center justify-center rounded-xl border border-border/80 bg-surface text-accent shadow-subtle">
        <Icon className="h-5 w-5" aria-hidden="true" />
      </div>
      {label ? (
        <span className="relative mt-2.5 max-w-[180px] text-xs font-medium text-muted-foreground">
          {label}
        </span>
      ) : null}
    </div>
  );
}

export interface MarketplaceImageProps {
  src: string | null | undefined;
  alt: string;
  fallbackVariant?: MediaFallbackSurfaceProps["variant"];
  fallbackLabel?: string;
  className?: string;
  aspectClassName?: string;
  sizes?: string;
  priority?: boolean;
  hoverZoom?: boolean;
}

/**
 * Safe responsive image wrapper supporting local `/images/...` assets and validated HTTPS URLs,
 * automatically degrading cleanly to MediaFallbackSurface on load errors.
 */
export function MarketplaceImage({
  src,
  alt,
  fallbackVariant = "category",
  fallbackLabel,
  className,
  aspectClassName = "aspect-[16/10]",
  sizes = "(max-width: 768px) 50vw, 25vw",
  priority = false,
  hoverZoom = true,
}: MarketplaceImageProps) {
  const [errored, setErrored] = React.useState(false);

  React.useEffect(() => {
    setErrored(false);
  }, [src]);

  const cleanSrc = src?.trim() || "";
  const imageRef = useSettledImage(cleanSrc, { onError: () => setErrored(true) });
  const isLocalImage =
    (cleanSrc.startsWith("/images/") || cleanSrc.startsWith("/api/media/file/")) &&
    !cleanSrc.startsWith("//") &&
    !cleanSrc.includes("..");

  return (
    <div
      className={cn(
        "relative w-full overflow-hidden bg-surface-muted",
        aspectClassName,
        className
      )}
    >
      {cleanSrc && !errored ? (
        isLocalImage ? (
          <Image
            src={cleanSrc}
            alt={alt}
            fill
            sizes={sizes}
            priority={priority}
            className={cn(
              "object-cover transition-transform duration-300 ease-out",
              hoverZoom && "group-hover:scale-[1.04]"
            )}
            onError={() => setErrored(true)}
          />
        ) : (
          // Use standard img element for arbitrary HTTPS CMS URLs beyond next.config remotePatterns
          // eslint-disable-next-line @next/next/no-img-element
          <img
            ref={imageRef}
            src={cleanSrc}
            alt={alt}
            loading={priority ? "eager" : "lazy"}
            className={cn(
              "h-full w-full object-cover transition-transform duration-300 ease-out",
              hoverZoom && "group-hover:scale-[1.04]"
            )}
            onError={() => setErrored(true)}
          />
        )
      ) : (
        <MediaFallbackSurface variant={fallbackVariant} label={fallbackLabel} />
      )}
    </div>
  );
}
