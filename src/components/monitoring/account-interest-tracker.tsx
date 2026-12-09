"use client";
import { useEffect } from "react";
import { usePathname, useSearchParams } from "next/navigation";
export async function trackAccountInterest(input: unknown) {
  try {
    const res = await fetch("/api/account/activity", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    });
    if (!res.ok)
      console.warn("Account activity could not be recorded", res.status);
  } catch {
    console.warn("Account activity is temporarily unavailable");
  }
}
export function AccountInterestTracker({ enabled }: { enabled: boolean }) {
  const path = usePathname();
  const query = useSearchParams();
  useEffect(() => {
    if (!enabled || !["/search", "/properties"].includes(path)) return;
    const purpose = (
      query.get("purpose") ??
      query.get("intent") ??
      ""
    ).toUpperCase();
    const input = {
      event: "SEARCH",
      ...(query.get("q") ? { q: query.get("q")!.slice(0, 120) } : {}),
      ...(query.get("city") ? { city: query.get("city")!.slice(0, 100) } : {}),
      ...(query.get("type") ? { type: query.get("type")!.slice(0, 100) } : {}),
      ...(["BUY", "RENT", "LEASE"].includes(purpose) ? { purpose } : {}),
    };
    void trackAccountInterest(input);
  }, [enabled, path, query]);
  return null;
}
