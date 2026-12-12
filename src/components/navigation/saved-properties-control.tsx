"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowUpRight, Heart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/utils/cn";
import type { SavedPropertiesListResult } from "@/modules/properties/saved-property-service";

export function SavedPropertiesControl({
  labeled = false,
  className,
  onNavigate,
}: {
  labeled?: boolean;
  className?: string;
  onNavigate?: () => void;
}) {
  const [open, setOpen] = React.useState(false);
  const [result, setResult] = React.useState<SavedPropertiesListResult | "error" | null>(null);
  const [attempt, retry] = React.useReducer((count: number) => count + 1, 0);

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
          className={cn("data-[state=open]:bg-primary-subtle", labeled && "w-full justify-start px-3", className)}
        >
          <Heart size={18} className="text-supporting" aria-hidden="true" />
          {labeled && "Saved properties"}
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader className="pr-10 text-left">
          <DialogTitle>Saved properties</DialogTitle>
          <DialogDescription>Open listings you’ve saved to your account.</DialogDescription>
        </DialogHeader>
        {result === null ? (
          <p role="status" className="flex items-center gap-2 text-sm text-muted-foreground">
            <Spinner /> Loading saved properties…
          </p>
        ) : result === "error" ? (
          <div className="space-y-3">
            <p role="alert" className="text-sm text-destructive">Saved properties could not be loaded.</p>
            <Button type="button" variant="outline" onClick={retry}>Try again</Button>
          </div>
        ) : result.items.length === 0 && result.unavailableItems.length === 0 ? (
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">You haven’t saved any properties yet.</p>
            <Button asChild variant="outline">
              <Link href="/properties" onClick={navigate}>Browse properties</Link>
            </Button>
          </div>
        ) : (
          <div className="space-y-3">
            <p role="status" className="text-sm text-muted-foreground">
              {result.totalCount} {result.totalCount === 1 ? "available listing" : "available listings"}
            </p>
            <ul className="divide-y divide-border">
              {result.items.map((item) => (
                <li key={item.id}>
                  <Link
                    href={`/property/${encodeURIComponent(item.slug)}`}
                    onClick={navigate}
                    prefetch={false}
                    className="flex min-h-11 items-center justify-between gap-3 rounded-md px-2 py-2.5 text-sm font-semibold text-foreground hover:bg-secondary-subtle"
                  >
                    <span className="min-w-0 break-words">{item.title}</span>
                    <ArrowUpRight size={16} className="shrink-0 text-supporting" aria-hidden="true" />
                  </Link>
                </li>
              ))}
              {result.unavailableItems.map(({ propertyId, statusLabel }) => (
                <li key={propertyId} className="px-2 py-2.5 text-sm text-muted-foreground">{statusLabel}</li>
              ))}
            </ul>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
