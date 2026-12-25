"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  CheckCircle2,
  Globe,
  Laptop,
  LogOut,
  RefreshCw,
  ShieldAlert,
  Smartphone,
  Tablet,
} from "lucide-react";
import {
  AccountSettingsLayout,
  DestructiveConfirmDialog,
  SettingsListSkeleton,
  SettingsSection,
  type AccountSettingsSectionKey,
} from "@/components/account/account-settings-primitives";
import {
  formatAccountDateTime,
  formatRoleLabel,
  parseUserAgentSummary,
} from "@/components/account/account-settings-utils";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export type ActiveSessionRecord = {
  id: string;
  activeRole: string;
  persistent: boolean;
  createdAt: string;
  lastSeenAt: string;
  expiresAt: string;
  userAgent: string | null;
  current: boolean;
};

function DeviceIcon({
  type,
}: {
  type: "mobile" | "tablet" | "desktop" | "unknown";
}) {
  if (type === "mobile") {
    return <Smartphone className="h-5 w-5" aria-hidden="true" />;
  }
  if (type === "tablet") {
    return <Tablet className="h-5 w-5" aria-hidden="true" />;
  }
  if (type === "desktop") {
    return <Laptop className="h-5 w-5" aria-hidden="true" />;
  }
  return <Globe className="h-5 w-5" aria-hidden="true" />;
}

