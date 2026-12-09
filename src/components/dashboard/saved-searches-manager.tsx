"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowUpRight, Check, Pencil, Trash2, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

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

  function startEdit(item: SavedSearchCardItem) {
    setEditingId(item.id);
    setEditName(item.name);
    setEditFreq(item.alertFrequency || "OFF");
    setError("");
  }

  async function saveEdit(id: string) {
    if (editName.trim().length < 2) {
      setError("Saved search name must be at least 2 characters.");
      return;
    }
    setBusyId(id);
    setError("");
    try {
      const res = await fetch(`/api/account/saved-searches/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: editName.trim(),
          alertFrequency: editFreq,
        }),
      });
      const data = await res.json();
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
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update saved search.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(id: string) {
    setBusyId(id);
    setError("");
    const snapshot = items;
    setItems((prev) => prev.filter((item) => item.id !== id));
    try {
      const res = await fetch(`/api/account/saved-searches/${id}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.message ?? "Could not delete saved search.");
      }
    } catch (err) {
      setItems(snapshot);
      setError(err instanceof Error ? err.message : "Could not delete saved search.");
    } finally {
      setBusyId(null);
    }
  }

  if (items.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        No saved searches yet. Apply filters on{" "}
        <Link
          href={`/properties?purpose=${defaultPurpose}`}
          className="font-semibold text-accent hover:underline"
        >
          Property Search
        </Link>{" "}
        and click Save Search.
      </p>
    );
  }

  return (
    <div className="space-y-3">
      {error ? (
        <p
          role="alert"
          className="rounded-xl border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-xs text-destructive"
        >
          {error}
        </p>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-2">
        {items.map((saved) => {
          const isEditing = editingId === saved.id;
          return (
            <div
              key={saved.id}
              className="rounded-xl border border-border bg-surface-muted/30 p-3.5 transition hover:border-accent/50"
            >
              {isEditing ? (
                <div className="space-y-2.5">
                  <input
                    type="text"
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    aria-label="Saved search name"
                    className="h-9 w-full rounded-lg border border-input bg-surface px-2.5 text-xs font-medium text-foreground outline-none focus:border-accent"
                  />
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <select
                      aria-label="Alert frequency"
                      value={editFreq}
                      onChange={(e) => setEditFreq(e.target.value)}
                      className="h-8 rounded-lg border border-input bg-surface px-2 text-xs text-foreground"
                    >
                      <option value="OFF">Alerts: OFF</option>
                      <option value="INSTANT">Alerts: INSTANT</option>
                      <option value="DAILY">Alerts: DAILY</option>
                      <option value="WEEKLY">Alerts: WEEKLY</option>
                    </select>
                    <div className="flex items-center gap-1.5">
                      <Button
                        type="button"
                        size="sm"
                        variant="accent"
                        disabled={busyId === saved.id}
                        onClick={() => void saveEdit(saved.id)}
                        className="h-8 gap-1 px-2.5 text-xs"
                      >
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Save</span>
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => setEditingId(null)}
                        className="h-8 px-2 text-xs"
                      >
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                      </Button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex items-start justify-between gap-2">
                  <Link
                    href={saved.serializedQuery || `/properties?purpose=${defaultPurpose}`}
                    className="min-w-0 flex-1 group"
                  >
                    <p className="truncate text-sm font-semibold text-foreground group-hover:text-accent">
                      {saved.name}
                    </p>
                    <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-muted-foreground">
                      <Badge variant="outline" className="text-[10px]">
                        {saved.purposeCode || "BUY"}
                      </Badge>
                      <span>Alerts: {saved.alertFrequency}</span>
                    </div>
                  </Link>
                  <div className="flex shrink-0 items-center gap-1">
                    <Link
                      href={saved.serializedQuery || `/properties?purpose=${defaultPurpose}`}
                      aria-label={`Reapply search ${saved.name}`}
                      className="inline-flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground hover:bg-surface hover:text-accent"
                    >
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </Link>
                    <button
                      type="button"
                      aria-label={`Rename saved search ${saved.name}`}
                      onClick={() => startEdit(saved)}
                      className="inline-flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground hover:bg-surface hover:text-foreground"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete saved search ${saved.name}`}
                      disabled={busyId === saved.id}
                      onClick={() => void handleDelete(saved.id)}
                      className="inline-flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground hover:bg-destructive/10 hover:text-destructive disabled:opacity-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
