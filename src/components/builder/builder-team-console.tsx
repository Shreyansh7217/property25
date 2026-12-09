"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Loader2, MailPlus, Trash2, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  BUILDER_ROLE_LABELS,
  BUILDER_TEAM_INVITABLE_ROLES,
} from "@/validations/builder-dashboard";
import type { listBuilderTeamAndInvitations } from "@/modules/builder/service";

export type BuilderTeamData = Awaited<ReturnType<typeof listBuilderTeamAndInvitations>>;

export function BuilderTeamConsole({
  initialData,
}: {
  initialData: BuilderTeamData;
}) {
  const router = useRouter();
  const [data, setData] = React.useState(initialData);
  const [inviteEmail, setInviteEmail] = React.useState("");
  const [inviteRole, setInviteRole] = React.useState("MANAGER");
  const [busy, setBusy] = React.useState(false);
  const [feedback, setFeedback] = React.useState<{ type: "success" | "error"; text: string } | null>(
    null
  );

  async function refresh(msg?: string) {
    const res = await fetch("/api/builder/team", { cache: "no-store" });
    if (res.ok) {
      setData(await res.json());
      if (msg) setFeedback({ type: "success", text: msg });
      router.refresh();
    }
  }

  async function sendInvite(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/builder/team/invitations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ inviteeEmail: inviteEmail.trim(), intendedRole: inviteRole }),
      });
      const json = await res.json();
      if (!res.ok) {
        setFeedback({ type: "error", text: json?.message ?? json?.error ?? "Invitation failed." });
        return;
      }
      setInviteEmail("");
      await refresh(`Invitation created for ${json.inviteeEmail}.`);
    } finally {
      setBusy(false);
    }
  }

  async function updateMember(memberId: string, body: Record<string, unknown>, msg: string) {
    setBusy(true);
    setFeedback(null);
    try {
      const res = await fetch(`/api/builder/team/members/${memberId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const json = await res.json();
      if (!res.ok) {
        setFeedback({ type: "error", text: json?.message ?? json?.error ?? "Member update failed." });
        return;
      }
      await refresh(msg);
    } finally {
      setBusy(false);
    }
  }

  async function revokeInvite(invitationId: string) {
    setBusy(true);
    setFeedback(null);
    try {
      const res = await fetch(`/api/builder/team/invitations/${invitationId}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const json = await res.json().catch(() => ({}));
        setFeedback({ type: "error", text: json?.message ?? "Could not revoke invitation." });
        return;
      }
      await refresh("Pending invitation revoked.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-border bg-surface p-5 shadow-subtle sm:p-6">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent">
          {data.organizationName} · Access Governance
        </p>
        <h1 className="mt-1 font-display text-2xl font-bold text-foreground">
          Developer Team &amp; Permissions ({data.members.length})
        </h1>
        <p className="mt-1 text-xs text-muted-foreground">
          Manage developer staff roles strictly scoped to {data.organizationName}. Team memberships
          never grant Platform Super Admin access.
        </p>
      </div>

      {feedback ? (
        <div
          role={feedback.type === "error" ? "alert" : "status"}
          className={
            feedback.type === "error"
              ? "rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-xs font-medium text-destructive"
              : "rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-xs font-medium text-emerald-800 dark:text-emerald-200"
          }
        >
          {feedback.text}
        </div>
      ) : null}

      {data.canManageTeam ? (
        <Card className="border-border bg-surface shadow-subtle">
          <CardHeader className="border-b border-border pb-3">
            <CardTitle className="flex items-center gap-2 font-display text-base">
              <MailPlus className="h-4 w-4 text-accent" />
              Invite Developer Team Member
            </CardTitle>
          </CardHeader>
          <CardContent className="p-5">
            <form onSubmit={sendInvite} className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_200px_auto]">
              <input
                type="email"
                required
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
                placeholder="colleague@developer.in"
                className="rounded-lg border border-border bg-background px-3 py-2 text-xs"
              />
              <select
                value={inviteRole}
                onChange={(e) => setInviteRole(e.target.value)}
                aria-label="Intended developer role"
                className="rounded-lg border border-border bg-background px-3 py-2 text-xs"
              >
                {BUILDER_TEAM_INVITABLE_ROLES.map((r) => (
                  <option key={r} value={r}>
                    {BUILDER_ROLE_LABELS[r].label}
                  </option>
                ))}
              </select>
              <Button type="submit" size="sm" variant="accent" disabled={busy}>
                {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : "Create Invite"}
              </Button>
            </form>
          </CardContent>
        </Card>
      ) : null}

      <Card className="border-border bg-surface shadow-subtle">
        <CardHeader className="border-b border-border pb-3">
          <CardTitle className="flex items-center gap-2 font-display text-base">
            <Users className="h-4 w-4 text-accent" />
            Active &amp; Historical Team Members
          </CardTitle>
        </CardHeader>
        <CardContent className="divide-y divide-border p-0 text-xs">
          {data.members.map((m) => (
            <div
              key={m.id}
              className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center"
            >
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-foreground">{m.fullName}</span>
                  <Badge variant="outline" className="text-[10px]">
                    {m.roleLabel}
                  </Badge>
                  <Badge variant={m.status === "ACTIVE" ? "success" : "destructive"} className="text-[10px]">
                    {m.status}
                  </Badge>
                </div>
                <p className="mt-0.5 text-muted-foreground">
                  {m.email}
                  {m.title ? ` · ${m.title}` : ""}
                </p>
              </div>

              {data.canManageTeam && m.role !== "OWNER" ? (
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    aria-label={`Change role for ${m.fullName}`}
                    value={m.role}
                    disabled={busy}
                    onChange={(e) =>
                      void updateMember(m.id, { role: e.target.value }, `Updated role for ${m.fullName}.`)
                    }
                    className="rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs"
                  >
                    {BUILDER_TEAM_INVITABLE_ROLES.map((r) => (
                      <option key={r} value={r}>
                        {BUILDER_ROLE_LABELS[r].label}
                      </option>
                    ))}
                  </select>
                  {m.status === "ACTIVE" ? (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={busy}
                      onClick={() =>
                        void updateMember(m.id, { status: "SUSPENDED" }, `Suspended ${m.fullName}.`)
                      }
                    >
                      Suspend
                    </Button>
                  ) : (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={busy}
                      onClick={() =>
                        void updateMember(m.id, { status: "ACTIVE" }, `Reactivated ${m.fullName}.`)
                      }
                    >
                      Reactivate
                    </Button>
                  )}
                </div>
              ) : null}
            </div>
          ))}
        </CardContent>
      </Card>

      {data.invitations.length > 0 ? (
        <Card className="border-border bg-surface shadow-subtle">
          <CardHeader className="border-b border-border pb-3">
            <CardTitle className="font-display text-base">
              Pending Invitations ({data.invitations.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="divide-y divide-border p-0 text-xs">
            {data.invitations.map((inv) => (
              <div key={inv.id} className="flex items-center justify-between gap-3 p-4">
                <div>
                  <p className="font-semibold text-foreground">{inv.inviteeEmail}</p>
                  <p className="text-muted-foreground">
                    Role: {inv.intendedRoleLabel} · Delivery: {inv.deliveryStatus} · Expires{" "}
                    {new Date(inv.expiresAt).toLocaleDateString("en-IN")}
                  </p>
                </div>
                {data.canManageTeam ? (
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    className="text-destructive"
                    onClick={() => void revokeInvite(inv.id)}
                  >
                    <Trash2 className="mr-1 h-3.5 w-3.5" />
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
