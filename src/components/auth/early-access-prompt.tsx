"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import { usePathname, useSearchParams } from "next/navigation";
import type { LaunchWaitlistGate as LaunchWaitlistGateType } from "@/components/auth/launch-waitlist-gate";
import { LAUNCH_WAITLIST_OPEN_EVENT } from "@/lib/constants/launch-waitlist";

// The dialog and its form are on every public page but rarely opened, so they load after the page.
const LaunchWaitlistGate = dynamic(
  () => import("@/components/auth/launch-waitlist-gate").then((module) => module.LaunchWaitlistGate),
  { ssr: false }
);

/**
 * Pages for people who list property, the audience the onboarding offer is written for. Broker and
 * owner profiles (`/broker/<id>`, `/owner/<id>`) are left out: buyers read those.
 */
const ADVERTISER_PATHS = ["/post-property", "/broker/onboarding", "/pricing"];

export function isAdvertiserPath(pathname: string) {
  return ADVERTISER_PATHS.some((path) => pathname === path || pathname.startsWith(`${path}/`));
}

/**
 * The offer opens by itself only on advertiser pages. Elsewhere it waits to be asked for: the
 * homepage offer section, "Register" buttons and `?register=1` links all still open it.
 */
export function EarlyAccessPrompt(
  props: Omit<React.ComponentProps<typeof LaunchWaitlistGateType>, "autoOpen" | "openRequested" | "onListening">
) {
  const autoOpen = isAdvertiserPath(usePathname());
  const registerRequested = useSearchParams()?.get("register") === "1";
  const { enabled } = props;
  const [load, setLoad] = React.useState(false);
  const [openRequested, setOpenRequested] = React.useState(false);
  const listeningRef = React.useRef(false);
  const onListening = React.useCallback(() => {
    listeningRef.current = true;
  }, []);

  React.useEffect(() => {
    if (!enabled) return;
    // A click that comes before the dialog has loaded is kept, and opens it on arrival.
    const keepRequest = () => {
      if (listeningRef.current) return;
      setOpenRequested(true);
      setLoad(true);
    };
    window.addEventListener(LAUNCH_WAITLIST_OPEN_EVENT, keepRequest);
    let cancel = () => {};
    if (autoOpen || registerRequested) {
      setLoad(true);
    } else if (typeof window.requestIdleCallback === "function") {
      const idle = window.requestIdleCallback(() => setLoad(true), { timeout: 5_000 });
      cancel = () => window.cancelIdleCallback(idle);
    } else {
      const timer = window.setTimeout(() => setLoad(true), 2_000);
      cancel = () => window.clearTimeout(timer);
    }
    return () => {
      window.removeEventListener(LAUNCH_WAITLIST_OPEN_EVENT, keepRequest);
      cancel();
    };
  }, [autoOpen, enabled, registerRequested]);

  if (!enabled || !load) return null;
  return (
    <LaunchWaitlistGate {...props} autoOpen={autoOpen} openRequested={openRequested} onListening={onListening} />
  );
}
