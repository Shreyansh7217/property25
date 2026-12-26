"use client";

import * as React from "react";
import Link from "next/link";
import { ChevronDown } from "lucide-react";

export interface FooterNavColumnLink {
  label: string;
  href?: string | null;
  isImplemented?: boolean;
  plannedPhase?: string;
}

export interface FooterNavColumn {
  id: string;
  title: string;
  links: readonly FooterNavColumnLink[];
}

/**
 * Responsive 5-column footer navigation:
 * - On desktop/tablet (md+): displays all 5 columns expanded in a clean multi-column grid.
 * - On mobile (<768px): renders accessible collapsible accordion sections (first group open by default)
 *   using a single semantic link tree with zero duplicated DOM links.
 */
export function FooterColumnsNav({
  columns,
}: {
  columns: readonly FooterNavColumn[];
}) {
  const [openColumnIds, setOpenColumnIds] = React.useState<string[]>(() =>
    columns[0] ? [columns[0].id] : []
  );
  const [isDesktop, setIsDesktop] = React.useState(false);

  React.useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
      return;
    }
    const mq = window.matchMedia("(min-width: 768px)");
    if (!mq || typeof mq.matches !== "boolean") {
      return;
    }
    const sync = () => setIsDesktop(mq.matches);
    sync();
    if (typeof mq.addEventListener === "function") {
      mq.addEventListener("change", sync);
      return () => mq.removeEventListener("change", sync);
    }
    return undefined;
  }, []);

  const toggleColumn = (id: string) => {
    setOpenColumnIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  return (
    <div className="divide-y divide-inverse-foreground/15 border-y border-inverse-foreground/15 md:grid md:grid-cols-3 md:gap-x-6 md:gap-y-8 md:divide-y-0 md:border-y-0 lg:grid-cols-5 lg:gap-x-8">
      {columns.map((column) => {
        const isOpen = openColumnIds.includes(column.id);
        const panelId = `p25-footer-col-${column.id}`;

        return (
          <div key={column.id} className="md:space-y-3.5">
            <h3 className="font-display text-sm font-bold tracking-tight text-inverse-foreground">
              <button
                type="button"
                onClick={() => toggleColumn(column.id)}
                aria-expanded={isDesktop ? undefined : isOpen}
                aria-controls={panelId}
                tabIndex={isDesktop ? -1 : 0}
                className="flex min-h-11 w-full items-center justify-between gap-2 py-2.5 text-left text-sm font-bold text-inverse-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80 md:pointer-events-none md:min-h-0 md:cursor-default md:py-0"
              >
                <span>{column.title}</span>
                <ChevronDown
                  className={`h-4 w-4 shrink-0 text-warm transition-transform duration-200 md:hidden ${
                    isOpen ? "rotate-180" : ""
                  }`}
                  aria-hidden="true"
                />
              </button>
            </h3>
            <ul
              id={panelId}
              className={`space-y-0.5 text-sm md:space-y-1.5 ${
                isOpen ? "block pb-4 pt-1 md:py-0" : "hidden md:block"
              }`}
            >
              {column.links.map((item) => (
                <li key={item.label}>
                  {item.isImplemented && item.href ? (
                    <Link
                      href={item.href}
                      prefetch={false}
                      className="inline-flex min-h-10 items-center rounded-sm text-inverse-foreground/85 underline-offset-4 transition-colors duration-fast hover:text-white hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80 md:min-h-7"
                    >
                      {item.label}
                    </Link>
                  ) : (
                    <span
                      title={
                        item.plannedPhase
                          ? `Scheduled for ${item.plannedPhase}`
                          : "Scheduled for upcoming phase"
                      }
                      className="inline-flex flex-wrap items-center gap-1.5 text-inverse-foreground/65"
                    >
                      <span>{item.label}</span>
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </div>
        );
      })}
    </div>
  );
}
