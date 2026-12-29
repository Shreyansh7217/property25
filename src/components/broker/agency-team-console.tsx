"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  Loader2,
  MailPlus,
  Search,
  ShieldAlert,
  Trash2,
  Users,
} from "lucide-react";
import { DashboardPageHeader } from "@/components/broker/broker-dashboard-primitives";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  AGENCY_INVITABLE_ROLES,
  AGENCY_ROLE_LABELS,
  type AgencyInvitableRoleValue,
  type AgencyRoleValue,
} from "@/validations/broker-dashboard";

export interface AgencyTeamData {
  agencyId: string;
  agencyName: string;
  agencyStatus: string;
  callerRole: AgencyRoleValue;
  members: Array<{
    id: string;
    userId: string;
    fullName: string;
    email: string;
    accountStatus: string;
    role: AgencyRoleValue;
    roleLabel: string;
    status: string;
    title: string | null;
    reraAgentNo: string | null;
    joinedAt: string;
    assignedPropertyCount: number;
  }>;
  invitations: Array<{
    id: string;
    inviteeEmail: string;
    intendedRole: AgencyRoleValue;
    intendedRoleLabel: string;
    expiresAt: string;
    isExpired: boolean;
    deliveryStatus: string;
    invitedByName: string;
    createdAt: string;
  }>;
}

const INVITATION_EMAIL_LABELS: Record<string, string> = {
  SENT: "Email sent",
  DELIVERED: "Email delivered",
  PENDING: "Email being sent",
  QUEUED: "Email being sent",
  FAILED: "Email failed",
  DEV_CAPTURE: "Email not sent",
  DEV_CAPTURED: "Email not sent",
};

