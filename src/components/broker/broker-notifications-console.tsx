"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowUpRight,
  Bell,
  Briefcase,
  Building2,
  Check,
  CheckCheck,
  CreditCard,
  Loader2,
  MessageSquareText,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import { DashboardPageHeader } from "@/components/broker/broker-dashboard-primitives";
import { NOTIFICATION_SYNC_EVENT } from "@/components/customer-account/customer-account-utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils/cn";
import type { NotificationItemDto } from "@/modules/notifications/service";

export interface BrokerNotificationsData {
  items: NotificationItemDto[];
  totalCount: number;
  unreadCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

type NotificationCategoryFilter =
  | "ALL"
  | "LEADS"
  | "PROPERTIES"
  | "COMMERCIAL"
  | "AGENCY";

function classifyNotificationCategory(
  type: string
): Exclude<NotificationCategoryFilter, "ALL"> {
  const upper = type.toUpperCase();
  if (
    upper.includes("LEAD") ||
    upper.includes("ENQUIR") ||
    upper.includes("VISIT") ||
    upper.includes("FOLLOW")
  ) {
    return "LEADS";
  }
  if (
    upper.includes("PAY") ||
    upper.includes("BILL") ||
    upper.includes("SUBSCRIPTION") ||
    upper.includes("ORDER") ||
    upper.includes("INVOICE") ||
    upper.includes("REFUND")
  ) {
    return "COMMERCIAL";
  }
  if (
    upper.includes("AGENCY") ||
    upper.includes("TEAM") ||
    upper.includes("INVIT") ||
    upper.includes("ASSIGN")
  ) {
    return "AGENCY";
  }
  return "PROPERTIES";
}

function getDateBucketLabel(isoDate: string, nowRef: Date): "Today" | "Yesterday" | "Earlier" {
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return "Earlier";

  const startOfToday = new Date(
    nowRef.getFullYear(),
    nowRef.getMonth(),
    nowRef.getDate()
  ).getTime();
  const startOfItem = new Date(
    d.getFullYear(),
    d.getMonth(),
    d.getDate()
  ).getTime();
  const diffDays = Math.round((startOfToday - startOfItem) / 86_400_000);

  if (diffDays <= 0) return "Today";
  if (diffDays === 1) return "Yesterday";
  return "Earlier";
}

function formatNotificationTypeLabel(type: string): string {
  return type
    .toLowerCase()
    .split("_")
    .map((part) => (part ? part.charAt(0).toUpperCase() + part.slice(1) : ""))
    .join(" ");
}

function NotificationCategoryIcon({
  category,
  className,
}: {
  category: Exclude<NotificationCategoryFilter, "ALL">;
  className?: string;
}) {
  switch (category) {
    case "LEADS":
      return <MessageSquareText className={className} aria-hidden="true" />;
    case "COMMERCIAL":
      return <CreditCard className={className} aria-hidden="true" />;
    case "AGENCY":
      return <Briefcase className={className} aria-hidden="true" />;
    default:
      return <Building2 className={className} aria-hidden="true" />;
  }
}

export function BrokerNotificationsConsole({
  initialData,
}: {
  initialData: BrokerNotificationsData;
}) {
  const router = useRouter();
  const [data, setData] = React.useState<BrokerNotificationsData>(initialData);
  const [readFilter, setReadFilter] = React.useState<"ALL" | "UNREAD">("ALL");
  const [categoryFilter, setCategoryFilter] =
    React.useState<NotificationCategoryFilter>("ALL");
  const [busy, setBusy] = React.useState(false);
  const [markingId, setMarkingId] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  const broadcastUnreadSync = React.useCallback((unreadCount: number) => {
    try {
      window.dispatchEvent(
        new CustomEvent(NOTIFICATION_SYNC_EVENT, {
          detail: { unreadCount: Math.max(0, unreadCount) },
        })
      );
    } catch {
      // Ignore synthetic environment CustomEvent failures
    }
  }, []);

  const refresh = React.useCallback(
    async (nextFilter: "ALL" | "UNREAD" = readFilter, nextPage = 1) => {
      setBusy(true);
      setError(null);
      try {
        const res = await fetch(
          `/api/owner/notifications?filter=${nextFilter}&page=${nextPage}&pageSize=25`,
          { cache: "no-store" }
        );
        if (!res.ok) {
          throw new Error("Could not load notifications right now.");
        }
        const nextData = (await res.json()) as BrokerNotificationsData;
        setData(nextData);
        broadcastUnreadSync(nextData.unreadCount);
        router.refresh();
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Could not refresh notifications."
        );
      } finally {
        setBusy(false);
      }
    },
    [readFilter, router, broadcastUnreadSync]
  );

