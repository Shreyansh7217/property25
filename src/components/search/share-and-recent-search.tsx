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
  X,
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
import {
  BOOKMARKED_SEARCHES_STORAGE_KEY,
  clearRecentSearches,
  RECENT_SEARCHES_UPDATED_EVENT,
  readRecentSearches,
  removeRecentSearch,
  saveRecentSearch,
  type RecentSearchRecord,
} from "@/lib/search/recent-searches";

export type LocalSearchEntry = RecentSearchRecord;

function readBookmarks(): LocalSearchEntry[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(BOOKMARKED_SEARCHES_STORAGE_KEY);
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

function writeBookmarks(entries: LocalSearchEntry[]) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      BOOKMARKED_SEARCHES_STORAGE_KEY,
      JSON.stringify(entries.slice(0, 6))
    );
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

export function recordRecentSearchEntry(url: string, label: string) {
  saveRecentSearch(url, label);
}

export interface SavedSearchActionProps {
  currentUrl: string;
  searchLabel: string;
  onRestoreUrl: (url: string) => void;
}

/**
 * Anonymous, privacy-safe Shareable Search Link + Browser-Local Saved & Recent Searches.
 * Synchronized with `src/lib/search/recent-searches.ts` across Homepage, Toolbar, and Mobile Overlay.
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
    setBookmarks(readBookmarks());
    setRecents(readRecentSearches());
  }, []);

  React.useEffect(() => {
    refresh();
  }, [refresh, currentUrl]);

  React.useEffect(() => {
    if (typeof window === "undefined") return;
    window.addEventListener(RECENT_SEARCHES_UPDATED_EVENT, refresh);
    return () =>
      window.removeEventListener(RECENT_SEARCHES_UPDATED_EVENT, refresh);
  }, [refresh]);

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
      writeBookmarks(next);
      setBookmarks(next);
    } else {
      const next: LocalSearchEntry[] = [
        { url: currentUrl, label: searchLabel, savedAt: new Date().toISOString() },
        ...bookmarks.filter((b) => b.url !== currentUrl),
      ].slice(0, 6);
      writeBookmarks(next);
      setBookmarks(next);
    }
  };

  const handleRemoveBookmark = (url: string) => {
    if (publicReadOnly) return;
    const next = bookmarks.filter((b) => b.url !== url);
    writeBookmarks(next);
    setBookmarks(next);
  };

  const handleRemoveRecent = (url: string) => {
    if (publicReadOnly) return;
    setRecents(removeRecentSearch(url));
  };

  const handleClearRecents = () => {
    if (publicReadOnly) return;
    setRecents(clearRecentSearches());
  };

  const handleClearBookmarks = () => {
    if (publicReadOnly) return;
    writeBookmarks([]);
    setBookmarks([]);
  };

  return (
    <div className="inline-flex items-center gap-1.5">
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={handleCopyLink}
        aria-label={copied ? "Copied search link" : "Share Search: copy link"}
        className="h-8 gap-1.5 rounded-lg border-border bg-surface px-2.5 text-xs font-semibold text-foreground hover:border-slate-blue-400 hover:bg-surface-muted/60"
      >
        {copied ? (
          <>
            <Check className="h-3.5 w-3.5 text-success" aria-hidden="true" />
            <span className="hidden sm:inline">Copied</span>
          </>
        ) : (
          <>
            <Link2 className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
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
            className="h-8 gap-1.5 rounded-lg border-border bg-surface px-2.5 text-xs font-semibold text-foreground hover:border-slate-blue-400 hover:bg-surface-muted/60"
          >
            {isBookmarked ? (
              <BookmarkCheck className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
            ) : (
              <Clock className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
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
            <div className="flex items-center justify-between gap-2 rounded-xl border border-border bg-warm/65 p-3">
              <div className="min-w-0">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-blue-700">
                  Current Search
                </p>
                <p className="truncate text-xs font-semibold text-foreground">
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
                    <BookmarkCheck className="h-3.5 w-3.5 text-primary" />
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
                  <p className="text-xs font-bold uppercase tracking-[0.1em] text-slate-blue-700">
                    Bookmarked in Browser ({bookmarks.length})
                  </p>
                  <button
                    type="button"
                    onClick={handleClearBookmarks}
                    disabled={publicReadOnly}
                    aria-label="Clear saved searches in this browser"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-muted-foreground hover:text-destructive disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <Trash2 className="h-3 w-3" />
                    <span>Clear</span>
                  </button>
                </div>
                <div className="space-y-1.5">
                  {bookmarks.map((entry) => (
                    <div
                      key={entry.url}
                      className="flex items-center gap-1.5 rounded-lg border border-border bg-surface pl-3 pr-1.5 py-1.5 transition-colors hover:border-primary/40 hover:bg-primary-subtle/35"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          onRestoreUrl(entry.url);
                          setOpen(false);
                        }}
                        className="flex min-w-0 flex-1 items-center justify-between gap-2 text-left text-xs font-medium text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded"
                      >
                        <span className="truncate">{entry.label}</span>
                        <span className="shrink-0 text-xs font-semibold text-primary">
                          Open
                        </span>
                      </button>
                      <button
                        type="button"
                        disabled={publicReadOnly}
                        onClick={() => handleRemoveBookmark(entry.url)}
                        aria-label="Remove bookmarked search"
                        title={`Remove ${entry.label}`}
                        className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-surface-muted hover:text-destructive"
                      >
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold uppercase tracking-[0.1em] text-slate-blue-700">
                  Recent Searches
                </p>
                {recents.length > 0 ? (
                  <button
                    type="button"
                    onClick={handleClearRecents}
                    disabled={publicReadOnly}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-muted-foreground hover:text-destructive"
                  >
                    <Trash2 className="h-3 w-3" />
                    <span>Clear History</span>
                  </button>
                ) : null}
              </div>

              {recents.length === 0 ? (
                <p className="rounded-lg border border-dashed border-border p-4 text-center text-xs text-muted-foreground">
                  Recent searches appear here automatically as you search or refine filters.
                </p>
              ) : (
                <div className="space-y-1.5">
                  {recents.map((entry) => (
                    <div
                      key={entry.url}
                      className="flex items-center gap-1.5 rounded-lg border border-border bg-surface pl-3 pr-1.5 py-1.5 transition-colors hover:border-slate-blue-300 hover:bg-surface-muted/50"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          onRestoreUrl(entry.url);
                          setOpen(false);
                        }}
                        className="flex min-w-0 flex-1 items-center justify-between gap-2 text-left text-xs font-medium text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded"
                      >
                        <span className="truncate">{entry.label}</span>
                        <span className="shrink-0 text-xs font-semibold text-slate-blue-700">
                          Restore
                        </span>
                      </button>
                      <button
                        type="button"
                        disabled={publicReadOnly}
                        onClick={() => handleRemoveRecent(entry.url)}
                        aria-label="Remove recent search entry"
                        title={`Remove ${entry.label}`}
                        className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-surface-muted hover:text-destructive"
                      >
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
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
