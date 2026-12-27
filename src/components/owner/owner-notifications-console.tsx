"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowUpRight,
  Bell,
  Building2,
  Check,
  CheckCheck,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  Loader2,
  MessageSquareText,
  RefreshCw,
  Settings,
  ShieldCheck,
} from "lucide-react";
import {
  dispatchNotificationCountSync,
  isSafeNotificationDestination,
} from "@/components/customer-account/customer-account-utils";
import {
  OwnerEmptyState,
  OwnerErrorBanner,
  OwnerPageHeader,
  OwnerStatusBadge,
} from "@/components/owner/owner-workspace-primitives";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils/cn";
import type { NotificationItemDto } from "@/modules/notifications/service";

export interface OwnerNotificationsConsoleProps {
  initialData: {
    items: NotificationItemDto[];
    totalCount: number;
    unreadCount: number;
    page: number;
    pageSize: number;
    totalPages: number;
  };
}

type OwnerNotificationCategory =
  | "ALL"
  | "PROPERTIES"
  | "ENQUIRIES"
  | "PAYMENTS"
  | "ACCOUNT";

function classifyOwnerNotification(
  type: string
): Exclude<OwnerNotificationCategory, "ALL"> {
  const upper = type.toUpperCase();
  if (
    upper.includes("ENQUIR") ||
    upper.includes("VISIT") ||
    upper.includes("LEAD") ||
    upper.includes("CALLBACK")
  ) {
    return "ENQUIRIES";
  }
  if (
    upper.includes("PAY") ||
    upper.includes("BILLING") ||
    upper.includes("SUBSCRIPTION") ||
    upper.includes("ORDER") ||
    upper.includes("INVOICE") ||
    upper.includes("REFUND") ||
    upper.includes("PLAN") ||
    upper.includes("RENEW")
  ) {
    return "PAYMENTS";
  }
  if (
    upper.includes("ACCOUNT") ||
    upper.includes("SECURITY") ||
    upper.includes("PASSWORD") ||
    upper.includes("VERIF") ||
    upper.includes("EMAIL")
  ) {
    return "ACCOUNT";
  }
  return "PROPERTIES";
}

function formatReadableType(type: string): string {
  return type
    .toLowerCase()
    .split("_")
    .map((part) => (part ? part.charAt(0).toUpperCase() + part.slice(1) : ""))
    .join(" ");
}

function getDateBucket(isoDate: string): "Today" | "Yesterday" | "Earlier" {
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return "Earlier";
  const now = new Date();
  const startToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const startItem = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const diffDays = Math.round((startToday - startItem) / 86_400_000);
  if (diffDays <= 0) return "Today";
  if (diffDays === 1) return "Yesterday";
  return "Earlier";
}

function OwnerNotificationIcon({
  category,
  className,
}: {
  category: Exclude<OwnerNotificationCategory, "ALL">;
  className?: string;
}) {
  switch (category) {
    case "ENQUIRIES":
      return <MessageSquareText className={className} aria-hidden="true" />;
    case "PAYMENTS":
      return <CreditCard className={className} aria-hidden="true" />;
    case "ACCOUNT":
      return <ShieldCheck className={className} aria-hidden="true" />;
    default:
      return <Building2 className={className} aria-hidden="true" />;
  }
}

