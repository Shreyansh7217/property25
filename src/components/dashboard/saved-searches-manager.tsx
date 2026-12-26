"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Bell,
  BellOff,
  Check,
  ChevronDown,
  Pencil,
  Search,
  Trash2,
  X,
} from "lucide-react";
import {
  formatAlertFrequencyLabel,
  parseSavedSearchCriteria,
} from "@/components/customer-account/customer-account-utils";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export interface SavedSearchCardItem {
  id: string;
  name: string;
  purposeCode: string | null;
  serializedQuery: string | null;
  alertFrequency: string;
}

export function SavedSearchesManager({
  initialItems,
  defaultPurpose = "buy",
}: {
  initialItems: SavedSearchCardItem[];
  defaultPurpose?: "buy" | "rent";
}) {
  const [items, setItems] = React.useState<SavedSearchCardItem[]>(initialItems);
  const [editingId, setEditingId] = React.useState<string | null>(null);
  const [editName, setEditName] = React.useState("");
  const [editFreq, setEditFreq] = React.useState("OFF");
  const [busyId, setBusyId] = React.useState<string | null>(null);
  const [error, setError] = React.useState("");
  const [statusMessage, setStatusMessage] = React.useState("");

  function startEdit(item: SavedSearchCardItem) {
    setEditingId(item.id);
    setEditName(item.name);
    // "Instant" was offered before; alerts have only ever gone out once a day.
    setEditFreq(item.alertFrequency === "INSTANT" ? "DAILY" : item.alertFrequency || "OFF");
    setError("");
    setStatusMessage("");
  }

  async function saveEdit(id: string) {
    if (editName.trim().length < 2) {
      setError("Saved search name must be at least 2 characters.");
      return;
    }
    setBusyId(id);
    setError("");
    setStatusMessage("");
    try {
      const res = await fetch(`/api/account/saved-searches/${encodeURIComponent(id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: editName.trim(),
          alertFrequency: editFreq,
        }),
      });
      const data = (await res.json()) as {
        name?: string;
        alertFrequency?: string;
        message?: string;
      };
      if (!res.ok) {
        throw new Error(data.message ?? "Could not update saved search.");
      }
      setItems((prev) =>
        prev.map((row) =>
          row.id === id
            ? {
                ...row,
                name: data.name ?? editName.trim(),
                alertFrequency: data.alertFrequency ?? editFreq,
              }
            : row
        )
      );
      setEditingId(null);
      setStatusMessage("Saved search updated.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not update saved search."
      );
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(id: string) {
    setBusyId(id);
    setError("");
    setStatusMessage("");
    const snapshot = items;
    setItems((prev) => prev.filter((item) => item.id !== id));
    try {
      const res = await fetch(`/api/account/saved-searches/${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const data = (await res.json()) as { message?: string };
        throw new Error(data.message ?? "Could not delete saved search.");
      }
      setStatusMessage("Saved search removed.");
    } catch (err) {
      setItems(snapshot);
      setError(
        err instanceof Error ? err.message : "Could not delete saved search."
      );
    } finally {
      setBusyId(null);
    }
  }

  if (items.length === 0) {
    return (
      <div className="flex flex-col items-start justify-between gap-3 rounded-xl border border-dashed border-border bg-warm/40 p-5 sm:flex-row sm:items-center">
        <div className="flex items-start gap-2.5">
          <Search
            className="mt-0.5 h-4 w-4 shrink-0 text-slate-blue-700"
            aria-hidden="true"
          />
          <div className="text-xs">
            <p className="font-semibold text-foreground">
              Find your next property faster
            </p>
            <p className="mt-0.5 text-muted-foreground">
              Apply location, budget, or BHK filters on Property Search and click{" "}
              <strong className="font-semibold text-foreground">Save Search</strong>{" "}
              to store reusable search alerts here.
            </p>
          </div>
        </div>
        <Button asChild variant="primary" size="sm" className="shrink-0">
          <Link href={`/properties?purpose=${defaultPurpose}`}>Start a search</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {error ? <Alert tone="error">{error}</Alert> : null}
      {statusMessage ? <Alert tone="success">{statusMessage}</Alert> : null}

      <div className="grid gap-3.5 sm:grid-cols-2">
        {items.map((saved) => {
          const isEditing = editingId === saved.id;
          const criteriaChips = parseSavedSearchCriteria(
            saved.serializedQuery,
            saved.purposeCode
          );
          const alertsEnabled = (saved.alertFrequency ?? "OFF") !== "OFF";
          const runHref =
            saved.serializedQuery || `/properties?purpose=${defaultPurpose}`;

          return (
            <article
              key={saved.id}
              className="flex flex-col justify-between gap-3 rounded-xl border border-border bg-surface p-4 shadow-subtle transition-colors hover:border-primary/35"
            >
              {isEditing ? (
                <div className="space-y-3">
                  <div className="space-y-1">
                    <label
                      htmlFor={`edit-search-name-${saved.id}`}
                      className="text-xs font-semibold text-foreground"
                    >
                      Saved search name
                    </label>
                    <Input
                      id={`edit-search-name-${saved.id}`}
                      type="text"
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      aria-label="Saved search name"
                      maxLength={80}
                      className="h-10 text-sm text-foreground"
                    />
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="relative">
                      <select
                        aria-label="Alert frequency"
                        value={editFreq}
                        onChange={(e) => setEditFreq(e.target.value)}
                        className="h-9 appearance-none rounded-lg border border-input bg-surface pl-3 pr-8 text-xs font-semibold text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring/25"
                      >
                        <option value="OFF">Alerts: Off</option>
                        <option value="DAILY">Alerts: Daily digest</option>
                        <option value="WEEKLY">Alerts: Weekly digest</option>
                      </select>
                      <ChevronDown
                        className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground"
                        aria-hidden="true"
                      />
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Button
                        type="button"
                        size="sm"
                        variant="primary"
                        disabled={busyId === saved.id}
                        onClick={() => void saveEdit(saved.id)}
                        className="h-8 gap-1 px-3 text-xs"
                      >
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Save</span>
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        aria-label="Cancel editing"
                        onClick={() => setEditingId(null)}
                        className="h-8 px-2.5 text-xs"
                      >
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                      </Button>
                    </div>
                  </div>
                </div>
              ) : (
                <>
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <Link
                        href={runHref}
                        className="group min-w-0 flex-1"
                      >
                        <h3 className="truncate font-display text-sm font-bold text-foreground group-hover:text-primary sm:text-[15px]">
                          {saved.name}
                        </h3>
                      </Link>
                      <Badge
                        variant={alertsEnabled ? "warm" : "secondary"}
                        className="shrink-0 text-[11px]"
                      >
                        {alertsEnabled ? (
                          <Bell className="h-3 w-3" aria-hidden="true" />
                        ) : (
                          <BellOff className="h-3 w-3" aria-hidden="true" />
                        )}
                        <span>{formatAlertFrequencyLabel(saved.alertFrequency)}</span>
                      </Badge>
                    </div>

                    {criteriaChips.length > 0 ? (
                      <div className="flex flex-wrap gap-1.5">
                        {criteriaChips.map((chip) => (
                          <span
                            key={chip.label}
                            className={
                              chip.tone === "primary"
                                ? "inline-flex items-center rounded-md border border-primary/20 bg-primary-subtle px-2 py-0.5 text-[11px] font-semibold text-primary"
                                : "inline-flex items-center rounded-md border border-border bg-warm/60 px-2 py-0.5 text-[11px] font-medium text-foreground"
                            }
                          >
                            {chip.label}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-muted-foreground">
                        Saved {saved.purposeCode || "property"} search criteria
                      </p>
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-2 border-t border-border pt-3">
                    <Button asChild variant="outline" size="sm" className="h-8 gap-1 text-xs">
                      <Link
                        href={runHref}
                        aria-label={`Run saved search ${saved.name}`}
                      >
                        <span>Run search</span>
                        <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                    </Button>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        aria-label={`Rename saved search ${saved.name}`}
                        onClick={() => startEdit(saved)}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-transparent text-muted-foreground transition hover:border-border hover:bg-warm/60 hover:text-foreground"
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Delete saved search ${saved.name}`}
                        disabled={busyId === saved.id}
                        onClick={() => void handleDelete(saved.id)}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-transparent text-muted-foreground transition hover:border-destructive/30 hover:bg-destructive/10 hover:text-destructive disabled:opacity-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </>
              )}
            </article>
          );
        })}
      </div>
    </div>
  );
}
