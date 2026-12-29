"use client";

import * as React from "react";
import Link from "next/link";
import {
  Bell,
  Building2,
  CalendarClock,
  Check,
  CheckCheck,
  ExternalLink,
  LifeBuoy,
  Loader2,
  MessageSquare,
  Search,
  Settings,
  ShieldAlert,
  Users,
} from "lucide-react";
import { useNotificationHref } from "@/components/buyer/buyer-shell-context";
import {
  dispatchNotificationCountSync,
  formatRelativeNotificationTime,
  NOTIFICATION_SYNC_EVENT,
} from "@/components/customer-account/customer-account-utils";
import type { NotificationItemDto } from "@/modules/notifications/service";
import { cn } from "@/lib/utils/cn";

function CategoryIcon({ category }: { category: string }) {
  switch (category) {
    case "PROPERTIES":
      return <Building2 className="h-4 w-4 text-primary" aria-hidden="true" />;
    case "ENQUIRIES":
    case "LEADS":
      return <MessageSquare className="h-4 w-4 text-success" aria-hidden="true" />;
    case "SITE_VISITS":
    case "FOLLOW_UPS":
      return <CalendarClock className="h-4 w-4 text-warning" aria-hidden="true" />;
    case "SAVED_SEARCHES":
      return <Search className="h-4 w-4 text-slate-blue-700" aria-hidden="true" />;
    case "AGENCY":
      return <Users className="h-4 w-4 text-slate-blue-700" aria-hidden="true" />;
    case "SUPPORT":
      return <LifeBuoy className="h-4 w-4 text-slate-blue-700" aria-hidden="true" />;
    case "ACCOUNT":
      return <ShieldAlert className="h-4 w-4 text-destructive" aria-hidden="true" />;
    default:
      return <Bell className="h-4 w-4 text-slate-blue-700" aria-hidden="true" />;
  }
}

export interface GlobalNotificationBellProps {
  initialUnreadCount?: number;
  pollIntervalMs?: number;
  showDashboardLinks?: boolean;
  notificationsHref?: string;
  preferencesHref?: string;
  renderPopover?: (props: {
    trigger: React.ReactElement;
    panel: React.ReactNode;
    open: boolean;
    onOpenChange: (open: boolean) => void;
  }) => React.ReactNode;
}

