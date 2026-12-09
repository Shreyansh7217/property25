"use client";
import Link from "next/link";
import { SignOutButton } from "@/components/dashboard/sign-out-button";
export function AccountMenu({
  name,
  destination,
}: {
  name: string;
  destination: string;
}) {
  const viewer = destination.startsWith("/properties") || destination.startsWith("/property/") || destination.startsWith("/complete-profile");
  return (
    <details className="relative text-sm">
      <summary className="flex cursor-pointer list-none items-center gap-2 rounded-xl border px-3 py-2">
        <span
          aria-hidden
          className="flex h-7 w-7 items-center justify-center rounded-full bg-[#6B1D2F] text-xs font-semibold text-white"
        >
          {name.trim().slice(0, 1).toUpperCase()}
        </span>
        <span className="max-w-[120px] truncate">{name}</span>
      </summary>
      <div className="absolute right-0 z-50 mt-2 w-56 space-y-2 rounded-xl border bg-white p-3 shadow-xl">
        <Link
          className="block rounded-lg p-2 hover:bg-stone-50"
          href={destination}
        >
          {viewer ? "Browse properties" : "Dashboard"}
        </Link>
        {!viewer && <Link
          className="block rounded-lg p-2 hover:bg-stone-50"
          href="/dashboard/profile"
        >
          Profile
        </Link>}
        <Link
          className="block rounded-lg p-2 hover:bg-stone-50"
          href={viewer ? "/contact" : "/dashboard/support"}
        >
          Help & Support
        </Link>
        <SignOutButton />
      </div>
    </details>
  );
}
