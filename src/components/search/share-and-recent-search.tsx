"use client";

import * as React from "react";
import {
  Bookmark,
  BookmarkCheck,
  Check,
  Clock,
  Link2,
  LockKeyhole,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { usePublicReadOnly } from "@/components/shared/public-read-only-context";

export interface LocalSearchEntry {
  url: string;
  label: string;
  savedAt: string;
}

const BOOKMARKS_KEY = "lsf_local_saved_searches";
const RECENT_SEARCHES_KEY = "lsf_local_recent_searches";

function readEntries(key: string): LocalSearchEntry[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is LocalSearchEntry =>
          Boolean(
            item &&
              typeof item === "object" &&
              typeof (item as LocalSearchEntry).url === "string" &&
              typeof (item as LocalSearchEntry).label === "string"
          )
      )
      .slice(0, 6);
  } catch {
    return [];
  }
}

function writeEntries(key: string, entries: LocalSearchEntry[]) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(entries.slice(0, 6)));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

export function recordRecentSearchEntry(url: string, label: string) {
  if (!url || !label) return;
  const existing = readEntries(RECENT_SEARCHES_KEY).filter(
    (item) => item.url !== url
  );
  writeEntries(RECENT_SEARCHES_KEY, [
    { url, label, savedAt: new Date().toISOString() },
    ...existing,
  ]);
}

export interface SavedSearchActionProps {
  currentUrl: string;
  searchLabel: string;
  onRestoreUrl: (url: string) => void;
}

/**
 * Anonymous, privacy-safe Shareable Search Link + Browser-Local Saved & Recent Searches.
 * - Never pretends server-side cross-device sync or email alerts exist during Public Launch Mode.
 * - Respects Buyer Dashboard lock completely.
 */
