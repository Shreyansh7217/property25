"use client";

import * as React from "react";

/**
 * Hydration-safe media query hook for adaptive mobile-only rendering
 * (e.g., swapping dense desktop admin tables for native touch row cards on < 768px phones
 * without duplicating DOM nodes or creating hydration mismatches).
 */
export function useIsMobileViewport(maxWidthPx = 767): boolean {
  const [isMobile, setIsMobile] = React.useState(false);

  React.useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
      return;
    }
    const mq = window.matchMedia(`(max-width: ${maxWidthPx}px)`);
    if (!mq || typeof mq.matches !== "boolean") return;
    const update = () => setIsMobile(Boolean(mq.matches));
    update();

    if (typeof mq.addEventListener === "function") {
      mq.addEventListener("change", update);
      return () => mq.removeEventListener("change", update);
    }
    if (typeof mq.addListener === "function") {
      mq.addListener(update);
      return () => mq.removeListener?.(update);
    }
    return undefined;
  }, [maxWidthPx]);

  return isMobile;
}
