"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";

type Verification = { id: string; type: string; status: string; submittedAt: Date | string | null; details: unknown; user: { id: string; fullName: string; email: string; phone: string | null } };

export function BusinessVerificationConsole({ initialItems }: { initialItems: Verification[] }) {
  const router = useRouter();
  const [items, setItems] = React.useState(initialItems);
  const [reasons, setReasons] = React.useState<Record<string, string>>({});
  const [busy, setBusy] = React.useState("");
  const [error, setError] = React.useState("");
  const [notice, setNotice] = React.useState("");
  async function decide(item: Verification, decision: "VERIFIED" | "REJECTED" | "SUSPENDED") {
    const reason = reasons[item.id] ?? "";
    setBusy(item.id); setError(""); setNotice("");
    try {
      const response = await fetch(`/api/admin/verifications/${encodeURIComponent(item.id)}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ decision, reason }) });
      const result = await response.json() as { message?: string };
      if (!response.ok) throw new Error(result.message ?? "This review decision could not be saved.");
      setItems((current) => current.filter((candidate) => candidate.id !== item.id));
      setNotice(`${item.type} application ${decision.toLowerCase()}.`);
      router.refresh();
    } catch (cause) { setError(cause instanceof Error ? cause.message : "This review decision could not be saved."); }
    finally { setBusy(""); }
  }
  return <div className="space-y-5">{notice && <p role="status" className="rounded-xl border border-success/30 bg-success/10 p-4 text-sm text-success">{notice}</p>}{error && <p role="alert" className="rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">{error}</p>}{items.length === 0 ? <EmptyState icon={ShieldCheck} badge="Compliance Queue" title="No applications are waiting" description="Pending broker and builder submissions will appear here for administrator verification." /> : items.map((item) => <article key={item.id} className="rounded-xl border border-border bg-surface p-6 shadow-subtle"><div className="flex flex-wrap items-start justify-between gap-4"><div><p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent">{item.type} application</p><h2 className="mt-1.5 font-display text-xl font-bold text-foreground">{item.user.fullName}</h2><p className="mt-1 text-sm text-muted-foreground">{item.user.email} · {item.user.phone ?? "No phone"}</p><p className="mt-2 text-xs text-muted-foreground">Submitted {item.submittedAt ? new Date(item.submittedAt).toLocaleString("en-IN") : "—"} · Account {item.user.id}</p></div><Badge variant="warning">Pending review</Badge></div><pre className="mt-5 overflow-x-auto rounded-lg border border-border bg-surface-muted/60 p-4 text-xs leading-5 text-foreground">{JSON.stringify(item.details, null, 2)}</pre><label className="mt-5 block space-y-1.5 text-sm font-medium text-foreground"><span>Decision note (required for rejection or suspension)</span><textarea value={reasons[item.id] ?? ""} onChange={(event) => setReasons((current) => ({ ...current, [item.id]: event.target.value }))} rows={3} maxLength={1000} className="w-full rounded-lg border border-input bg-surface px-3.5 py-2.5 text-sm outline-none focus:border-accent" placeholder="Record a clear reason for a negative decision." /></label><div className="mt-4 flex flex-wrap gap-3"><button disabled={busy === item.id} onClick={() => void decide(item, "VERIFIED")} className="h-10 rounded-lg bg-accent px-4 text-sm font-semibold text-accent-foreground transition hover:bg-[#1D4ED8] disabled:opacity-50">Approve and grant role</button><button disabled={busy === item.id || (reasons[item.id] ?? "").trim().length < 8} onClick={() => void decide(item, "REJECTED")} className="h-10 rounded-lg border border-destructive/30 px-4 text-sm font-semibold text-destructive transition hover:bg-destructive/10 disabled:opacity-40">Reject</button><button disabled={busy === item.id || (reasons[item.id] ?? "").trim().length < 8} onClick={() => void decide(item, "SUSPENDED")} className="h-10 rounded-lg border border-border px-4 text-sm font-semibold text-foreground transition hover:bg-surface-muted disabled:opacity-40">Suspend</button></div></article>)}</div>;
}
