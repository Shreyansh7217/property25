"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import type { PlatformRoleType } from "@/types";

function destination(role: PlatformRoleType) {
  if (role === "ADMIN" || role === "SUPER_ADMIN") return "/admin";
  if (role === "OWNER" || role === "BROKER" || role === "BUILDER" || role === "TENANT") return `/dashboard/${role.toLowerCase()}`;
  return "/dashboard/buyer";
}

export function RoleSwitcher({ roles, activeRole }: { roles: readonly PlatformRoleType[]; activeRole: PlatformRoleType | null }) {
  const router = useRouter();
  const [error, setError] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  if (roles.length < 2) return null;
  async function change(role: PlatformRoleType) {
    if (role === activeRole) return;
    setBusy(true); setError("");
    try {
      const response = await fetch("/api/account/role", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ role }) });
      const result = await response.json() as { message?: string };
      if (!response.ok) throw new Error(result.message ?? "That role could not be selected.");
      router.push(destination(role)); router.refresh();
    } catch (reason) { setError(reason instanceof Error ? reason.message : "That role could not be selected."); }
    finally { setBusy(false); }
  }
  return <div className="border-t border-border p-4"><label className="block text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Switch workspace<select aria-label="Switch workspace role" disabled={busy} value={activeRole ?? roles[0]} onChange={(event) => void change(event.target.value as PlatformRoleType)} className="mt-2 h-9 w-full rounded-lg border border-input bg-surface px-3 text-sm font-medium normal-case tracking-normal text-foreground outline-none focus:border-accent"><option value="">Choose role</option>{roles.map((role) => <option key={role} value={role}>{role.replaceAll("_", " ")}</option>)}</select></label>{error && <p role="alert" className="mt-2 text-xs text-destructive">{error}</p>}</div>;
}
