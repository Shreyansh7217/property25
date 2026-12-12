"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, ChevronDown } from "lucide-react";
import { hrefForCity, type MarketplaceSection } from "@/lib/constants/public-navigation";
import { cn } from "@/lib/utils/cn";

export function MarketplaceMenu({
  section,
  city,
  onNavigate,
  compact = false,
}: {
  section: MarketplaceSection;
  city: string;
  onNavigate: () => void;
  compact?: boolean;
}) {
  const columns = section.groups.length + Number(Boolean(section.feature));

  return (
    <div
      className={cn(
        "grid min-w-0 gap-5",
        compact ? "pb-4 pl-3 pr-1" : "gap-x-8 p-6 2xl:gap-x-10 2xl:p-8",
        !compact && (columns >= 4 ? "grid-cols-4" : columns === 3 ? "grid-cols-3" : "grid-cols-2"),
      )}
    >
      {section.groups.map((group) => (
        <div key={group.title} className="min-w-0">
          <h2 className={cn("mb-2 font-semibold text-primary", compact ? "text-xs" : "text-sm")}>
            {group.title}
          </h2>
          <ul className="space-y-0.5">
            {group.links.map(({ href, label, icon: Icon }) => (
              <li key={href}>
                <Link
                  href={hrefForCity(href, city)}
                  onClick={onNavigate}
                  prefetch={false}
                  className={cn(
                    "group/link flex min-w-0 items-center gap-2 rounded-md px-2 py-2 text-sm leading-snug text-foreground hover:bg-secondary-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
                    compact ? "min-h-11" : "min-h-10",
                  )}
                >
                  {Icon && <Icon size={16} className="shrink-0 text-supporting" aria-hidden="true" />}
                  <span className="min-w-0 break-words">{label}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ))}
      {section.feature && (
        <div className={cn("min-w-0 rounded-lg border border-border bg-warm", compact ? "px-3 py-2" : "self-start p-5")}>
          {section.feature.icon && React.createElement(section.feature.icon, {
            size: 20, className: "mb-3 text-supporting", "aria-hidden": true,
          })}
          <Link
            href={hrefForCity(section.feature.href, city)}
            onClick={onNavigate}
            prefetch={false}
            className="inline-flex min-h-11 items-center gap-2 rounded-sm text-sm font-semibold text-primary underline-offset-4 hover:underline"
          >
            {section.feature.label}
            <ArrowRight size={16} className="shrink-0" aria-hidden="true" />
          </Link>
          {!compact && <p className="text-sm leading-relaxed text-muted-foreground">{section.feature.description}</p>}
        </div>
      )}
    </div>
  );
}

const OPEN_DELAY = 160;
const CLOSE_DELAY = 180;

interface OpenMenu {
  id: string;
  mode: "hover" | "click";
}

export function DesktopNavigation({
  sections,
  city,
  activeId,
  navigationKey,
}: {
  sections: readonly MarketplaceSection[];
  city: string;
  activeId?: string;
  navigationKey: string;
}) {
  const idPrefix = React.useId();
  const navRef = React.useRef<HTMLElement>(null);
  const timer = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const [menu, setMenu] = React.useState<OpenMenu | null>(null);

  const clearTimer = React.useCallback(() => {
    if (timer.current !== null) clearTimeout(timer.current);
    timer.current = null;
  }, []);

  const close = React.useCallback(() => {
    clearTimer();
    setMenu(null);
  }, [clearTimer]);

  React.useEffect(() => {
    close();
    return clearTimer;
  }, [navigationKey, close, clearTimer]);

  React.useEffect(() => {
    const desktop = window.matchMedia?.("(min-width: 1280px)");
    desktop?.addEventListener?.("change", close);
    return () => desktop?.removeEventListener?.("change", close);
  }, [close]);

  React.useEffect(() => {
    const onOutsidePointer = (event: PointerEvent) => {
      if (!navRef.current?.contains(event.target as Node)) close();
    };
    document.addEventListener("pointerdown", onOutsidePointer);
    return () => document.removeEventListener("pointerdown", onOutsidePointer);
  }, [close]);

  React.useEffect(() => {
    if (!menu) return;
    const onEscape = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      const focusIsInNavigation = navRef.current?.contains(document.activeElement);
      close();
      if (focusIsInNavigation) {
        document.getElementById(`${idPrefix}-${menu.id}-button`)?.focus();
      }
    };
    document.addEventListener("keydown", onEscape);
    return () => document.removeEventListener("keydown", onEscape);
  }, [menu, idPrefix, close]);

  return (
    <nav ref={navRef} aria-label="Primary Marketplace Navigation" className="hidden h-full min-w-0 flex-1 xl:block">
      <ul className="flex h-full items-stretch justify-center gap-2 2xl:gap-5">
        {sections.map((section) => {
          const open = menu?.id === section.id;
          const selected = section.id === activeId;
          const hasOptions = section.groups.length > 0 || Boolean(section.feature);
          const panelId = `${idPrefix}-${section.id}`;
          return (
            <li
              key={section.id}
              className="flex h-full min-w-0 items-center"
              onPointerEnter={(event) => {
                if (!hasOptions || event.pointerType !== "mouse") return;
                clearTimer();
                if (open || menu?.mode === "click") return;
                timer.current = setTimeout(() => setMenu({ id: section.id, mode: "hover" }), OPEN_DELAY);
              }}
              onPointerLeave={(event) => {
                if (event.pointerType !== "mouse") return;
                clearTimer();
                if (open && menu.mode === "hover" && !event.currentTarget.contains(document.activeElement)) {
                  timer.current = setTimeout(close, CLOSE_DELAY);
                }
              }}
              onBlur={(event) => {
                if (open && !event.currentTarget.contains(event.relatedTarget)) close();
              }}
            >
              <div className={cn(
                "flex min-w-0 items-center rounded-md border-b-2 border-transparent",
                selected && "border-primary",
                open && "bg-primary-subtle",
              )}>
                {section.href && (
                  <Link
                    href={hrefForCity(section.href, city)}
                    aria-current={selected ? "page" : undefined}
                    title={section.label}
                    prefetch={false}
                    onClick={close}
                    className={cn(
                      "flex h-11 min-w-0 items-center rounded-md px-2 text-sm font-semibold text-foreground hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
                      selected && "text-primary",
                    )}
                  >
                    <span className="truncate">{section.label}</span>
                  </Link>
                )}
                {hasOptions && <button
                  id={`${panelId}-button`}
                  type="button"
                  aria-expanded={open}
                  aria-controls={open ? panelId : undefined}
                  aria-label={section.href ? `${section.label} menu` : undefined}
                  title={section.href ? undefined : section.label}
                  onClick={() => {
                    clearTimer();
                    setMenu((current) => current?.id === section.id && current.mode === "click" ? null : { id: section.id, mode: "click" });
                  }}
                  className={cn(
                    "flex h-11 min-w-7 shrink-0 items-center justify-center gap-1.5 rounded-md text-sm font-semibold text-supporting hover:bg-primary-subtle hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
                    !section.href && "max-w-32 justify-between px-2 text-foreground",
                    (open || selected) && "text-primary",
                  )}
                >
                  {!section.href && <span className="truncate">{section.label}</span>}
                  <ChevronDown size={14} className={cn("shrink-0 transition-transform duration-base", open && "rotate-180")} aria-hidden="true" />
                </button>}
              </div>
              {open && hasOptions && (
                <div id={panelId} aria-label={`${section.label} options`} role="region" className="absolute inset-x-10 top-full mx-auto max-w-5xl pt-2">
                  <div className="max-h-[min(36rem,calc(100dvh-var(--public-header-offset)-1rem))] overflow-y-auto overscroll-contain rounded-xl border border-border bg-surface shadow-dropdown duration-base ease-architectural animate-in fade-in-0 slide-in-from-top-1 motion-reduce:animate-none">
                    <MarketplaceMenu section={section} city={city} onNavigate={close} />
                  </div>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
