"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Building2,
  CheckCircle2,
  History,
  Loader2,
  ShieldAlert,
  ShieldCheck,
  Users,
  XCircle,
} from "lucide-react";
import { PropertyStatusBadge } from "@/components/property/property-status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { formatIndianPrice } from "@/lib/utils/format";
import type { getAdminAgencyDetail } from "@/modules/broker/admin-service";
import type { ListingStatusValue } from "@/validations/property";
import { formatCodeWords } from "@/lib/property/listing-words";

type AdminAgencyDetailDto = Awaited<ReturnType<typeof getAdminAgencyDetail>>;
type InspectorTab = "overview" | "members" | "properties" | "verification" | "activity";

export function AdminAgencyDetailInspector({
  initialDetail,
}: {
  initialDetail: AdminAgencyDetailDto;
}) {
  const router = useRouter();
  const [detail, setDetail] = React.useState(initialDetail);
  const [tab, setTab] = React.useState<InspectorTab>("overview");
  const [reason, setReason] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const [feedback, setFeedback] = React.useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  async function applyStatusDecision(
    decision: "VERIFIED" | "REJECTED" | "SUSPENDED" | "REACTIVATE"
  ) {
    setBusy(true);
    setFeedback(null);
    try {
      const res = await fetch(`/api/admin/agencies/${detail.agency.id}/status`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ decision, reason }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        setFeedback({
          type: "error",
          text: body.message ?? "Could not update agency verification status.",
        });
        return;
      }

      const freshRes = await fetch(`/api/admin/agencies/${detail.agency.id}`, {
        cache: "no-store",
      });
      if (freshRes.ok) {
        setDetail(await freshRes.json());
      }
      setReason("");
      setFeedback({
        type: "success",
        text: `Agency status updated (${decision}).`,
      });
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button asChild variant="ghost" size="sm" className="gap-1.5">
          <Link href="/admin/agencies">
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Agencies</span>
          </Link>
        </Button>

        <Badge
          variant={
            detail.agency.status === "VERIFIED"
              ? "success"
              : detail.agency.status === "PENDING_VERIFICATION"
                ? "warning"
                : "destructive"
          }
          className="text-xs"
        >
          Status: {formatCodeWords(detail.agency.status)}
        </Badge>
      </div>

      {feedback ? (
        <div
          role={feedback.type === "error" ? "alert" : "status"}
          className={`flex items-center gap-2 rounded-xl border p-3.5 text-sm ${
            feedback.type === "error"
              ? "border-destructive/40 bg-destructive/10 text-destructive"
              : "border-success/40 bg-success/10 text-success"
          }`}
        >
          {feedback.type === "error" ? (
            <ShieldAlert className="h-4 w-4 shrink-0" />
          ) : (
            <CheckCircle2 className="h-4 w-4 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      ) : null}

      <div className="flex flex-wrap gap-1 rounded-xl border border-border bg-surface p-1.5 shadow-subtle">
        {(
          [
            { id: "overview", label: "Overview", icon: Building2 },
            { id: "members", label: `Members (${detail.members.length})`, icon: Users },
            { id: "properties", label: `Properties (${detail.properties.length})`, icon: Building2 },
            { id: "verification", label: "Verification", icon: ShieldCheck },
            { id: "activity", label: `Activity (${detail.auditLogs.length})`, icon: History },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition sm:text-sm ${
                active
                  ? "bg-primary text-primary-foreground shadow-subtle"
                  : "text-muted-foreground hover:bg-surface-muted hover:text-foreground"
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {tab === "overview" ? (
        <Card className="border-border bg-surface shadow-card">
          <CardHeader className="border-b border-border pb-4">
            <CardTitle className="font-display text-lg">Agency Corporate Profile</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 gap-4 p-5 text-sm sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <p className="text-xs text-muted-foreground">Agency Name</p>
              <p className="font-semibold text-foreground">{detail.agency.name}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Legal Name</p>
              <p className="font-semibold text-foreground">{detail.agency.legalName ?? "—"}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Headquarters</p>
              <p className="font-semibold text-foreground">{detail.agency.headquartersCity ?? "—"}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Business Email</p>
              <p className="font-semibold text-foreground">{detail.agency.contactEmail ?? "—"}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Business Phone</p>
              <p className="font-semibold text-foreground">{detail.agency.contactPhone ?? "—"}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">RERA Registration</p>
              <p className="font-mono font-semibold text-foreground">
                {detail.agency.reraRegistrationNo ?? "—"}
              </p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">GSTIN</p>
              <p className="font-mono font-semibold text-foreground">{detail.agency.gstin ?? "—"}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Public Handle</p>
              <p className="font-mono font-semibold text-foreground">
                {detail.agency.publicIdentifier ?? detail.agency.slug}
              </p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Created By</p>
              <p className="font-semibold text-foreground">
                {detail.agency.createdBy?.fullName ?? "—"} ({detail.agency.createdBy?.email ?? "—"})
              </p>
            </div>
            {detail.agency.description ? (
              <div className="sm:col-span-2 lg:col-span-3">
                <p className="text-xs text-muted-foreground">About Agency</p>
                <p className="mt-1 leading-relaxed text-foreground">{detail.agency.description}</p>
              </div>
            ) : null}
          </CardContent>
        </Card>
      ) : null}

      {tab === "members" ? (
        <Card className="border-border bg-surface shadow-card">
          <CardHeader className="border-b border-border pb-4">
            <CardTitle className="font-display text-lg">Team Roster &amp; Scoped Roles</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5 p-5">
            {detail.members.map((m) => (
              <div
                key={m.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-surface-muted/30 p-3 text-sm"
              >
                <div>
                  <p className="font-semibold text-foreground">{m.fullName}</p>
                  <p className="text-xs text-muted-foreground">
                    {m.email} · Account: {m.accountStatus} · Joined{" "}
                    {new Date(m.joinedAt).toLocaleDateString("en-IN")}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant="accent" className="text-[10px]">
                    {m.role}
                  </Badge>
                  <Badge variant={m.status === "ACTIVE" ? "success" : "destructive"} className="text-[10px]">
                    {m.status}
                  </Badge>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      ) : null}

      {tab === "properties" ? (
        <Card className="border-border bg-surface shadow-card">
          <CardHeader className="border-b border-border pb-4">
            <CardTitle className="font-display text-lg">Agency Property Inventory</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5 p-5">
            {detail.properties.length === 0 ? (
              <p className="text-sm text-muted-foreground">No inventory linked to this agency yet.</p>
            ) : (
              detail.properties.map((p) => (
                <div
                  key={p.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface-muted/30 p-3"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <PropertyStatusBadge status={p.status as ListingStatusValue} />
                      <Badge variant="outline" className="font-mono text-[10px]">
                        {p.referenceCode}
                      </Badge>
                    </div>
                    <p className="mt-1 font-semibold text-foreground">{p.title}</p>
                    <p className="text-xs text-muted-foreground">
                      {p.locality}, {p.city} · {formatIndianPrice(p.price).compactFormatted} ·{" "}
                      {p.assignedAgentName ? `Agent: ${p.assignedAgentName}` : "Unassigned"}
                    </p>
                  </div>
                  <Button asChild size="sm" variant="outline">
                    <Link href={`/admin/properties/${p.id}`}>Review Listing</Link>
                  </Button>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      ) : null}

      {tab === "verification" ? (
        <Card className="border-border bg-surface shadow-card">
          <CardHeader className="border-b border-border pb-4">
            <CardTitle className="font-display text-lg">Verification &amp; Compliance Controls</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 p-5">
            {detail.agency.verificationReason ? (
              <div className="rounded-xl border border-border bg-surface-muted/40 p-3 text-xs">
                <span className="font-semibold text-foreground">Latest decision note: </span>
                <span className="text-muted-foreground">{detail.agency.verificationReason}</span>
              </div>
            ) : null}

            <div>
              <label htmlFor="admin-agency-detail-inspector-moderation-compliance-reason-required-fo" className="mb-1.5 block text-xs font-medium text-muted-foreground">
                Moderation / Compliance Reason (Required for Rejection or Suspension)
              </label>
              <Input id="admin-agency-detail-inspector-moderation-compliance-reason-required-fo"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Enter verification outcome notes or RERA/KYC audit feedback..."
              />
            </div>

            <div className="flex flex-wrap gap-2.5">
              <Button
                type="button"
                variant="accent"
                disabled={busy}
                onClick={() => void applyStatusDecision("VERIFIED")}
                className="gap-1.5"
              >
                {busy ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <ShieldCheck className="h-4 w-4" />
                )}
                <span>Approve &amp; Verify Agency</span>
              </Button>

              <Button
                type="button"
                variant="outline"
                disabled={busy}
                onClick={() => void applyStatusDecision("REJECTED")}
                className="gap-1.5 text-destructive"
              >
                <XCircle className="h-4 w-4" />
                <span>Reject Registration</span>
              </Button>

              {detail.agency.status !== "SUSPENDED" ? (
                <Button
                  type="button"
                  variant="destructive"
                  disabled={busy}
                  onClick={() => void applyStatusDecision("SUSPENDED")}
                  className="gap-1.5"
                >
                  <ShieldAlert className="h-4 w-4" />
                  <span>Suspend Agency</span>
                </Button>
              ) : (
                <Button
                  type="button"
                  variant="default"
                  disabled={busy}
                  onClick={() => void applyStatusDecision("REACTIVATE")}
                  className="gap-1.5"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Reactivate Verified Status</span>
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      ) : null}

      {tab === "activity" ? (
        <Card className="border-border bg-surface shadow-card">
          <CardHeader className="border-b border-border pb-4">
            <CardTitle className="font-display text-lg">Immutable Agency Audit History</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 p-5">
            {detail.auditLogs.length === 0 ? (
              <p className="text-sm text-muted-foreground">No recorded agency audit events yet.</p>
            ) : (
              detail.auditLogs.map((log) => (
                <div
                  key={log.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border/60 bg-surface-muted/30 p-3 text-xs"
                >
                  <div>
                    <span className="font-semibold text-foreground">{formatCodeWords(log.action)}</span>
                    <span className="ml-2 text-muted-foreground">by {log.actorName}</span>
                  </div>
                  <span className="text-muted-foreground">
                    {new Date(log.createdAt).toLocaleString("en-IN")}
                  </span>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
