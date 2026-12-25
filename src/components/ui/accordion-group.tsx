"use client";

import * as React from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { MotionDisclosure } from "./motion-primitives";

export interface AccordionEntry {
  id: string;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  content: React.ReactNode;
  disabled?: boolean;
}

export interface AccordionGroupProps {
  items: readonly AccordionEntry[];
  type?: "single" | "multiple";
  value?: string[];
  defaultValue?: string[];
  onValueChange?: (openIds: string[]) => void;
  className?: string;
}

/**
 * Controlled/uncontrolled WAI-ARIA accordion supporting single or multiple open panels,
 * keyboard navigation, and reduced-motion-safe disclosure transitions.
 */
export function AccordionGroup({
  items,
  type = "single",
  value,
  defaultValue = [],
  onValueChange,
  className,
}: AccordionGroupProps) {
  const isControlled = value !== undefined;
  const [internalOpen, setInternalOpen] = React.useState<string[]>(defaultValue);
  const openIds = isControlled ? value : internalOpen;
  const triggerRefs = React.useRef<Array<HTMLButtonElement | null>>([]);
  const baseId = React.useId();

  const toggleItem = (id: string) => {
    const isCurrentlyOpen = openIds.includes(id);
    let nextOpen: string[];
    if (type === "single") {
      nextOpen = isCurrentlyOpen ? [] : [id];
    } else {
      nextOpen = isCurrentlyOpen
        ? openIds.filter((item) => item !== id)
        : [...openIds, id];
    }
    if (!isControlled) {
      setInternalOpen(nextOpen);
    }
    onValueChange?.(nextOpen);
  };

  const handleKeyDown = (index: number, event: React.KeyboardEvent<HTMLButtonElement>) => {
    const enabled = items
      .map((item, idx) => (!item.disabled ? idx : -1))
      .filter((idx) => idx >= 0);
    const currentPos = enabled.indexOf(index);
    if (currentPos < 0 || enabled.length <= 1) return;

    let targetIdx: number | undefined;
    if (event.key === "ArrowDown") {
      event.preventDefault();
      targetIdx = enabled[(currentPos + 1) % enabled.length];
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      targetIdx = enabled[(currentPos - 1 + enabled.length) % enabled.length];
    } else if (event.key === "Home") {
      event.preventDefault();
      targetIdx = enabled[0];
    } else if (event.key === "End") {
      event.preventDefault();
      targetIdx = enabled[enabled.length - 1];
    }

    if (targetIdx !== undefined) {
      triggerRefs.current[targetIdx]?.focus();
    }
  };

  return (
    <div className={cn("divide-y divide-border overflow-hidden rounded-lg border border-border bg-surface", className)}>
      {items.map((item, index) => {
        const isOpen = openIds.includes(item.id);
        const triggerId = `${baseId}-trigger-${item.id}`;
        const panelId = `${baseId}-panel-${item.id}`;

        return (
          <div key={item.id}>
            <h3>
              <button
                ref={(node) => {
                  triggerRefs.current[index] = node;
                }}
                id={triggerId}
                type="button"
                disabled={item.disabled}
                aria-expanded={isOpen}
                aria-controls={panelId}
                onClick={() => toggleItem(item.id)}
                onKeyDown={(event) => handleKeyDown(index, event)}
                className="flex min-h-12 w-full items-center justify-between gap-4 px-4 py-3 text-left text-sm font-semibold text-foreground transition-colors duration-fast hover:bg-section focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
              >
                <span className="min-w-0 flex-1">
                  <span className="block">{item.title}</span>
                  {item.subtitle ? (
                    <span className="mt-0.5 block text-xs font-normal text-muted-foreground">
                      {item.subtitle}
                    </span>
                  ) : null}
                </span>
                <ChevronDown
                  className={cn(
                    "size-4 shrink-0 text-slate-blue-700 transition-transform duration-fast",
                    isOpen && "rotate-180 text-primary"
                  )}
                  aria-hidden="true"
                />
              </button>
            </h3>
            <MotionDisclosure open={isOpen}>
              <div
                id={panelId}
                role="region"
                aria-labelledby={triggerId}
                className="border-t border-border/70 bg-surface px-4 py-3.5 text-sm leading-relaxed text-muted-foreground"
              >
                {item.content}
              </div>
            </MotionDisclosure>
          </div>
        );
      })}
    </div>
  );
}
