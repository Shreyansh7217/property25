"use client";

import * as React from "react";
import { useReducedMotion } from "@/hooks/use-reduced-motion";

/** Optional CMS video over the hero image. Never plays for people who ask for less motion. */
export function HeroVideo({ src, poster }: { src: string; poster: string }) {
  const [failed, setFailed] = React.useState(false);
  const reducedMotion = useReducedMotion();
  if (failed || reducedMotion) return null;
  return (
    <video
      autoPlay
      muted
      loop
      playsInline
      preload="metadata"
      poster={poster}
      aria-hidden="true"
      onError={() => setFailed(true)}
      className="absolute inset-0 hidden size-full object-cover md:block"
    >
      <source src={src} />
    </video>
  );
}
