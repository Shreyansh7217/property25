"use client";

import * as React from "react";
import Link from "next/link";
import {
  Archive,
  Bell,
  Check,
  CheckCheck,
  ExternalLink,
  Loader2,
  RotateCcw,
  Search,
  Settings,
} from "lucide-react";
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
}

export function NotificationCenterWorkspace({
  initialData,
  cmsConfig,
}: NotificationCenterWorkspaceProps) {
  const [data, setData] = React.useState(initialData);
  const [filter, setFilter] = React.useState<"ALL" | "UNREAD" | "READ" | "ARCHIVED">("ALL");
  const [category, setCategory] = React.useState<string>("ALL");
  const [searchQuery, setSearchQuery] = React.useState("");
  const [busy, setBusy] = React.useState(false);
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
          setData(await res.json());
        } else {
          setErrorMsg("Unable to refresh notifications. Please try again.");
        }
      } catch (err) {
        if ((err as Error)?.name === "AbortError") return;
        setErrorMsg("Network error while loading notifications.");
      } finally {
        if (abortControllerRef.current === controller) {
          setBusy(false);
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

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:flex-row sm:items-center">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-brand-primary">
            Unified Communication Inbox
          </span>
          <h1 className="mt-1 font-heading text-2xl font-bold text-slate-900">
            {cmsConfig?.centerTitle ?? "Notification & Communication Center"}{" "}
            <span className="text-base font-semibold text-slate-500">
              ({data.unreadCount} unread)
            </span>
          </h1>
          <p className="mt-1 text-xs text-slate-600">
            {cmsConfig?.centerSubtitle ??
              "Track property approvals, buyer enquiries, lead assignments, site visits, follow-ups, and support updates."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/dashboard/settings/notifications"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
          >
            <Settings className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Notification Preferences</span>
          </Link>
          <button
            type="button"
            disabled={busy || data.unreadCount === 0}
            onClick={() => void markAllRead()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-brand-primary px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-brand-primary-hover disabled:opacity-50"
          >
            {busy ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <CheckCheck className="h-3.5 w-3.5" />
            )}
            <span>Mark All Read</span>
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {(["ALL", "UNREAD", "READ", "ARCHIVED"] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => {
                  setFilter(tab);
                  void loadNotifications(tab, category, searchQuery, 1);
                }}
                className={`rounded-xl px-3.5 py-1.5 text-xs font-bold transition ${
                  filter === tab
                    ? "bg-brand-primary text-white"
                    : "border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                }`}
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
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search notifications..."
                aria-label="Search notifications"
                className="rounded-xl border border-slate-300 bg-white py-1.5 pl-8 pr-3 text-xs text-slate-900"
              />
            </div>
            <button
              type="submit"
              className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50"
            >
              Filter
            </button>
          </form>
        </div>

        {/* Category Chips */}
        <div className="flex flex-wrap gap-1.5 pt-1">
          {["ALL", ...NOTIFICATION_CATEGORIES].map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => {
                setCategory(cat);
                void loadNotifications(filter, cat, searchQuery, 1);
              }}
              className={`rounded-full px-3 py-1 text-[11px] font-semibold transition ${
                category === cat
                  ? "bg-slate-900 text-white"
                  : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              }`}
            >
              {CATEGORY_LABELS[cat] ?? cat}
            </button>
          ))}
        </div>
      </div>

      {/* Notification List */}
      {errorMsg ? (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-xs font-medium text-destructive"
        >
          <span>{errorMsg}</span>
          <button
            type="button"
            onClick={() => void loadNotifications(filter, category, searchQuery, data.page)}
            className="rounded-lg border border-destructive/30 bg-white px-3 py-1 text-xs font-semibold text-destructive hover:bg-destructive/5"
          >
            Retry
          </button>
        </div>
      ) : null}

      {data.items.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center shadow-sm">
          <Bell className="mx-auto h-10 w-10 text-slate-300" aria-hidden="true" />
          <h2 className="mt-3 font-heading text-lg font-bold text-slate-900">
            {cmsConfig?.emptyStateTitle ?? "You're All Caught Up"}
          </h2>
          <p className="mx-auto mt-1 max-w-md text-xs text-slate-600">
            {cmsConfig?.emptyStateBody ??
              "No notifications match the current filter. Activity from properties, enquiries, and reminders will appear here."}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {data.items.map((item) => {
            const isUnread = !item.readAt;
            const isArchived = Boolean(item.archivedAt);
            return (
              <div
                key={item.id}
                className={`flex flex-col justify-between gap-4 rounded-2xl border p-4 shadow-sm transition sm:flex-row sm:items-center ${
                  isUnread
                    ? "border-blue-200 bg-blue-50/40"
                    : "border-slate-200 bg-white"
                }`}
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-slate-700">
                      {CATEGORY_LABELS[item.category ?? "SYSTEM"] ?? item.category ?? "SYSTEM"}
                    </span>
                    {isUnread ? (
                      <span className="rounded-md bg-brand-primary px-2 py-0.5 text-[10px] font-bold text-white">
                        Unread
                      </span>
                    ) : null}
                    {item.priority === "HIGH" || item.priority === "CRITICAL" ? (
                      <span className="rounded-md bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-900">
                        {item.priority}
                      </span>
                    ) : null}
                    {item.isDemo ? (
                      <span className="rounded-md bg-purple-100 px-2 py-0.5 text-[10px] font-bold text-purple-900">
                        Demo Activity
                      </span>
                    ) : null}
                    <span className="text-xs text-slate-500">
                      {new Intl.DateTimeFormat("en-IN", {
                        dateStyle: "medium",
                        timeStyle: "short",
                      }).format(new Date(item.createdAt))}
                    </span>
                  </div>

                  <h3 className="font-heading text-sm font-bold text-slate-900">
                    {item.title}
                  </h3>
                  <p className="text-xs leading-relaxed text-slate-600">{item.body}</p>
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  {item.actionUrl ? (
                    <Link
                      href={item.actionUrl}
                      onClick={() => {
                        if (isUnread) void mutateSingle(item.id, "READ");
                      }}
                      className="inline-flex items-center gap-1 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:border-brand-primary hover:text-brand-primary"
                    >
                      <span>Open</span>
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  ) : null}

                  {isUnread ? (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void mutateSingle(item.id, "READ")}
                      className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Mark Read</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void mutateSingle(item.id, "UNREAD")}
                      className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Mark Unread</span>
                    </button>
                  )}

                  {!isArchived ? (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void mutateSingle(item.id, "ARCHIVE")}
                      className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-500 hover:bg-slate-50 hover:text-slate-800"
                    >
                      <Archive className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Archive</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void mutateSingle(item.id, "UNARCHIVE")}
                      className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      <span>Restore</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Pagination */}
      {data.totalPages > 1 ? (
        <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white px-4 py-3 text-xs">
          <span className="text-slate-600">
            Page <strong>{data.page}</strong> of <strong>{data.totalPages}</strong> ({data.totalCount} total)
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={busy || data.page <= 1}
              onClick={() =>
                void loadNotifications(filter, category, searchQuery, data.page - 1)
              }
              className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 font-semibold text-slate-700 disabled:opacity-40"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={busy || data.page >= data.totalPages}
              onClick={() =>
                void loadNotifications(filter, category, searchQuery, data.page + 1)
              }
              className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 font-semibold text-slate-700 disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
