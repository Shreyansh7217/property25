"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Command, Lock, Search, X } from "lucide-react";
import { OwnerFeatureIcon } from "@/components/owner/owner-feature-icon";
import type { OwnerNavItem, OwnerNavSection } from "@/components/owner/owner-navigation-config";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  canRoleDiscoverOwnerFutureFeature,
  getOwnerFutureCategoryMeta,
  OWNER_FUTURE_FEATURE_REGISTRY,
  type OwnerFutureFeatureDefinition,
} from "@/lib/owner/owner-feature-registry";
import { cn } from "@/lib/utils/cn";
import type { PlatformRoleType } from "@/types";

export interface OwnerQuickJumpProps {
  sections: readonly OwnerNavSection[];
  roles: readonly PlatformRoleType[];
  onSelectUpcomingFeature: (feature: OwnerFutureFeatureDefinition) => void;
}

type JumpResult =
  | { kind: "nav"; id: string; label: string; subtitle: string; item: OwnerNavItem }
  | {
      kind: "upcoming";
      id: string;
      label: string;
      subtitle: string;
      feature: OwnerFutureFeatureDefinition;
    };

/**
 * Honest Owner Navigation Quick-Jump (Prompt 40 — Section 10).
 * Explicitly scoped to real operational Owner Workspace destinations and the 38
 * upcoming owner tool definitions — zero fake backend search or fabricated records.
 */
