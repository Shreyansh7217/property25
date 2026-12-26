"use client";

import * as React from "react";
import { cn } from "@/lib/utils/cn";
import { prefersReducedMotion } from "@/lib/media/media-utils";

export interface PropertySectionNavItem {
  id: string;
  href: string;
  label: string;
}

export interface PropertySectionNavigationProps {
  items: readonly PropertySectionNavItem[];
  className?: string;
}

/**
 * Compact sticky anchor navigation bar for Property25 detail pages.
 * - Dynamically renders ONLY sections present on the listing.
 * - Uses accurate top-offset scroll-spy (handles tall sections cleanly without getting stuck).
 * - Keeps active item visible in horizontal mobile scrollers.
 * - Respects `prefers-reduced-motion` during click scroll navigation.
 */
export function PropertySectionNavigation({
  items,
  className,
}: PropertySectionNavigationProps) {
  const [activeId, setActiveId] = React.useState<string>(items[0]?.id ?? "");
  const linkRefs = React.useRef<Record<string, HTMLAnchorElement | null>>({});

  React.useEffect(() => {
    if (items.length === 0 || typeof window === "undefined") return;

    let rafId = 0;
    const computeActive = () => {
      rafId = 0;
      const offsetThreshold = 280;
      let current = items[0]?.id ?? "";

      for (const item of items) {
        const el = document.getElementById(item.id);
        if (!el) continue;
        const top = el.getBoundingClientRect().top;
        if (top <= offsetThreshold) {
          current = item.id;
        }
      }

      // If scrolled near the bottom of the page, activate the last visible anchor
      const nearBottom =
        window.innerHeight + window.scrollY >=
        document.documentElement.scrollHeight - 40;
      if (nearBottom) {
        for (let i = items.length - 1; i >= 0; i--) {
          const item = items[i];
          if (item && document.getElementById(item.id)) {
            current = item.id;
            break;
          }
        }
      }

      setActiveId((prev) => (prev === current ? prev : current));
    };

    const scheduleCompute = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(computeActive);
    };

    computeActive();
    window.addEventListener("scroll", scheduleCompute, { passive: true });
    window.addEventListener("resize", scheduleCompute, { passive: true });

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", scheduleCompute);
      window.removeEventListener("resize", scheduleCompute);
    };
  }, [items]);

  // Keep active link cleanly visible inside horizontal mobile strip
  React.useEffect(() => {
    const activeLink = linkRefs.current[activeId];
    const strip = activeLink?.parentElement;
    if (!activeLink || !strip || typeof strip.scrollTo !== "function") return;
    // Moves the strip only. scrollIntoView would also scroll the page itself on load.
    strip.scrollTo({
      left: activeLink.offsetLeft - (strip.clientWidth - activeLink.offsetWidth) / 2,
      behavior: prefersReducedMotion() ? "auto" : "smooth",
    });
  }, [activeId]);

  if (items.length === 0) return null;

  const handleAnchorClick = (
    event: React.MouseEvent<HTMLAnchorElement>,
    item: PropertySectionNavItem
  ) => {
    const target = document.getElementById(item.id);
    if (!target) return;
    event.preventDefault();
    setActiveId(item.id);
    target.scrollIntoView({
      behavior: prefersReducedMotion() ? "auto" : "smooth",
      block: "start",
    });
    if (typeof window !== "undefined" && window.history?.replaceState) {
      window.history.replaceState(null, "", item.href);
    }
  };

  return (
    <nav
      aria-label="Property sections"
      data-testid="property-section-nav"
      className={cn(
        "no-scrollbar sticky top-[var(--public-header-offset,68px)] z-20 -mx-4 flex items-center gap-1 overflow-x-auto border-b border-border bg-surface/95 px-4 backdrop-blur-md sm:mx-0 sm:px-0",
        className
      )}
    >
      {items.map((item) => {
        const isActive = activeId === item.id;
        return (
          <a
            key={item.href}
            ref={(el) => {
              linkRefs.current[item.id] = el;
            }}
            href={item.href}
            aria-current={isActive ? "location" : undefined}
            onClick={(e) => handleAnchorClick(e, item)}
            className={cn(
              "relative shrink-0 whitespace-nowrap px-3.5 py-3 text-xs font-semibold transition-colors duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none sm:text-[13px]",
              isActive
                ? "text-primary"
                : "text-slate-blue-700 hover:text-foreground"
            )}
          >
            {item.label}
            {isActive ? (
              <span
                aria-hidden="true"
                className="absolute inset-x-3 bottom-0 h-[2px] rounded-full bg-primary"
              />
            ) : null}
          </a>
        );
      })}
    </nav>
  );
}
