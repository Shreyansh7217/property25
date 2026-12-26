"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, ChevronDown, MapPin } from "lucide-react";
import { hrefForCity, type MarketplaceSection } from "@/lib/constants/public-navigation";
import { cn } from "@/lib/utils/cn";

const chipClass =
  "inline-flex items-center rounded-full border border-border bg-surface px-3 text-xs font-semibold text-foreground transition-colors duration-fast hover:border-primary hover:bg-warm hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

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
  const columns = section.groups.length;
  const cityLabel = !city || city === "ALL_INDIA" ? "All India" : city;
  const { feature, markets, browse } = section;
  const allLink = browse ?? (section.href ? { href: section.href, label: `Browse all ${section.label} listings` } : null);
  const linkProps = (href: string) => ({
    href: hrefForCity(href, city),
    onClick: onNavigate,
    prefetch: false as const,
  });

  const marketList = markets?.length ? (
    <div className={cn("flex min-w-0 flex-wrap items-center gap-1.5", compact && "px-2")}>
      <span className="mr-1 text-xs font-semibold text-slate-blue-700">Popular markets</span>
      {markets.map(({ href, label }) => {
        // Show the city name; keep the full destination as the accessible name.
        const split = label.indexOf(" in ") + 4;
        return (
          <Link key={href} {...linkProps(href)} className={cn(chipClass, compact ? "min-h-10" : "min-h-8")}>
            <span className="sr-only">{label.slice(0, split)}</span>
            {label.slice(split)}
          </Link>
        );
      })}
    </div>
  ) : null;

  const featureLink = feature ? (
    <Link
      {...linkProps(feature.href)}
      className={cn(
        "group/feature inline-flex items-center gap-1.5 rounded-sm font-semibold text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        compact ? "min-h-11 px-2 text-sm" : "min-h-8 text-xs",
      )}
    >
      {feature.icon
        ? React.createElement(feature.icon, { size: 15, className: "shrink-0", "aria-hidden": true })
        : null}
      <span>{feature.label}</span>
      <ArrowRight size={13} className="shrink-0" aria-hidden="true" />
    </Link>
  ) : null;

  return (
    <div className="min-w-0">
      <div
        className={cn(
          "grid min-w-0",
          compact ? "gap-4 pb-1 pl-2 pr-2" : "gap-x-6 gap-y-6 p-6 2xl:gap-x-8 2xl:p-7",
          !compact && (columns >= 4 ? "grid-cols-4" : columns === 3 ? "grid-cols-3" : "grid-cols-2"),
        )}
      >
        {section.groups.map((group) => (
          <div key={group.title} className="min-w-0">
            <h2
              className={cn(
                "text-xs font-semibold uppercase tracking-[0.11em] text-slate-blue-700",
                compact ? "mb-2 px-2" : "mb-3 border-b border-border/70 pb-2",
              )}
            >
              {group.title}
            </h2>
            <ul className={group.variant === "chips" ? cn("flex flex-wrap gap-2", compact && "px-2") : "space-y-0.5"}>
              {group.links.map(({ href, label, icon: Icon }) => (
                <li key={href} className="min-w-0">
                  <Link
                    {...linkProps(href)}
                    className={
                      group.variant === "chips"
                        ? cn(chipClass, compact ? "min-h-10" : "min-h-9")
                        : cn(
                            "group/link flex min-w-0 items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13.5px] font-medium leading-snug text-foreground transition-colors duration-fast hover:bg-warm hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
                            compact ? "min-h-11" : "min-h-9",
                          )
                    }
                  >
                    {Icon && group.variant !== "chips" ? (
                      <Icon
                        size={15}
                        className="shrink-0 text-slate-blue-700 transition-colors duration-fast group-hover/link:text-primary"
                        aria-hidden="true"
                      />
                    ) : null}
                    <span className="min-w-0 break-words">{label}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}

        {compact && (marketList || featureLink || browse) ? (
          <div className="space-y-2 border-t border-border/60 pt-3">
            {marketList}
            {browse ? (
              <Link {...linkProps(browse.href)} className="flex min-h-11 items-center px-2 text-sm font-semibold text-primary">
                {browse.label}
              </Link>
            ) : null}
            {featureLink}
          </div>
        ) : null}
      </div>

      {!compact && (marketList || featureLink || allLink) ? (
        <div className="border-t border-border bg-surface-muted/70">
          {marketList ? <div className="border-b border-border/70 px-6 py-3 2xl:px-7">{marketList}</div> : null}
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-6 py-2.5 text-xs 2xl:px-7">
            <span className="inline-flex items-center gap-1.5 font-medium text-muted-foreground">
              <MapPin size={13} className="shrink-0 text-slate-blue-700" aria-hidden="true" />
              <span>
                Market scope: <strong className="font-semibold text-foreground">{cityLabel}</strong>
              </span>
            </span>
            <span className="flex flex-wrap items-center gap-x-5 gap-y-1">
              {featureLink}
              {allLink ? (
                <Link
                  {...linkProps(allLink.href)}
                  className="group/all inline-flex min-h-8 items-center gap-1.5 font-semibold text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <span>{allLink.label}</span>
                  <ArrowRight size={13} className="shrink-0" aria-hidden="true" />
                </Link>
              ) : null}
            </span>
          </div>
        </div>
      ) : null}
    </div>
  );
}

const OPEN_DELAY = 130;
const SWITCH_DELAY = 40;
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
    <nav
      ref={navRef}
      aria-label="Primary Marketplace Navigation"
      className="hidden h-full min-w-0 flex-1 xl:block"
    >
      <ul className="flex h-full items-stretch justify-center gap-1 2xl:gap-2.5">
        {sections.map((section) => {
          const open = menu?.id === section.id;
          const selected = section.id === activeId;
          const hasOptions = section.groups.length > 0 || Boolean(section.feature);
          const panelId = `${idPrefix}-${section.id}`;
          return (
            <li
              key={section.id}
              className="flex h-full min-w-0 items-stretch"
              onPointerEnter={(event) => {
                if (!hasOptions || event.pointerType !== "mouse") return;
                clearTimer();
                if (open || menu?.mode === "click") return;
                const delay = menu ? SWITCH_DELAY : OPEN_DELAY;
                timer.current = setTimeout(
                  () => setMenu({ id: section.id, mode: "hover" }),
                  delay,
                );
              }}
              onPointerLeave={(event) => {
                if (event.pointerType !== "mouse") return;
                clearTimer();
                if (
                  open &&
                  menu.mode === "hover" &&
                  !event.currentTarget.contains(document.activeElement)
                ) {
                  timer.current = setTimeout(close, CLOSE_DELAY);
                }
              }}
              onKeyDown={(event) => {
                // Down arrow on a top-level item opens its panel and moves into it.
                if (event.key !== "ArrowDown" || !hasOptions) return;
                if ((event.target as HTMLElement).closest(`[id="${panelId}"]`)) return;
                event.preventDefault();
                clearTimer();
                setMenu({ id: section.id, mode: "click" });
                requestAnimationFrame(() =>
                  document.querySelector<HTMLElement>(`[id="${panelId}"] a`)?.focus(),
                );
              }}
              onBlur={(event) => {
                if (open && !event.currentTarget.contains(event.relatedTarget)) {
                  close();
                }
              }}
            >
              <div
                className={cn(
                  "relative flex h-full min-w-0 items-center",
                  "after:pointer-events-none after:absolute after:inset-x-2 after:bottom-0 after:h-[2.5px] after:rounded-t-full after:transition-opacity after:duration-fast",
                  selected || open
                    ? "after:bg-primary after:opacity-100"
                    : "after:bg-primary after:opacity-0",
                )}
              >
                <div
                  className={cn(
                    "inline-flex min-w-0 items-center rounded-lg transition-colors duration-fast",
                    open
                      ? "bg-primary-subtle/80 text-primary"
                      : "hover:bg-warm/90",
                  )}
                >
                  {section.href ? (
                    <Link
                      href={hrefForCity(section.href, city)}
                      aria-current={selected ? "page" : undefined}
                      title={section.label}
                      prefetch={false}
                      onClick={close}
                      className={cn(
                        "flex h-10 min-w-0 items-center rounded-l-lg pl-3 pr-1 text-[14px] font-semibold tracking-[-0.005em] text-foreground transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
                        (selected || open) && "text-primary",
                        !hasOptions && "rounded-r-lg pr-3",
                      )}
                    >
                      <span className="truncate whitespace-nowrap">{section.label}</span>
                    </Link>
                  ) : null}

                  {hasOptions ? (
                    <button
                      id={`${panelId}-button`}
                      type="button"
                      aria-expanded={open}
                      aria-controls={open ? panelId : undefined}
                      aria-label={section.href ? `${section.label} menu` : undefined}
                      title={section.href ? undefined : section.label}
                      onClick={() => {
                        clearTimer();
                        setMenu((current) =>
                          current?.id === section.id && current.mode === "click"
                            ? null
                            : { id: section.id, mode: "click" },
                        );
                      }}
                      className={cn(
                        "flex h-10 shrink-0 items-center justify-center gap-1.5 text-[14px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
                        section.href
                          ? "w-7 rounded-r-lg pr-1.5 text-slate-blue-700 hover:text-primary"
                          : "rounded-lg px-3 text-foreground hover:text-primary",
                        (open || selected) && "text-primary",
                      )}
                    >
                      {!section.href ? (
                        <span className="truncate whitespace-nowrap">{section.label}</span>
                      ) : null}
                      <ChevronDown
                        size={14}
                        className={cn(
                          "shrink-0 transition-transform duration-base ease-architectural",
                          open && "rotate-180 text-primary",
                        )}
                        aria-hidden="true"
                      />
                    </button>
                  ) : null}
                </div>
              </div>

              {open && hasOptions ? (
                <div
                  id={panelId}
                  aria-label={`${section.label} options`}
                  role="region"
                  className="absolute inset-x-6 top-full z-[var(--z-header)] mx-auto max-w-[1160px] pt-1.5"
                >
                  <div className="max-h-[min(36rem,calc(100dvh-var(--public-header-offset)-1rem))] overflow-y-auto overscroll-contain rounded-2xl border border-border bg-surface shadow-floating duration-fast ease-architectural animate-in fade-in-0 slide-in-from-top-1 motion-reduce:animate-none">
                    <MarketplaceMenu section={section} city={city} onNavigate={close} />
                  </div>
                </div>
              ) : null}
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
