"use client";

import { useState } from "react";
import Image, { type ImageProps } from "next/image";
import { ImageOff } from "lucide-react";
import { CardMedia, type CardMediaRatio } from "./card";
import { Skeleton } from "./skeleton";

interface MediaFrameProps extends Pick<ImageProps, "alt" | "sizes" | "priority" | "unoptimized"> {
  src?: ImageProps["src"] | null;
  ratio?: CardMediaRatio;
  fit?: "cover" | "contain";
  fallbackLabel?: string;
  className?: string;
}

export function MediaFrame({
  src,
  alt,
  sizes,
  priority = false,
  unoptimized,
  ratio,
  fit = "cover",
  fallbackLabel = "Image unavailable",
  className,
}: MediaFrameProps) {
  const [result, setResult] = useState<{ source: ImageProps["src"]; state: "loaded" | "failed" }>();
  const unavailable = !src || (result?.source === src && result.state === "failed");

  return (
    <CardMedia ratio={ratio} className={className}>
      {unavailable ? (
        <div
          aria-hidden={!alt || undefined}
          className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-4 text-center text-sm text-muted-foreground"
        >
          <ImageOff className="size-5" aria-hidden="true" />
          {fallbackLabel}
        </div>
      ) : (
        <>
          {result?.source !== src && <Skeleton className="absolute inset-0 rounded-none" />}
          <Image
            src={src}
            alt={alt}
            fill
            sizes={sizes}
            priority={priority}
            unoptimized={unoptimized}
            className={fit === "contain" ? "object-contain" : "object-cover"}
            onLoad={() => setResult({ source: src, state: "loaded" })}
            onError={() => setResult({ source: src, state: "failed" })}
          />
        </>
      )}
    </CardMedia>
  );
}
