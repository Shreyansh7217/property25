"use client";

import * as React from "react";
import { useRouter } from "next/navigation";

type UserDetail = {
  id: string; fullName: string; email: string; phone: string | null; status: string; emailVerifiedAt: Date | string | null; phoneVerifiedAt: Date | string | null; createdAt: Date | string; lastLoginAt: Date | string | null;
  profile: { accountType: string; preferredCity: string | null } | null;
  ownerProfile: unknown; brokerProfile: Record<string, unknown> | null; builderProfile: Record<string, unknown> | null;
  roleAssignments: Array<{ id: string; role: string; status: string; assignedAt: Date | string; revokedAt: Date | string | null }>;
  businessVerification: Array<{ id: string; type: string; status: string; details: unknown; submittedAt: Date | string | null; reviewedAt: Date | string | null; decisionReason: string | null; reviewedBy: { id: string; fullName: string; email: string } | null }>;
  authSessions: Array<{ id: string; activeRole: string; createdAt: Date | string; lastSeenAt: Date | string; expiresAt: Date | string; userAgent: string | null }>;
};
const roles = ["BUYER", "TENANT", "OWNER", "BROKER", "ADMIN", "AGENCY_ADMIN", "BUILDER", "BUILDER_STAFF", "SUPPORT_STAFF", "MODERATOR", "SUPER_ADMIN"];

