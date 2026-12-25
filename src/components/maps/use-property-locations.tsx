"use client";
import { useEffect, useMemo, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import Link from "next/link";
type Coordinate = { id: string; latitude: number; longitude: number };
type LocatedItem = {
  id: string;
  location: { latitude?: number | null; longitude?: number | null };
};
export function usePropertyLocations<T extends LocatedItem>(
  publicItems: readonly T[],
) {
  const [locations, setLocations] = useState<Coordinate[]>([]);
  const [access, setAccess] = useState<
    "loading" | "allowed" | "login" | "phone" | "error"
  >("loading");
  const ids = JSON.stringify(
    publicItems
      .filter(
        (p) => p.location.latitude == null || p.location.longitude == null,
      )
      .map((p) => p.id)
      .slice(0, 100),
  );
  useEffect(() => {
    const values = JSON.parse(ids) as string[];
    if (!values.length) {
      setAccess("allowed");
      return;
    }
    const controller = new AbortController();
    setAccess("loading");
    void fetch("/api/account/property-locations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ids: values }),
      cache: "no-store",
      signal: controller.signal,
    })
      .then(async (res) => {
        if (res.status === 401) {
          setAccess("login");
          return;
        }
        if (res.status === 403) {
          setAccess("phone");
          return;
        }
        if (!res.ok) throw new Error("Map access unavailable");
        const data = (await res.json()) as { items: Coordinate[] };
        setLocations(data.items);
        setAccess("allowed");
      })
      .catch((error) => {
        if (error instanceof Error && error.name === "AbortError") return;
        setAccess("error");
      });
    return () => controller.abort();
  }, [ids]);
  const items = useMemo(
    () =>
      publicItems.map((item) => {
        const found = locations.find((row) => row.id === item.id);
        return found
          ? {
              ...item,
              location: {
                ...item.location,
                latitude: found.latitude,
                longitude: found.longitude,
              },
            }
          : item;
      }),
    [publicItems, locations],
  );
  return { items, access };
}
export function PropertyMapAccessNotice({ access }: { access: string }) {
  const path = usePathname();
  const params = useSearchParams();
  const next = `${path}${params.size ? `?${params}` : ""}`;
  if (access === "allowed") return null;
  return (
    <div
      className="my-4 space-y-3 rounded-xl border border-border bg-warm/65 p-4 text-sm text-foreground"
      role="status"
    >
      <p className="text-muted-foreground">
        {access === "loading"
          ? "Checking access to property locations…"
          : access === "error"
            ? "Property locations could not be loaded. Please try again."
            : "Sign in and verify your phone to explore property locations on the map."}
      </p>
      {(access === "login" || access === "phone") && (
        <Link
          className="inline-flex h-10 items-center justify-center rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          href={
            access === "phone"
              ? `/complete-profile?next=${encodeURIComponent(next)}`
              : `/login?redirectTo=${encodeURIComponent(next)}`
          }
        >
          {access === "phone" ? "Verify phone" : "Sign In"}
        </Link>
      )}
    </div>
  );
}
