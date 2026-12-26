"use client";

import * as React from "react";
import Image from "next/image";
import { Download, ExternalLink, FileText, Film, Play } from "lucide-react";
import { useSettledImage } from "@/components/ui/use-settled-image";
import { MediaFallbackSurface } from "@/components/shared/marketplace-media";
import {
  buildOptimizedMediaUrl,
  buildVideoPosterUrl,
  getNonDestructivePreviewStyle,
  isCloudinaryUrl,
  isLocalOptimizedPath,
  type MediaVariantPreset,
} from "@/lib/media/optimization";
import { cn } from "@/lib/utils/cn";
import type { MediaTransformationInput } from "@/validations/media";

export interface OptimizedMediaImageProps {
  src: string | null | undefined;
  alt: string;
  variant?: MediaVariantPreset;
  transformations?: Partial<MediaTransformationInput> | null;
  fallbackVariant?: "property" | "category" | "city" | "avatar" | "brand";
  fallbackLabel?: string;
  sizes?: string;
  priority?: boolean;
  fill?: boolean;
  width?: number;
  height?: number;
  className?: string;
  imgClassName?: string;
  onLoadError?: (src: string) => void;
}

/**
 * Unified optimized image component.
 * - Uses Next.js `<Image>` AVIF/WebP pipeline for local `/images/` & `/api/media/file/` paths.
 * - Uses single-pass Cloudinary CDN transforms (`unoptimized` to avoid double optimization) for Cloudinary URLs.
 * - Applies non-destructive focal point, aspect-ratio, and rotation metadata cleanly.
 * - Degrades gracefully to MediaFallbackSurface on load failure.
 */
export function OptimizedMediaImage({
  src,
  alt,
  variant = "propertyCard",
  transformations,
  fallbackVariant = "property",
  fallbackLabel,
  sizes = "(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw",
  priority = false,
  fill = true,
  width = 800,
  height = 500,
  className,
  imgClassName,
  onLoadError,
}: OptimizedMediaImageProps) {
  const [errored, setErrored] = React.useState(false);

  React.useEffect(() => {
    setErrored(false);
  }, [src]);

  const rawSrc = src?.trim() || "";
  const resolvedSrc = buildOptimizedMediaUrl(rawSrc, variant, transformations);
  const imageRef = useSettledImage(resolvedSrc, {
    onError: () => {
      setErrored(true);
      onLoadError?.(resolvedSrc);
    },
  });
  const styleMeta = getNonDestructivePreviewStyle(transformations);
  const useCloudinaryDirect = isCloudinaryUrl(resolvedSrc);
  const canUseNextImage = useCloudinaryDirect || isLocalOptimizedPath(resolvedSrc);

  const imgStyle: React.CSSProperties = {
    objectPosition: styleMeta.objectPosition,
    ...(styleMeta.rotateDeg ? { transform: `rotate(${styleMeta.rotateDeg}deg)` } : {}),
  };

  if (!resolvedSrc || errored) {
    return (
      <div className={cn("relative h-full w-full overflow-hidden", className)}>
        <MediaFallbackSurface variant={fallbackVariant} label={fallbackLabel} />
      </div>
    );
  }

  return (
    <div
      className={cn(
        "relative overflow-hidden bg-surface-muted",
        fill ? "h-full w-full" : "",
        className
      )}
    >
      {canUseNextImage ? (
        fill ? (
          <Image
            src={resolvedSrc}
            alt={alt}
            fill
            sizes={sizes}
            priority={priority}
            unoptimized={useCloudinaryDirect}
            style={imgStyle}
            className={cn("object-cover", imgClassName)}
            onError={() => {
              setErrored(true);
              onLoadError?.(resolvedSrc);
            }}
          />
        ) : (
          <Image
            src={resolvedSrc}
            alt={alt}
            width={width}
            height={height}
            sizes={sizes}
            priority={priority}
            unoptimized={useCloudinaryDirect}
            style={imgStyle}
            className={cn("object-cover", imgClassName)}
            onError={() => {
              setErrored(true);
              onLoadError?.(resolvedSrc);
            }}
          />
        )
      ) : (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          ref={imageRef}
          src={resolvedSrc}
          alt={alt}
          loading={priority ? "eager" : "lazy"}
          style={imgStyle}
          className={cn("h-full w-full object-cover", imgClassName)}
          onError={() => {
            setErrored(true);
            onLoadError?.(resolvedSrc);
          }}
        />
      )}
    </div>
  );
}

/**
 * Bandwidth-conscious Video Player (`preload="none"`, on-demand playback, poster support).
 */