export function OwnerQuickJump({
  sections,
  roles,
  onSelectUpcomingFeature,
}: OwnerQuickJumpProps) {
  const router = useRouter();
  const [open, setOpen] = React.useState(false);
  const [query, setQuery] = React.useState("");
  const [activeIndex, setActiveIndex] = React.useState(0);
  const inputRef = React.useRef<HTMLInputElement | null>(null);

  React.useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  React.useEffect(() => {
    if (!open) {
      setQuery("");
      setActiveIndex(0);
      return;
    }
    const raf = window.requestAnimationFrame(() => inputRef.current?.focus());
    return () => window.cancelAnimationFrame(raf);
  }, [open]);

  const results = React.useMemo<JumpResult[]>(() => {
    const q = query.trim().toLowerCase();
    const list: JumpResult[] = [];

    for (const section of sections) {
      for (const item of section.items) {
        if (
          !q ||
          item.label.toLowerCase().includes(q) ||
          (item.shortLabel?.toLowerCase().includes(q) ?? false) ||
          section.title.toLowerCase().includes(q)
        ) {
          list.push({
            kind: "nav",
            id: item.id,
            label: item.label,
            subtitle: `${section.title} · Live workspace page`,
            item,
          });
        }
      }
    }

    if (q.length >= 2) {
      for (const feature of OWNER_FUTURE_FEATURE_REGISTRY) {
        if (!canRoleDiscoverOwnerFutureFeature(feature, roles)) continue;
        const matches =
          feature.name.toLowerCase().includes(q) ||
          feature.shortName.toLowerCase().includes(q) ||
          feature.description.toLowerCase().includes(q) ||
          feature.keywords.some((kw) => kw.toLowerCase().includes(q));
        if (!matches) continue;
        const cat = getOwnerFutureCategoryMeta(feature.category);
        list.push({
          kind: "upcoming",
          id: feature.id,
          label: feature.name,
          subtitle: `${cat?.name ?? "Upcoming Tools"} · Coming Soon`,
          feature,
        });
      }
    }

    return list.slice(0, 14);
  }, [query, roles, sections]);

  React.useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  function selectResult(entry: JumpResult) {
    setOpen(false);
    setQuery("");
    if (entry.kind === "nav") {
      router.push(entry.item.href);
    } else {
      onSelectUpcomingFeature(entry.feature);
    }
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex((prev) => (results.length === 0 ? 0 : (prev + 1) % results.length));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((prev) =>
        results.length === 0 ? 0 : (prev - 1 + results.length) % results.length
      );
    } else if (event.key === "Enter" && results[activeIndex]) {
      event.preventDefault();
      selectResult(results[activeIndex]!);
    }
  }

  return (
    <>
      <button
        type="button"
        data-testid="owner-quick-jump-trigger"
        onClick={() => setOpen(true)}
        aria-label="Quick navigation jump (Cmd+K)"
        className="hidden h-10 items-center gap-2 rounded-lg border border-border bg-background/70 px-3 text-xs font-medium text-muted-foreground transition-colors hover:border-primary/35 hover:bg-background hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring lg:inline-flex"
      >
        <Search className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
        <span>Jump to section...</span>
        <kbd className="inline-flex items-center gap-0.5 rounded border border-border bg-surface px-1.5 py-0.5 font-mono text-[10px] font-semibold text-muted-foreground">
          <Command className="h-2.5 w-2.5" aria-hidden="true" />
          <span>K</span>
        </kbd>
      </button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent
          data-testid="owner-quick-jump-dialog"
          className="property25-theme property25-owner-shell top-[16%] translate-y-0 max-h-[76dvh] w-[calc(100vw-24px)] max-w-[520px] overflow-hidden rounded-2xl border border-border bg-surface p-0 shadow-modal [&>button.absolute]:hidden"
        >
          <DialogTitle className="sr-only">Owner Workspace Navigation Jump</DialogTitle>
          <DialogDescription className="sr-only">
            Quickly navigate to any operational owner dashboard page or inspect planned upcoming tools.
          </DialogDescription>

          <div className="flex items-center gap-2.5 border-b border-border px-4 py-3">
            <Search className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={handleKeyDown}
              aria-label="Jump to owner dashboard section or upcoming tool"
              placeholder="Jump to owner section or upcoming tool..."
              className="h-9 flex-1 bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground"
            />
            {query ? (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Clear quick jump search"
                className="rounded-md p-1 text-muted-foreground hover:bg-background hover:text-foreground"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            ) : null}
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close navigation jump"
              className="rounded-lg border border-border bg-background px-2 py-1 text-[11px] font-semibold text-muted-foreground hover:text-foreground"
            >
              ESC
            </button>
          </div>

          <div className="max-h-[54dvh] overflow-y-auto p-2" role="listbox" aria-label="Owner quick jump destinations">
            {results.length === 0 ? (
              <div className="px-4 py-8 text-center text-xs text-muted-foreground">
                <p className="font-semibold text-foreground">
                  No owner section matches &ldquo;{query}&rdquo;
                </p>
                <p className="mt-1">
                  Try searching Properties, Enquiries, Performance, Payments, Profile, Settings, or an upcoming tool name.
                </p>
              </div>
            ) : (
              <div className="space-y-0.5">
                {results.map((entry, idx) => {
                  const selected = idx === activeIndex;
                  return (
                    <button
                      key={`${entry.kind}-${entry.id}`}
                      type="button"
                      role="option"
                      aria-selected={selected}
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={() => selectResult(entry)}
                      className={cn(
                        "flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition-colors",
                        selected
                          ? "bg-primary/10 text-foreground"
                          : "text-foreground hover:bg-background"
                      )}
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        {entry.kind === "upcoming" ? (
                          <OwnerFeatureIcon
                            name={entry.feature.icon}
                            className="h-4 w-4 shrink-0 text-slate-blue-700"
                          />
                        ) : (
                          <ArrowRight
                            className="h-4 w-4 shrink-0 text-primary"
                            aria-hidden="true"
                          />
                        )}
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-foreground">
                            {entry.label}
                          </p>
                          <p className="truncate text-[11px] text-muted-foreground">
                            {entry.subtitle}
                          </p>
                        </div>
                      </div>
                      {entry.kind === "upcoming" ? (
                        <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-border bg-surface px-2 py-0.5 text-[10px] font-semibold text-slate-blue-700">
                          <Lock className="h-2.5 w-2.5" aria-hidden="true" />
                          <span>Coming Soon</span>
                        </span>
                      ) : (
                        <span className="shrink-0 text-[11px] font-medium text-slate-blue-700">
                          Open
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="flex items-center justify-between gap-2 border-t border-border bg-background/70 px-4 py-2 text-[11px] text-muted-foreground">
            <span>↑↓ Navigate · Enter Open · Esc Close</span>
            <span>Navigation jump · Operational &amp; planned tools</span>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
