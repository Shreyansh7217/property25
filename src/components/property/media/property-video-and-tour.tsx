"use client";

import * as React from "react";
import Image from "next/image";
import {
  AlertCircle,
  Compass,
  ExternalLink,
  Film,
  Play,
  RefreshCw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  classifyVideoSource,
  isSafeExternalMediaUrl,
  shouldUseUnoptimizedImage,
} from "@/lib/media/media-utils";
import type { PropertyDetailMediaItem } from "@/types/property-detail";

export interface PropertyVideoPlayerProps {
  videos: readonly PropertyDetailMediaItem[];
  posterUrl?: string | null;
  propertyTitle: string;
}

/**
 * Accessible, zero-autoplay property video player.
 * - Direct video files render a poster-first click-to-play native `<video controls playsInline preload="none">`
 *   with independent playback error recovery (`Retry Video`).
 * - Authorized external YouTube/Vimeo links are strictly allowlist-validated and launch cleanly
 *   without injecting untrusted HTML or violating the app's strict CSP `frame-src`.
 */
export function PropertyVideoPlayer({
  videos,
  posterUrl,
  propertyTitle,
}: PropertyVideoPlayerProps) {
  const [activatedIds, setActivatedIds] = React.useState<Record<string, boolean>>({});
  const [failedIds, setFailedIds] = React.useState<Record<string, boolean>>({});
  const [retryMap, setRetryMap] = React.useState<Record<string, number>>({});

  if (videos.length === 0) return null;

  return (
    <div
      data-testid="property-video-player"
      className="grid grid-cols-1 gap-4 rounded-2xl border border-border bg-surface p-4 md:grid-cols-2"
    >
      {videos.map((video, index) => {
        const classified = classifyVideoSource(video.url);
        const isActivated = Boolean(activatedIds[video.id]);
        const hasFailed = Boolean(failedIds[video.id]);
        const retryCount = retryMap[video.id] ?? 0;

        if (classified.kind === "invalid" || !classified.safeUrl) {
          return (
            <div
              key={video.id}
              role="alert"
              className="flex aspect-video flex-col items-center justify-center rounded-xl border border-border bg-warm/40 p-5 text-center"
            >
              <AlertCircle className="h-6 w-6 text-muted-foreground" aria-hidden="true" />
              <p className="mt-2 text-sm font-semibold text-foreground">
                Video source unavailable
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                This video link is not in a supported authorized media format.
              </p>
            </div>
          );
        }

        if (classified.kind === "native") {
          const effectiveSrc =
            retryCount > 0
              ? `${classified.safeUrl}${classified.safeUrl.includes("?") ? "&" : "?"}_retry=${retryCount}`
              : classified.safeUrl;

          return (
            <div
              key={video.id}
              className="overflow-hidden rounded-xl border border-border bg-surface"
            >
              <div className="relative aspect-video w-full bg-[#131B24]">
                {hasFailed ? (
                  <div
                    role="alert"
                    data-testid="video-playback-error"
                    className="flex h-full w-full flex-col items-center justify-center p-5 text-center text-white"
                  >
                    <AlertCircle className="h-6 w-6 text-slate-300" aria-hidden="true" />
                    <p className="mt-2 text-sm font-semibold">
                      Could not play this property video
                    </p>
                    <p className="mt-1 max-w-xs text-xs text-slate-300">
                      The media file may be temporarily unreachable or unsupported by this browser.
                    </p>
                    <div className="mt-3 flex items-center gap-2">
                      <Button
                        type="button"
                        size="sm"
                        className="gap-1.5 bg-primary text-primary-foreground hover:bg-primary-hover"
                        onClick={() => {
                          setFailedIds((prev) => ({ ...prev, [video.id]: false }));
                          setRetryMap((prev) => ({
                            ...prev,
                            [video.id]: (prev[video.id] ?? 0) + 1,
                          }));
                        }}
                      >
                        <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Retry Video</span>
                      </Button>
                    </div>
                  </div>
                ) : isActivated ? (
                  <video
                    key={`${video.id}-${retryCount}`}
                    src={effectiveSrc}
                    poster={posterUrl ?? undefined}
                    controls
                    playsInline
                    preload="metadata"
                    aria-label={
                      video.caption || `${propertyTitle} walkthrough video ${index + 1}`
                    }
                    onError={() =>
                      setFailedIds((prev) => ({ ...prev, [video.id]: true }))
                    }
                    className="h-full w-full bg-black object-contain"
                  />
                ) : (
                  <button
                    type="button"
                    onClick={() =>
                      setActivatedIds((prev) => ({ ...prev, [video.id]: true }))
                    }
                    aria-label={`Play ${video.caption || `Property Video ${index + 1}`}`}
                    className="group relative flex h-full w-full items-center justify-center overflow-hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white"
                  >
                    {posterUrl ? (
                      <Image
                        src={posterUrl}
                        alt={video.caption || `${propertyTitle} video poster`}
                        fill
                        sizes="(max-width: 768px) 100vw, 48vw"
                        unoptimized={shouldUseUnoptimizedImage(posterUrl)}
                        className="object-cover opacity-80 transition-transform duration-300 group-hover:scale-[1.02]"
                      />
                    ) : null}
                    <div className="absolute inset-0 bg-[#131B24]/45 transition group-hover:bg-[#131B24]/35" />
                    <span className="relative flex h-14 w-14 items-center justify-center rounded-full bg-primary text-white shadow-elevated transition-transform duration-fast group-hover:scale-105">
                      <Play className="ml-0.5 h-6 w-6 fill-current" aria-hidden="true" />
                    </span>
                    <span className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-md bg-[#131B24]/80 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-sm">
                      <Film className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Click to Load Video</span>
                    </span>
                  </button>
                )}
              </div>

              <div className="flex items-center justify-between gap-2 border-t border-border bg-surface px-3.5 py-2.5">
                <p className="truncate text-xs font-semibold text-foreground">
                  {video.caption || `Property Walkthrough Video ${index + 1}`}
                </p>
                <span className="shrink-0 text-[11px] font-medium text-muted-foreground">
                  {classified.providerLabel}
                </span>
              </div>
            </div>
          );
        }

        // Validated external video providers (YouTube / Vimeo / authorized HTTPS)
        return (
          <div
            key={video.id}
            className="flex flex-col justify-between overflow-hidden rounded-xl border border-border bg-surface"
          >
            <div className="relative flex aspect-video w-full flex-col items-center justify-center bg-[#131B24] p-6 text-center text-white">
              {posterUrl ? (
                <Image
                  src={posterUrl}
                  alt={video.caption || `${propertyTitle} external video preview`}
                  fill
                  sizes="(max-width: 768px) 100vw, 48vw"
                  unoptimized={shouldUseUnoptimizedImage(posterUrl)}
                  className="object-cover opacity-45"
                />
              ) : null}
              <div className="relative z-10 flex flex-col items-center gap-2.5">
                <span className="inline-flex items-center gap-1.5 rounded-md bg-white/15 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-sm">
                  <Film className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{classified.providerLabel}</span>
                </span>
                <p className="max-w-xs text-sm font-semibold">
                  {video.caption || `Property Walkthrough Video #${index + 1}`}
                </p>
                <Button
                  asChild
                  size="sm"
                  className="mt-1 gap-1.5 bg-primary text-primary-foreground hover:bg-primary-hover"
                >
                  <a
                    href={classified.safeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                    <span>Watch Video</span>
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                </Button>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

export interface PropertyVirtualTourProps {
  virtualTours: readonly PropertyDetailMediaItem[];
  propertyTitle: string;
}

/**
 * Authorized virtual tour presentation (strictly omitted when no tour records exist).
 * Validates every tour URL against https:/relative protocol safety before rendering.
 */
export function PropertyVirtualTour({
  virtualTours,
  propertyTitle,
}: PropertyVirtualTourProps) {
  const validTours = virtualTours.filter((t) => isSafeExternalMediaUrl(t.url));
  if (validTours.length === 0) return null;

  return (
    <div
      data-testid="property-virtual-tour"
      className="space-y-3 rounded-2xl border border-border bg-surface p-5"
    >
      {validTours.map((tour, index) => (
        <div
          key={tour.id}
          className="flex flex-col justify-between gap-4 rounded-xl border border-border bg-warm/40 p-4 sm:flex-row sm:items-center"
        >
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-border bg-surface text-slate-blue-700">
              <Compass className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <p className="font-display text-sm font-bold text-foreground sm:text-base">
                {tour.caption || `Interactive 360° Virtual Tour #${index + 1}`}
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Opens the advertiser&apos;s authorized 360° walkthrough for {propertyTitle} in a dedicated tab.
              </p>
            </div>
          </div>
          <Button
            asChild
            size="sm"
            className="shrink-0 gap-1.5 bg-primary text-primary-foreground hover:bg-primary-hover"
          >
            <a href={tour.url} target="_blank" rel="noopener noreferrer">
              <span>Launch 360° Tour</span>
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </Button>
        </div>
      ))}
    </div>
  );
}
