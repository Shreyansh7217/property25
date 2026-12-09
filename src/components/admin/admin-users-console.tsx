"use client";

import * as React from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Search } from "lucide-react";
import { Badge } from "@/components/ui/badge";

type User = { id: string; fullName: string; email: string; phone: string | null; status: string; emailVerifiedAt: string | null; createdAt: string; lastLoginAt: string | null; roleAssignments: Array<{ role: string; status: string }>; businessVerification: Array<{ type: string; status: string; submittedAt: string | null; reviewedAt: string | null }> };

export function AdminUsersConsole() {
  const [users, setUsers] = React.useState<User[]>([]);
  const [query, setQuery] = React.useState("");
  const [status, setStatus] = React.useState("");
  const [role, setRole] = React.useState("");
  const [page, setPage] = React.useState(1);
  const [totalPages, setTotalPages] = React.useState(1);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState("");
  const firstLoad = React.useRef(false);

  const load = React.useCallback(async (nextPage: number) => {
    setLoading(true); setError("");
    const params = new URLSearchParams({ page: String(nextPage), pageSize: "25" });
    if (query.trim()) params.set("query", query.trim());
    if (status) params.set("status", status);
    if (role) params.set("role", role);
    try {
      const response = await fetch(`/api/admin/users?${params.toString()}`, { cache: "no-store" });
      const result = await response.json() as { users?: User[]; totalPages?: number; message?: string };
      if (!response.ok) throw new Error(result.message ?? "User accounts could not be loaded.");
      setUsers(result.users ?? []); setTotalPages(result.totalPages ?? 1); setPage(nextPage);
    } catch (reason) { setError(reason instanceof Error ? reason.message : "User accounts could not be loaded."); }
    finally { setLoading(false); }
  }, [query, status, role]);
  React.useEffect(() => {
    if (firstLoad.current) return;
    firstLoad.current = true;
    void load(1);
  }, [load]);

  return <section className="rounded-xl border border-border bg-surface p-5 shadow-subtle sm:p-6">
    <form onSubmit={(event) => { event.preventDefault(); void load(1); }} className="grid gap-3 md:grid-cols-[minmax(0,1fr)_180px_180px_auto]">
      <label className="relative"><span className="sr-only">Search users</span><Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Name, email, phone or account ID" className="h-10 w-full rounded-lg border border-input bg-surface pl-9 pr-3 text-sm text-foreground outline-none focus:border-accent" /></label>
      <select aria-label="Filter by account status" value={status} onChange={(event) => setStatus(event.target.value)} className="h-10 rounded-lg border border-input bg-surface px-3 text-sm text-foreground outline-none focus:border-accent"><option value="">All statuses</option>{["ACTIVE", "PENDING_VERIFICATION", "SUSPENDED", "DEACTIVATED"].map((value) => <option key={value} value={value}>{value.replaceAll("_", " ")}</option>)}</select>
      <select aria-label="Filter by role" value={role} onChange={(event) => setRole(event.target.value)} className="h-10 rounded-lg border border-input bg-surface px-3 text-sm text-foreground outline-none focus:border-accent"><option value="">All roles</option>{["BUYER", "TENANT", "OWNER", "BROKER", "ADMIN", "AGENCY_ADMIN", "BUILDER", "BUILDER_STAFF", "SUPPORT_STAFF", "MODERATOR", "SUPER_ADMIN"].map((value) => <option key={value}>{value}</option>)}</select>
      <button className="h-10 rounded-lg bg-accent px-5 text-sm font-semibold text-accent-foreground shadow-subtle transition hover:bg-[#1D4ED8]">Search</button>
    </form>
    {error && <p role="alert" className="mt-5 rounded-xl border border-destructive/30 bg-destructive/10 p-3.5 text-sm text-destructive">{error}</p>}
    <div className="mt-6 overflow-x-auto rounded-xl border border-border"><table className="w-full min-w-[720px] border-collapse text-left text-sm"><thead className="bg-surface-muted/60 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground"><tr className="border-b border-border"><th className="px-4 py-3">Account</th><th className="px-4 py-3">Roles</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Business review</th><th className="px-4 py-3">Created</th><th className="px-4 py-3 text-right">Action</th></tr></thead><tbody className="divide-y divide-border">{users.map((user) => <tr key={user.id} className="transition-colors hover:bg-surface-muted/40"><td className="px-4 py-3.5"><p className="font-semibold text-foreground">{user.fullName}</p><p className="mt-0.5 text-xs text-muted-foreground">{user.email}</p><p className="mt-0.5 text-[11px] text-muted-foreground/80">{user.phone ?? "No phone"}</p></td><td className="px-4 py-3.5"><div className="flex max-w-52 flex-wrap gap-1">{user.roleAssignments.filter((item) => item.status === "ACTIVE").map((item) => <Badge key={item.role} variant="secondary" className="text-[11px]">{item.role}</Badge>)}</div></td><td className="px-4 py-3.5"><Badge variant={user.status === "ACTIVE" ? "success" : "outline"}>{user.status.replaceAll("_", " ")}</Badge><p className="mt-1.5 text-xs text-muted-foreground">{user.emailVerifiedAt ? "Email verified" : "Email pending"}</p></td><td className="px-4 py-3.5">{user.businessVerification.length ? user.businessVerification.map((item) => <p key={item.type} className="text-xs text-foreground">{item.type}: {item.status.replaceAll("_", " ")}</p>) : <span className="text-muted-foreground">—</span>}</td><td className="px-4 py-3.5 text-xs text-muted-foreground">{new Intl.DateTimeFormat("en-IN", { dateStyle: "medium" }).format(new Date(user.createdAt))}</td><td className="px-4 py-3.5 text-right"><Link href={`/admin/users/${encodeURIComponent(user.id)}`} className="font-semibold text-accent hover:underline">Manage</Link></td></tr>)}</tbody></table></div>
    {!loading && users.length === 0 && <p className="py-12 text-center text-sm text-muted-foreground">No accounts match these filters.</p>}
    {loading && <p className="py-8 text-center text-sm text-muted-foreground">Loading account records…</p>}
    <div className="mt-5 flex items-center justify-between border-t border-border pt-4 text-sm"><span className="text-xs text-muted-foreground">Page {page} of {totalPages}</span><div className="flex gap-2"><button disabled={page <= 1 || loading} onClick={() => void load(page - 1)} className="inline-flex h-9 items-center gap-1 rounded-lg border border-border px-3 text-xs font-semibold text-foreground disabled:opacity-40"><ChevronLeft className="h-4 w-4" /> Previous</button><button disabled={page >= totalPages || loading} onClick={() => void load(page + 1)} className="inline-flex h-9 items-center gap-1 rounded-lg border border-border px-3 text-xs font-semibold text-foreground disabled:opacity-40">Next <ChevronRight className="h-4 w-4" /></button></div></div>
  </section>;
}