export function OwnerNotificationsConsole({
  initialData,
}: OwnerNotificationsConsoleProps) {
  const router = useRouter();
  const [data, setData] = React.useState(initialData);
  const [readFilter, setReadFilter] = React.useState<"ALL" | "UNREAD">("ALL");
  const [categoryFilter, setCategoryFilter] =
    React.useState<OwnerNotificationCategory>("ALL");
  const [busy, setBusy] = React.useState(false);
  const [markingId, setMarkingId] = React.useState<string | null>(null);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);

  React.useEffect(() => {
    dispatchNotificationCountSync(data.unreadCount);
  }, [data.unreadCount]);

  async function refresh(nextFilter = readFilter, nextPage = 1) {
    setBusy(true);
    setErrorMessage(null);
    try {
      const res = await fetch(
        `/api/owner/notifications?filter=${nextFilter}&page=${nextPage}&pageSize=25`,
        { cache: "no-store" }
      );
      if (!res.ok) {
        setErrorMessage(
          "Could not refresh your notifications right now. Your last loaded alerts remain visible."
        );
        return;
      }
      const next = (await res.json()) as OwnerNotificationsConsoleProps["initialData"];
      setData(next);
      dispatchNotificationCountSync(next.unreadCount);
      router.refresh();
    } catch {
      setErrorMessage(
        "Network connection interrupted while loading notifications. Please try again."
      );
    } finally {
      setBusy(false);
    }
  }

  async function markSingleRead(notificationId: string) {
    if (markingId || busy) return;
    const previous = data;
    setMarkingId(notificationId);
    setErrorMessage(null);

    // Optimistic update with rollback if backend fails
    const optimisticUnread = Math.max(0, previous.unreadCount - 1);
    const optimisticItems = previous.items.map((item) =>
      item.id === notificationId
        ? { ...item, readAt: new Date().toISOString() }
        : item
    );
    setData({
      ...previous,
      items:
        readFilter === "UNREAD"
          ? optimisticItems.filter((item) => !item.readAt)
          : optimisticItems,
      unreadCount: optimisticUnread,
    });
    dispatchNotificationCountSync(optimisticUnread);

    try {
      const res = await fetch(
        `/api/owner/notifications/${encodeURIComponent(notificationId)}`,
        { method: "PATCH" }
      );
      if (!res.ok) {
        setData(previous);
        dispatchNotificationCountSync(previous.unreadCount);
        setErrorMessage("Could not mark that notification as read. Please try again.");
        return;
      }
      await refresh(readFilter, data.page);
    } catch {
      setData(previous);
      dispatchNotificationCountSync(previous.unreadCount);
      setErrorMessage("Network error while updating notification status.");
    } finally {
      setMarkingId(null);
    }
  }

  async function markAllRead() {
    if (busy || data.unreadCount === 0) return;
    const previous = data;
    setBusy(true);
    setErrorMessage(null);
    try {
      const res = await fetch("/api/owner/notifications", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action: "MARK_ALL_READ" }),
      });
      if (!res.ok) {
        setErrorMessage("Could not mark all notifications as read. Please try again.");
        return;
      }
      await refresh(readFilter, data.page);
    } catch {
      setData(previous);
      setErrorMessage("Network error while marking notifications as read.");
    } finally {
      setBusy(false);
    }
  }

  const filteredItems = React.useMemo(() => {
    if (categoryFilter === "ALL") return data.items;
    return data.items.filter(
      (item) => classifyOwnerNotification(item.type) === categoryFilter
    );
  }, [categoryFilter, data.items]);

  const groupedBuckets = React.useMemo(() => {
    const order: Array<"Today" | "Yesterday" | "Earlier"> = [
      "Today",
      "Yesterday",
      "Earlier",
    ];
    const buckets = new Map<"Today" | "Yesterday" | "Earlier", NotificationItemDto[]>();
    for (const item of filteredItems) {
      const bucket = getDateBucket(item.createdAt);
      const list = buckets.get(bucket) ?? [];
      list.push(item);
      buckets.set(bucket, list);
    }
    return order
      .map((label) => ({ label, items: buckets.get(label) ?? [] }))
      .filter((group) => group.items.length > 0);
  }, [filteredItems]);

  return (
    <div className="mx-auto max-w-[960px] space-y-6" data-testid="owner-notifications-console">
      <OwnerPageHeader
        eyebrow="Owner Activity & Alerts"
        title="Notifications"
        description="Real listing submission confirmations, moderation outcomes, buyer enquiry notices, and payment confirmations."
        badges={
          <OwnerStatusBadge
            label={
              data.unreadCount > 0 ? `${data.unreadCount} unread` : "All caught up"
            }
            tone={data.unreadCount > 0 ? "info" : "success"}
            icon={data.unreadCount > 0 ? "bell" : "verified"}
          />
        }
        actions={
          <>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={busy}
              onClick={() => void refresh(readFilter, data.page)}
              className="h-10 gap-1.5 rounded-xl border-border bg-surface text-xs font-semibold"
            >
              <RefreshCw
                className={cn("h-3.5 w-3.5 text-slate-blue-700", busy && "animate-spin")}
                aria-hidden="true"
              />
              <span>Refresh</span>
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={busy || data.unreadCount === 0}
              onClick={() => void markAllRead()}
              className="h-10 gap-1.5 rounded-xl border-border bg-surface text-xs font-semibold"
            >
              {busy ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <CheckCheck className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
              )}
              <span>Mark all read</span>
            </Button>
            <Button
              asChild
              variant="ghost"
              size="sm"
              className="h-10 gap-1.5 rounded-xl text-xs font-semibold text-slate-blue-700 hover:bg-surface hover:text-primary"
            >
              <Link href="/dashboard/owner/settings">
                <Settings className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Preferences</span>
              </Link>
            </Button>
          </>
        }
      />

      {errorMessage ? (
        <OwnerErrorBanner
          title="Unable to sync notifications"
          message={errorMessage}
          onRetry={() => refresh(readFilter, data.page)}
          retrying={busy}
        />
      ) : null}

      {/* Filter Bar: Read Status + Owner Categories */}
      <div className="flex flex-col justify-between gap-3 rounded-2xl border border-border bg-surface p-3.5 shadow-subtle sm:flex-row sm:items-center sm:px-4">
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter by read status">
          {(["ALL", "UNREAD"] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              aria-pressed={readFilter === tab}
              onClick={() => {
                setReadFilter(tab);
                void refresh(tab, 1);
              }}
              className={cn(
                "h-9 rounded-lg border px-3 text-xs font-semibold transition-colors",
                readFilter === tab
                  ? "border-primary bg-primary text-primary-foreground shadow-subtle"
                  : "border-border bg-background text-muted-foreground hover:text-foreground"
              )}
            >
              {tab === "ALL"
                ? `All (${data.totalCount})`
                : `Unread (${data.unreadCount})`}
            </button>
          ))}
        </div>

        <div
          className="flex gap-1.5 overflow-x-auto pb-0.5 sm:pb-0"
          role="group"
          aria-label="Filter by notification category"
        >
          {(
            [
              { id: "ALL", label: "All Categories" },
              { id: "PROPERTIES", label: "Properties" },
              { id: "ENQUIRIES", label: "Enquiries" },
              { id: "PAYMENTS", label: "Payments" },
              { id: "ACCOUNT", label: "Account" },
            ] as const
          ).map((cat) => (
            <button
              key={cat.id}
              type="button"
              aria-pressed={categoryFilter === cat.id}
              onClick={() => setCategoryFilter(cat.id)}
              className={cn(
                "h-9 shrink-0 rounded-lg border px-3 text-xs font-medium transition-colors",
                categoryFilter === cat.id
                  ? "border-slate-blue-700 bg-slate-blue-700 text-white"
                  : "border-border bg-surface text-slate-blue-700 hover:bg-background"
              )}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      {/* Grouped Notifications Feed */}
      {groupedBuckets.length === 0 ? (
        <OwnerEmptyState
          icon={<Bell className="h-5 w-5" aria-hidden="true" />}
          title={
            readFilter === "UNREAD"
              ? "No unread notifications"
              : categoryFilter !== "ALL"
                ? "No notifications in this category"
                : "No notifications yet"
          }
          description={
            readFilter === "UNREAD"
              ? "You have reviewed every alert in your owner workspace."
              : "When your properties move through submission, moderation review, buyer enquiries, or plan payments, updates appear here."
          }
          action={
            categoryFilter !== "ALL" || readFilter === "UNREAD" ? (
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setCategoryFilter("ALL");
                  if (readFilter !== "ALL") {
                    setReadFilter("ALL");
                    void refresh("ALL", 1);
                  }
                }}
                className="h-10 rounded-xl text-xs font-semibold"
              >
                Reset filters
              </Button>
            ) : (
              <Button
                asChild
                className="h-10 rounded-xl bg-primary px-5 text-xs font-semibold text-primary-foreground hover:bg-primary-hover"
              >
                <Link href="/dashboard/owner/properties">View My Properties</Link>
              </Button>
            )
          }
        />
      ) : (
        <div className="space-y-6">
          {groupedBuckets.map((group) => (
            <section key={group.label} className="space-y-2.5">
              <h2 className="px-1 text-[11px] font-bold uppercase tracking-[0.14em] text-slate-blue-700">
                {group.label}
              </h2>

              <div className="divide-y divide-border/80 overflow-hidden rounded-2xl border border-border bg-surface shadow-subtle">
                {group.items.map((item) => {
                  const isUnread = !item.readAt;
                  const category = classifyOwnerNotification(item.type);
                  const safeActionUrl =
                    item.actionUrl && isSafeNotificationDestination(item.actionUrl)
                      ? item.actionUrl
                      : null;

                  return (
                    <article
                      key={item.id}
                      className={cn(
                        "flex flex-col justify-between gap-4 p-4 transition-colors sm:flex-row sm:items-start sm:p-5",
                        isUnread ? "bg-primary/[0.03]" : "bg-surface"
                      )}
                    >
                      <div className="flex min-w-0 items-start gap-3.5">
                        <span
                          className={cn(
                            "mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border",
                            isUnread
                              ? "border-primary/25 bg-primary/10 text-primary"
                              : "border-border bg-background text-slate-blue-700"
                          )}
                        >
                          <OwnerNotificationIcon category={category} className="h-4 w-4" />
                        </span>

                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            {isUnread ? (
                              <span
                                role="img"
                                aria-label="Unread notification"
                                className="h-2 w-2 rounded-full bg-primary"
                              />
                            ) : null}
                            <span className="text-[11px] font-semibold text-slate-blue-700">
                              {formatReadableType(item.type)}
                            </span>
                            <span aria-hidden="true" className="text-muted-foreground/60">
                              ·
                            </span>
                            <time
                              dateTime={item.createdAt}
                              className="text-xs text-muted-foreground tabular-nums"
                            >
                              {new Intl.DateTimeFormat("en-IN", {
                                dateStyle: "medium",
                                timeStyle: "short",
                              }).format(new Date(item.createdAt))}
                            </time>
                          </div>

                          <h3 className="text-sm font-semibold text-foreground sm:text-[15px]">
                            {item.title}
                          </h3>
                          <p className="text-xs leading-relaxed text-muted-foreground sm:text-[13.5px]">
                            {item.body}
                          </p>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-2 pl-[54px] sm:pl-0">
                        {safeActionUrl ? (
                          <Button
                            asChild
                            size="sm"
                            variant="outline"
                            className="h-9 gap-1 rounded-xl border-border bg-surface text-xs font-semibold"
                          >
                            <Link href={safeActionUrl}>
                              <span>Open</span>
                              <ArrowUpRight className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
                            </Link>
                          </Button>
                        ) : null}
                        {isUnread ? (
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            disabled={busy || markingId === item.id}
                            onClick={() => void markSingleRead(item.id)}
                            className="h-9 gap-1 rounded-xl text-xs font-semibold text-slate-blue-700 hover:bg-background hover:text-primary"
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
        </div>
      )}

      {/* Real Server Pagination Controls */}
      {data.totalPages > 1 ? (
        <div className="flex items-center justify-between rounded-2xl border border-border bg-surface px-4 py-3 text-xs shadow-subtle">
          <span className="text-muted-foreground tabular-nums">
            Page {data.page} of {data.totalPages} ({data.totalCount} total)
          </span>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={busy || data.page <= 1}
              onClick={() => void refresh(readFilter, data.page - 1)}
              className="h-9 gap-1 rounded-lg text-xs"
            >
              <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Previous</span>
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={busy || data.page >= data.totalPages}
              onClick={() => void refresh(readFilter, data.page + 1)}
              className="h-9 gap-1 rounded-lg text-xs"
            >
              <span>Next</span>
              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