export function AdminUserDetail({ user, canManageRoles, canManageStatus, isSelf }: { user: UserDetail; canManageRoles: boolean; canManageStatus: boolean; isSelf: boolean }) {
  const router = useRouter();
  const [error, setError] = React.useState("");
  const [busy, setBusy] = React.useState("");
  const [statusMessage, setStatusMessage] = React.useState("");
  const verifiedTypes = new Set(user.businessVerification.filter((item) => item.status === "VERIFIED").map((item) => item.type));

  async function send(url: string, method: string, body: unknown, label: string) {
    setBusy(label); setError(""); setStatusMessage("");
    try {
      const response = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const result = await response.json() as { message?: string };
      if (!response.ok) throw new Error(result.message ?? "The update could not be saved.");
      setStatusMessage(label); router.refresh();
    } catch (reason) { setError(reason instanceof Error ? reason.message : "The update could not be saved."); }
    finally { setBusy(""); }
  }

  return <div className="space-y-5">
    <section className="rounded-xl border border-border bg-surface p-6 shadow-subtle"><div className="flex flex-wrap items-start justify-between gap-5"><div><p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent">User record · {user.id}</p><h2 className="mt-2 font-display text-2xl font-bold text-foreground">{user.fullName}</h2><p className="mt-1 text-sm text-muted-foreground">{user.email} · {user.phone ?? "No phone"}</p><div className="mt-3 flex flex-wrap gap-2"><span className="rounded-full border border-border bg-surface-muted px-3 py-1 text-xs font-semibold text-foreground">{user.status.replaceAll("_", " ")}</span><span className="rounded-full border border-border bg-surface-muted px-3 py-1 text-xs text-muted-foreground">{user.emailVerifiedAt ? "Email verified" : "Email unverified"}</span><span className="rounded-full border border-border bg-surface-muted px-3 py-1 text-xs text-muted-foreground">Account type: {user.profile?.accountType ?? "Legacy"}</span></div></div>{canManageStatus && !isSelf && (user.status === "ACTIVE" || user.status === "SUSPENDED") && <button disabled={busy !== ""} onClick={() => void send(`/api/admin/users/${encodeURIComponent(user.id)}/status`, "PUT", { status: user.status === "ACTIVE" ? "SUSPENDED" : "ACTIVE" }, user.status === "ACTIVE" ? "Account suspended." : "Account reactivated.")} className="h-10 rounded-lg border border-destructive/30 px-4 text-sm font-semibold text-destructive transition hover:bg-destructive/10 disabled:opacity-50">{user.status === "ACTIVE" ? "Suspend account" : "Reactivate account"}</button>}</div><dl className="mt-6 grid gap-4 border-t border-border pt-5 sm:grid-cols-3"><div><dt className="text-xs uppercase tracking-wide text-muted-foreground">Created</dt><dd className="mt-1 text-sm font-medium text-foreground">{new Date(user.createdAt).toLocaleString("en-IN")}</dd></div><div><dt className="text-xs uppercase tracking-wide text-muted-foreground">Last sign in</dt><dd className="mt-1 text-sm font-medium text-foreground">{user.lastLoginAt ? new Date(user.lastLoginAt).toLocaleString("en-IN") : "No sign-in recorded"}</dd></div><div><dt className="text-xs uppercase tracking-wide text-muted-foreground">Verified phone</dt><dd className="mt-1 text-sm font-medium text-foreground">{user.phoneVerifiedAt ? "Yes" : "No"}</dd></div></dl></section>

    <section className="rounded-xl border border-border bg-surface p-6 shadow-subtle"><div><p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent">Access control</p><h3 className="mt-1.5 font-display text-xl font-bold text-foreground">Platform roles</h3><p className="mt-1 text-sm text-muted-foreground">Broker and builder roles require an approved business verification.</p></div><div className="mt-5 grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3">{roles.map((role) => { const assignment = user.roleAssignments.find((item) => item.role === role); const enabled = assignment?.status === "ACTIVE"; const businessUnapproved = (role === "BROKER" || role === "BUILDER") && !verifiedTypes.has(role); return <label key={role} className="flex items-center gap-3 rounded-lg border border-border bg-background/40 p-3 text-sm transition hover:bg-surface-muted/40"><input type="checkbox" checked={enabled} disabled={!canManageRoles || isSelf || busy !== "" || businessUnapproved} onChange={(event) => void send(`/api/admin/users/${encodeURIComponent(user.id)}/roles`, "PUT", { role, assigned: event.target.checked }, `Role ${event.target.checked ? "granted" : "removed"}.`)} className="h-4 w-4 accent-accent" /><span className="flex-1 font-medium text-foreground">{role.replaceAll("_", " ")}</span>{assignment?.status === "PENDING_REVIEW" && <span className="text-[10px] font-semibold text-warning">Pending</span>}</label>; })}</div>{!canManageRoles && <p className="mt-4 text-xs text-muted-foreground">Only a super administrator can change platform roles.</p>}{isSelf && <p className="mt-4 text-xs text-muted-foreground">Self role changes are disabled.</p>}</section>

    <section className="rounded-xl border border-border bg-surface p-6 shadow-subtle"><p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent">Business approvals</p><h3 className="mt-1.5 font-display text-xl font-bold text-foreground">Verification records</h3>{user.businessVerification.length ? <div className="mt-5 space-y-4">{user.businessVerification.map((item) => <article key={item.id} className="rounded-xl border border-border p-4"><div className="flex flex-wrap justify-between gap-2"><p className="font-semibold text-foreground">{item.type} · {item.status.replaceAll("_", " ")}</p><p className="text-xs text-muted-foreground">Submitted {item.submittedAt ? new Date(item.submittedAt).toLocaleString("en-IN") : "not yet"}</p></div><pre className="mt-4 overflow-x-auto rounded-lg border border-border bg-surface-muted/60 p-4 text-xs leading-5 text-foreground">{JSON.stringify(item.details, null, 2)}</pre>{item.decisionReason && <p className="mt-3 text-sm text-muted-foreground">Decision note: {item.decisionReason}</p>}</article>)}</div> : <p className="mt-4 text-sm text-muted-foreground">No business verification record.</p>}</section>

    {user.authSessions.length > 0 && <section className="rounded-xl border border-border bg-surface p-6 shadow-subtle"><p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent">Active sessions</p><ul className="mt-4 divide-y divide-border">{user.authSessions.map((session) => <li key={session.id} className="py-3 first:pt-0"><p className="text-sm font-medium text-foreground">{session.activeRole} · last active {new Date(session.lastSeenAt).toLocaleString("en-IN")}</p><p className="mt-1 text-xs text-muted-foreground">{session.userAgent ?? "Unknown client"}</p></li>)}</ul></section>}
    {error && <p role="alert" className="rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">{error}</p>}{statusMessage && <p role="status" className="rounded-xl border border-success/30 bg-success/10 p-4 text-sm text-success">{statusMessage}</p>}
  </div>;
}
