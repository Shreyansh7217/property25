"use client";

import * as React from "react";
import { usePathname } from "next/navigation";

function rateMetric(
  name: "LCP" | "INP" | "CLS" | "TTFB" | "FCP",
  value: number
): "good" | "needs-improvement" | "poor" {
  if (name === "LCP") {
    return value <= 2500 ? "good" : value <= 4000 ? "needs-improvement" : "poor";
  }
  if (name === "INP") {
    return value <= 200 ? "good" : value <= 500 ? "needs-improvement" : "poor";
  }
  if (name === "CLS") {
    return value <= 0.1 ? "good" : value <= 0.25 ? "needs-improvement" : "poor";
  }
  if (name === "TTFB") {
    return value <= 800 ? "good" : value <= 1800 ? "needs-improvement" : "poor";
  }
  return value <= 1800 ? "good" : value <= 3000 ? "needs-improvement" : "poor";
}

function sendVitalPayload(payload: {
  name: "LCP" | "INP" | "CLS" | "TTFB" | "FCP";
  value: number;
  rating: "good" | "needs-improvement" | "poor";
  pathname: string;
}) {
  try {
    const body = JSON.stringify(payload);
    if (typeof navigator !== "undefined" && typeof navigator.sendBeacon === "function") {
      const blob = new Blob([body], { type: "application/json" });
      navigator.sendBeacon("/api/monitoring/vitals", blob);
      return;
    }
    void fetch("/api/monitoring/vitals", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
      keepalive: true,
    }).catch(() => undefined);
  } catch {
    // Never interrupt client execution
  }
}

export function WebVitalsReporter() {
  const pathname = usePathname() || "/";
  const reportedRef = React.useRef<Set<string>>(new Set());

  React.useEffect(() => {
    if (
      typeof window === "undefined" ||
      typeof PerformanceObserver === "undefined"
    ) {
      return;
    }

    const reportOncePerPath = (
      name: "LCP" | "INP" | "CLS" | "TTFB" | "FCP",
      value: number
    ) => {
      if (!Number.isFinite(value) || value < 0) return;
      const key = `${pathname}:${name}`;
      if (reportedRef.current.has(key)) return;
      reportedRef.current.add(key);
      sendVitalPayload({
        name,
        value: Number(value.toFixed(name === "CLS" ? 4 : 1)),
        rating: rateMetric(name, value),
        pathname,
      });
    };

    try {
      const navEntries = performance.getEntriesByType("navigation") as PerformanceNavigationTiming[];
      const nav = navEntries[0];
      if (nav && nav.responseStart > 0) {
        reportOncePerPath("TTFB", nav.responseStart);
      }
    } catch {
      // Ignore unsupported navigation timing
    }

    const observers: PerformanceObserver[] = [];

    try {
      const lcpObserver = new PerformanceObserver((entryList) => {
        const entries = entryList.getEntries();
        const last = entries[entries.length - 1];
        if (last && last.startTime > 0) {
          reportOncePerPath("LCP", last.startTime);
        }
      });
      lcpObserver.observe({ type: "largest-contentful-paint", buffered: true });
      observers.push(lcpObserver);
    } catch {
      // Unsupported observer type in test/legacy browser
    }

    let clsValue = 0;
    try {
      const clsObserver = new PerformanceObserver((entryList) => {
        for (const entry of entryList.getEntries() as Array<
          PerformanceEntry & { hadRecentInput?: boolean; value?: number }
        >) {
          if (!entry.hadRecentInput && typeof entry.value === "number") {
            clsValue += entry.value;
          }
        }
      });
      clsObserver.observe({ type: "layout-shift", buffered: true });
      observers.push(clsObserver);
    } catch {
      // Ignore
    }

    const onVisibilityChange = () => {
      if (document.visibilityState === "hidden") {
        reportOncePerPath("CLS", clsValue);
      }
    };
    document.addEventListener("visibilitychange", onVisibilityChange);

    return () => {
      document.removeEventListener("visibilitychange", onVisibilityChange);
      for (const obs of observers) {
        try {
          obs.disconnect();
        } catch {
          // Ignore
        }
      }
    };
  }, [pathname]);

  return null;
}
