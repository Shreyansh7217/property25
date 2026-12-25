"use client";

import * as React from "react";
import { usePathname, useSearchParams } from "next/navigation";

const NAV_START_EVENT = "p25:navigation-start";
const NAV_COMPLETE_EVENT = "p25:navigation-complete";

/**
 * Trigger the global Burgundy Prime route progress bar immediately on
 * programmatic navigations (`router.push`) or intentional property clicks.
 */
export function startNavigationProgress(targetHref?: string): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(
    new CustomEvent(NAV_START_EVENT, { detail: { targetHref } })
  );
}

/**
 * Explicitly complete/clear the global route progress bar when a navigation
 * is cancelled, fails, or finishes inline.
 */
export function completeNavigationProgress(): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(NAV_COMPLETE_EVENT));
}

function isSamePageNavigation(url: URL): boolean {
  if (typeof window === "undefined") return true;
  const current = new URL(window.location.href);
  return (
    url.origin === current.origin &&
    url.pathname === current.pathname &&
    url.search === current.search
  );
}

function isInternalNavigableAnchor(anchor: HTMLAnchorElement): URL | null {
  if (typeof window === "undefined") return null;
  const hrefAttr = anchor.getAttribute("href");
  if (!hrefAttr || hrefAttr.startsWith("#")) return null;
  if (
    hrefAttr.startsWith("mailto:") ||
    hrefAttr.startsWith("tel:") ||
    hrefAttr.startsWith("javascript:")
  ) {
    return null;
  }
  if (anchor.hasAttribute("download")) return null;
  const target = anchor.getAttribute("target");
  if (target && target !== "_self") return null;

  try {
    const parsed = new URL(anchor.href, window.location.href);
    if (parsed.origin !== window.location.origin) return null;
    if (isSamePageNavigation(parsed)) return null;
    return parsed;
  } catch {
    return null;
  }
}

/**
 * Property25 Global Route Navigation Progress Bar.
 *
 * Design specification:
 * - Fixed top-of-viewport 2.5px bar in Burgundy Prime (#6B0F29)
 * - GPU-accelerated `scaleX` transition (zero CLS / zero layout shift)
 * - No glow, no fake percentage counter, no blocking full-screen overlay
 * - Starts immediately on internal link clicks or `startNavigationProgress()`
 * - Completes immediately on Next.js App Router pathname/search change,
 *   browser back/forward (`popstate`), explicit completion, or safety timeout
 */
export function GlobalNavigationProgress() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const routeKey = `${pathname}?${searchParams?.toString() ?? ""}`;

  const [visible, setVisible] = React.useState(false);
  const [progress, setProgress] = React.useState(0);
  const activeRef = React.useRef(false);
  const trickleTimerRef = React.useRef<number | null>(null);
  const finishTimerRef = React.useRef<number | null>(null);
  const safetyTimerRef = React.useRef<number | null>(null);
  const previousRouteKeyRef = React.useRef(routeKey);

  const clearTimers = React.useCallback(() => {
    if (trickleTimerRef.current !== null) {
      window.clearInterval(trickleTimerRef.current);
      trickleTimerRef.current = null;
    }
    if (finishTimerRef.current !== null) {
      window.clearTimeout(finishTimerRef.current);
      finishTimerRef.current = null;
    }
    if (safetyTimerRef.current !== null) {
      window.clearTimeout(safetyTimerRef.current);
      safetyTimerRef.current = null;
    }
  }, []);

  const finish = React.useCallback(() => {
    if (!activeRef.current) return;
    activeRef.current = false;
    clearTimers();
    setProgress(1);
    finishTimerRef.current = window.setTimeout(() => {
      setVisible(false);
      setProgress(0);
    }, 200);
  }, [clearTimers]);

  const start = React.useCallback(() => {
    clearTimers();
    activeRef.current = true;
    setVisible(true);
    setProgress((prev) => (prev > 0.18 && prev < 0.7 ? prev : 0.18));

    // Smooth asymptotic advance up to 88% while awaiting server payload
    trickleTimerRef.current = window.setInterval(() => {
      setProgress((prev) => {
        if (prev >= 0.88) return prev;
        const remaining = 0.9 - prev;
        return Number(Math.min(0.88, prev + Math.max(0.015, remaining * 0.18)).toFixed(3));
      });
    }, 220);

    // Failsafe clear if a click handler cancelled navigation without route change
    safetyTimerRef.current = window.setTimeout(() => {
      finish();
    }, 15000);
  }, [clearTimers, finish]);

  // Complete immediately whenever App Router resolves a new route or query
  React.useEffect(() => {
    if (previousRouteKeyRef.current !== routeKey) {
      previousRouteKeyRef.current = routeKey;
      finish();
    }
  }, [routeKey, finish]);

  React.useEffect(() => {
    const handleStartEvent = () => start();
    const handleCompleteEvent = () => finish();

    const handleDocumentClick = (event: MouseEvent) => {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }
      const target = event.target as HTMLElement | null;
      const anchor = target?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!anchor) return;
      if (!isInternalNavigableAnchor(anchor)) return;
      start();
    };

    const handlePopState = () => {
      // Browser back/forward completes promptly on route settle
      start();
    };

    window.addEventListener(NAV_START_EVENT, handleStartEvent);
    window.addEventListener(NAV_COMPLETE_EVENT, handleCompleteEvent);
    window.addEventListener("popstate", handlePopState);
    document.addEventListener("click", handleDocumentClick, { capture: true });

    return () => {
      clearTimers();
      window.removeEventListener(NAV_START_EVENT, handleStartEvent);
      window.removeEventListener(NAV_COMPLETE_EVENT, handleCompleteEvent);
      window.removeEventListener("popstate", handlePopState);
      document.removeEventListener("click", handleDocumentClick, { capture: true });
    };
  }, [clearTimers, finish, start]);

  if (!visible) return null;

  return (
    <div
      data-testid="global-navigation-progress"
      role="progressbar"
      aria-label="Page navigation in progress"
      aria-busy="true"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(progress * 100)}
      className="pointer-events-none fixed inset-x-0 top-0 z-[120] h-[2.5px] overflow-hidden bg-primary/10"
    >
      <div
        className="h-full w-full origin-left bg-primary transition-transform duration-200 ease-out motion-reduce:transition-none"
        style={{ transform: `scaleX(${progress})` }}
      />
    </div>
  );
}
