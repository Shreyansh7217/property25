"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowUpRight, GitCompareArrows, Heart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatIndianPrice } from "@/lib/utils/format";
import { useSavedPropertiesOptional } from "@/components/property/saved-properties-context";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/utils/cn";
import type { SavedPropertiesListResult } from "@/modules/properties/saved-property-service";

export function SavedPropertiesControl({
  labeled = false,
  className,
  onNavigate,
  showCount = false,
}: {
  showCount?: boolean;
  labeled?: boolean;
  className?: string;
  onNavigate?: () => void;
}) {
  const [open, setOpen] = React.useState(false);
  const countId = React.useId();
  const [result, setResult] = React.useState<SavedPropertiesListResult | "error" | null>(null);
  const [attempt, retry] = React.useReducer((count: number) => count + 1, 0);

  const saved = useSavedPropertiesOptional();
  const count = showCount && saved?.mode === "account" ? saved.count : null;

  React.useEffect(() => {
    if (!open) return;
    const controller = new AbortController();
    setResult(null);

    async function load() {
      try {
        const response = await fetch("/api/account/saved-properties", {
          cache: "no-store",
          signal: controller.signal,
        });
        if (!response.ok) throw new Error("Saved properties unavailable");
        const data: SavedPropertiesListResult = await response.json();
        if (!controller.signal.aborted) setResult(data.dbStatus === "connected" ? data : "error");
      } catch {
        if (!controller.signal.aborted) setResult("error");
      }
    }

    void load();
    return () => controller.abort();
  }, [open, attempt]);

  function navigate() {
    setOpen(false);
    onNavigate?.();
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          type="button"
          variant={labeled ? "ghost" : "icon"}
          aria-label="Saved properties"
          aria-describedby={count ? countId : undefined}
          className={cn(
            "group relative rounded-[10px] transition-colors hover:bg-warm data-[state=open]:bg-primary-subtle data-[state=open]:text-primary",
            labeled ? "min-h-10 w-full justify-start gap-2.5 px-3 text-sm font-medium text-foreground" : "h-10 min-h-0 w-10",
            className,
          )}
        >
          <Heart
            size={17}
            className="shrink-0 text-slate-blue-700 transition-colors group-hover:text-primary group-data-[state=open]:fill-primary group-data-[state=open]:text-primary"
            aria-hidden="true"
          />
          {labeled ? "Saved properties" : null}
          {count ? (
            <span
              id={countId}
              className={cn(
                "flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1 text-xs font-bold leading-none text-primary-foreground tabular-nums",
                labeled ? "ml-auto" : "absolute -right-1 -top-1",
              )}
            >
              {count > 99 ? "99+" : count}
              <span className="sr-only"> saved</span>
            </span>
          ) : null}
        </Button>
      </DialogTrigger>
      <DialogContent className="overflow-hidden p-0">
        <DialogHeader className="border-b border-border bg-warm/60 px-5 py-4 pr-12 text-left">
          <DialogTitle className="font-display text-lg font-bold text-foreground">
            Saved properties
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            Open listings you’ve saved to your account.
          </DialogDescription>
        </DialogHeader>
        <div className="p-5">
          {result === null ? (
            <p role="status" className="flex items-center gap-2 text-sm text-muted-foreground">
              <Spinner /> Loading saved properties…
            </p>
          ) : result === "error" ? (
            <div className="space-y-3">
              <p role="alert" className="text-sm text-destructive">
                Saved properties could not be loaded.
              </p>
              <Button type="button" variant="outline" onClick={retry}>
                Try again
              </Button>
            </div>
          ) : result.items.length === 0 && result.unavailableItems.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border bg-warm/40 px-4 py-6 text-center">
              <p className="text-sm font-medium text-foreground">
                You haven’t saved any properties yet.
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Tap the heart icon on any listing to shortlist it here.
              </p>
              <Button asChild variant="outline" size="sm" className="mt-4">
                <Link href="/properties" onClick={navigate}>
                  Browse properties
                </Link>
              </Button>
            </div>
          ) : (
            <div className="space-y-3">
              <p role="status" className="text-xs font-semibold uppercase tracking-[0.1em] text-slate-blue-700">
                {result.totalCount}{" "}
                {result.totalCount === 1 ? "available listing" : "available listings"}
              </p>
              <ul className="max-h-[300px] divide-y divide-border overflow-y-auto rounded-xl border border-border bg-surface">
                {result.items.map((item) => (
                  <li key={item.id}>
                    <Link
                      href={`/property/${encodeURIComponent(item.slug)}`}
                      onClick={navigate}
                      prefetch={false}
                      className="group flex min-h-11 items-center justify-between gap-3 px-3.5 py-2.5 text-sm font-semibold text-foreground transition-colors hover:bg-warm hover:text-primary"
                    >
                      <div className="min-w-0">
                        <span className="block truncate">{item.title}</span>
                        <span className="mt-0.5 block truncate text-xs font-normal text-muted-foreground">
                          {[item.location?.locality, item.location?.city].filter(Boolean).join(", ")}
                          {typeof item.price === "number" && item.price > 0
                            ? ` · ${formatIndianPrice(item.price).compactFormatted}`
                            : ""}
                        </span>
                      </div>
                      <ArrowUpRight
                        size={16}
                        className="shrink-0 text-slate-blue-700 transition-colors group-hover:text-primary"
                        aria-hidden="true"
                      />
                    </Link>
                  </li>
                ))}
                {result.unavailableItems.map(({ propertyId, statusLabel }) => (
                  <li key={propertyId} className="px-3.5 py-2.5 text-sm text-muted-foreground">
                    {statusLabel}
                  </li>
                ))}
              </ul>
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
                <Link
                  href="/saved"
                  onClick={navigate}
                  className="text-xs font-semibold text-primary underline-offset-4 hover:underline"
                >
                  Open full shortlist
                </Link>
                <Link
                  href="/compare"
                  onClick={navigate}
                  className="inline-flex items-center gap-1 text-xs font-medium text-slate-blue-700 hover:text-primary hover:underline"
                >
                  <GitCompareArrows className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Compare</span>
                </Link>
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

/** The guest's heart: opens what this device holds, or sign-in while there is nothing to show. */
export function GuestSavedLink({
  signInHref,
  labeled = false,
  className,
  onNavigate,
}: {
  signInHref: string;
  labeled?: boolean;
  className?: string;
  onNavigate?: () => void;
}) {
  const saved = useSavedPropertiesOptional();
  const count = saved?.mode === "guest" ? saved.count : 0;
  return (
    <Button
      asChild
      variant={labeled ? "ghost" : "icon"}
      className={cn(
        "relative rounded-[10px] hover:bg-warm",
        labeled ? "min-h-10 w-full justify-start gap-2.5 px-3 text-sm font-medium text-foreground" : "h-10 min-h-0 w-10",
        className
      )}
    >
      <Link
        href={count > 0 ? "/saved" : signInHref}
        prefetch={false}
        onClick={onNavigate}
        aria-label={count > 0 ? `Saved properties, ${count} on this device` : labeled ? undefined : "Saved properties — log in to view"}
        title={labeled ? undefined : "Saved properties"}
      >
        <Heart size={17} className="shrink-0 text-slate-blue-700" aria-hidden="true" />
        {labeled ? <span>Saved Properties</span> : null}
        {count > 0 ? (
          <span
            aria-hidden="true"
            className={cn(
              "flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1 text-xs font-bold leading-none text-primary-foreground tabular-nums",
              labeled ? "ml-auto" : "absolute -right-1 -top-1"
            )}
          >
            {count}
          </span>
        ) : null}
      </Link>
    </Button>
  );
}
