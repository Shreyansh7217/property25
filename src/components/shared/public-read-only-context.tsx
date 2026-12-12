"use client";

import * as React from "react";
import { LAUNCH_WAITLIST_OPEN_EVENT } from "@/lib/constants/launch-waitlist";

const PublicReadOnlyContext = React.createContext(false);

export function PublicReadOnlyProvider({
  enabled,
  children,
}: {
  enabled: boolean;
  children: React.ReactNode;
}) {
  return (
    <PublicReadOnlyContext.Provider value={enabled}>
      {children}
    </PublicReadOnlyContext.Provider>
  );
}

export function usePublicReadOnly() {
  return React.useContext(PublicReadOnlyContext);
}

export function openLaunchRegistration() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(LAUNCH_WAITLIST_OPEN_EVENT));
  }
}
