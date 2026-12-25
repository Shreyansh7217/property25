"use client";

import * as React from "react";
import { Building2, Home, KeyRound, LandPlot, Sparkles, Users } from "lucide-react";
import { cn } from "@/lib/utils/cn";

export type MarketplaceTransactionCategory =
  | "BUY"
  | "RENT"
  | "COMMERCIAL"
  | "NEW_PROJECTS"
  | "PLOTS_LAND"
  | "PG";

export interface TransactionTabItem {
  value: MarketplaceTransactionCategory;
  label: string;
  icon?: React.ReactNode;
  disabled?: boolean;
}

export const DEFAULT_TRANSACTION_TABS: readonly TransactionTabItem[] = [
  { value: "BUY", label: "Buy", icon: <Home /> },
  { value: "RENT", label: "Rent", icon: <KeyRound /> },
  { value: "COMMERCIAL", label: "Commercial", icon: <Building2 /> },
  { value: "NEW_PROJECTS", label: "New Projects", icon: <Sparkles /> },
  { value: "PLOTS_LAND", label: "Plots / Land", icon: <LandPlot /> },
  { value: "PG", label: "PG / Co-living", icon: <Users /> },
];

export interface TransactionTabsProps {
  items?: readonly TransactionTabItem[];
  value?: MarketplaceTransactionCategory;
  defaultValue?: MarketplaceTransactionCategory;
  onValueChange?: (value: MarketplaceTransactionCategory) => void;
  /** Use "tablist" when controlling tab panels, "group" when acting as filter/navigation selectors */
  semantics?: "tablist" | "group";
  showIcons?: boolean;
  ariaLabel?: string;
  className?: string;
}

/**
 * Reusable marketplace transaction tabs with Burgundy Prime active indicator,
 * keyboard Arrow navigation, and smooth horizontal scroll on narrow mobile viewports.
 */
export function TransactionTabs({
  items = DEFAULT_TRANSACTION_TABS,
  value,
  defaultValue = "BUY",
  onValueChange,
  semantics = "tablist",
  showIcons = false,
  ariaLabel = "Property transaction categories",
  className,
}: TransactionTabsProps) {
  const isControlled = value !== undefined;
  const [internalValue, setInternalValue] = React.useState<MarketplaceTransactionCategory>(
    defaultValue
  );
  const activeValue = isControlled ? value : internalValue;
  const tabRefs = React.useRef<Array<HTMLButtonElement | null>>([]);

  const select = (next: MarketplaceTransactionCategory) => {
    if (!isControlled) setInternalValue(next);
    onValueChange?.(next);
  };

  const handleKeyDown = (index: number, event: React.KeyboardEvent<HTMLButtonElement>) => {
    const enabled = items
      .map((item, idx) => (!item.disabled ? idx : -1))
      .filter((idx) => idx >= 0);
    const pos = enabled.indexOf(index);
    if (pos < 0 || enabled.length <= 1) return;

    let target: number | undefined;
    if (event.key === "ArrowRight") {
      event.preventDefault();
      target = enabled[(pos + 1) % enabled.length];
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      target = enabled[(pos - 1 + enabled.length) % enabled.length];
    } else if (event.key === "Home") {
      event.preventDefault();
      target = enabled[0];
    } else if (event.key === "End") {
      event.preventDefault();
      target = enabled[enabled.length - 1];
    }

    if (target !== undefined) {
      const nextItem = items[target];
      if (nextItem) {
        select(nextItem.value);
        tabRefs.current[target]?.focus();
      }
    }
  };

  return (
    <div
      role={semantics}
      aria-label={ariaLabel}
      className={cn(
        "flex max-w-full items-center gap-1 overflow-x-auto border-b border-border pb-px [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
        className
      )}
    >
      {items.map((item, index) => {
        const isActive = item.value === activeValue;
        const roleProps =
          semantics === "tablist"
            ? {
                role: "tab" as const,
                "aria-selected": isActive,
                tabIndex: isActive ? 0 : -1,
              }
            : {
                "aria-pressed": isActive,
              };

        return (
          <button
            key={item.value}
            ref={(node) => {
              tabRefs.current[index] = node;
            }}
            type="button"
            disabled={item.disabled}
            onClick={() => select(item.value)}
            onKeyDown={(event) => handleKeyDown(index, event)}
            {...roleProps}
            className={cn(
              "relative inline-flex min-h-11 shrink-0 items-center gap-1.5 whitespace-nowrap px-3.5 text-sm font-semibold transition-colors duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-45",
              isActive
                ? "text-primary"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            {showIcons && item.icon ? (
              <span className="inline-flex shrink-0 [&_svg]:size-4" aria-hidden="true">
                {item.icon}
              </span>
            ) : null}
            <span>{item.label}</span>
            {isActive ? (
              <span
                aria-hidden="true"
                className="absolute inset-x-1.5 bottom-0 h-[2.5px] rounded-t-full bg-primary"
              />
            ) : null}
          </button>
        );
      })}
    </div>
  );
}
