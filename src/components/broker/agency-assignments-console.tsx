"use client";

import * as React from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { CheckCircle2, ClipboardList, History, Loader2, Search, ShieldAlert, UserCheck } from "lucide-react";
import { DashboardPageHeader } from "@/components/broker/broker-dashboard-primitives";
import { PropertyStatusBadge } from "@/components/property/property-status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatIndianPrice } from "@/lib/utils/format";
import type { ListingStatusValue } from "@/validations/property";

export interface AgencyAssignmentsData {
  agencyId: string;
  agencyName: string;
  canAssign: boolean;
  properties: Array<{
    id: string;
    slug: string;
    referenceCode: string;
    title: string;
    status: string;
    price: number;
    city: string;
    locality: string;
    coverImageUrl: string | null;
    activeAssignment: {
      id: string;
      assignedToUserId: string;
      assignedToName: string;
      assignedToEmail: string;
      note: string | null;
      assignedAt: string;
    } | null;
  }>;
  eligibleAgents: Array<{
    userId: string;
    fullName: string;
    email: string;
    role: string;
    roleLabel: string;
  }>;
  history: Array<{
    id: string;
    propertyId: string;
    referenceCode: string;
    propertyTitle: string;
    assignedToName: string;
    assignedByName: string;
    isActive: boolean;
    note: string | null;
    createdAt: string;
    unassignedAt: string | null;
  }>;
}

