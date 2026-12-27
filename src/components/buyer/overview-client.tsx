"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, Check, GitCompareArrows, LifeBuoy, Search, UserRound, X } from "lucide-react";
import { BuyerSection } from "@/components/buyer/buyer-ui";
import { formatRelativeNotificationTime } from "@/components/customer-account/customer-account-utils";
import { useCompareOptional } from "@/components/compare/compare-context";
import { Button } from "@/components/ui/button";
import {
  clearRecentSearches,
  readRecentSearches,
  RECENT_SEARCHES_UPDATED_EVENT,
  removeRecentSearch,
  type RecentSearchRecord,
} from "@/lib/search/recent-searches";
import { cn } from "@/lib/utils/cn";

const FOCUS = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";
const ONBOARDING_KEY = "property25_buyer_onboarding";

/** Searches run in this browser. Nothing is shown until there is one to continue. */
export function ContinueSearch({ title = "Continue your search", limit = 3 }: { title?: string; limit?: number }) {
  const [searches, setSearches] = React.useState<RecentSearchRecord[]>([]);
  React.useEffect(() => {
    const sync = () => setSearches(readRecentSearches());
    sync();
    window.addEventListener(RECENT_SEARCHES_UPDATED_EVENT, sync);
    return () => window.removeEventListener(RECENT_SEARCHES_UPDATED_EVENT, sync);
  }, []);
  if (searches.length === 0) return null;
  return (
    <section aria-labelledby="continue-search" className="space-y-3">
      <div className="flex items-center justify-between gap-4">
        <h2 id="continue-search" className="font-display text-lg font-bold text-foreground sm:text-xl">
          {title}
        </h2>
        <button
          type="button"
          onClick={() => setSearches(clearRecentSearches())}
          className={cn("min-h-11 rounded-sm text-sm font-semibold text-slate-blue-700 underline-offset-4 hover:text-primary hover:underline", FOCUS)}
        >
          Clear
        </button>
      </div>
      <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {searches.slice(0, limit).map((search) => (
          <li key={search.url} className="flex items-center rounded-xl border border-border bg-surface shadow-subtle transition-colors hover:border-primary/35">
            <Link href={search.url} className={cn("group flex min-w-0 flex-1 items-center gap-3 rounded-xl p-3.5", FOCUS)}>
              <Search className="h-4 w-4 shrink-0 text-slate-blue-700" aria-hidden="true" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold text-foreground group-hover:text-primary">{search.label}</span>
                <span className="block text-xs text-muted-foreground">{formatRelativeNotificationTime(search.savedAt)}</span>
              </span>
            </Link>
            <button
              type="button"
              aria-label={`Remove recent search ${search.label}`}
              onClick={() => setSearches(removeRecentSearch(search.url))}
              className={cn("mr-1.5 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-muted-foreground hover:text-destructive", FOCUS)}
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function QuickActions() {
  const selected = useCompareOptional()?.items.length ?? 0;
  const actions = [
    { href: "/properties", label: "Search properties", icon: Search },
    {
      href: "/compare",
      label: selected > 0 ? `Compare ${selected} selected` : "Compare properties",
      icon: GitCompareArrows,
    },
    { href: "/dashboard/profile", label: "Update profile", icon: UserRound },
    { href: "/dashboard/support", label: "Get help", icon: LifeBuoy },
  ];
  return (
    <BuyerSection id="quick-actions" title="Quick actions">
      <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-surface shadow-subtle">
        {actions.map(({ href, label, icon: Icon }) => (
          <li key={href}>
            <Link href={href} className={cn("group flex min-h-12 items-center gap-3 px-4 text-sm font-medium text-foreground transition-colors hover:bg-warm/60 focus-visible:ring-inset", FOCUS)}>
              <Icon className="h-4 w-4 text-slate-blue-700" aria-hidden="true" />
              <span className="flex-1">{label}</span>
              <ArrowRight className="h-4 w-4 text-muted-foreground transition-transform duration-fast group-hover:translate-x-0.5 motion-reduce:transform-none" aria-hidden="true" />
            </Link>
          </li>
        ))}
      </ul>
    </BuyerSection>
  );
}

export interface OnboardingStep {
  label: string;
  href: string;
  done: boolean;
}

/** Three first steps, ticked from the account's real records. Closing it is remembered here. */
export function OnboardingSteps({ steps }: { steps: OnboardingStep[] }) {
  const [hidden, setHidden] = React.useState(false);
  React.useEffect(() => {
    try {
      setHidden(window.localStorage.getItem(ONBOARDING_KEY) === "closed");
    } catch {
      // Without storage the steps simply stay visible.
    }
  }, []);
  if (hidden) return null;
  return (
    <div className="mt-5 border-t border-border pt-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-sm font-semibold text-foreground">Get started</h2>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => {
            setHidden(true);
            try {
              window.localStorage.setItem(ONBOARDING_KEY, "closed");
            } catch {
              // It then comes back on the next visit.
            }
          }}
        >
          Skip
        </Button>
      </div>
      <ol className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-3">
        {steps.map((step, index) => (
          <li key={step.href}>
            <Link
              href={step.href}
              className={cn("flex min-h-12 items-center gap-3 rounded-lg border border-border bg-surface px-3 py-2 text-sm font-medium text-foreground transition-colors hover:border-primary/35", FOCUS)}
            >
              <span
                className={cn(
                  "flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold",
                  step.done ? "bg-success/10 text-success" : "bg-primary-subtle text-primary"
                )}
              >
                {step.done ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : index + 1}
              </span>
              <span>
                {step.label}
                {step.done ? <span className="sr-only"> (done)</span> : null}
              </span>
            </Link>
          </li>
        ))}
      </ol>
    </div>
  );
}