export function GlobalNotificationBell({
  initialUnreadCount,
  pollIntervalMs = 45_000,
  showDashboardLinks = true,
  notificationsHref = "/dashboard/notifications",
  preferencesHref = "/dashboard/settings/notifications",
  renderPopover,
}: GlobalNotificationBellProps) {
  const publicHeader = Boolean(renderPopover);
  const notificationHref = useNotificationHref();
  const hasServerInitialCount = initialUnreadCount !== undefined;
  const [open, setOpen] = React.useState(false);
  const [unreadCount, setUnreadCount] = React.useState<number>(
    initialUnreadCount ?? 0
  );
  const [items, setItems] = React.useState<NotificationItemDto[]>([]);
  const [loading, setLoading] = React.useState(false);
  const [busyAction, setBusyAction] = React.useState(false);
  const [actionError, setActionError] = React.useState<string | null>(null);

  const containerRef = React.useRef<HTMLDivElement | null>(null);
  const inFlightRef = React.useRef(false);
  const failureCountRef = React.useRef(0);
  const mountedRef = React.useRef(true);
  const abortControllerRef = React.useRef<AbortController | null>(null);

  React.useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      abortControllerRef.current?.abort();
    };
  }, []);

  // Cross-component unread synchronization from NotificationCenterWorkspace
  React.useEffect(() => {
    const onSync = (event: Event) => {
      const detail = (event as CustomEvent<{ unreadCount?: number }>).detail;
      if (typeof detail?.unreadCount === "number" && mountedRef.current) {
        setUnreadCount(Math.max(0, detail.unreadCount));
      }
    };
    window.addEventListener(NOTIFICATION_SYNC_EVENT, onSync);
    return () => window.removeEventListener(NOTIFICATION_SYNC_EVENT, onSync);
  }, []);

  const fetchSummary = React.useCallback(async (showSpinner = false) => {
    if (inFlightRef.current) return;
    inFlightRef.current = true;
    if (showSpinner && mountedRef.current) {
      setLoading(true);
      setActionError(null);
    }

    const controller = new AbortController();
    abortControllerRef.current = controller;
    const timeoutId = setTimeout(() => controller.abort(), 10_000);

    try {
      const res = await fetch("/api/notifications/bell", {
        cache: "no-store",
        signal: controller.signal,
      });
      if (!mountedRef.current) return;
      if (res.ok) {
        const readableRes =
          typeof res.clone === "function" ? res.clone() : res;
        const body = await readableRes.json();
        if (mountedRef.current && body?.data) {
          setUnreadCount(Number(body.data.unreadCount ?? 0));
          setItems(body.data.latestItems ?? []);
          failureCountRef.current = 0;
        }
      } else {
        failureCountRef.current += 1;
        if (showSpinner && mountedRef.current) {
          setActionError("Could not refresh notifications.");
        }
      }
    } catch (err) {
      if ((err as Error)?.name !== "AbortError") {
        failureCountRef.current += 1;
        if (showSpinner && mountedRef.current) {
          setActionError("Network error while loading notifications.");
        }
      }
    } finally {
      clearTimeout(timeoutId);
      inFlightRef.current = false;
      if (showSpinner && mountedRef.current) setLoading(false);
    }
  }, []);

  // Visibility-aware polling with exponential backoff on failures
  React.useEffect(() => {
    if (!hasServerInitialCount) {
      void fetchSummary(false);
    }

    let timer: ReturnType<typeof setTimeout> | null = null;
    let cancelled = false;

    const scheduleNext = () => {
      if (cancelled) return;
      const backoffMultiplier = Math.min(8, Math.pow(2, failureCountRef.current));
      const delay = pollIntervalMs * backoffMultiplier;
      timer = setTimeout(async () => {
        if (
          typeof document !== "undefined" &&
          document.visibilityState === "visible"
        ) {
          await fetchSummary(false);
        }
        scheduleNext();
      }, delay);
    };

    scheduleNext();

    const handleVisibilityChange = () => {
      if (
        typeof document !== "undefined" &&
        document.visibilityState === "visible"
      ) {
        void fetchSummary(false);
      }
    };

    if (typeof document !== "undefined") {
      document.addEventListener("visibilitychange", handleVisibilityChange);
    }

    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
      if (typeof document !== "undefined") {
        document.removeEventListener("visibilitychange", handleVisibilityChange);
      }
    };
  }, [fetchSummary, hasServerInitialCount, pollIntervalMs]);

  // Close on Escape or outside click
  React.useEffect(() => {
    if (!open || publicHeader) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    const onMouseDown = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("mousedown", onMouseDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("mousedown", onMouseDown);
    };
  }, [open, publicHeader]);

  async function handleToggleOpen() {
    const next = !open;
    setOpen(next);
    if (next) {
      await fetchSummary(items.length === 0);
    }
  }

  async function handleMarkRead(id: string) {
    setBusyAction(true);
    setActionError(null);
    try {
      const res = await fetch(`/api/notifications/${encodeURIComponent(id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "READ" }),
      });
      if (res.ok) {
        setItems((prev) =>
          prev.map((item) =>
            item.id === id
              ? { ...item, readAt: new Date().toISOString() }
              : item
          )
        );
        const nextCount = Math.max(0, unreadCount - 1);
        setUnreadCount(nextCount);
        dispatchNotificationCountSync(nextCount);
      } else {
        setActionError("Unable to mark notification as read.");
      }
    } catch {
      setActionError("Network error while updating notification.");
    } finally {
      setBusyAction(false);
    }
  }

  async function handleMarkAllRead() {
    setBusyAction(true);
    setActionError(null);
    try {
      const res = await fetch("/api/notifications", { method: "PATCH" });
      if (res.ok) {
        const nowIso = new Date().toISOString();
        setItems((prev) =>
          prev.map((item) => ({ ...item, readAt: item.readAt ?? nowIso }))
        );
        setUnreadCount(0);
        dispatchNotificationCountSync(0);
      } else {
        setActionError("Unable to mark all notifications as read.");
      }
    } catch {
      setActionError("Network error while updating notifications.");
    } finally {
      setBusyAction(false);
    }
  }

  const trigger = (
    <button
      type="button"
      onClick={publicHeader ? undefined : () => void handleToggleOpen()}
      aria-expanded={open}
      aria-haspopup="dialog"
      className={cn(
        "relative inline-flex h-10 w-10 items-center justify-center rounded-xl border border-border bg-surface text-foreground transition hover:bg-warm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        publicHeader &&
          "size-11 rounded-md border-transparent text-supporting hover:bg-secondary-subtle"
      )}
    >
      <span className="sr-only">
        {unreadCount > 0 ? `Notifications (${unreadCount} unread)` : "Notifications"}
      </span>
      <Bell className="h-4 w-4" aria-hidden="true" />
      {unreadCount > 0 ? (
        <span aria-hidden="true" className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold tabular-nums text-primary-foreground shadow-subtle">
          {unreadCount > 99 ? "99+" : unreadCount}
        </span>
      ) : null}
    </button>
  );

  const panel = (
    <div className="property25-theme text-foreground">
      <div className="flex items-center justify-between border-b border-border bg-warm/70 px-4 py-3">
        <div className="flex items-center gap-2">
          <span className="font-display text-sm font-bold text-foreground">
            Notifications
          </span>
          {unreadCount > 0 ? (
            <span className="rounded-md border border-primary/20 bg-primary-subtle px-2 py-0.5 text-[11px] font-bold tabular-nums text-primary">
              {unreadCount} new
            </span>
          ) : null}
        </div>
        {unreadCount > 0 ? (
          <button
            type="button"
            disabled={busyAction}
            onClick={() => void handleMarkAllRead()}
            className="inline-flex items-center gap-1 text-xs font-semibold text-primary underline-offset-4 hover:underline disabled:opacity-50"
          >
            <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Mark all read</span>
          </button>
        ) : null}
      </div>

      {actionError ? (
        <div
          role="alert"
          className="border-b border-destructive/20 bg-destructive/10 px-4 py-2 text-[11px] font-medium text-destructive"
        >
          {actionError}
        </div>
      ) : null}

      <div className="max-h-[380px] divide-y divide-border overflow-y-auto">
        {loading ? (
          <div className="flex items-center justify-center gap-2 py-8 text-xs text-muted-foreground">
            <Loader2
              className="h-4 w-4 animate-spin text-primary"
              aria-hidden="true"
            />
            <span>Loading recent notifications...</span>
          </div>
        ) : items.length === 0 ? (
          <div className="px-4 py-8 text-center">
            <Bell
              className="mx-auto h-7 w-7 text-muted-foreground/50"
              aria-hidden="true"
            />
            <p className="mt-2 text-xs font-semibold text-foreground">
              No recent notifications
            </p>
            <p className="mt-0.5 text-[11px] text-muted-foreground">
              Listing updates, enquiries, and site visit reminders appear here.
            </p>
          </div>
        ) : (
          items.map((item) => {
            const isUnread = !item.readAt;
            const safeUrl = notificationHref(item);

            return (
              <div
                key={item.id}
                className={cn(
                  "flex items-start gap-3 px-4 py-3.5 transition-colors",
                  isUnread
                    ? "bg-primary-subtle/35"
                    : "bg-surface hover:bg-warm/40"
                )}
              >
                <div className="relative mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-border bg-surface">
                  <CategoryIcon category={item.category ?? "SYSTEM"} />
                  {isUnread ? (
                    <span
                      aria-hidden="true"
                      className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-primary ring-2 ring-surface"
                    />
                  ) : null}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-xs font-bold text-foreground">
                      {item.title}
                    </span>
                    <span className="shrink-0 text-[10px] tabular-nums text-muted-foreground">
                      {formatRelativeNotificationTime(item.createdAt)}
                    </span>
                  </div>
                  <p className="mt-0.5 line-clamp-2 text-[11px] leading-relaxed text-muted-foreground">
                    {item.body}
                  </p>
                  <div className="mt-2 flex items-center gap-3 text-[11px]">
                    {safeUrl ? (
                      <Link
                        href={safeUrl}
                        onClick={() => {
                          if (isUnread) void handleMarkRead(item.id);
                          setOpen(false);
                        }}
                        className="inline-flex items-center gap-1 font-semibold text-primary underline-offset-4 hover:underline"
                      >
                        <span>Open</span>
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </Link>
                    ) : null}
                    {isUnread ? (
                      <button
                        type="button"
                        disabled={busyAction}
                        onClick={() => void handleMarkRead(item.id)}
                        className="inline-flex items-center gap-1 font-medium text-slate-blue-700 hover:text-foreground"
                      >
                        <Check className="h-3 w-3" aria-hidden="true" />
                        <span>Mark read</span>
                      </button>
                    ) : null}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {showDashboardLinks ? (
        <div className="flex items-center justify-between border-t border-border bg-warm/60 px-4 py-2.5 text-xs">
          <Link
            href={notificationsHref}
            onClick={() => setOpen(false)}
            className="font-bold text-primary underline-offset-4 hover:underline"
          >
            View All Notifications
          </Link>
          <Link
            href={preferencesHref}
            onClick={() => setOpen(false)}
            className="inline-flex items-center gap-1 font-medium text-slate-blue-700 hover:text-foreground"
          >
            <Settings className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Preferences</span>
          </Link>
        </div>
      ) : null}
    </div>
  );

  if (renderPopover) {
    return renderPopover({
      trigger,
      panel,
      open,
      onOpenChange: (next) => {
        setOpen(next);
        if (next) void fetchSummary(items.length === 0);
      },
    });
  }

  return (
    <div ref={containerRef} className="relative inline-block">
      {trigger}
      {open ? (
        <div
          role="dialog"
          aria-label="Recent notifications"
          className="absolute right-0 z-50 mt-2 w-[360px] max-w-[92vw] overflow-hidden rounded-2xl border border-border bg-surface shadow-floating sm:w-[400px]"
        >
          {panel}
        </div>
      ) : null}
    </div>
  );
}
