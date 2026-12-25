"use client";

import * as React from "react";
import { ChevronDown, SlidersHorizontal, X } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { MotionDisclosure } from "@/components/ui/motion-primitives";
import { SearchInputField } from "@/components/ui/specialized-inputs";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

export interface AppliedFilterChip {
  id: string;
  label: string;
  category?: string;
  disabled?: boolean;
}

export interface FilterChipProps {
  chip: AppliedFilterChip;
  onRemove?: (id: string) => void;
  className?: string;
}

export function FilterChip({ chip, onRemove, className }: FilterChipProps) {
  return (
    <span
      className={cn(
        "inline-flex min-h-8 items-center gap-1.5 rounded-md border border-primary/25 bg-primary-subtle pl-2.5 pr-1.5 text-xs font-semibold text-primary",
        chip.disabled && "opacity-55",
        className
      )}
    >
      {chip.category ? (
        <span className="font-medium text-slate-blue-700">{chip.category}:</span>
      ) : null}
      <span>{chip.label}</span>
      {onRemove ? (
        <button
          type="button"
          disabled={chip.disabled}
          aria-label={`Remove ${chip.category ? `${chip.category} ` : ""}${chip.label} filter`}
          onClick={() => onRemove(chip.id)}
          className="inline-flex size-6 items-center justify-center rounded text-primary hover:bg-primary/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none"
        >
          <X className="size-3.5" aria-hidden="true" />
        </button>
      ) : null}
    </span>
  );
}

export interface FilterChipBarProps {
  chips: readonly AppliedFilterChip[];
  onRemoveChip: (id: string) => void;
  onClearAll?: () => void;
  maxVisible?: number;
  className?: string;
}

export function FilterChipBar({
  chips,
  onRemoveChip,
  onClearAll,
  maxVisible,
  className,
}: FilterChipBarProps) {
  const [expanded, setExpanded] = React.useState(false);

  if (chips.length === 0) return null;

  const limit = !expanded && maxVisible && chips.length > maxVisible ? maxVisible : chips.length;
  const visibleChips = chips.slice(0, limit);
  const hiddenCount = chips.length - visibleChips.length;

  return (
    <div
      role="region"
      aria-label="Applied filters"
      className={cn("flex flex-wrap items-center gap-2", className)}
    >
      <span className="text-xs font-semibold text-slate-blue-700 tabular-nums">
        Active ({chips.length}):
      </span>
      {visibleChips.map((chip) => (
        <FilterChip key={chip.id} chip={chip} onRemove={onRemoveChip} />
      ))}
      {hiddenCount > 0 ? (
        <button
          type="button"
          onClick={() => setExpanded(true)}
          className="min-h-8 rounded-md border border-border bg-surface px-2.5 text-xs font-semibold text-slate-blue-700 hover:border-secondary hover:bg-section focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          +{hiddenCount} more
        </button>
      ) : null}
      {onClearAll ? (
        <button
          type="button"
          onClick={onClearAll}
          className="min-h-8 rounded-md px-2 text-xs font-semibold text-slate-blue-700 underline-offset-4 hover:text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          Clear all
        </button>
      ) : null}
    </div>
  );
}

export interface FilterGroupProps {
  title: string;
  description?: string;
  selectedCount?: number;
  defaultOpen?: boolean;
  onClear?: () => void;
  searchable?: boolean;
  searchPlaceholder?: string;
  searchQuery?: string;
  onSearchQueryChange?: (q: string) => void;
  scrollable?: boolean;
  children: React.ReactNode;
  className?: string;
}

/**
 * Reusable collapsible filter group designed to work identically inside
 * desktop filter sidebars and mobile bottom/right sheets.
 */
export function FilterGroup({
  title,
  description,
  selectedCount = 0,
  defaultOpen = true,
  onClear,
  searchable = false,
  searchPlaceholder = "Filter options...",
  searchQuery = "",
  onSearchQueryChange,
  scrollable = false,
  children,
  className,
}: FilterGroupProps) {
  const [open, setOpen] = React.useState(defaultOpen);
  const contentId = React.useId();

  return (
    <section className={cn("border-b border-border py-4 last:border-b-0", className)}>
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          aria-expanded={open}
          aria-controls={contentId}
          onClick={() => setOpen((prev) => !prev)}
          className="flex min-h-10 flex-1 items-center gap-2 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-md"
        >
          <span className="font-display text-sm font-bold text-foreground">{title}</span>
          {selectedCount > 0 ? (
            <Badge variant="accent" className="tabular-nums">
              {selectedCount}
            </Badge>
          ) : null}
          <ChevronDown
            className={cn(
              "ml-auto size-4 shrink-0 text-slate-blue-700 transition-transform duration-fast",
              open && "rotate-180"
            )}
            aria-hidden="true"
          />
        </button>
        {selectedCount > 0 && onClear ? (
          <button
            type="button"
            onClick={onClear}
            className="min-h-8 shrink-0 rounded px-2 text-xs font-semibold text-slate-blue-700 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            Clear
          </button>
        ) : null}
      </div>

      <MotionDisclosure open={open}>
        <div id={contentId} className="mt-3 space-y-3">
          {description ? (
            <p className="text-xs leading-relaxed text-muted-foreground">{description}</p>
          ) : null}
          {searchable && onSearchQueryChange ? (
            <SearchInputField
              value={searchQuery}
              placeholder={searchPlaceholder}
              aria-label={`Search ${title}`}
              onChange={(event) => onSearchQueryChange(event.target.value)}
              onClear={() => onSearchQueryChange("")}
            />
          ) : null}
          <div className={cn(scrollable && "max-h-56 overflow-y-auto pr-1")}>
            {children}
          </div>
        </div>
      </MotionDisclosure>
    </section>
  );
}