export function SavedSearchAction({
  currentUrl,
  searchLabel,
  onRestoreUrl,
}: SavedSearchActionProps) {
  const publicReadOnly = usePublicReadOnly();
  const [copied, setCopied] = React.useState(false);
  const [open, setOpen] = React.useState(false);
  const [bookmarks, setBookmarks] = React.useState<LocalSearchEntry[]>([]);
  const [recents, setRecents] = React.useState<LocalSearchEntry[]>([]);

  const refresh = React.useCallback(() => {
    setBookmarks(readEntries(BOOKMARKS_KEY));
    setRecents(readEntries(RECENT_SEARCHES_KEY));
  }, []);

  React.useEffect(() => {
    refresh();
  }, [refresh, currentUrl]);

  const isBookmarked = bookmarks.some((b) => b.url === currentUrl);

  const handleCopyLink = async () => {
    const fullUrl =
      typeof window !== "undefined"
        ? `${window.location.origin}${currentUrl}`
        : currentUrl;
    try {
      if (typeof navigator !== "undefined" && navigator.clipboard) {
        await navigator.clipboard.writeText(fullUrl);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }
    } catch {
      // Ignore clipboard failures in restricted sandboxes
    }
  };

  const handleToggleBookmark = () => {
    if (publicReadOnly) return;
    if (isBookmarked) {
      const next = bookmarks.filter((b) => b.url !== currentUrl);
      writeEntries(BOOKMARKS_KEY, next);
      setBookmarks(next);
    } else {
      const next: LocalSearchEntry[] = [
        { url: currentUrl, label: searchLabel, savedAt: new Date().toISOString() },
        ...bookmarks.filter((b) => b.url !== currentUrl),
      ].slice(0, 6);
      writeEntries(BOOKMARKS_KEY, next);
      setBookmarks(next);
    }
  };

  const handleClearRecents = () => {
    if (publicReadOnly) return;
    writeEntries(RECENT_SEARCHES_KEY, []);
    setRecents([]);
  };

  const handleClearBookmarks = () => {
    if (publicReadOnly) return;
    writeEntries(BOOKMARKS_KEY, []);
    setBookmarks([]);
  };

  return (
    <div className="inline-flex items-center gap-1.5">
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={handleCopyLink}
        aria-label="Copy shareable search link"
        className="h-8 gap-1.5 rounded-lg border-border bg-surface px-2.5 text-xs font-semibold text-primary hover:border-accent/40 hover:bg-section"
      >
        {copied ? (
          <>
            <Check className="h-3.5 w-3.5 text-success" aria-hidden="true" />
            <span className="hidden sm:inline">Copied</span>
          </>
        ) : (
          <>
            <Link2 className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
            <span className="hidden sm:inline">Share Search</span>
          </>
        )}
      </Button>

      <Dialog
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          if (next) refresh();
        }}
      >
        <DialogTrigger asChild>
          <Button
            type="button"
            variant="outline"
            size="sm"
            aria-label="Recent and saved searches in this browser"
            className="h-8 gap-1.5 rounded-lg border-border bg-surface px-2.5 text-xs font-semibold text-primary hover:border-accent/40 hover:bg-section"
          >
            {isBookmarked ? (
              <BookmarkCheck className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
            ) : (
              <Clock className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
            )}
            <span className="hidden md:inline">Recent</span>
          </Button>
        </DialogTrigger>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display text-base font-bold text-foreground">
              Saved &amp; Recent Searches
            </DialogTitle>
            <DialogDescription className="text-xs">
              Stored locally in this browser only — no account required and not synced across devices.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-5">
            <div className="flex items-center justify-between gap-2 rounded-xl border border-border bg-section/70 p-3">
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Current Search
                </p>
                <p className="truncate text-xs font-semibold text-primary">
                  {searchLabel}
                </p>
              </div>
              <Button
                type="button"
                variant={isBookmarked ? "outline" : "accent"}
                size="sm"
                onClick={handleToggleBookmark}
                disabled={publicReadOnly}
                className="h-8 shrink-0 gap-1.5 text-xs"
              >
                {publicReadOnly ? (
                  <>
                    <LockKeyhole className="h-3.5 w-3.5" />
                    <span>Locked</span>
                  </>
                ) : isBookmarked ? (
                  <>
                    <BookmarkCheck className="h-3.5 w-3.5 text-accent" />
                    <span>Bookmarked</span>
                  </>
                ) : (
                  <>
                    <Bookmark className="h-3.5 w-3.5" />
                    <span>Save Locally</span>
                  </>
                )}
              </Button>
            </div>

            {bookmarks.length > 0 ? (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
                    Bookmarked in Browser ({bookmarks.length})
                  </p>
                  <button
                    type="button"
                    onClick={handleClearBookmarks}
                    disabled={publicReadOnly}
                    aria-label="Clear saved searches in this browser"
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-muted-foreground hover:text-destructive disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <Trash2 className="h-3 w-3" />
                    <span>Clear</span>
                  </button>
                </div>
                <div className="space-y-1.5">
                  {bookmarks.map((entry) => (
                    <button
                      key={entry.url}
                      type="button"
                      onClick={() => {
                        onRestoreUrl(entry.url);
                        setOpen(false);
                      }}
                      className="flex w-full items-center justify-between gap-2 rounded-lg border border-border bg-surface px-3 py-2 text-left text-xs font-medium text-primary transition-colors hover:border-accent/40 hover:bg-accent-subtle/40"
                    >
                      <span className="truncate">{entry.label}</span>
                      <span className="shrink-0 text-[11px] font-semibold text-accent">
                        Open
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            ) : null}

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
                  Recent Searches
                </p>
                {recents.length > 0 ? (
                  <button
                    type="button"
                    onClick={handleClearRecents}
                    disabled={publicReadOnly}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-muted-foreground hover:text-destructive"
                  >
                    <Trash2 className="h-3 w-3" />
                    <span>Clear History</span>
                  </button>
                ) : null}
              </div>

              {recents.length === 0 ? (
                <p className="rounded-lg border border-dashed border-border p-4 text-center text-xs text-muted-foreground">
                  Recent searches appear here automatically as you refine filters.
                </p>
              ) : (
                <div className="space-y-1.5">
                  {recents.map((entry) => (
                    <button
                      key={entry.url}
                      type="button"
                      onClick={() => {
                        onRestoreUrl(entry.url);
                        setOpen(false);
                      }}
                      className="flex w-full items-center justify-between gap-2 rounded-lg border border-border bg-surface px-3 py-2 text-left text-xs font-medium text-primary transition-colors hover:border-accent/40 hover:bg-section"
                    >
                      <span className="truncate">{entry.label}</span>
                      <span className="shrink-0 text-[11px] text-muted-foreground">
                        Restore
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
