"use client";

import * as React from "react";

type Session = { id: string; activeRole: string; persistent: boolean; createdAt: string; lastSeenAt: string; expiresAt: string; userAgent: string | null; current: boolean };

function date(value: string) { return new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value)); }

export function SessionManager() {
  const [sessions, setSessions] = React.useState<Session[]>([]);
  const [error, setError] = React.useState("");
  const [busy, setBusy] = React.useState("");
  const [loaded, setLoaded] = React.useState(false);

  async function refresh() {
    const response = await fetch("/api/account/sessions", { cache: "no-store" });
    const result = await response.json() as { sessions?: Session[]; message?: string };
    if (!response.ok) throw new Error(result.message ?? "Sessions could not be loaded.");
    setSessions(result.sessions ?? []);
  }
  React.useEffect(() => { void refresh().catch((reason: unknown) => setError(reason instanceof Error ? reason.message : "Sessions could not be loaded.")).finally(() => setLoaded(true)); }, []);

  async function revoke(session: Session) {
    setBusy(session.id); setError("");
    try {
      const response = await fetch(`/api/account/sessions/${encodeURIComponent(session.id)}`, { method: "DELETE" });
      const result = await response.json() as { message?: string; currentSessionRevoked?: boolean };
      if (!response.ok) throw new Error(result.message ?? "This session could not be revoked.");
      if (result.currentSessionRevoked) { window.location.assign("/login"); return; }
      await refresh();
    } catch (reason) { setError(reason instanceof Error ? reason.message : "This session could not be revoked."); }
    finally { setBusy(""); }
  }

  return <section className="rounded-2xl border border-border bg-surface p-6 shadow-subtle sm:p-8"><p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent">Security</p><h2 className="mt-1.5 font-display text-2xl font-bold text-foreground">Active sessions</h2><p className="mt-1.5 text-sm text-muted-foreground">Review signed-in devices and end a session you no longer use.</p>{error && <p role="alert" className="mt-5 rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">{error}</p>}{!loaded ? <p className="mt-6 text-sm text-muted-foreground">Loading sessions…</p> : sessions.length ? <ul className="mt-6 divide-y divide-border">{sessions.map((session) => <li key={session.id} className="flex flex-col justify-between gap-4 py-5 first:pt-0 sm:flex-row sm:items-center"><div><div className="flex flex-wrap items-center gap-2"><p className="font-semibold text-foreground">{session.current ? "This device" : session.userAgent?.slice(0, 110) || "Browser session"}</p>{session.current && <span className="rounded-full border border-success/30 bg-success/10 px-2.5 py-0.5 text-xs font-semibold text-success">Current</span>}</div><p className="mt-1 text-sm text-muted-foreground">Last active {date(session.lastSeenAt)} · {session.activeRole} role · expires {date(session.expiresAt)}</p></div><button onClick={() => void revoke(session)} disabled={busy === session.id} className="self-start rounded-lg border border-border px-3.5 py-2 text-sm font-semibold text-foreground transition hover:border-destructive/40 hover:bg-destructive/10 hover:text-destructive disabled:opacity-50 sm:self-auto">{busy === session.id ? "Ending…" : "End session"}</button></li>)}</ul> : <p className="mt-6 rounded-xl border border-dashed border-border bg-surface-muted/40 p-5 text-sm text-muted-foreground">There are no active sessions for this account.</p>}</section>;
}
