"use client";

import * as React from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  BarChart3,
  Building2,
  CheckCircle2,
  ClipboardList,
  Edit3,
  ExternalLink,
  Eye,
  Heart,
  History,
  Loader2,
  MapPin,
  MessageSquareText,
  PauseCircle,
  PlayCircle,
  Send,
  ShieldAlert,
  UserCheck,
} from "lucide-react";
import { PropertyStatusBadge } from "@/components/property/property-status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatAreaSqft, formatIndianPrice } from "@/lib/utils/format";
import type { BrokerPropertyDetail } from "@/types/broker-dashboard";

export function BrokerPropertyCockpit({
  initialDetail,
  eligibleAgents,
}: {
  initialDetail: BrokerPropertyDetail;
  eligibleAgents: Array<{ userId: string; fullName: string; roleLabel: string }>;
}) {
  const router = useRouter();
  const [detail, setDetail] = React.useState(initialDetail);
  const [selectedAgentId, setSelectedAgentId] = React.useState(
    initialDetail.activeAssignment?.assignedToUserId ?? "__UNASSIGNED__"
  );
  const [assignmentNote, setAssignmentNote] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const [feedback, setFeedback] = React.useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const isRental = detail.purposeCode === "RENT" || detail.purposeCode === "LEASE";

  async function refresh() {
    const res = await fetch(
      `/api/broker/properties/${encodeURIComponent(detail.id)}`,
      { cache: "no-store" }
    );
    if (res.ok) {
      const fresh = (await res.json()) as BrokerPropertyDetail;
      setDetail(fresh);
      setSelectedAgentId(fresh.activeAssignment?.assignedToUserId ?? "__UNASSIGNED__");
    }
    router.refresh();
  }

  async function runStatus(
    action: "SUBMIT" | "RESUBMIT" | "PAUSE" | "RESUME" | "MARK_SOLD" | "MARK_RENTED" | "REOPEN_DRAFT" | "ARCHIVE"
  ) {
    setBusy(true);
    setFeedback(null);
    try {
      const res = await fetch(
        `/api/account/properties/${encodeURIComponent(detail.id)}/status`,
        {
          method: "PATCH",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ action, expectedVersion: detail.version }),
        }
      );
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        setFeedback({ type: "error", text: body.message ?? "Status update failed." });
        return;
      }
      setFeedback({ type: "success", text: `Updated status to ${body.status}.` });
      await refresh();
    } finally {
      setBusy(false);
    }
  }

  async function saveAssignment(event: React.FormEvent) {
    event.preventDefault();
    if (!detail.organization) return;
    setBusy(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/broker/agency/assignments", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          agencyId: detail.organization.id,
          propertyId: detail.id,
          assignedToUserId: selectedAgentId === "__UNASSIGNED__" ? null : selectedAgentId,
          note: assignmentNote || null,
        }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        setFeedback({ type: "error", text: body.message ?? "Could not update property assignment." });
        return;
      }
      setAssignmentNote("");
      setFeedback({
        type: "success",
        text: body.assigneeName
          ? `Assigned "${detail.title}" to ${body.assigneeName}.`
          : `Removed active agent assignment from "${detail.title}".`,
      });
      await refresh();
    } finally {
      setBusy(false);
    }
  }

  const cover = detail.media[0];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button asChild variant="ghost" size="sm" className="gap-1.5">
          <Link href="/dashboard/broker/properties">
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Inventory</span>
          </Link>
        </Button>

        <div className="flex flex-wrap gap-2">
          {detail.canEdit ? (
            <Button asChild size="sm" variant="outline" className="gap-1.5">
              <Link href={`/dashboard/properties/${detail.id}/edit`}>
                <Edit3 className="h-3.5 w-3.5" />
                <span>Edit &amp; Media</span>
              </Link>
            </Button>
          ) : null}
          <Button asChild size="sm" variant="outline" className="gap-1.5">
            <Link href={`/dashboard/broker/properties/${detail.id}/analytics`}>
              <BarChart3 className="h-3.5 w-3.5" />
              <span>Analytics</span>
            </Link>
          </Button>
          <Button asChild size="sm" variant="ghost" className="gap-1.5">
            <Link href={`/dashboard/properties/${detail.id}/preview`}>
              <Eye className="h-3.5 w-3.5" />
              <span>Preview</span>
            </Link>
          </Button>
          {detail.status === "ACTIVE" ? (
            <Button asChild size="sm" variant="accent" className="gap-1.5">
              <Link href={`/property/${detail.slug}`} target="_blank">
                <ExternalLink className="h-3.5 w-3.5" />
                <span>Live Listing</span>
              </Link>
            </Button>
          ) : null}
        </div>
      </div>

      {/* Main Summary */}
      <Card className="overflow-hidden border-border bg-surface shadow-card">
        <CardContent className="grid gap-6 p-6 md:grid-cols-[260px_minmax(0,1fr)]">
          <div className="relative h-48 w-full overflow-hidden rounded-xl border border-border bg-surface-muted md:h-full">
            {cover ? (
              <Image
                src={cover.url}
                alt={cover.altText || detail.title}
                fill
                unoptimized
                sizes="260px"
                className="object-cover"
              />
            ) : (
              <div className="flex h-full items-center justify-center text-xs text-muted-foreground">
                No Cover Photo
              </div>
            )}
          </div>

          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <PropertyStatusBadge status={detail.status} />
              <Badge variant="outline" className="font-mono text-xs">
                {detail.referenceCode}
              </Badge>
              <Badge variant="secondary" className="text-xs">
                {detail.purposeCode} · {detail.categoryName} · {detail.propertyTypeName}
              </Badge>
              {detail.organization ? (
                <Badge variant="outline" className="gap-1 text-xs">
                  <Building2 className="h-3 w-3 text-accent" />
                  {detail.organization.name}
                </Badge>
              ) : null}
            </div>

            <div>
              <h1 className="font-display text-2xl font-bold text-foreground">{detail.title}</h1>
              <p className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground">
                <MapPin className="h-4 w-4 text-accent" />
                <span>
                  {detail.locality}, {detail.city}, {detail.state}
                </span>
              </p>
            </div>

            <div className="grid gap-3 border-y border-border py-3 sm:grid-cols-4">
              <div>
                <p className="text-[11px] font-semibold uppercase text-muted-foreground">Price</p>
                <p className="font-display text-xl font-bold text-foreground">
                  {detail.price > 0
                    ? `${formatIndianPrice(detail.price).compactFormatted}${isRental ? " / mo" : ""}`
                    : "Pending"}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase text-muted-foreground">Carpet Area</p>
                <p className="text-sm font-semibold text-foreground">
                  {detail.carpetAreaSqft ? formatAreaSqft(detail.carpetAreaSqft) : "—"}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase text-muted-foreground">Legal Owner Record</p>
                <p className="text-sm font-semibold text-foreground">{detail.legalOwnerName}</p>
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase text-muted-foreground">Assigned Agent</p>
                <p className="text-sm font-semibold text-accent">
                  {detail.activeAssignment?.assignedToName ?? "Unassigned"}
                </p>
              </div>
            </div>

            {detail.canEdit ? (
              <div className="flex flex-wrap gap-2">
                {(detail.status === "DRAFT" || detail.status === "CHANGES_REQUESTED") ? (
                  <Button
                    type="button"
                    variant="accent"
                    disabled={busy}
                    onClick={() =>
                      void runStatus(detail.status === "CHANGES_REQUESTED" ? "RESUBMIT" : "SUBMIT")
                    }
                    className="gap-1.5"
                  >
                    <Send className="h-4 w-4" />
                    <span>
                      {detail.status === "CHANGES_REQUESTED" ? "Resubmit for Review" : "Submit for Approval"}
                    </span>
                  </Button>
                ) : null}
                {detail.status === "ACTIVE" ? (
                  <>
                    <Button type="button" variant="outline" disabled={busy} onClick={() => void runStatus("PAUSE")} className="gap-1.5">
                      <PauseCircle className="h-4 w-4" /> Pause
                    </Button>
                    <Button type="button" variant="secondary" disabled={busy} onClick={() => void runStatus(isRental ? "MARK_RENTED" : "MARK_SOLD")}>
                      {isRental ? "Mark Rented" : "Mark Sold"}
                    </Button>
                  </>
                ) : null}
                {detail.status === "PAUSED" ? (
                  <Button type="button" variant="default" disabled={busy} onClick={() => void runStatus("RESUME")} className="gap-1.5">
                    <PlayCircle className="h-4 w-4" /> Resume Live
                  </Button>
                ) : null}
              </div>
            ) : null}
          </div>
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

      {/* Engagement Snapshot */}
      <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-4">
        {[
          { label: "Total Views", value: detail.analytics.viewsTotal, icon: Eye },
          { label: "Unique Visitors", value: detail.analytics.uniqueViewsTotal, icon: Eye },
          { label: "Enquiries", value: detail.analytics.enquiryCount, icon: MessageSquareText },
          { label: "Saved Favorites", value: detail.analytics.favoriteCount, icon: Heart },
        ].map((m) => {
          const Icon = m.icon;
          return (
            <Card key={m.label} className="border-border bg-surface shadow-subtle">
              <CardContent className="p-4">
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>{m.label}</span>
                  <Icon className="h-3.5 w-3.5 text-accent" />
                </div>
                <p className="mt-1 font-display text-2xl font-bold text-foreground">
                  {m.value.toLocaleString("en-IN")}
                </p>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Agency Property Assignment & Moderation Timeline */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="border-border bg-surface shadow-subtle">
          <CardHeader className="border-b border-border pb-4">
            <CardTitle className="flex items-center gap-2 font-display text-lg">
              <UserCheck className="h-4 w-4 text-accent" />
              <span>Agent Assignment</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 p-5">
            {detail.canReassign && detail.organization ? (
              <form onSubmit={(e) => void saveAssignment(e)} className="space-y-3">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-foreground">
                    Assign or Reassign Authorized Agency Member
                  </label>
                  <select
                    aria-label="Select assigned agent"
                    value={selectedAgentId}
                    onChange={(e) => setSelectedAgentId(e.target.value)}
                    className="h-10 w-full rounded-lg border border-input bg-surface px-3 text-sm text-foreground"
                  >
                    <option value="__UNASSIGNED__">— Unassigned —</option>
                    {eligibleAgents.map((agent) => (
                      <option key={agent.userId} value={agent.userId}>
                        {agent.fullName} ({agent.roleLabel})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-muted-foreground">
                    Assignment Handover Note (Optional)
                  </label>
                  <input
                    value={assignmentNote}
                    onChange={(e) => setAssignmentNote(e.target.value)}
                    placeholder="e.g. Handle weekend site visits and seller follow-up"
                    className="h-9 w-full rounded-lg border border-input bg-surface px-3 text-xs text-foreground"
                  />
                </div>
                <Button type="submit" size="sm" variant="accent" disabled={busy} className="gap-1.5">
                  {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <ClipboardList className="h-3.5 w-3.5" />}
                  <span>Save Assignment</span>
                </Button>
              </form>
            ) : (
              <p className="text-xs text-muted-foreground">
                {detail.organization
                  ? `Currently assigned to ${detail.activeAssignment?.assignedToName ?? "Unassigned"}. Only Agency Owners or Managers can reassign inventory.`
                  : "Independent broker listing (not managed under a shared multi-agent agency)."}
              </p>
            )}

            {detail.assignmentHistory.length > 0 ? (
              <div className="space-y-2 border-t border-border pt-3">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                  Assignment Audit History
                </p>
                {detail.assignmentHistory.map((h) => (
                  <div key={h.id} className="rounded-lg border border-border bg-background/50 p-2.5 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-foreground">{h.assignedToName}</span>
                      <Badge variant={h.isActive ? "success" : "outline"} className="text-[10px]">
                        {h.isActive ? "Active" : "Ended"}
                      </Badge>
                    </div>
                    <p className="mt-0.5 text-[11px] text-muted-foreground">
                      Assigned by {h.assignedByName} ·{" "}
                      {new Intl.DateTimeFormat("en-IN", { dateStyle: "medium" }).format(
                        new Date(h.createdAt)
                      )}
                    </p>
                    {h.note ? <p className="mt-0.5 text-muted-foreground">{h.note}</p> : null}
                  </div>
                ))}
              </div>
            ) : null}
          </CardContent>
        </Card>

        <Card className="border-border bg-surface shadow-subtle">
          <CardHeader className="border-b border-border pb-4">
            <CardTitle className="flex items-center gap-2 font-display text-lg">
              <History className="h-4 w-4 text-accent" />
              <span>Moderation History</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 p-5">
            {detail.moderationHistory.length === 0 ? (
              <p className="py-4 text-center text-xs text-muted-foreground">
                No moderation transitions recorded yet.
              </p>
            ) : (
              detail.moderationHistory.map((h) => (
                <div key={h.id} className="rounded-xl border border-border bg-background/50 p-3 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-foreground">
                      {h.action} ({h.fromStatus ?? "NEW"} → {h.toStatus})
                    </span>
                    <span className="text-[11px] text-muted-foreground">
                      {new Intl.DateTimeFormat("en-IN", { dateStyle: "medium" }).format(
                        new Date(h.createdAt)
                      )}
                    </span>
                  </div>
                  {h.reason ? <p className="mt-1 text-muted-foreground">{h.reason}</p> : null}
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
