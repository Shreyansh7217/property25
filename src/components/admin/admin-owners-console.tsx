"use client";

import * as React from "react";
import Link from "next/link";
import { CheckCircle2, ChevronLeft, ChevronRight, Search, ShieldAlert, ShieldCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import type { AdminOwnerRowDto } from "@/modules/owner/admin-service";

export function AdminOwnersConsole() {
  const [owners, setOwners] = React.useState<AdminOwnerRowDto[]>([]);
  const [query, setQuery] = React.useState("");
  const [status, setStatus] = React.useState("ALL");
  const [page, setPage] = React.useState(1);
  const [totalPages, setTotalPages] = React.useState(1);
  const [totalCount, setTotalCount] = React.useState(0);
  const [loading, setLoading] = React.useState(false);
  const [busyOwnerId, setBusyOwnerId] = React.useState<string | null>(null);
  const [feedback, setFeedback] = React.useState<{ type: "success" | "error"; text: string } | null>(null);

  const load = React.useCallback(
    async (nextPage = 1) => {
      setLoading(true);
      setFeedback(null);
      const params = new URLSearchParams({
        page: String(nextPage),
        pageSize: "25",
        status,
      });
      if (query.trim()) params.set("q", query.trim());

      try {
        const res = await fetch(`/api/admin/users/owners?${params.toString()}`, {
          cache: "no-store",
        });
        const body = await res.json();
        if (!res.ok) throw new Error(body.message ?? "Owner directory could not be loaded.");
        setOwners(body.items ?? []);
        setTotalPages(body.totalPages ?? 1);
        setTotalCount(body.totalCount ?? 0);
        setPage(body.page ?? nextPage);
      } catch (err) {
        setFeedback({
          type: "error",
          text: err instanceof Error ? err.message : "Could not load property owners.",
        });
      } finally {
        setLoading(false);
      }
    },
    [query, status]
  );

  React.useEffect(() => {
    void load(1);
  }, [load]);

  async function toggleStatus(owner: AdminOwnerRowDto, action: "SUSPEND" | "REACTIVATE") {
    const defaultReason =
      action === "SUSPEND"
        ? "Account suspended by Owner Operations moderation review"
        : "Owner account reactivated after review";
    setBusyOwnerId(owner.id);
    setFeedback(null);
    try {
      const res = await fetch(
        `/api/admin/users/owners/${encodeURIComponent(owner.id)}/status`,
        {
          method: "PATCH",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            action,
            reason: defaultReason,
            pauseActiveListings: action === "SUSPEND",
          }),
        }
      );
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        setFeedback({
          type: "error",
          text: body.message ?? "Could not update owner account status.",
        });
        return;
      }
      setFeedback({
        type: "success",
        text:
          action === "SUSPEND"
            ? `Suspended ${owner.fullName}${body.pausedListingsCount ? ` and paused ${body.pausedListingsCount} active listing(s)` : ""}.`
            : `Reactivated ${owner.fullName}.`,
      });
      await load(page);
    } finally {
      setBusyOwnerId(null);
    }
  }

  return (
    <div className="space-y-5">
      <Card className="border-border bg-surface shadow-subtle">
        <CardContent className="p-5">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void load(1);
            }}
            className="grid gap-3 md:grid-cols-[minmax(0,1fr)_200px_auto]"
          >
            <label className="relative">
              <span className="sr-only">Search property owners</span>
              <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search owner name, email, phone, or public handle..."
                className="h-10 w-full rounded-lg border border-input bg-surface pl-9 pr-3 text-sm text-foreground outline-none focus:border-accent"
              />
            </label>
            <select
              aria-label="Filter by account status"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="h-10 rounded-lg border border-input bg-surface px-3 text-sm text-foreground outline-none focus:border-accent"
            >
              <option value="ALL">All Statuses</option>
              <option value="ACTIVE">Active</option>
              <option value="PENDING_VERIFICATION">Pending Verification</option>
              <option value="SUSPENDED">Suspended</option>
              <option value="DEACTIVATED">Deactivated</option>
            </select>
            <Button type="submit" disabled={loading}>
              Filter Owners ({totalCount})
            </Button>
          </form>

          {feedback ? (
            <div
              role="status"
              className={
                feedback.type === "success"
                  ? "mt-4 flex items-center gap-2 rounded-xl border border-success/40 bg-success/10 p-3 text-sm text-success"
                  : "mt-4 flex items-center gap-2 rounded-xl border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive"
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

          <div className="mt-5 overflow-x-auto rounded-xl border border-border">
            <table className="w-full min-w-[820px] border-collapse text-left text-sm">
              <thead className="bg-surface-muted/60 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                <tr className="border-b border-border">
                  <th className="px-4 py-3">Owner Identity</th>
                  <th className="px-4 py-3">City / Type</th>
                  <th className="px-4 py-3">Account Status</th>
                  <th className="px-4 py-3">Inventory Counts</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {owners.map((owner) => {
                  const isBusy = busyOwnerId === owner.id;
                  return (
                    <tr key={owner.id} className="transition-colors hover:bg-surface-muted/40">
                      <td className="px-4 py-3.5">
                        <p className="font-semibold text-foreground">
                          {owner.fullName}
                          {owner.displayName && owner.displayName !== owner.fullName ? (
                            <span className="ml-1.5 text-xs font-normal text-muted-foreground">
                              ({owner.displayName})
                            </span>
                          ) : null}
                        </p>
                        <p className="mt-0.5 text-xs text-muted-foreground">{owner.email}</p>
                        <p className="mt-0.5 text-[11px] text-muted-foreground/80">
                          {owner.phone ?? "No phone"}
                          {owner.publicIdentifier ? ` · /owner/${owner.publicIdentifier}` : ""}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 text-xs">
                        <p className="font-medium text-foreground">{owner.preferredCity ?? "—"}</p>
                        <p className="mt-0.5 text-muted-foreground">{owner.ownershipType ?? "Individual Owner"}</p>
                      </td>
                      <td className="px-4 py-3.5">
                        <Badge variant={owner.status === "ACTIVE" ? "success" : "warning"}>
                          {owner.status.replaceAll("_", " ")}
                        </Badge>
                        <p className="mt-1 text-[11px] text-muted-foreground">
                          {owner.emailVerifiedAt ? "Email verified" : "Email pending"}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 text-xs">
                        <div className="flex flex-wrap gap-1.5">
                          <Badge variant="outline">Total: {owner.listingCounts.total}</Badge>
                          <Badge variant="success">Live: {owner.listingCounts.published}</Badge>
                          <Badge variant="secondary">Pending: {owner.listingCounts.pending}</Badge>
                          <Badge variant="outline">Drafts: {owner.listingCounts.drafts}</Badge>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <div className="inline-flex items-center gap-2">
                          <Link
                            href={`/admin/users/${encodeURIComponent(owner.id)}`}
                            className="text-xs font-semibold text-accent hover:underline"
                          >
                            Account
                          </Link>
                          {owner.status === "ACTIVE" ? (
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              disabled={isBusy}
                              onClick={() => void toggleStatus(owner, "SUSPEND")}
                              className="h-7 px-2.5 text-xs text-destructive"
                            >
                              Suspend
                            </Button>
                          ) : owner.status === "SUSPENDED" ? (
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              disabled={isBusy}
                              onClick={() => void toggleStatus(owner, "REACTIVATE")}
                              className="h-7 gap-1 px-2.5 text-xs text-success"
                            >
                              <ShieldCheck className="h-3.5 w-3.5" />
                              Reactivate
                            </Button>
                          ) : null}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {!loading && owners.length === 0 ? (
            <p className="py-10 text-center text-sm text-muted-foreground">
              No property owner accounts match these filters.
            </p>
          ) : null}

          <div className="mt-4 flex items-center justify-between text-xs text-muted-foreground">
            <span>
              Page {page} of {Math.max(1, totalPages)}
            </span>
            <div className="flex gap-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={page <= 1 || loading}
                onClick={() => void load(page - 1)}
              >
                <ChevronLeft className="h-4 w-4" /> Previous
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={page >= totalPages || loading}
                onClick={() => void load(page + 1)}
              >
                Next <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
