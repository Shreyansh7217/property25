"use client";

import * as React from "react";
import Link from "next/link";
import {
  Archive,
  Bell,
  Building2,
  CalendarClock,
  Check,
  CheckCheck,
  ExternalLink,
  LifeBuoy,
  Loader2,
  MessageSquare,
  RotateCcw,
  Search,
  Settings,
  ShieldAlert,
  Users,
} from "lucide-react";
import { SettingsListSkeleton } from "@/components/account/account-settings-primitives";
import {
  CustomerAccountLayout,
  type CustomerAccountSectionKey,
} from "@/components/customer-account/customer-account-layout";
import {
  dispatchNotificationCountSync,
  formatCustomerIstDateTime,
  groupNotificationsByDate,
  isSafeNotificationDestination,
} from "@/components/customer-account/customer-account-utils";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { cn } from "@/lib/utils/cn";
import type { NotificationItemDto } from "@/modules/notifications/service";
import {
  NOTIFICATION_CATEGORIES,
  type NotificationsCmsConfigInput,
} from "@/validations/notifications";

const CATEGORY_LABELS: Record<string, string> = {
  ALL: "All Categories",
  PROPERTIES: "Properties",
  ENQUIRIES: "Enquiries",
  LEADS: "Leads",
  AGENCY: "Agency",
  SITE_VISITS: "Site Visits",
  FOLLOW_UPS: "Follow-Ups",
  SAVED_SEARCHES: "Saved Searches",
  ACCOUNT: "Account & Security",
  SUPPORT: "Support",
  SYSTEM: "System",
};

