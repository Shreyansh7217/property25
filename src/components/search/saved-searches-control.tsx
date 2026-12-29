"use client";

import * as React from "react";
import Link from "next/link";
import { BookmarkCheck, BookmarkPlus, ExternalLink, Loader2, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { toast } from "@/hooks/use-toast";
import type { SavedSearchDto } from "@/modules/search/saved-search-service";
import type { AdvancedPropertySearchFilters } from "@/validations/search-config";

interface SavedSearchesControlProps {
  isAuthenticated: boolean;
  currentFilters: AdvancedPropertySearchFilters;
  currentUrl: string;
}

export function SavedSearchesControl({
  isAuthenticated,
  currentFilters,
  currentUrl,
}: SavedSearchesControlProps) {
  const [saveOpen, setSaveOpen] = React.useState(false);
  const [drawerOpen, setDrawerOpen] = React.useState(false);
  const [name, setName] = React.useState("");
  const [alertFrequency, setAlertFrequency] = React.useState<"OFF" | "DAILY" | "WEEKLY">("DAILY");
  const [items, setItems] = React.useState<SavedSearchDto[]>([]);
  const [loadingList, setLoadingList] = React.useState(false);
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState("");
  const [notice, setNotice] = React.useState("");

  const suggestedName = React.useMemo(() => {
    const parts: string[] = [];
    if (currentFilters.bhk.length > 0) parts.push(`${currentFilters.bhk.join("/")} BHK`);
    parts.push(currentFilters.type ? currentFilters.type.replaceAll("-", " ") : currentFilters.category ?? "Properties");
    if (currentFilters.city) parts.push(`in ${currentFilters.city}`);
    else if (currentFilters.region) parts.push(`in ${currentFilters.region.toUpperCase()}`);
    return parts.join(" ").slice(0, 75);
  }, [currentFilters]);

  React.useEffect(() => {
    if (saveOpen && !name) {
      setName(suggestedName);
    }
  }, [saveOpen, name, suggestedName]);

  const loadSavedSearches = React.useCallback(async () => {
    if (!isAuthenticated) return;
    setLoadingList(true);
    setError("");
    try {
      const res = await fetch("/api/account/saved-searches", { cache: "no-store" });
      const body = await res.json();
      if (!res.ok) throw new Error(body.message ?? "Could not load saved searches.");
      setItems(body.items ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load saved searches.");
    } finally {
      setLoadingList(false);
    }
  }, [isAuthenticated]);

  React.useEffect(() => {
    if (drawerOpen && isAuthenticated) {
      void loadSavedSearches();
    }
  }, [drawerOpen, isAuthenticated, loadSavedSearches]);

  const handleSave = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    setError("");
    try {
      const res = await fetch("/api/account/saved-searches", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          filters: currentFilters,
          alertFrequency,
        }),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.message ?? "Could not save search.");
      setItems((prev) => [body, ...prev]);
      setSaveOpen(false);
      setName("");
      setNotice(`Saved "${body.name}" to your account.`);
      toast({
        title: "Search saved",
        description:
          alertFrequency === "OFF"
            ? `“${body.name}” is in your saved searches. Alerts are off.`
            : `“${body.name}” is in your saved searches. New matches are sent ${alertFrequency === "DAILY" ? "daily" : "weekly"}.`,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save search.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    setError("");
    try {
      const res = await fetch(`/api/account/saved-searches/${id}`, { method: "DELETE" });
      if (!res.ok) {
        const body = await res.json();
        throw new Error(body.message ?? "Could not delete saved search.");
      }
      setItems((prev) => prev.filter((item) => item.id !== id));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete saved search.");
    }
  };

  if (!isAuthenticated) {
    return (
      <Button
        asChild
        variant="outline"
        size="sm"
        className="h-8 gap-1.5 rounded-lg border-border bg-surface px-2.5 text-xs font-semibold text-foreground hover:border-slate-blue-400 hover:bg-surface-muted/60"
      >
        <Link href={`/login?redirectTo=${encodeURIComponent(currentUrl)}`}>
          <BookmarkPlus className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
          <span>Sign in to Save Search</span>
        </Link>
      </Button>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Dialog open={saveOpen} onOpenChange={setSaveOpen}>
        <DialogTrigger asChild>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-8 gap-1.5 rounded-lg border-border bg-surface px-2.5 text-xs font-semibold text-foreground hover:border-slate-blue-400 hover:bg-surface-muted/60"
          >
            <BookmarkPlus className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
            <span>Save Search</span>
          </Button>
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Save Property Search</DialogTitle>
            <DialogDescription>
              Store this filter combination in your property25 account so you can reopen it anytime.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSave} className="space-y-4">
            {error ? (
              <p className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">
                {error}
              </p>
            ) : null}
            <div className="space-y-1.5">
              <label htmlFor="saved-search-name" className="text-xs font-semibold">
                Search Name
              </label>
              <Input
                id="saved-search-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., 3 BHK Apartments in Whitefield"
                required
                maxLength={80}
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-semibold">Alert Preference</label>
              <Select
                value={alertFrequency}
                onValueChange={(v) =>
                  setAlertFrequency(v as "OFF" | "DAILY" | "WEEKLY")
                }
              >
                <SelectTrigger aria-label="Alert Preference">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="DAILY">Daily Digest</SelectItem>
                  <SelectItem value="WEEKLY">Weekly Summary</SelectItem>
                  <SelectItem value="OFF">Save Without Alerts</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <DialogFooter>
              <Button type="button" variant="ghost" onClick={() => setSaveOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="accent" disabled={saving}>
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <BookmarkCheck className="h-4 w-4" />}
                <span>Save Search</span>
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Sheet open={drawerOpen} onOpenChange={setDrawerOpen}>
        <SheetTrigger asChild>
          <Button type="button" variant="ghost" size="sm" className="h-9 gap-1.5 text-muted-foreground hover:text-foreground">
            <BookmarkCheck className="h-4 w-4" aria-hidden="true" />
            <span>Saved</span>
            {items.length > 0 ? <Badge variant="secondary">{items.length}</Badge> : null}
          </Button>
        </SheetTrigger>
        <SheetContent side="right" className="w-full overflow-y-auto sm:max-w-md">
          <SheetHeader>
            <SheetTitle>Your Saved Searches</SheetTitle>
            <SheetDescription>
              Reopen saved property search criteria or remove queries you no longer need.
            </SheetDescription>
          </SheetHeader>
          <div className="mt-5 space-y-3">
            {notice ? (
              <p className="rounded-lg border border-success/30 bg-success/10 px-3 py-2 text-xs text-success">
                {notice}
              </p>
            ) : null}
            {loadingList ? (
              <div className="flex items-center gap-2 py-8 text-sm text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Loading saved searches…</span>
              </div>
            ) : items.length === 0 ? (
              <div className="rounded-xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
                No saved searches yet. Configure your filters and click &ldquo;Save Search&rdquo;.
              </div>
            ) : (
              items.map((item) => (
                <div
                  key={item.id}
                  className="flex items-start justify-between gap-3 rounded-xl border border-border bg-surface p-3.5 shadow-subtle"
                >
                  <div className="min-w-0 space-y-1">
                    <p className="truncate text-sm font-semibold text-foreground">{item.name}</p>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge variant="outline" className="text-xs">
                        {item.purposeCode ?? item.transactionType}
                      </Badge>
                      <Badge variant="secondary" className="text-xs">
                        {item.alertFrequency}
                      </Badge>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <Button asChild size="sm" variant="outline" className="h-8 px-2.5 text-xs">
                      <Link href={item.serializedQuery} onClick={() => setDrawerOpen(false)}>
                        <span>Open</span>
                        <ExternalLink className="h-3 w-3" />
                      </Link>
                    </Button>
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      className="h-8 w-8 text-destructive"
                      aria-label={`Delete saved search ${item.name}`}
                      onClick={() => void handleDelete(item.id)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              ))
            )}
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}
