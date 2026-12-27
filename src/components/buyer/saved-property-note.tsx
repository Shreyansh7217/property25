"use client";

import * as React from "react";
import { NotebookPen } from "lucide-react";
import { Button } from "@/components/ui/button";

const MAX = 300;

/** A note only the buyer sees. It shows as saved after the server has stored it, not before. */
export function SavedPropertyNote({
  propertyId,
  title,
  note,
  onSaved,
}: {
  propertyId: string;
  title: string;
  note: string | null;
  onSaved: (note: string | null) => void;
}) {
  const id = React.useId();
  const [editing, setEditing] = React.useState(false);
  const [draft, setDraft] = React.useState(note ?? "");
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState("");

  async function save() {
    setBusy(true);
    setError("");
    try {
      const response = await fetch(`/api/account/saved-properties/${encodeURIComponent(propertyId)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ notes: draft.trim() || null }),
      });
      const body = (await response.json().catch(() => ({}))) as { notes?: string | null; message?: string };
      if (!response.ok) throw new Error(body.message ?? "The note could not be saved.");
      onSaved(body.notes ?? null);
      setEditing(false);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "The note could not be saved.");
    } finally {
      setBusy(false);
    }
  }

  if (!editing) {
    return (
      <button
        type="button"
        onClick={() => {
          setDraft(note ?? "");
          setEditing(true);
        }}
        className="flex min-h-11 w-full items-start gap-2 rounded-lg border border-dashed border-border bg-surface px-3 py-2.5 text-left text-sm text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <NotebookPen className="mt-0.5 h-4 w-4 shrink-0 text-slate-blue-700" aria-hidden="true" />
        <span className="sr-only">{note ? `Edit your note on ${title}: ` : `Add a note on ${title}: `}</span>
        <span className="min-w-0 whitespace-pre-wrap break-words">{note ?? "Add a private note"}</span>
      </button>
    );
  }
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        void save();
      }}
      className="space-y-2 rounded-lg border border-border bg-surface p-3"
    >
      <label htmlFor={id} className="text-xs font-semibold text-foreground">
        Private note (only you can see it)
      </label>
      <textarea
        id={id}
        autoFocus
        rows={3}
        maxLength={MAX}
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        className="w-full rounded-md border border-input bg-surface px-3 py-2 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring/25"
      />
      {error ? <p role="alert" className="text-xs text-destructive">{error}</p> : null}
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs tabular-nums text-muted-foreground">{draft.length}/{MAX}</span>
        <span className="flex gap-2">
          <Button type="button" variant="ghost" size="sm" disabled={busy} onClick={() => setEditing(false)}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" size="sm" isLoading={busy}>
            Save note
          </Button>
        </span>
      </div>
    </form>
  );
}