export function OptimizedVideoPlayer({
  src,
  posterUrl,
  title,
  className,
}: {
  src: string;
  posterUrl?: string | null;
  title?: string;
  className?: string;
}) {
  const [activated, setActivated] = React.useState(false);
  const derivedPoster = posterUrl || buildVideoPosterUrl(src);
  const isEmbed = /^https:\/\/(www\.)?(youtube\.com|youtu\.be|player\.vimeo\.com)\//i.test(
    src
  );

  if (isEmbed) {
    return (
      <div
        className={cn(
          "relative aspect-video w-full overflow-hidden rounded-2xl border border-border bg-slate-950",
          className
        )}
      >
        <iframe
          src={src}
          title={title || "Property video walkthrough"}
          className="h-full w-full"
          allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
          loading="lazy"
        />
      </div>
    );
  }

  return (
    <div
      className={cn(
        "relative aspect-video w-full overflow-hidden rounded-2xl border border-border bg-slate-950",
        className
      )}
    >
      {!activated ? (
        <button
          type="button"
          onClick={() => setActivated(true)}
          aria-label={`Play video: ${title || "Property Walkthrough"}`}
          className="group relative flex h-full w-full items-center justify-center text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {derivedPoster ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={derivedPoster}
              alt={title || "Video preview poster"}
              className="h-full w-full object-cover opacity-80 transition duration-300 group-hover:scale-[1.02]"
            />
          ) : (
            <div className="flex flex-col items-center gap-2 text-slate-300">
              <Film className="h-10 w-10 text-blue-300" aria-hidden="true" />
              <span className="text-xs font-medium">On-Demand Video Walkthrough</span>
            </div>
          )}
          <div className="absolute inset-0 flex items-center justify-center bg-black/30">
            <span className="inline-flex h-14 w-14 items-center justify-center rounded-full bg-burgundy-700 text-white shadow-elevated transition group-hover:scale-105 group-hover:bg-burgundy-800">
              <Play className="ml-0.5 h-6 w-6 fill-current" aria-hidden="true" />
            </span>
          </div>
          {title ? (
            <span className="absolute bottom-3 left-3 rounded-lg bg-black/70 px-3 py-1 text-xs font-semibold text-white">
              {title}
            </span>
          ) : null}
        </button>
      ) : (
        <video
          src={src}
          poster={derivedPoster ?? undefined}
          controls
          autoPlay
          preload="metadata"
          className="h-full w-full object-contain"
        >
          Your browser does not support embedded HTML5 video playback.
        </video>
      )}
    </div>
  );
}

/**
 * Safe PDF Document Card & Sandboxed Preview Widget.
 */
export function SafePdfPreview({
  url,
  title,
  sizeLabel,
  badgeText = "PDF Document",
  isDemoDocument = false,
  allowInlinePreview = true,
  className,
}: {
  url: string;
  title: string;
  sizeLabel?: string;
  badgeText?: string;
  isDemoDocument?: boolean;
  allowInlinePreview?: boolean;
  className?: string;
}) {
  const [previewOpen, setPreviewOpen] = React.useState(false);
  const downloadHref = url.includes("/api/media/file/")
    ? `${url}${url.includes("?") ? "&" : "?"}download=1`
    : url;

  return (
    <div
      className={cn(
        "overflow-hidden rounded-2xl border border-border bg-surface shadow-subtle",
        className
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-3 p-4">
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
            <FileText className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-slate-700">
                {badgeText}
              </span>
              {isDemoDocument ? (
                <span className="rounded-md bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-900">
                  Demonstration Sample
                </span>
              ) : null}
              {sizeLabel ? <span className="text-xs text-muted-foreground">{sizeLabel}</span> : null}
            </div>
            <h4 className="mt-1 font-display text-sm font-bold text-foreground">{title}</h4>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {allowInlinePreview ? (
            <button
              type="button"
              onClick={() => setPreviewOpen((p) => !p)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-surface-muted px-3 py-1.5 text-xs font-semibold text-foreground hover:bg-surface"
            >
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{previewOpen ? "Hide Preview" : "Preview PDF"}</span>
            </button>
          ) : null}
          <a
            href={downloadHref}
            download
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-xl bg-burgundy-700 px-3.5 py-1.5 text-xs font-semibold text-white shadow-subtle hover:bg-burgundy-800"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Download</span>
          </a>
        </div>
      </div>

      {previewOpen && allowInlinePreview ? (
        <div className="border-t border-border bg-slate-100 p-2">
          <iframe
            src={url}
            title={`PDF preview: ${title}`}
            className="h-[420px] w-full rounded-xl bg-white"
            loading="lazy"
          />
        </div>
      ) : null}
    </div>
  );
}
