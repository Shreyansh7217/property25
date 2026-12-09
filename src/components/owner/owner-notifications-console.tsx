"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bell, CheckCheck, ExternalLink, Loader2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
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

export function OwnerNotificationsConsole({
  initialData,
}: OwnerNotificationsConsoleProps) {
  const router = useRouter();
  const [data, setData] = React.useState(initialData);
  const [filter, setFilter] = React.useState<"ALL" | "UNREAD">("ALL");
  const [busy, setBusy] = React.useState(false);

  async function refresh(nextFilter = filter, nextPage = 1) {
    setBusy(true);
    try {
      const res = await fetch(
        `/api/owner/notifications?filter=${nextFilter}&page=${nextPage}&pageSize=25`,
        { cache: "no-store" }
      );
      if (res.ok) {
        setData(await res.json());
      }
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function markSingleRead(notificationId: string) {
    setBusy(true);
    try {
      const res = await fetch(
        `/api/owner/notifications/${encodeURIComponent(notificationId)}`,
        { method: "PATCH" }
      );
      if (res.ok) {
        await refresh(filter, data.page);
      }
    } finally {
      setBusy(false);
    }
  }

  async function markAllRead() {
    setBusy(true);
    try {
      const res = await fetch("/api/owner/notifications", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action: "MARK_ALL_READ" }),
      });
      if (res.ok) {
        await refresh(filter, data.page);
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-border bg-surface p-5 shadow-subtle sm:flex-row sm:items-center sm:p-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent">
            Activity &amp; Moderation Alerts
          </p>
          <h1 className="mt-1 font-display text-2xl font-bold text-foreground">
            Notifications ({data.unreadCount} unread)
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Real listing submission confirmations, moderation outcomes, revision updates, and account notices.
          </p>
        </div>

        <Button
          type="button"
          variant="outline"
          disabled={busy || data.unreadCount === 0}
          onClick={() => void markAllRead()}
          className="shrink-0 gap-1.5"
        >
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCheck className="h-4 w-4" />}
          <span>Mark all read</span>
        </Button>
      </div>

      <div className="flex gap-2">
        {(["ALL", "UNREAD"] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => {
              setFilter(tab);
              void refresh(tab, 1);
            }}
            className={
              filter === tab
                ? "rounded-full bg-accent px-4 py-1.5 text-xs font-semibold text-accent-foreground"
                : "rounded-full border border-border bg-surface px-4 py-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
            }
          >
            {tab === "ALL" ? `All (${data.totalCount})` : `Unread (${data.unreadCount})`}
          </button>
        ))}
      </div>

      {data.items.length === 0 ? (
        <Card className="border-border bg-surface p-8 text-center shadow-subtle">
          <Bell className="mx-auto h-10 w-10 text-muted-foreground/60" />
          <h2 className="mt-3 font-display text-lg font-bold text-foreground">
            {filter === "UNREAD" ? "No Unread Notifications" : "No Notifications Yet"}
          </h2>
          <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">
            When your property listings move through submission, moderation review, revision checks, or status updates, notifications appear here.
          </p>
        </Card>
      ) : (
        <div className="space-y-3">
          {data.items.map((item) => {
            const isUnread = !item.readAt;
            return (
              <Card
                key={item.id}
                className={
                  isUnread
                    ? "border-accent/40 bg-accent-subtle/20 shadow-subtle"
                    : "border-border bg-surface shadow-subtle"
                }
              >
                <CardContent className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant={isUnread ? "accent" : "outline"} className="text-[10px]">
                        {item.type.replaceAll("_", " ")}
                      </Badge>
                      {isUnread ? (
                        <Badge variant="default" className="text-[10px]">
                          Unread
                        </Badge>
                      ) : null}
                      <span className="text-xs text-muted-foreground">
                        {new Intl.DateTimeFormat("en-IN", {
                          dateStyle: "medium",
                          timeStyle: "short",
                        }).format(new Date(item.createdAt))}
                      </span>
                    </div>
                    <p className="font-semibold text-foreground">{item.title}</p>
                    <p className="text-xs leading-5 text-muted-foreground">{item.body}</p>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    {item.actionUrl ? (
                      <Button asChild size="sm" variant="outline" className="gap-1">
                        <Link href={item.actionUrl}>
                          <span>Open</span>
                          <ExternalLink className="h-3.5 w-3.5" />
                        </Link>
                      </Button>
                    ) : null}
                    {isUnread ? (
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        disabled={busy}
                        onClick={() => void markSingleRead(item.id)}
                      >
                        Mark read
                      </Button>
                    ) : null}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