export function AgencyAssignmentsConsole({
  initialData,
}: {
  initialData: AgencyAssignmentsData;
}) {
  const router = useRouter();
  const [data, setData] = React.useState(initialData);
  const [q, setQ] = React.useState("");
  const [agentFilter, setAgentFilter] = React.useState("ALL");
  const [draftAssignments, setDraftAssignments] = React.useState<Record<string, string>>({});
  const [busyPropertyId, setBusyPropertyId] = React.useState<string | null>(null);
  const [feedback, setFeedback] = React.useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  async function refresh() {
    const res = await fetch(
      `/api/broker/agency/assignments?agencyId=${encodeURIComponent(data.agencyId)}`,
      { cache: "no-store" }
    );
    if (res.ok) {
      setData(await res.json());
    }
    router.refresh();
  }

  async function saveAssignment(propertyId: string, propertyTitle: string) {
    const chosen =
      draftAssignments[propertyId] ??
      data.properties.find((p) => p.id === propertyId)?.activeAssignment?.assignedToUserId ??
      "__UNASSIGNED__";

    setBusyPropertyId(propertyId);
    setFeedback(null);
    try {
      const res = await fetch("/api/broker/agency/assignments", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          agencyId: data.agencyId,
          propertyId,
          assignedToUserId: chosen === "__UNASSIGNED__" ? null : chosen,
        }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        setFeedback({ type: "error", text: body.message ?? "Could not update assignment." });
        return;
      }
      setFeedback({
        type: "success",
        text: body.assigneeName
          ? `Assigned "${propertyTitle}" to ${body.assigneeName}.`
          : `Unassigned "${propertyTitle}".`,
      });
      await refresh();
    } finally {
      setBusyPropertyId(null);
    }
  }

  const filtered = data.properties.filter((p) => {
    const qMatch =
      !q.trim() ||
      p.title.toLowerCase().includes(q.toLowerCase()) ||
      p.referenceCode.toLowerCase().includes(q.toLowerCase());
    const agentMatch =
      agentFilter === "ALL"
        ? true
        : agentFilter === "__UNASSIGNED__"
          ? !p.activeAssignment
          : p.activeAssignment?.assignedToUserId === agentFilter;
    return qMatch && agentMatch;
  });

  return (
    <div className="space-y-6">
      <DashboardPageHeader
        eyebrow={`${data.agencyName} · Portfolio Operations`}
        title="Property Assignments & Agent Routing"
        description="Assign agency-managed properties to licensed agents without altering underlying legal property ownership."
        badges={
          <Badge
            variant="outline"
            className="border-border bg-warm/70 text-[11px] font-semibold tabular-nums text-foreground"
          >
            {data.properties.length} scoped listings
          </Badge>
        }
      />

      <Card className="rounded-2xl border-border bg-surface shadow-subtle">
        <CardContent className="grid gap-3 p-4 sm:grid-cols-[minmax(0,1fr)_240px]">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search agency property title or Property25 reference..."
              className="h-10 w-full rounded-lg border border-input bg-surface pl-9 pr-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>
          <select
            aria-label="Filter by assigned agent"
            value={agentFilter}
            onChange={(e) => setAgentFilter(e.target.value)}
            className="h-10 rounded-lg border border-input bg-surface px-3 text-sm"
          >
            <option value="ALL">All Agents</option>
            <option value="__UNASSIGNED__">Unassigned Only</option>
            {data.eligibleAgents.map((a) => (
              <option key={a.userId} value={a.userId}>
                {a.fullName} ({a.roleLabel})
              </option>
            ))}
          </select>
        </CardContent>
      </Card>

      {feedback ? (
        <div
          role="status"
          className={
            feedback.type === "success"
              ? "flex items-center gap-2 rounded-xl border border-success/40 bg-success/10 p-3.5 text-sm text-success"
              : "flex items-center gap-2 rounded-xl border border-destructive/40 bg-destructive/10 p-3.5 text-sm text-destructive"
          }
        >
          {feedback.type === "success" ? (
            <CheckCircle2 className="h-4 w-4 shrink-0" />
          ) : (
            <ShieldAlert className="h-4 w-4 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      ) : null}

      {filtered.length === 0 ? (
        <Card className="border-border bg-surface p-8 text-center text-sm text-muted-foreground">
          No agency properties match your current filter. Create or associate verified agency properties first.
        </Card>
      ) : (
        <div className="space-y-4">
          {filtered.map((item) => {
            const currentValue =
              draftAssignments[item.id] ??
              item.activeAssignment?.assignedToUserId ??
              "__UNASSIGNED__";
            const isBusy = busyPropertyId === item.id;

            return (
              <Card key={item.id} className="border-border bg-surface shadow-subtle">
                <CardContent className="flex flex-col justify-between gap-4 p-4 sm:flex-row sm:items-center">
                  <div className="flex min-w-0 items-center gap-3.5">
                    <div className="relative h-16 w-24 shrink-0 overflow-hidden rounded-lg border border-border bg-surface-muted">
                      {item.coverImageUrl ? (
                        <Image
                          src={item.coverImageUrl}
                          alt={item.title}
                          fill
                          unoptimized
                          sizes="96px"
                          className="object-cover"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center text-[10px] text-muted-foreground">
                          No Photo
                        </div>
                      )}
                    </div>
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <PropertyStatusBadge status={item.status as ListingStatusValue} />
                        <span className="font-mono text-[10px] text-muted-foreground">
                          {item.referenceCode}
                        </span>
                      </div>
                      <Link
                        href={`/dashboard/broker/properties/${item.id}`}
                        className="block truncate font-display text-sm font-bold text-foreground hover:text-accent hover:underline"
                      >
                        {item.title}
                      </Link>
                      <p className="text-xs text-muted-foreground">
                        {item.locality}, {item.city} · {formatIndianPrice(item.price).compactFormatted}
                      </p>
                    </div>
                  </div>

                  {data.canAssign ? (
                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                      <select
                        aria-label={`Assign ${item.title}`}
                        value={currentValue}
                        disabled={isBusy}
                        onChange={(e) =>
                          setDraftAssignments((prev) => ({
                            ...prev,
                            [item.id]: e.target.value,
                          }))
                        }
                        className="h-9 rounded-lg border border-input bg-surface px-2.5 text-xs"
                      >
                        <option value="__UNASSIGNED__">— Unassigned —</option>
                        {data.eligibleAgents.map((agent) => (
                          <option key={agent.userId} value={agent.userId}>
                            {agent.fullName} ({agent.roleLabel})
                          </option>
                        ))}
                      </select>
                      <Button
                        type="button"
                        size="sm"
                        variant="accent"
                        disabled={isBusy}
                        onClick={() => void saveAssignment(item.id, item.title)}
                        className="gap-1.5"
                      >
                        {isBusy ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <UserCheck className="h-3.5 w-3.5" />
                        )}
                        <span>Assign</span>
                      </Button>
                    </div>
                  ) : (
                    <Badge variant="outline" className="w-fit text-xs">
                      <ClipboardList className="mr-1 h-3.5 w-3.5" />
                      {item.activeAssignment?.assignedToName ?? "Unassigned"}
                    </Badge>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {data.history.length > 0 ? (
        <Card className="border-border bg-surface shadow-subtle">
          <CardHeader className="border-b border-border pb-4">
            <CardTitle className="flex items-center gap-2 font-display text-lg">
              <History className="h-4 w-4 text-accent" />
              <span>Recent Assignment Audit Log</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="divide-y divide-border p-0">
            {data.history.map((h) => (
              <div key={h.id} className="flex flex-wrap items-center justify-between gap-2 p-4 text-xs">
                <div>
                  <span className="font-semibold text-foreground">{h.propertyTitle}</span>{" "}
                  <span className="text-muted-foreground">({h.referenceCode})</span> →{" "}
                  <strong className="text-accent">{h.assignedToName}</strong>
                  <p className="mt-0.5 text-[11px] text-muted-foreground">
                    By {h.assignedByName} ·{" "}
                    {new Intl.DateTimeFormat("en-IN", { dateStyle: "medium" }).format(
                      new Date(h.createdAt)
                    )}
                  </p>
                </div>
                <Badge variant={h.isActive ? "success" : "outline"}>
                  {h.isActive ? "Current" : "Reassigned / Ended"}
                </Badge>
              </div>
            ))}
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
