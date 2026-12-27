"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowUpRight, Bell, BellOff, Bookmark, Pencil, SlidersHorizontal, Trash2 } from "lucide-react";
import { SavedSearchFiltersDialog, type CityOption } from "@/components/buyer/saved-search-filters-dialog";
import { formatCustomerIstDateTime, parseSavedSearchCriteria } from "@/components/customer-account/customer-account-utils";
import { Alert } from "@/components/ui/alert";
import { ConfirmDialog } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import type { SavedSearchDto } from "@/modules/search/saved-search-service";

const day = (iso: string) =>
  new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", year: "numeric" }).format(new Date(iso));

async function send<T>(url: string, method: "PATCH" | "DELETE", body?: unknown): Promise<T> {
  const response = await fetch(url, {
    method,
    ...(body ? { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) } : {}),
  });
  const data = (await response.json().catch(() => ({}))) as T & { message?: string };
  if (!response.ok) throw new Error(data.message ?? "The change could not be saved. Please try again.");
  return data;
}

/**
 * Saved searches with everything the server supports. `alerts` shows the same searches as a list of
 * alert settings, so both pages stay in step.
 */
export function SavedSearchesWorkspace({
  initialItems,
  cities,
  mode = "manage",
}: {
  initialItems: SavedSearchDto[];
  cities: CityOption[];
  mode?: "manage" | "alerts";
}) {
  const [items, setItems] = React.useState(initialItems);
  const [busy, setBusy] = React.useState<string | null>(null);
  const [renaming, setRenaming] = React.useState<{ id: string; name: string } | null>(null);
  const [editing, setEditing] = React.useState<SavedSearchDto | null>(null);
  const [deleting, setDeleting] = React.useState<SavedSearchDto | null>(null);
  const [message, setMessage] = React.useState<{ tone: "success" | "error"; text: string } | null>(null);

  async function update(id: string, change: object, done: string): Promise<boolean> {
    setBusy(id);
    setMessage(null);
    try {
      const next = await send<SavedSearchDto>(`/api/account/saved-searches/${encodeURIComponent(id)}`, "PATCH", change);
      setItems((all) => all.map((item) => (item.id === id ? { ...item, ...next } : item)));
      setMessage({ tone: "success", text: done });
      return true;
    } catch (reason) {
      setMessage({ tone: "error", text: reason instanceof Error ? reason.message : "The change could not be saved." });
      return false;
    } finally {
      setBusy(null);
    }
  }

  async function remove(item: SavedSearchDto) {
    setBusy(item.id);
    setMessage(null);
    try {
      await send(`/api/account/saved-searches/${encodeURIComponent(item.id)}`, "DELETE");
      setItems((all) => all.filter((other) => other.id !== item.id));
      setMessage({ tone: "success", text: `“${item.name}” was deleted.` });
    } catch (reason) {
      setMessage({ tone: "error", text: reason instanceof Error ? reason.message : "The search could not be deleted." });
    } finally {
      setBusy(null);
      setDeleting(null);
    }
  }

  if (items.length === 0) {
    return (
      <>
        {message ? <Alert tone={message.tone}>{message.text}</Alert> : null}
        <EmptyState
          icon={mode === "alerts" ? Bell : Bookmark}
          title={mode === "alerts" ? "No alerts yet" : "No saved searches yet"}
          description="Set your city, budget and other filters on the search page, then choose Save Search. You can run it again or get a digest of new matches."
          actions={
            <Button asChild variant="primary" size="sm">
              <Link href="/properties">Start a search</Link>
            </Button>
          }
        />
      </>
    );
  }

  return (
    <div className="space-y-4">
      <div aria-live="polite">{message ? <Alert tone={message.tone}>{message.text}</Alert> : null}</div>
      <ul className="space-y-3">
        {items.map((item) => {
          const alertsOn = item.alertFrequency !== "OFF";
          const isBusy = busy === item.id;
          return (
            <li key={item.id} className="rounded-xl border border-border bg-surface p-4 shadow-subtle sm:p-5">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                <div className="min-w-0 flex-1 space-y-2.5">
                  {renaming?.id === item.id ? (
                    <form
                      className="flex flex-wrap items-center gap-2"
                      onSubmit={(event) => {
                        event.preventDefault();
                        void update(item.id, { name: renaming.name.trim() }, "Name updated.").then((ok) => ok && setRenaming(null));
                      }}
                    >
                      <Input
                        autoFocus
                        aria-label="Search name"
                        required
                        minLength={2}
                        maxLength={80}
                        value={renaming.name}
                        onChange={(event) => setRenaming({ id: item.id, name: event.target.value })}
                        className="h-10 w-full max-w-xs"
                      />
                      <Button type="submit" size="sm" variant="primary" isLoading={isBusy}>Save</Button>
                      <Button type="button" size="sm" variant="ghost" onClick={() => setRenaming(null)}>Cancel</Button>
                    </form>
                  ) : (
                    <div className="flex items-center gap-1">
                      <h2 className="truncate font-display text-base font-bold text-foreground">{item.name}</h2>
                      {mode === "manage" ? (
                        <Button type="button" variant="ghost" size="icon" aria-label={`Rename ${item.name}`} onClick={() => setRenaming({ id: item.id, name: item.name })} className="h-9 w-9">
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        </Button>
                      ) : null}
                    </div>
                  )}
                  <ul aria-label="Filters" className="flex flex-wrap gap-1.5">
                    {parseSavedSearchCriteria(item.serializedQuery, item.purposeCode).map((chip) => (
                      <li key={chip.label} className="rounded-md border border-border bg-warm/60 px-2 py-0.5 text-xs font-medium text-foreground">{chip.label}</li>
                    ))}
                  </ul>
                  <p className="text-xs text-muted-foreground">
                    Saved {day(item.createdAt)}
                    {item.updatedAt.slice(0, 16) !== item.createdAt.slice(0, 16) ? ` · Updated ${day(item.updatedAt)}` : ""}
                    {item.lastNotifiedAt ? ` · Last alert ${formatCustomerIstDateTime(item.lastNotifiedAt)} IST` : ""}
                  </p>
                </div>
                <label className="flex shrink-0 items-center gap-2 text-sm font-medium text-foreground">
                  {alertsOn ? <Bell className="h-4 w-4 text-primary" aria-hidden="true" /> : <BellOff className="h-4 w-4 text-muted-foreground" aria-hidden="true" />}
                  <span>Alerts</span>
                  <select
                    aria-label={`Alerts for ${item.name}`}
                    disabled={isBusy}
                    value={item.alertFrequency === "INSTANT" ? "DAILY" : item.alertFrequency}
                    onChange={(event) =>
                      void update(item.id, { alertFrequency: event.target.value }, event.target.value === "OFF" ? "Alerts are off for this search." : "Alert setting saved.")
                    }
                    className="h-10 rounded-lg border border-border bg-surface px-2.5 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring/25 disabled:opacity-60"
                  >
                    <option value="OFF">Off</option>
                    <option value="DAILY">Daily digest</option>
                    <option value="WEEKLY">Weekly digest</option>
                  </select>
                </label>
              </div>
              <div className="mt-4 flex flex-wrap gap-2 border-t border-border pt-3">
                <Button asChild variant="primary" size="sm">
                  <Link href={item.serializedQuery || "/properties"} aria-label={`Run search: ${item.name}`}>
                    Run search
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </Button>
                {mode === "manage" ? (
                  <>
                    <Button type="button" variant="outline" size="sm" onClick={() => setEditing(item)} aria-label={`Edit filters of ${item.name}`}>
                      <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
                      Edit filters
                    </Button>
                    <Button type="button" variant="ghost" size="sm" onClick={() => setDeleting(item)} aria-label={`Delete ${item.name}`} className="text-destructive hover:bg-destructive/10 hover:text-destructive">
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Delete
                    </Button>
                  </>
                ) : null}
              </div>
            </li>
          );
        })}
      </ul>

      {editing ? (
        <SavedSearchFiltersDialog
          key={editing.id}
          search={editing}
          cities={cities}
          busy={busy === editing.id}
          error={message?.tone === "error" ? message.text : null}
          onClose={() => setEditing(null)}
          onSave={(filters) => void update(editing.id, { filters }, "Filters updated.").then((ok) => ok && setEditing(null))}
        />
      ) : null}
      <ConfirmDialog
        open={Boolean(deleting)}
        onOpenChange={(open) => !open && setDeleting(null)}
        title="Delete this saved search?"
        description={`“${deleting?.name ?? ""}” and its alerts will be removed. This cannot be undone.`}
        confirmLabel="Delete search"
        tone="destructive"
        pending={Boolean(deleting) && busy === deleting?.id}
        onConfirm={() => deleting && void remove(deleting)}
      />
    </div>
  );
}
