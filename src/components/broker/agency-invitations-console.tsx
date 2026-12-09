"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckCircle2, KeyRound, Loader2, MailCheck, ShieldAlert } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

export interface IncomingAgencyInvitationDto {
  id: string;
  organizationId: string;
  organizationName: string;
  organizationCity: string | null;
  organizationStatus: string;
  intendedRole: string;
  intendedRoleLabel: string;
  invitedByName: string;
  expiresAt: string;
  createdAt: string;
}

export function AgencyInvitationsConsole({
  initialIncoming,
  initialToken = "",
  invitationGuidance,
}: {
  initialIncoming: IncomingAgencyInvitationDto[];
  initialToken?: string;
  invitationGuidance: string;
}) {
  const router = useRouter();
  const [token, setToken] = React.useState(initialToken);
  const [busy, setBusy] = React.useState(false);
  const [feedback, setFeedback] = React.useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  async function acceptToken(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/broker/agency/invitations/accept", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ token: token.trim() }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        setFeedback({ type: "error", text: body.message ?? "Could not accept invitation." });
        return;
      }
      setToken("");
      setFeedback({
        type: "success",
        text: `Accepted invitation! You joined "${body.organizationName}" as ${body.role}.`,
      });
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-border bg-surface p-6 shadow-subtle">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent">
          Agency Onboarding &amp; Invitations
        </p>
        <h1 className="mt-1 font-display text-2xl font-bold text-foreground">
          Accept Agency Invitation
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">{invitationGuidance}</p>
      </div>

      <Card className="border-border bg-surface shadow-subtle">
        <CardHeader className="border-b border-border pb-4">
          <CardTitle className="flex items-center gap-2 font-display text-lg">
            <KeyRound className="h-4 w-4 text-accent" />
            <span>Accept via Invitation Token</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="p-5">
          <form onSubmit={(e) => void acceptToken(e)} className="flex flex-col gap-3 sm:flex-row">
            <Input
              required
              minLength={16}
              value={token}
              onChange={(e) => setToken(e.target.value)}
              placeholder="Paste your secure agency invitation token..."
            />
            <Button type="submit" variant="accent" disabled={busy || !token.trim()} className="shrink-0 gap-1.5">
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <MailCheck className="h-4 w-4" />}
              <span>Accept &amp; Join Agency</span>
            </Button>
          </form>

          {feedback ? (
            <div
              role="status"
              className={
                feedback.type === "success"
                  ? "mt-4 flex items-center gap-2 rounded-xl border border-success/40 bg-success/10 p-3.5 text-sm text-success"
                  : "mt-4 flex items-center gap-2 rounded-xl border border-destructive/40 bg-destructive/10 p-3.5 text-sm text-destructive"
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
        </CardContent>
      </Card>

      <Card className="border-border bg-surface shadow-subtle">
        <CardHeader className="border-b border-border pb-4">
          <CardTitle className="font-display text-lg">
            Pending Invitations Addressed to Your Email ({initialIncoming.length})
          </CardTitle>
        </CardHeader>
        <CardContent className="p-5">
          {initialIncoming.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No active agency invitations match your signed-in account email. Open an invitation notification or ask an Agency Owner/Manager to invite your email.
            </p>
          ) : (
            <div className="space-y-3">
              {initialIncoming.map((inv) => (
                <div key={inv.id} className="flex flex-col justify-between gap-3 rounded-xl border border-border bg-background/50 p-4 text-xs sm:flex-row sm:items-center">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-foreground">{inv.organizationName}</span>
                      <Badge variant="accent">{inv.intendedRoleLabel}</Badge>
                    </div>
                    <p className="mt-1 text-muted-foreground">
                      Invited by {inv.invitedByName}
                      {inv.organizationCity ? ` · ${inv.organizationCity}` : ""} · Expires{" "}
                      {new Intl.DateTimeFormat("en-IN", { dateStyle: "medium" }).format(
                        new Date(inv.expiresAt)
                      )}
                    </p>
                  </div>
                  <Button asChild size="sm" variant="outline">
                    <Link href="/dashboard/broker/notifications">Find Link in Notifications</Link>
                  </Button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
