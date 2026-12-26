"use client";

import * as React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils/cn";

/**
 * A row that scrolls sideways with native touch, trackpad and keyboard scrolling.
 * The arrow buttons appear only when there is something to scroll to.
 */
export function SnapRail({
  label,
  itemClassName,
  children,
}: {
  label: string;
  itemClassName: string;
  children: React.ReactNode;
}) {
  const listRef = React.useRef<HTMLUListElement>(null);
  const [edges, setEdges] = React.useState({ start: true, end: true });
  const items = React.Children.toArray(children);

  const measure = React.useCallback(() => {
    const list = listRef.current;
    if (!list) return;
    const start = list.scrollLeft <= 4;
    const end = list.scrollLeft + list.clientWidth >= list.scrollWidth - 4;
    setEdges((prev) => (prev.start === start && prev.end === end ? prev : { start, end }));
  }, []);

  React.useEffect(() => {
    measure();
    const list = listRef.current;
    if (!list || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(list);
    return () => observer.disconnect();
  }, [measure, items.length]);

  const move = (direction: 1 | -1) => {
    const list = listRef.current;
    if (!list) return;
    const step = list.querySelector("li")?.getBoundingClientRect().width ?? list.clientWidth;
    const perView = Math.max(1, Math.floor(list.clientWidth / step));
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    list.scrollBy({ left: direction * perView * (step + 20), behavior: reduced ? "auto" : "smooth" });
  };

  const scrollable = !(edges.start && edges.end);
  const button =
    "flex size-11 items-center justify-center rounded-full border border-border-strong bg-surface text-foreground transition-colors duration-fast hover:border-primary hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-default disabled:border-border disabled:text-muted-foreground/50 disabled:hover:text-muted-foreground/50";

  return (
    <div>
      <ul
        ref={listRef}
        onScroll={measure}
        aria-label={label}
        // Only a scrollable list needs to be reachable for arrow-key scrolling.
        tabIndex={scrollable ? 0 : undefined}
        className="no-scrollbar relative -mx-4 flex snap-x scroll-px-4 gap-4 overflow-x-auto px-4 py-1 focus-visible:rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:-mx-1 sm:scroll-px-1 sm:gap-5 sm:px-1"
      >
        {items.map((child, index) => (
          <li key={(child as React.ReactElement).key ?? index} className={cn("shrink-0 snap-start", itemClassName)}>
            {child}
          </li>
        ))}
      </ul>
      {scrollable ? (
        <div className="mt-4 hidden justify-end gap-2 sm:flex">
          <button type="button" aria-label={`Previous: ${label}`} disabled={edges.start} onClick={() => move(-1)} className={button}>
            <ChevronLeft className="size-5" aria-hidden="true" />
          </button>
          <button type="button" aria-label={`Next: ${label}`} disabled={edges.end} onClick={() => move(1)} className={button}>
            <ChevronRight className="size-5" aria-hidden="true" />
          </button>
        </div>
      ) : null}
    </div>
  );
}
