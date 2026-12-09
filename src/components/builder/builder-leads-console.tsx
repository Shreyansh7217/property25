"use client";

import * as React from "react";
import { Mail, MessageSquareText, Phone, Search, ShieldAlert } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import type { listBuilderProjectLeads } from "@/modules/builder/service";

export type BuilderLeadsData = Awaited<ReturnType<typeof listBuilderProjectLeads>>;

export function BuilderLeadsConsole({
  initialData,
}: {
  initialData: BuilderLeadsData;
}) {
  const [data, setData] = React.useState(initialData);
  const [projectId, setProjectId] = React.useState("ALL");
  const [q, setQ] = React.useState("");
  const [busy, setBusy] = React.useState(false);

  async function refresh(overrides?: { projectId?: string; q?: string }) {
    setBusy(true);
    try {
      const params = new URLSearchParams();
      const nextProj = overrides?.projectId ?? projectId;
      const nextQ = overrides?.q ?? q;
      if (nextProj !== "ALL") params.set("projectId", nextProj);
      if (nextQ.trim()) params.set("q", nextQ.trim());
      const res = await fetch(`/api/builder/leads?${params.toString()}`, { cache: "no-store" });
      if (res.ok) setData(await res.json());
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-border bg-surface p-5 shadow-subtle sm:p-6">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent">
          {data.organizationName} · Project Enquiries
        </p>
        <h1 className="mt-1 font-display text-2xl font-bold text-foreground">
          Authorized Project Leads ({data.totalCount})
        </h1>
        <p className="mt-1 text-xs text-muted-foreground">
          Enquiries strictly scoped to projects and listings owned by {data.organizationName}.
          Buyer contact lines are gated by consent and role permissions.
        </p>
      </div>

      {data.isReadOnlyViewer ? (
        <div className="flex items-center gap-2 rounded-xl border border-amber-500/35 bg-amber-500/10 px-4 py-3 text-xs font-medium text-amber-800 dark:text-amber-300">
          <ShieldAlert className="h-4 w-4 shrink-0" />
          <span>Read-only Viewer role: buyer phone numbers and emails are masked.</span>
        </div>
      ) : null}

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-[200px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search enquiries..."
            className="w-full rounded-lg border border-border bg-surface py-2 pl-9 pr-3 text-xs"
          />
        </div>
        <select
          aria-label="Filter leads by project"
          value={projectId}
          onChange={(e) => {
            setProjectId(e.target.value);
            void refresh({ projectId: e.target.value });
          }}
          className="rounded-lg border border-border bg-surface px-3 py-2 text-xs"
        >
          <option value="ALL">All Authorized Projects</option>
          {data.projects.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
        <Button type="button" size="sm" variant="outline" disabled={busy} onClick={() => void refresh()}>
          Apply
        </Button>
      </div>

      {data.items.length === 0 ? (
        <Card className="border-border bg-surface p-8 text-center shadow-subtle">
          <MessageSquareText className="mx-auto h-10 w-10 text-muted-foreground/60" />
          <h2 className="mt-3 font-display text-lg font-bold">No Project Enquiries Yet</h2>
          <p className="mt-1 text-xs text-muted-foreground">
            Genuine buyer enquiries submitted on {data.organizationName} projects and units appear here.
          </p>
        </Card>
      ) : (
        <div className="space-y-3">
          {data.items.map((lead) => (
            <Card key={lead.id} className="border-border bg-surface shadow-subtle">
              <CardContent className="space-y-2 p-4 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-foreground">{lead.contactName}</span>
                    <Badge variant="outline" className="text-[10px]">
                      {lead.status}
                    </Badge>
                    <Badge variant="secondary" className="text-[10px]">
                      {lead.intent.replaceAll("_", " ")}
                    </Badge>
                  </div>
                  <span className="text-[11px] text-muted-foreground">
                    {new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short" }).format(
                      new Date(lead.createdAt)
                    )}
                  </span>
                </div>
                <p className="font-medium text-accent">
                  {lead.projectName ?? lead.propertyTitle ?? "Developer Enquiry"}
                </p>
                <p className="text-muted-foreground">{lead.message}</p>
                <div className="flex flex-wrap gap-4 border-t border-border pt-2 text-[11px] text-muted-foreground">
                  <span className="inline-flex items-center gap-1">
                    <Phone className="h-3 w-3 text-accent" />
                    {lead.contactPhone ?? "Protected / Masked"}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Mail className="h-3 w-3 text-accent" />
                    {lead.contactEmail ?? "Protected / Masked"}
                  </span>
                  <span>Consent: {lead.consentAccepted ? "Recorded" : "Not Recorded"}</span>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