export function AgencyTeamConsole({ initialTeam }: { initialTeam: AgencyTeamData }) {
  const router = useRouter();
  const [team, setTeam] = React.useState(initialTeam);
  const [search, setSearch] = React.useState("");
  const [roleFilter, setRoleFilter] = React.useState("ALL");
  const [inviteeEmail, setInviteeEmail] = React.useState("");
  const [intendedRole, setIntendedRole] = React.useState<AgencyInvitableRoleValue>("AGENT");
  const [busy, setBusy] = React.useState(false);
  const [feedback, setFeedback] = React.useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const canManage =
    team.agencyStatus !== "SUSPENDED" &&
    (team.callerRole === "OWNER" ||
      team.callerRole === "ADMIN" ||
      team.callerRole === "MANAGER");

  async function refresh() {
    const res = await fetch(
      `/api/broker/agency/team?agencyId=${encodeURIComponent(team.agencyId)}`,
      { cache: "no-store" }
    );
    if (res.ok) {
      setTeam(await res.json());
    }
    router.refresh();
  }

  async function sendInvite(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/broker/agency/invitations", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          agencyId: team.agencyId,
          inviteeEmail,
          intendedRole,
        }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        setFeedback({ type: "error", text: body.message ?? "Could not create invitation." });
        return;
      }
      setInviteeEmail("");
      const statusMsg =
        body.deliveryStatus === "sent"
          ? `Invitation email sent to ${body.inviteeEmail}.`
          : body.deliveryStatus === "dev_capture"
            ? `Invitation created and captured in /dev-mail for ${body.inviteeEmail}.`
            : `Invitation record created for ${body.inviteeEmail}, but external email delivery is not configured (provider setup required). Invitee can accept directly under Agency Invitations after signing in.`;
      setFeedback({ type: "success", text: statusMsg });
      await refresh();
    } finally {
      setBusy(false);
    }
  }

  async function updateMember(
    memberId: string,
    patch: { role?: AgencyInvitableRoleValue; status?: "ACTIVE" | "SUSPENDED" | "REVOKED" }
  ) {
    setBusy(true);
    setFeedback(null);
    try {
      const res = await fetch(
        `/api/broker/agency/members/${encodeURIComponent(memberId)}`,
        {
          method: "PATCH",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ agencyId: team.agencyId, ...patch }),
        }
      );
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        setFeedback({ type: "error", text: body.message ?? "Member update failed." });
        return;
      }
      setFeedback({
        type: "success",
        text:
          body.revokedAssignments > 0
            ? `Membership updated and ${body.revokedAssignments} active assignment(s) were revoked.`
            : "Team member role or status updated.",
      });
      await refresh();
    } finally {
      setBusy(false);
    }
  }

  async function revokeInvite(invitationId: string) {
    setBusy(true);
    setFeedback(null);
    try {
      const res = await fetch(
        `/api/broker/agency/invitations/${encodeURIComponent(invitationId)}`,
        { method: "DELETE" }
      );
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        setFeedback({ type: "error", text: body.message ?? "Could not revoke invitation." });
        return;
      }
      setFeedback({ type: "success", text: "Invitation revoked." });
      await refresh();
    } finally {
      setBusy(false);
    }
  }

  const filteredMembers = team.members.filter((m) => {
    const qMatch =
      !search.trim() ||
      m.fullName.toLowerCase().includes(search.toLowerCase()) ||
      m.email.toLowerCase().includes(search.toLowerCase());
    const roleMatch = roleFilter === "ALL" || m.role === roleFilter;
    return qMatch && roleMatch;
  });

  const allowedInviteOptions =
    team.callerRole === "MANAGER"
      ? (["AGENT", "STAFF"] as const)
      : AGENCY_INVITABLE_ROLES;

  return (
    <div className="space-y-6">
      <DashboardPageHeader
        eyebrow={`${team.agencyName}`}
        title="Team Members & Invitations"
        description="See who is in your agency, change what they can do and invite new people."
        badges={
          <Badge
            variant="outline"
            className="border-border bg-warm/70 text-[11px] font-semibold tabular-nums text-foreground"
          >
            {team.members.length} {team.members.length === 1 ? "member" : "members"}
          </Badge>
        }
      />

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

      {canManage ? (
        <Card className="rounded-2xl border-border bg-surface shadow-subtle">
          <CardHeader className="border-b border-border pb-4">
            <CardTitle className="flex items-center gap-2 font-display text-lg">
              <MailPlus className="h-4 w-4 text-primary" />
              <span>Invite Agent or Staff Member</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="p-5">
            <form
              onSubmit={(e) => void sendInvite(e)}
              className="grid gap-3 md:grid-cols-[minmax(0,1fr)_220px_auto]"
            >
              <Input
                type="email"
                required
                value={inviteeEmail}
                onChange={(e) => setInviteeEmail(e.target.value)}
                placeholder="agent@agency.in"
              />
              <select
                aria-label="Role in the agency"
                value={intendedRole}
                onChange={(e) => setIntendedRole(e.target.value as AgencyInvitableRoleValue)}
                className="h-10 rounded-lg border border-input bg-surface px-3 text-sm text-foreground"
              >
                {allowedInviteOptions.map((r) => (
                  <option key={r} value={r}>
                    {AGENCY_ROLE_LABELS[r].label}
                  </option>
                ))}
              </select>
              <Button type="submit" variant="accent" disabled={busy} className="gap-1.5">
                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <MailPlus className="h-4 w-4" />}
                <span>Send Invitation</span>
              </Button>
            </form>
          </CardContent>
        </Card>
      ) : null}

      <Card className="border-border bg-surface shadow-subtle">
        <CardHeader className="flex flex-col gap-3 border-b border-border pb-4 sm:flex-row sm:items-center sm:justify-between">
          <CardTitle className="flex items-center gap-2 font-display text-lg">
            <Users className="h-4 w-4 text-accent" />
            <span>Team Directory ({filteredMembers.length})</span>
          </CardTitle>
          <div className="flex flex-wrap gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Filter team..."
                className="h-9 rounded-lg border border-input bg-surface pl-8 pr-3 text-xs"
              />
            </div>
            <select
              aria-label="Filter by role"
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="h-9 rounded-lg border border-input bg-surface px-2.5 text-xs"
            >
              <option value="ALL">All Roles</option>
              {(["OWNER", "ADMIN", "MANAGER", "AGENT", "STAFF"] as const).map((r) => (
                <option key={r} value={r}>
                  {AGENCY_ROLE_LABELS[r].label}
                </option>
              ))}
            </select>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] border-collapse text-left text-sm">
              <thead className="bg-surface-muted/60 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                <tr className="border-b border-border">
                  <th className="px-4 py-3">Member</th>
                  <th className="px-4 py-3">Agency Role</th>
                  <th className="px-4 py-3">Membership</th>
                  <th className="px-4 py-3">Assigned properties</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredMembers.map((member) => {
                  const isOwner = member.role === "OWNER";
                  return (
                    <tr key={member.id} className="hover:bg-surface-muted/30">
                      <td className="px-4 py-3.5">
                        <p className="font-semibold text-foreground">{member.fullName}</p>
                        <p className="text-xs text-muted-foreground">{member.email}</p>
                      </td>
                      <td className="px-4 py-3.5">
                        {canManage && !isOwner && member.status === "ACTIVE" ? (
                          <select
                            aria-label={`Change role for ${member.fullName}`}
                            value={member.role}
                            disabled={busy}
                            onChange={(e) =>
                              void updateMember(member.id, {
                                role: e.target.value as AgencyInvitableRoleValue,
                              })
                            }
                            className="h-8 rounded-md border border-input bg-surface px-2 text-xs"
                          >
                            {allowedInviteOptions.map((r) => (
                              <option key={r} value={r}>
                                {AGENCY_ROLE_LABELS[r].label}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <Badge variant={isOwner ? "accent" : "secondary"}>{member.roleLabel}</Badge>
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        <Badge variant={member.status === "ACTIVE" ? "success" : "warning"}>
                          {member.status}
                        </Badge>
                      </td>
                      <td className="px-4 py-3.5 text-xs font-medium text-foreground">
                        {member.assignedPropertyCount} assigned
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        {canManage && !isOwner ? (
                          <div className="inline-flex gap-2">
                            {member.status === "ACTIVE" ? (
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                disabled={busy}
                                onClick={() => void updateMember(member.id, { status: "REVOKED" })}
                                className="h-7 px-2.5 text-xs text-destructive"
                              >
                                Remove Access
                              </Button>
                            ) : (
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                disabled={busy}
                                onClick={() => void updateMember(member.id, { status: "ACTIVE" })}
                                className="h-7 px-2.5 text-xs text-success"
                              >
                                Restore
                              </Button>
                            )}
                          </div>
                        ) : (
                          <span className="text-xs text-muted-foreground">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {team.invitations.length > 0 ? (
        <Card className="border-border bg-surface shadow-subtle">
          <CardHeader className="border-b border-border pb-4">
            <CardTitle className="font-display text-lg">
              Pending Agency Invitations ({team.invitations.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="divide-y divide-border p-0">
            {team.invitations.map((inv) => (
              <div key={inv.id} className="flex flex-col justify-between gap-3 p-4 text-xs sm:flex-row sm:items-center">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-foreground">{inv.inviteeEmail}</span>
                    <Badge variant="outline">{inv.intendedRoleLabel}</Badge>
                    <Badge variant={inv.isExpired ? "destructive" : "secondary"}>
                      {inv.isExpired ? "Expired" : INVITATION_EMAIL_LABELS[inv.deliveryStatus.toUpperCase()] ?? "Invited"}
                    </Badge>
                  </div>
                  <p className="mt-1 text-muted-foreground">
                    Invited by {inv.invitedByName} · Expires{" "}
                    {new Intl.DateTimeFormat("en-IN", { dateStyle: "medium" }).format(
                      new Date(inv.expiresAt)
                    )}
                  </p>
                </div>
                {canManage ? (
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    disabled={busy}
                    onClick={() => void revokeInvite(inv.id)}
                    className="gap-1 text-destructive"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Revoke
                  </Button>
                ) : null}
              </div>
            ))}
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