export function SessionManager({
  initialSessions,
  onSelectSection,
}: {
  initialSessions?: ActiveSessionRecord[];
  onSelectSection?: (section: AccountSettingsSectionKey) => void;
}) {
  const [sessions, setSessions] = React.useState<ActiveSessionRecord[]>(
    initialSessions ?? []
  );
  const [error, setError] = React.useState("");
  const [statusMessage, setStatusMessage] = React.useState("");
  const [busyId, setBusyId] = React.useState("");
  const [bulkBusy, setBulkBusy] = React.useState(false);
  const [loaded, setLoaded] = React.useState(Boolean(initialSessions));
  const [refreshing, setRefreshing] = React.useState(false);
  const [pendingSession, setPendingSession] =
    React.useState<ActiveSessionRecord | null>(null);
  const [revokeOthersOpen, setRevokeOthersOpen] = React.useState(false);

  const refresh = React.useCallback(async () => {
    const response = await fetch("/api/account/sessions", {
      cache: "no-store",
    });
    const result = (await response.json()) as {
      sessions?: ActiveSessionRecord[];
      message?: string;
    };
    if (!response.ok) {
      throw new Error(result.message ?? "Sessions could not be loaded.");
    }
    const next = [...(result.sessions ?? [])].sort((a, b) => {
      if (a.current !== b.current) return a.current ? -1 : 1;
      return (
        new Date(b.lastSeenAt).getTime() - new Date(a.lastSeenAt).getTime()
      );
    });
    setSessions(next);
  }, []);

  React.useEffect(() => {
    if (initialSessions) return;
    void refresh()
      .catch((reason: unknown) =>
        setError(
          reason instanceof Error
            ? reason.message
            : "Sessions could not be loaded."
        )
      )
      .finally(() => setLoaded(true));
  }, [initialSessions, refresh]);

  async function handleManualRefresh() {
    if (refreshing) return;
    setRefreshing(true);
    setError("");
    try {
      await refresh();
    } catch (reason) {
      setError(
        reason instanceof Error
          ? reason.message
          : "Sessions could not be refreshed."
      );
    } finally {
      setRefreshing(false);
    }
  }

  async function confirmRevokeSingle() {
    if (!pendingSession) return;
    const session = pendingSession;
    setBusyId(session.id);
    setError("");
    setStatusMessage("");
    try {
      const response = await fetch(
        `/api/account/sessions/${encodeURIComponent(session.id)}`,
        { method: "DELETE" }
      );
      const result = (await response.json()) as {
        message?: string;
        currentSessionRevoked?: boolean;
      };
      if (!response.ok) {
        throw new Error(result.message ?? "This session could not be revoked.");
      }
      setPendingSession(null);
      if (result.currentSessionRevoked) {
        window.location.assign("/login");
        return;
      }
      setStatusMessage("The selected session has been signed out.");
      await refresh();
    } catch (reason) {
      setPendingSession(null);
      setError(
        reason instanceof Error
          ? reason.message
          : "This session could not be revoked."
      );
    } finally {
      setBusyId("");
    }
  }

  const otherSessions = React.useMemo(
    () => sessions.filter((session) => !session.current),
    [sessions]
  );

  async function confirmRevokeAllOthers() {
    if (bulkBusy || otherSessions.length === 0) return;
    setBulkBusy(true);
    setError("");
    setStatusMessage("");
    try {
      for (const session of otherSessions) {
        const response = await fetch(
          `/api/account/sessions/${encodeURIComponent(session.id)}`,
          { method: "DELETE" }
        );
        if (!response.ok) {
          const result = (await response.json()) as { message?: string };
          throw new Error(
            result.message ?? "One or more sessions could not be signed out."
          );
        }
      }
      setRevokeOthersOpen(false);
      setStatusMessage(
        `Signed out ${otherSessions.length} other ${
          otherSessions.length === 1 ? "session" : "sessions"
        }. Your current device remains signed in.`
      );
      await refresh();
    } catch (reason) {
      setRevokeOthersOpen(false);
      setError(
        reason instanceof Error
          ? reason.message
          : "Could not sign out other sessions."
      );
    } finally {
      setBulkBusy(false);
    }
  }

  return (
    <AccountSettingsLayout
      activeSection="sessions"
      title="Active Sessions"
      description="Review every browser or device currently signed in to your Property25 account and revoke any session you no longer recognize."
      onSelectSection={onSelectSection}
      headerAction={
        <Button
          type="button"
          variant="outline"
          size="sm"
          isLoading={refreshing}
          loadingText="Refreshing…"
          onClick={() => void handleManualRefresh()}
        >
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Refresh list</span>
        </Button>
      }
    >
      <SettingsSection
        eyebrow="Signed-In Devices"
        title={`Devices with active access${
          loaded ? ` (${sessions.length})` : ""
        }`}
        description="Your current browser is pinned at the top so you can clearly distinguish it from other sessions."
        action={
          otherSessions.length > 0 ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={bulkBusy}
              onClick={() => setRevokeOthersOpen(true)}
              className="border-destructive/30 text-destructive hover:bg-destructive/10"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Sign out other devices ({otherSessions.length})</span>
            </Button>
          ) : null
        }
      >
        {error ? (
          <Alert tone="error" className="mb-5">
            {error}
          </Alert>
        ) : null}
        {statusMessage ? (
          <Alert tone="success" className="mb-5">
            {statusMessage}
          </Alert>
        ) : null}

        {!loaded ? (
          <SettingsListSkeleton rows={3} />
        ) : sessions.length > 0 ? (
          <ul className="divide-y divide-border">
            {sessions.map((session) => {
              const parsed = parseUserAgentSummary(session.userAgent);
              const isBusy = busyId === session.id;

              return (
                <li
                  key={session.id}
                  className="flex flex-col justify-between gap-4 py-5 first:pt-0 last:pb-0 sm:flex-row sm:items-center"
                >
                  <div className="flex items-start gap-3.5 min-w-0">
                    <span
                      className={
                        session.current
                          ? "flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-primary/25 bg-primary-subtle text-primary"
                          : "flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-border bg-warm/70 text-slate-blue-700"
                      }
                    >
                      <DeviceIcon type={parsed.deviceType} />
                    </span>

                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-bold text-foreground sm:text-[15px]">
                          {session.current
                            ? `This device · ${parsed.summary}`
                            : parsed.summary}
                        </p>
                        {session.current ? (
                          <Badge variant="success">
                            <CheckCircle2
                              className="h-3 w-3"
                              aria-hidden="true"
                            />
                            <span>Current session</span>
                          </Badge>
                        ) : null}
                        <Badge variant="secondary" className="text-[11px]">
                          {formatRoleLabel(session.activeRole)}
                        </Badge>
                        {session.persistent ? (
                          <Badge variant="outline" className="text-[11px]">
                            Remembered
                          </Badge>
                        ) : null}
                      </div>

                      <p className="text-xs leading-5 text-muted-foreground tabular-nums">
                        Last active{" "}
                        <strong className="font-medium text-foreground">
                          {formatAccountDateTime(session.lastSeenAt)}
                        </strong>{" "}
                        · Signed in {formatAccountDateTime(session.createdAt)} ·
                        Expires {formatAccountDateTime(session.expiresAt)}
                      </p>
                    </div>
                  </div>

                  <div className="shrink-0 sm:pl-4">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={isBusy || bulkBusy}
                      onClick={() => setPendingSession(session)}
                      className="border-border hover:border-destructive/40 hover:bg-destructive/10 hover:text-destructive"
                    >
                      {isBusy
                        ? "Ending…"
                        : session.current
                          ? "Sign out this device"
                          : "End session"}
                    </Button>
                  </div>
                </li>
              );
            })}
          </ul>
        ) : (
          <div className="rounded-xl border border-dashed border-border bg-warm/40 p-6 text-center text-sm text-muted-foreground">
            There are no active sessions recorded for this account.
          </div>
        )}

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-warm/50 px-4 py-3 text-xs">
          <span className="inline-flex items-center gap-2 text-muted-foreground">
            <ShieldAlert
              className="h-4 w-4 shrink-0 text-primary"
              aria-hidden="true"
            />
            <span>
              Notice an unfamiliar session? End it right away and update your
              account password.
            </span>
          </span>
          <Link
            href="/dashboard/settings#password"
            className="inline-flex items-center gap-1 font-semibold text-primary underline-offset-4 hover:underline"
          >
            <span>Change password</span>
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      </SettingsSection>

      {/* Single Session Revocation Dialog */}
      <DestructiveConfirmDialog
        open={Boolean(pendingSession)}
        onOpenChange={(open) => {
          if (!open && !busyId) setPendingSession(null);
        }}
        title={
          pendingSession?.current
            ? "Sign out this device?"
            : "End this active session?"
        }
        description={
          pendingSession?.current
            ? "Ending your current session will immediately sign you out of Property25 on this browser and redirect you to sign in."
            : `This will immediately sign out ${
                parseUserAgentSummary(pendingSession?.userAgent).summary
              }. They will need to enter your password again to regain access.`
        }
        confirmLabel={
          pendingSession?.current ? "Sign out now" : "End session"
        }
        busy={Boolean(busyId)}
        onConfirm={confirmRevokeSingle}
      />

      {/* Sign Out All Other Devices Dialog */}
      <DestructiveConfirmDialog
        open={revokeOthersOpen}
        onOpenChange={setRevokeOthersOpen}
        title={`Sign out ${otherSessions.length} other ${
          otherSessions.length === 1 ? "device" : "devices"
        }?`}
        description="Every signed-in browser and device except this current session will be signed out immediately."
        consequences={[
          "Your current browser remains signed in.",
          "Other browsers will require fresh authentication to access your account.",
        ]}
        confirmLabel="Sign out other devices"
        busy={bulkBusy}
        onConfirm={confirmRevokeAllOthers}
      />
    </AccountSettingsLayout>
  );
}