function NotificationCategoryIcon({ category }: { category: string }) {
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

export interface NotificationCenterWorkspaceProps {
  initialData: {
    items: NotificationItemDto[];
    totalCount: number;
    unreadCount: number;
    page: number;
    pageSize: number;
    totalPages: number;
  };
  cmsConfig?: NotificationsCmsConfigInput;
  onSelectSection?: (section: CustomerAccountSectionKey) => void;
}

export function NotificationCenterWorkspace({
  initialData,
  cmsConfig,
  onSelectSection,
}: NotificationCenterWorkspaceProps) {
  const [data, setData] = React.useState(initialData);
  const [filter, setFilter] = React.useState<
    "ALL" | "UNREAD" | "READ" | "ARCHIVED"
  >("ALL");
  const [category, setCategory] = React.useState<string>("ALL");
  const [searchQuery, setSearchQuery] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const [loadingList, setLoadingList] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);
  const abortControllerRef = React.useRef<AbortController | null>(null);

  React.useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
    };
  }, []);

  const loadNotifications = React.useCallback(
    async (
      nextFilter = filter,
      nextCat = category,
      nextQ = searchQuery,
      nextPage = 1
    ) => {
      abortControllerRef.current?.abort();
      const controller = new AbortController();
      abortControllerRef.current = controller;
      setBusy(true);
      setLoadingList(true);
      setErrorMsg(null);
      try {
        const params = new URLSearchParams({
          filter: nextFilter,
          category: nextCat,
          page: String(nextPage),
          pageSize: "20",
        });
        if (nextQ.trim()) params.set("q", nextQ.trim());

        const res = await fetch(`/api/notifications?${params.toString()}`, {
          cache: "no-store",
          signal: controller.signal,
        });
        if (res.ok) {
          const next = (await res.json()) as NotificationCenterWorkspaceProps["initialData"];
          setData(next);
          dispatchNotificationCountSync(next.unreadCount);
        } else {
          setErrorMsg("Unable to refresh notifications. Please try again.");
        }
      } catch (err) {
        if ((err as Error)?.name === "AbortError") return;
        setErrorMsg("Network error while loading notifications.");
      } finally {
        if (abortControllerRef.current === controller) {
          setBusy(false);
          setLoadingList(false);
        }
      }
    },
    [category, filter, searchQuery]
  );

  async function mutateSingle(
    id: string,
    action: "READ" | "UNREAD" | "ARCHIVE" | "UNARCHIVE"
  ) {
    setBusy(true);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/notifications/${encodeURIComponent(id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      if (res.ok) {
        await loadNotifications(filter, category, searchQuery, data.page);
      } else {
        setErrorMsg("Unable to update notification status.");
      }
    } catch {
      setErrorMsg("Network error while updating notification.");
    } finally {
      setBusy(false);
    }
  }

  async function markAllRead() {
    setBusy(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/notifications", { method: "PATCH" });
      if (res.ok) {
        await loadNotifications(filter, category, searchQuery, data.page);
      } else {
        setErrorMsg("Unable to mark notifications as read.");
      }
    } catch {
      setErrorMsg("Network error while marking notifications as read.");
    } finally {
      setBusy(false);
    }
  }

  const grouped = React.useMemo(
    () => groupNotificationsByDate(data.items),
    [data.items]
  );

  return (
    <CustomerAccountLayout
      activeSection="notifications"
      eyebrow="Unified Communication Inbox"
      title={cmsConfig?.centerTitle ?? "Notification & Communication Center"}
      description={
        cmsConfig?.centerSubtitle ??
        "Track property approvals, buyer enquiries, lead assignments, site visits, follow-ups, and support updates."
      }
      badgeText={`${data.unreadCount} unread`}
      unreadNotifications={data.unreadCount}
      onSelectSection={onSelectSection}
      headerAction={
        <>
          <Button asChild variant="outline" size="sm">
            <Link href="/dashboard/settings/notifications">
              <Settings className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Notification Preferences</span>
            </Link>
          </Button>
          <Button
            type="button"
            variant="primary"
            size="sm"
            disabled={busy || data.unreadCount === 0}
            onClick={() => void markAllRead()}
          >
            {busy ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>Mark All Read</span>
          </Button>
        </>
      }
    >
      {/* Filter & Search Bar */}
      <div className="space-y-3 rounded-2xl border border-border bg-surface p-4 shadow-subtle sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div
            role="group"
            aria-label="Filter notifications by read state"
            className="flex flex-wrap gap-1.5"
          >
            {(["ALL", "UNREAD", "READ", "ARCHIVED"] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                aria-pressed={filter === tab}
                onClick={() => {
                  setFilter(tab);
                  void loadNotifications(tab, category, searchQuery, 1);
                }}
                className={cn(
                  "inline-flex h-8 items-center rounded-lg border px-3 text-xs font-semibold transition",
                  filter === tab
                    ? "border-primary/30 bg-primary text-primary-foreground shadow-subtle"
                    : "border-border bg-warm/50 text-foreground hover:bg-warm"
                )}
              >
                {tab === "ALL"
                  ? "All Active"
                  : tab === "UNREAD"
                    ? `Unread (${data.unreadCount})`
                    : tab === "READ"
                      ? "Read"
                      : "Archived"}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void loadNotifications(filter, category, searchQuery, 1);
            }}
            className="flex items-center gap-2"
          >
            <div className="relative flex-1 sm:flex-initial">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search notifications..."
                aria-label="Search notifications"
                className="h-9 w-full rounded-lg border border-input bg-surface pl-8 pr-3 text-xs text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring/25 sm:w-56"
              />
            </div>
            <Button type="submit" variant="outline" size="sm" className="h-9">
              Filter
            </Button>
          </form>
        </div>

        {/* Category Filter Chips */}
        <div
          role="group"
          aria-label="Filter notifications by category"
          className="flex flex-wrap gap-1.5 border-t border-border pt-3"
        >
          {["ALL", ...NOTIFICATION_CATEGORIES].map((cat) => (
            <button
              key={cat}
              type="button"
              aria-pressed={category === cat}
              onClick={() => {
                setCategory(cat);
                void loadNotifications(filter, cat, searchQuery, 1);
              }}
              className={cn(
                "rounded-md border px-2.5 py-1 text-[11px] font-semibold transition",
                category === cat
                  ? "border-primary/30 bg-primary-subtle text-primary"
                  : "border-border bg-surface text-muted-foreground hover:bg-warm/60 hover:text-foreground"
              )}
            >
              {CATEGORY_LABELS[cat] ?? cat}
            </button>
          ))}
        </div>
      </div>

      {/* Error Recovery Banner */}
      {errorMsg ? (
        <Alert tone="error">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span>{errorMsg}</span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() =>
                void loadNotifications(filter, category, searchQuery, data.page)
              }
            >
              Retry
            </Button>
          </div>
        </Alert>
      ) : null}

      {/* Notification Groups / Loading Skeleton / Empty State */}
      {loadingList ? (
        <div className="rounded-2xl border border-border bg-surface p-5 shadow-subtle">
          <SettingsListSkeleton rows={4} />
        </div>
      ) : data.items.length === 0 ? (
        <EmptyState
          icon={Bell}
          badge="Inbox"
          title={cmsConfig?.emptyStateTitle ?? "You're All Caught Up"}
          description={
            cmsConfig?.emptyStateBody ??
            "No notifications match the current filter. Activity from properties, enquiries, and reminders will appear here."
          }
          actions={
            filter !== "ALL" || category !== "ALL" || searchQuery.trim() ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setFilter("ALL");
                  setCategory("ALL");
                  setSearchQuery("");
                  void loadNotifications("ALL", "ALL", "", 1);
                }}
              >
                Reset filters
              </Button>
            ) : (
              <Button asChild variant="outline" size="sm">
                <Link href="/properties">Explore properties</Link>
              </Button>
            )
          }
        />
      ) : (
        <div className="space-y-5">
          {grouped.map((group) => (
            <section
              key={group.label}
              aria-label={`${group.label} notifications`}
              className="space-y-2.5"
            >
              <div className="flex items-center justify-between px-1">
                <h2 className="text-xs font-bold uppercase tracking-[0.14em] text-slate-blue-700">
                  {group.label}
                </h2>
                <span className="text-[11px] font-medium text-muted-foreground tabular-nums">
                  {group.items.length}{" "}
                  {group.items.length === 1 ? "item" : "items"}
                </span>
              </div>

              <div className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-surface shadow-subtle">
                {group.items.map((item) => {
                  const isUnread = !item.readAt;
                  const isArchived = Boolean(item.archivedAt);
                  const safeActionUrl = isSafeNotificationDestination(
                    item.actionUrl
                  )
                    ? item.actionUrl
                    : null;

                  return (
                    <div
                      key={item.id}
                      className={cn(
                        "flex flex-col justify-between gap-4 p-4 transition-colors sm:flex-row sm:items-center sm:px-5",
                        isUnread ? "bg-primary-subtle/30" : "bg-surface hover:bg-warm/25"
                      )}
                    >
                      <div className="flex items-start gap-3.5 min-w-0 flex-1">
                        <span
                          className={cn(
                            "relative mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border",
                            isUnread
                              ? "border-primary/25 bg-surface"
                              : "border-border bg-warm/60"
                          )}
                        >
                          <NotificationCategoryIcon
                            category={item.category ?? "SYSTEM"}
                          />
                          {isUnread ? (
                            <span
                              aria-hidden="true"
                              className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full bg-primary ring-2 ring-surface"
                            />
                          ) : null}
                        </span>

                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <Badge variant="secondary" className="text-[10px]">
                              {CATEGORY_LABELS[item.category ?? "SYSTEM"] ??
                                item.category ??
                                "SYSTEM"}
                            </Badge>
                            {isUnread ? (
                              <Badge variant="default" className="text-[10px]">
                                Unread
                              </Badge>
                            ) : null}
                            {item.priority === "HIGH" ||
                            item.priority === "CRITICAL" ? (
                              <Badge variant="warning" className="text-[10px]">
                                {item.priority}
                              </Badge>
                            ) : null}
                            {item.isDemo ? (
                              <Badge variant="outline" className="text-[10px]">
                                Demo Activity
                              </Badge>
                            ) : null}
                            <span
                              suppressHydrationWarning
                              className="text-[11px] text-muted-foreground tabular-nums"
                            >
                              {formatCustomerIstDateTime(item.createdAt)} IST
                            </span>
                          </div>

                          <h3 className="font-display text-sm font-bold text-foreground sm:text-[15px]">
                            {item.title}
                          </h3>
                          <p className="text-xs leading-relaxed text-muted-foreground sm:text-[13px]">
                            {item.body}
                          </p>
                        </div>
                      </div>

                      <div className="flex shrink-0 flex-wrap items-center gap-2 sm:pl-3">
                        {safeActionUrl ? (
                          <Button
                            asChild
                            variant="outline"
                            size="sm"
                            className="h-8 gap-1 text-xs"
                          >
                            <Link
                              href={safeActionUrl}
                              onClick={() => {
                                if (isUnread) void mutateSingle(item.id, "READ");
                              }}
                            >
                              <span>Open</span>
                              <ExternalLink
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                            </Link>
                          </Button>
                        ) : null}

                        {isUnread ? (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={busy}
                            onClick={() => void mutateSingle(item.id, "READ")}
                            className="h-8 gap-1 text-xs"
                          >
                            <Check className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Mark Read</span>
                          </Button>
                        ) : (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={busy}
                            onClick={() => void mutateSingle(item.id, "UNREAD")}
                            className="h-8 gap-1 text-xs"
                          >
                            <RotateCcw
                              className="h-3.5 w-3.5"
                              aria-hidden="true"
                            />
                            <span>Mark Unread</span>
                          </Button>
                        )}

                        {!isArchived ? (
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            disabled={busy}
                            onClick={() =>
                              void mutateSingle(item.id, "ARCHIVE")
                            }
                            className="h-8 gap-1 text-xs text-muted-foreground hover:text-foreground"
                          >
                            <Archive
                              className="h-3.5 w-3.5"
                              aria-hidden="true"
                            />
                            <span>Archive</span>
                          </Button>
                        ) : (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={busy}
                            onClick={() =>
                              void mutateSingle(item.id, "UNARCHIVE")
                            }
                            className="h-8 text-xs"
                          >
                            Restore
                          </Button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}

      {/* Pagination */}
      {data.totalPages > 1 ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-surface px-5 py-3.5 text-xs shadow-subtle">
          <span className="text-muted-foreground tabular-nums">
            Page <strong className="text-foreground">{data.page}</strong> of{" "}
            <strong className="text-foreground">{data.totalPages}</strong> (
            {data.totalCount} total)
          </span>
          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={busy || data.page <= 1}
              onClick={() =>
                void loadNotifications(
                  filter,
                  category,
                  searchQuery,
                  data.page - 1
                )
              }
            >
              Previous
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={busy || data.page >= data.totalPages}
              onClick={() =>
                void loadNotifications(
                  filter,
                  category,
                  searchQuery,
                  data.page + 1
                )
              }
            >
              Next
            </Button>
          </div>
        </div>
      ) : null}
    </CustomerAccountLayout>
  );
}