  async function markSingleRead(notificationId: string) {
    setMarkingId(notificationId);
    setError(null);
    try {
      const res = await fetch(
        `/api/owner/notifications/${encodeURIComponent(notificationId)}`,
        { method: "PATCH" }
      );
      if (!res.ok) {
        throw new Error("Could not mark notification as read.");
      }
      await refresh(readFilter, data.page);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not update notification."
      );
    } finally {
      setMarkingId(null);
    }
  }

  async function markAllRead() {
    if (busy || data.unreadCount === 0) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/owner/notifications", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action: "MARK_ALL_READ" }),
      });
      if (!res.ok) {
        throw new Error("Could not mark all notifications as read.");
      }
      await refresh(readFilter, 1);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not mark all notifications as read."
      );
      setBusy(false);
    }
  }

  const filteredItems = React.useMemo(() => {
    if (categoryFilter === "ALL") return data.items;
    return data.items.filter(
      (item) => classifyNotificationCategory(item.type) === categoryFilter
    );
  }, [data.items, categoryFilter]);

  const groupedItems = React.useMemo(() => {
    const nowRef = new Date();
    const groups: Record<"Today" | "Yesterday" | "Earlier", NotificationItemDto[]> = {
      Today: [],
      Yesterday: [],
      Earlier: [],
    };
    for (const item of filteredItems) {
      groups[getDateBucketLabel(item.createdAt, nowRef)].push(item);
    }
    return (["Today", "Yesterday", "Earlier"] as const)
      .map((label) => ({ label, items: groups[label] }))
      .filter((g) => g.items.length > 0);
  }, [filteredItems]);

  return (
    <div className="space-y-5" data-testid="broker-notifications-console">
      <DashboardPageHeader
        eyebrow="Operational Activity & Alerts"
        title="Notification Center"
        description="Verified buyer enquiries, listing moderation decisions, agency assignments, and payment updates."
        badges={
          <Badge
            variant="outline"
            className={cn(
              "text-[11px] font-semibold tabular-nums",
              data.unreadCount > 0
                ? "border-primary/25 bg-primary-subtle text-primary"
                : "border-border bg-warm/70 text-foreground"
            )}
          >
            {data.unreadCount > 0
              ? `${data.unreadCount} unread`
              : "All caught up"}
          </Badge>
        }
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              size="compact"
              variant="outline"
              disabled={busy}
              aria-label="Refresh notifications"
              onClick={() => void refresh(readFilter, data.page)}
              className="h-10 gap-1.5 text-xs"
            >
              <RefreshCw
                className={cn("h-3.5 w-3.5 text-slate-blue-700", busy && "animate-spin")}
                aria-hidden="true"
              />
              <span className="hidden sm:inline">Refresh</span>
            </Button>

            <Button
              type="button"
              size="compact"
              variant="outline"
              disabled={busy || data.unreadCount === 0}
              onClick={() => void markAllRead()}
              className="h-10 gap-1.5 text-xs"
            >
              {busy ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <CheckCheck className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
              )}
              <span>Mark all read</span>
            </Button>
          </div>
        }
      />

      {/* Filter Bar: Read State + Category */}
      <section
        aria-label="Notification filters"
        className="flex flex-col gap-3 rounded-2xl border border-border bg-surface p-3.5 shadow-subtle sm:flex-row sm:items-center sm:justify-between"
      >
        <div
          role="group"
          aria-label="Read status filter"
          className="inline-flex w-fit items-center gap-1 rounded-lg border border-border bg-warm/60 p-0.5"
        >
          {(
            [
              { id: "ALL", label: `All (${data.totalCount})` },
              { id: "UNREAD", label: `Unread (${data.unreadCount})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              aria-pressed={readFilter === tab.id}
              onClick={() => {
                setReadFilter(tab.id);
                void refresh(tab.id, 1);
              }}
              className={cn(
                "rounded-md px-3 py-1.5 text-xs font-semibold tabular-nums transition-colors",
                readFilter === tab.id
                  ? "bg-primary text-primary-foreground shadow-subtle"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="overflow-x-auto pb-0.5 sm:pb-0">
          <div
            role="group"
            aria-label="Category filter"
            className="flex min-w-max items-center gap-1.5"
          >
            {(
              [
                { id: "ALL", label: "All Categories" },
                { id: "LEADS", label: "Leads & Visits" },
                { id: "PROPERTIES", label: "Properties & Approvals" },
                { id: "COMMERCIAL", label: "Payments" },
                { id: "AGENCY", label: "Agency & Team" },
              ] as const
            ).map((cat) => (
              <button
                key={cat.id}
                type="button"
                aria-pressed={categoryFilter === cat.id}
                onClick={() => setCategoryFilter(cat.id)}
                className={cn(
                  "rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors",
                  categoryFilter === cat.id
                    ? "border-primary/30 bg-primary-subtle text-primary"
                    : "border-border bg-surface text-muted-foreground hover:bg-warm hover:text-foreground"
                )}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Recoverable Error Banner */}
      {error ? (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-destructive/35 bg-destructive/10 px-4 py-3 text-xs text-destructive"
        >
          <span className="inline-flex items-center gap-2 font-medium">
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </span>
          <Button
            type="button"
            size="compact"
            variant="outline"
            onClick={() => void refresh(readFilter, data.page)}
            className="h-8 gap-1.5 border-destructive/35 bg-surface text-xs text-destructive hover:bg-destructive/10"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Retry</span>
          </Button>
        </div>
      ) : null}

      {/* Notification Groups or Empty State */}
      {groupedItems.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-surface p-10 text-center shadow-subtle">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-border bg-warm text-slate-blue-700">
            {readFilter === "UNREAD" ? (
              <ShieldCheck className="h-6 w-6 text-success" aria-hidden="true" />
            ) : (
              <Bell className="h-6 w-6" aria-hidden="true" />
            )}
          </div>
          <h2 className="mt-3 font-display text-base font-bold text-foreground">
            {readFilter === "UNREAD"
              ? "No unread notifications"
              : categoryFilter !== "ALL"
                ? "No notifications in this category"
                : "No notifications yet"}
          </h2>
          <p className="mx-auto mt-1 max-w-md text-xs leading-relaxed text-muted-foreground">
            {readFilter === "UNREAD"
              ? "You are completely caught up on brokerage enquiries, moderation alerts, and workspace updates."
              : "Real buyer enquiries, listing approval updates, payment confirmations, and agency notices will appear here."}
          </p>
          {categoryFilter !== "ALL" || readFilter === "UNREAD" ? (
            <Button
              type="button"
              variant="outline"
              size="compact"
              onClick={() => {
                setCategoryFilter("ALL");
                if (readFilter !== "ALL") {
                  setReadFilter("ALL");
                  void refresh("ALL", 1);
                }
              }}
              className="mt-4 h-9 text-xs"
            >
              Show All Notifications
            </Button>
          ) : null}
        </div>
      ) : (
        <div className="space-y-5">
          {groupedItems.map((group) => (
            <section
              key={group.label}
              aria-labelledby={`notif-group-${group.label.toLowerCase()}`}
              className="space-y-2.5"
            >
              <h2
                id={`notif-group-${group.label.toLowerCase()}`}
                className="px-1 text-[11px] font-bold uppercase tracking-[0.14em] text-muted-foreground"
              >
                {group.label}
              </h2>

              <div className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-surface shadow-subtle">
                {group.items.map((item) => {
                  const isUnread = !item.readAt;
                  const category = classifyNotificationCategory(item.type);
                  const safeActionUrl =
                    item.actionUrl && item.actionUrl.startsWith("/")
                      ? item.actionUrl
                      : null;

                  return (
                    <article
                      key={item.id}
                      className={cn(
                        "flex flex-col justify-between gap-3 p-4 transition-colors sm:flex-row sm:items-center",
                        isUnread ? "bg-primary-subtle/35" : "bg-surface hover:bg-warm/35"
                      )}
                    >
                      <div className="flex min-w-0 items-start gap-3">
                        <div
                          className={cn(
                            "mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border",
                            isUnread
                              ? "border-primary/25 bg-primary-subtle text-primary"
                              : "border-border bg-warm/70 text-slate-blue-700"
                          )}
                        >
                          <NotificationCategoryIcon
                            category={category}
                            className="h-4 w-4"
                          />
                        </div>

                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            {isUnread ? (
                              <span
                                aria-label="Unread notification"
                                className="h-2 w-2 rounded-full bg-primary"
                              />
                            ) : null}
                            <span className="rounded-md border border-border bg-warm/70 px-1.5 py-0.5 text-[10px] font-semibold text-slate-blue-700">
                              {formatNotificationTypeLabel(item.type)}
                            </span>
                            <time
                              dateTime={item.createdAt}
                              className="font-mono text-[11px] text-muted-foreground"
                            >
                              {new Intl.DateTimeFormat("en-IN", {
                                dateStyle: "medium",
                                timeStyle: "short",
                              }).format(new Date(item.createdAt))}
                            </time>
                          </div>

                          <p className="text-sm font-semibold text-foreground">
                            {item.title}
                          </p>
                          <p className="text-xs leading-relaxed text-muted-foreground">
                            {item.body}
                          </p>
                        </div>
                      </div>

                      <div className="flex shrink-0 flex-wrap items-center gap-2 pl-12 sm:pl-0">
                        {safeActionUrl ? (
                          <Button
                            asChild
                            size="compact"
                            variant="outline"
                            className="h-9 gap-1 text-xs"
                          >
                            <Link href={safeActionUrl}>
                              <span>Open</span>
                              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                            </Link>
                          </Button>
                        ) : null}

                        {isUnread ? (
                          <Button
                            type="button"
                            size="compact"
                            variant="ghost"
                            disabled={busy || markingId === item.id}
                            onClick={() => void markSingleRead(item.id)}
                            className="h-9 gap-1 text-xs text-primary hover:bg-primary-subtle"
                          >
                            {markingId === item.id ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                            ) : (
                              <Check className="h-3.5 w-3.5" aria-hidden="true" />
                            )}
                            <span>Mark read</span>
                          </Button>
                        ) : null}
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          ))}

          {data.totalPages > 1 ? (
            <div className="flex items-center justify-between rounded-2xl border border-border bg-surface px-4 py-3 text-xs">
              <span className="text-muted-foreground">
                Page {data.page} of {data.totalPages}
              </span>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  size="compact"
                  variant="outline"
                  disabled={busy || data.page <= 1}
                  onClick={() => void refresh(readFilter, data.page - 1)}
                  className="h-8 text-xs"
                >
                  Previous
                </Button>
                <Button
                  type="button"
                  size="compact"
                  variant="outline"
                  disabled={busy || data.page >= data.totalPages}
                  onClick={() => void refresh(readFilter, data.page + 1)}
                  className="h-8 text-xs"
                >
                  Next
                </Button>
              </div>
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}