export interface AdvancedFilterPanelFoundationProps {
  title?: string;
  subtitle?: string;
  activeCount?: number;
  loading?: boolean;
  errorMessage?: string | null;
  onApply: () => void;
  onReset: () => void;
  applyLabel?: string;
  resetLabel?: string;
  /** Render inline for desktop sidebar or inside a responsive Sheet drawer for mobile */
  presentation?: "sidebar" | "sheet";
  sheetOpen?: boolean;
  onSheetOpenChange?: (open: boolean) => void;
  triggerLabel?: string;
  children: React.ReactNode;
  className?: string;
}

/**
 * Reusable advanced filter workbench architecture supporting draft filter state,
 * validation display, sticky Apply/Reset actions, and seamless desktop-sidebar / mobile-sheet modes.
 */
export function AdvancedFilterPanelFoundation({
  title = "Filter Properties",
  subtitle = "Refine results without losing your active search context.",
  activeCount = 0,
  loading = false,
  errorMessage,
  onApply,
  onReset,
  applyLabel = "Apply Filters",
  resetLabel = "Reset All",
  presentation = "sidebar",
  sheetOpen,
  onSheetOpenChange,
  triggerLabel = "Filters",
  children,
  className,
}: AdvancedFilterPanelFoundationProps) {
  const [internalOpen, setInternalOpen] = React.useState(false);
  const open = sheetOpen !== undefined ? sheetOpen : internalOpen;
  const setOpen = (next: boolean) => {
    if (sheetOpen === undefined) setInternalOpen(next);
    onSheetOpenChange?.(next);
  };

  const footerActions = (
    <div className="flex items-center gap-2.5">
      <Button
        type="button"
        variant="outline"
        size="default"
        disabled={loading}
        onClick={onReset}
        className="flex-1"
      >
        {resetLabel}
      </Button>
      <Button
        type="button"
        variant="primary"
        size="default"
        loading={loading}
        loadingText="Applying..."
        onClick={() => {
          onApply();
          if (presentation === "sheet") setOpen(false);
        }}
        className="flex-[1.4]"
      >
        {applyLabel}
      </Button>
    </div>
  );

  if (presentation === "sheet") {
    return (
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetTrigger asChild>
          <Button
            type="button"
            variant="outline"
            leadingIcon={<SlidersHorizontal />}
            className={className}
          >
            <span>{triggerLabel}</span>
            {activeCount > 0 ? (
              <Badge variant="default" className="ml-1 tabular-nums">
                {activeCount}
              </Badge>
            ) : null}
          </Button>
        </SheetTrigger>
        <SheetContent
          side="right"
          closeLabel="Close filters"
          className="flex w-full max-w-md flex-col p-0"
        >
          <SheetHeader className="border-b border-border bg-warm px-5 py-4 pr-12">
            <SheetTitle className="font-display text-lg font-bold text-foreground">
              {title}
            </SheetTitle>
            <SheetDescription className="text-xs text-muted-foreground">
              {subtitle}
            </SheetDescription>
          </SheetHeader>
          <div className="flex-1 overflow-y-auto px-5">
            {errorMessage ? (
              <p
                role="alert"
                className="mt-4 rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs font-medium text-destructive"
              >
                {errorMessage}
              </p>
            ) : null}
            {children}
          </div>
          <SheetFooter className="border-t border-border bg-surface px-5 py-3.5 sm:flex-row">
            <div className="w-full">{footerActions}</div>
          </SheetFooter>
        </SheetContent>
      </Sheet>
    );
  }

  return (
    <aside
      aria-label={title}
      className={cn(
        "flex flex-col overflow-hidden rounded-xl border border-border bg-surface shadow-subtle",
        className
      )}
    >
      <div className="border-b border-border bg-warm px-5 py-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-base font-bold text-foreground">{title}</h2>
          {activeCount > 0 ? (
            <Badge variant="accent" className="tabular-nums">
              {activeCount} active
            </Badge>
          ) : null}
        </div>
        <p className="mt-0.5 text-xs text-muted-foreground">{subtitle}</p>
      </div>
      <div className="px-5">
        {errorMessage ? (
          <p
            role="alert"
            className="mt-4 rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs font-medium text-destructive"
          >
            {errorMessage}
          </p>
        ) : null}
        {children}
      </div>
      <div className="border-t border-border bg-surface px-5 py-3.5">{footerActions}</div>
    </aside>
  );
}
