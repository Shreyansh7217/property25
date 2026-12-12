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
import type { NotificationItemDto } from "@/modules/notifications/service";
import { cn } from "@/lib/utils/cn";

function formatRelativeTime(isoString: string): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(isoString).getTime()) / 1000));
  if (diffSec < 60) return "Just now";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 7) return `${diffDay}d ago`;
  return new Intl.DateTimeFormat("en-IN", { dateStyle: "short" }).format(new Date(isoString));
}

function CategoryIcon({ category }: { category: string }) {
  switch (category) {
    case "PROPERTIES":
      return <Building2 className="h-4 w-4 text-blue-600" aria-hidden="true" />;
    case "ENQUIRIES":
    case "LEADS":
      return <MessageSquare className="h-4 w-4 text-emerald-600" aria-hidden="true" />;
    case "SITE_VISITS":
    case "FOLLOW_UPS":
      return <CalendarClock className="h-4 w-4 text-amber-600" aria-hidden="true" />;
    case "SAVED_SEARCHES":
      return <Search className="h-4 w-4 text-indigo-600" aria-hidden="true" />;
    case "AGENCY":
      return <Users className="h-4 w-4 text-purple-600" aria-hidden="true" />;
    case "SUPPORT":
      return <LifeBuoy className="h-4 w-4 text-teal-600" aria-hidden="true" />;
    case "ACCOUNT":
      return <ShieldAlert className="h-4 w-4 text-rose-600" aria-hidden="true" />;
    default:
      return <Bell className="h-4 w-4 text-slate-600" aria-hidden="true" />;
  }
}

export interface GlobalNotificationBellProps {
  initialUnreadCount?: number;
  pollIntervalMs?: number;
  showDashboardLinks?: boolean;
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
  renderPopover,
}: GlobalNotificationBellProps) {
  const publicHeader = Boolean(renderPopover);
  const hasServerInitialCount = initialUnreadCount !== undefined;
  const [open, setOpen] = React.useState(false);
  const [unreadCount, setUnreadCount] = React.useState<number>(initialUnreadCount ?? 0);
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
        const readableRes = typeof res.clone === "function" ? res.clone() : res;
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

  // Controlled visibility-aware polling with exponential backoff on failures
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
        if (typeof document !== "undefined" && document.visibilityState === "visible") {
          await fetchSummary(false);
        }
        scheduleNext();
      }, delay);
    };

    scheduleNext();

    const handleVisibilityChange = () => {
      if (typeof document !== "undefined" && document.visibilityState === "visible") {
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
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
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
            item.id === id ? { ...item, readAt: new Date().toISOString() } : item
          )
        );
        setUnreadCount((c) => Math.max(0, c - 1));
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
        setItems((prev) => prev.map((item) => ({ ...item, readAt: item.readAt ?? nowIso })));
        setUnreadCount(0);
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
      aria-label={
        unreadCount > 0
          ? `Notifications (${unreadCount} unread)`
          : "Notifications"
      }
      aria-expanded={open}
      aria-haspopup="dialog"
      className={cn(
        "relative inline-flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-surface text-foreground transition hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        publicHeader && "size-11 rounded-md border-transparent text-supporting hover:bg-secondary-subtle",
      )}
    >
      <Bell className="h-4 w-4" aria-hidden="true" />
      {unreadCount > 0 ? (
        <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-brand-primary px-1 text-[10px] font-bold text-white shadow-sm">
          {unreadCount > 99 ? "99+" : unreadCount}
        </span>
      ) : null}
    </button>
  );
  const panel = (
    <>
      <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/80 px-4 py-3">
        <div className="flex items-center gap-2">
          <span className="font-heading text-sm font-bold text-slate-900">
            Notifications
          </span>
          {unreadCount > 0 ? (
            <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-bold text-brand-primary", publicHeader ? "bg-primary-subtle" : "bg-blue-100")}>
              {unreadCount} new
            </span>
          ) : null}
        </div>
        {unreadCount > 0 ? (
          <button
            type="button"
            disabled={busyAction}
            onClick={() => void handleMarkAllRead()}
            className="inline-flex items-center gap-1 text-xs font-semibold text-brand-primary hover:underline disabled:opacity-50"
          >
            <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Mark all read</span>
          </button>
        ) : null}
      </div>

      {actionError ? (
        <div role="alert" className="border-b border-destructive/20 bg-destructive/10 px-4 py-2 text-[11px] font-medium text-destructive">
          {actionError}
        </div>
      ) : null}

      <div className="max-h-[360px] divide-y divide-slate-100 overflow-y-auto">
        {loading ? (
          <div className="flex items-center justify-center gap-2 py-8 text-xs text-slate-500">
            <Loader2 className="h-4 w-4 animate-spin text-brand-primary" />
            <span>Loading recent notifications...</span>
          </div>
        ) : items.length === 0 ? (
          <div className="px-4 py-8 text-center">
            <Bell className="mx-auto h-7 w-7 text-slate-300" aria-hidden="true" />
            <p className="mt-2 text-xs font-semibold text-slate-800">
              No recent notifications
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500">
              Listing updates, enquiries, and site visit reminders appear here.
            </p>
          </div>
        ) : (
          items.map((item) => {
            const isUnread = !item.readAt;
            return (
              <div
                key={item.id}
                className={cn(
                  "flex items-start gap-3 px-4 py-3 transition-colors",
                  isUnread && (publicHeader ? "bg-primary-subtle/50" : "bg-blue-50/40"),
                  !isUnread && (publicHeader ? "bg-surface hover:bg-surface-muted" : "bg-white hover:bg-slate-50"),
                )}
              >
                <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-slate-100">
                  <CategoryIcon category={item.category ?? "SYSTEM"} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-xs font-bold text-slate-900">
                      {item.title}
                    </span>
                    <span className={cn("shrink-0 text-[10px]", publicHeader ? "text-muted-foreground" : "text-slate-400")}>
                      {formatRelativeTime(item.createdAt)}
                    </span>
                  </div>
                  <p className="mt-0.5 line-clamp-2 text-[11px] leading-relaxed text-slate-600">
                    {item.body}
                  </p>
                  <div className="mt-2 flex items-center gap-3 text-[11px]">
                    {item.actionUrl ? (
                      <Link
                        href={item.actionUrl}
                        onClick={() => {
                          if (isUnread) void handleMarkRead(item.id);
                          setOpen(false);
                        }}
                        className="inline-flex items-center gap-1 font-semibold text-brand-primary hover:underline"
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
                        className="inline-flex items-center gap-1 font-medium text-slate-500 hover:text-slate-800"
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

      {showDashboardLinks && <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50 px-4 py-2.5 text-xs">
        <Link
          href="/dashboard/notifications"
          onClick={() => setOpen(false)}
          className="font-bold text-brand-primary hover:underline"
        >
          View All Notifications
        </Link>
        <Link
          href="/dashboard/settings/notifications"
          onClick={() => setOpen(false)}
          className="inline-flex items-center gap-1 font-medium text-slate-600 hover:text-slate-900"
        >
          <Settings className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Preferences</span>
        </Link>
      </div>}
    </>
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
      {open && (
        <div
          role="dialog"
          aria-label="Recent notifications"
          className="absolute right-0 z-50 mt-2 w-[340px] max-w-[92vw] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl sm:w-[380px]"
        >
          {panel}
        </div>
      )}
    </div>
  );
}
