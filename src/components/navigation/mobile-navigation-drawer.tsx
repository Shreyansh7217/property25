"use client";

import * as React from "react";
import Link from "next/link";
import { ChevronDown, Heart, LockKeyhole, Menu, Plus, Search } from "lucide-react";
import { BrandIdentity } from "@/components/brand/brand-logo";
import { CitySelector, type CitySelectorOption } from "@/components/navigation/city-selector";
import { MarketplaceMenu } from "@/components/navigation/mega-menu";
import {
  hasPublicAccountMenu,
  PublicAccountLinks,
  type PublicAccountNavigation,
} from "@/components/navigation/public-account-navigation";
import { SavedPropertiesControl } from "@/components/navigation/saved-properties-control";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import {
  hrefForCity,
  SUPPORT_LINKS,
  type MarketplaceSection,
} from "@/lib/constants/public-navigation";
import { cn } from "@/lib/utils/cn";

export function MobileNavigationDrawer({
  city,
  sections,
  activeId,
  navigationKey,
  account,
  showSavedProperties,
  postLabel,
  postHref,
  postLocked,
  onRegisterClick,
  searchHref,
  siteName,
  logoUrl,
  notifications,
  cities,
  onSelectCity,
  savedSignInHref,
}: {
  cities?: readonly CitySelectorOption[];
  onSelectCity: (city: string) => void;
  /** Set for guests: where the saved-properties entry signs them in. */
  savedSignInHref?: string;
  city: string;
  sections: readonly MarketplaceSection[];
  activeId?: string;
  navigationKey: string;
  account: PublicAccountNavigation;
  showSavedProperties: boolean;
  postLabel: string;
  postHref: string;
  postLocked: boolean;
  onRegisterClick: () => void;
  searchHref: string;
  siteName: string;
  logoUrl?: string | null;
  notifications?: React.ReactNode;
}) {
  const [open, setOpen] = React.useState(false);
  const [expandedId, setExpandedId] = React.useState<string | null>(null);
  const menuId = React.useId();
  const cityLabel = !city || city === "ALL_INDIA" ? "All India" : city;
  const supportLinks = SUPPORT_LINKS.filter(({ href }) =>
    sections.some(({ groups }) =>
      groups.some(({ links }) => links.some((link) => link.href === href)),
    ),
  );

  const close = React.useCallback(() => {
    setOpen(false);
    setExpandedId(null);
  }, []);

  React.useEffect(() => close(), [navigationKey, close]);

  React.useEffect(() => {
    if (!open || typeof window.matchMedia !== "function") return;
    const desktop = window.matchMedia("(min-width: 1280px)");
    const closeOnDesktop = (event: MediaQueryListEvent) => {
      if (event.matches) close();
    };
    desktop.addEventListener?.("change", closeOnDesktop);
    return () => desktop.removeEventListener?.("change", closeOnDesktop);
  }, [open, close]);

  return (
    <Sheet open={open} onOpenChange={(next) => (next ? setOpen(true) : close())}>
      <SheetTrigger asChild>
        <Button
          type="button"
          variant="icon"
          aria-label="Open main navigation menu"
          className="h-10 min-h-0 w-10 shrink-0 rounded-[10px] border border-transparent hover:bg-warm xl:hidden"
        >
          <Menu size={20} className="text-foreground" aria-hidden="true" />
        </Button>
      </SheetTrigger>
      <SheetContent
        side="left"
        closeLabel="Close navigation"
        className="flex h-dvh w-[calc(100%-1rem)] max-w-sm flex-col gap-0 overflow-hidden bg-surface p-0 pl-[var(--safe-left)] [&>button:last-child]:top-[max(.65rem,var(--safe-top))]"
      >
        <SheetHeader className="shrink-0 border-b border-border bg-warm/75 px-4 pb-3.5 pr-14 pt-[max(1rem,var(--safe-top))]">
          <SheetTitle className="sr-only">Browse {siteName}</SheetTitle>
          <SheetDescription className="sr-only">
            Property categories, account access and support.
          </SheetDescription>
          <BrandIdentity
            href="/"
            variant="mobile-header"
            siteName={siteName}
            customLogoUrl={logoUrl}
            onClick={close}
            className="min-h-11 self-start"
          />
          <CitySelector
            selectedCity={city}
            onSelectCity={(next) => {
              close();
              onSelectCity(next);
            }}
            initialCities={cities}
            triggerAriaLabel="Change city"
            showLabel
            className="mt-2 self-start"
          />
        </SheetHeader>

        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain px-4 pb-5 pt-4">
          <Link
            href={searchHref}
            onClick={close}
            className="flex min-h-11 items-center gap-2.5 rounded-xl border border-border bg-surface px-3.5 text-sm font-medium text-muted-foreground shadow-subtle transition-colors hover:border-border-strong hover:bg-warm hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Search size={16} className="shrink-0 text-slate-blue-700" aria-hidden="true" />
            <span className="truncate">Search properties in {cityLabel}…</span>
          </Link>

          <nav aria-label="Mobile Marketplace Navigation" className="space-y-1.5">
            <p className="px-2 text-xs font-semibold uppercase tracking-[0.12em] text-slate-blue-700">
              Marketplace Categories
            </p>
            <ul className="divide-y divide-border/70 rounded-xl border border-border bg-surface">
              {sections.map((section) => {
                const expanded = expandedId === section.id;
                const active = activeId === section.id;
                const hasOptions = section.groups.length > 0 || Boolean(section.feature);
                const id = `${menuId}-${section.id}`;
                const toggle = () => setExpandedId(expanded ? null : section.id);
                return (
                  <li key={section.id} className="overflow-hidden first:rounded-t-xl last:rounded-b-xl">
                    <div
                      className={cn(
                        "flex items-center border-l-2 border-transparent transition-colors",
                        (expanded || active) && "bg-primary-subtle/70",
                        (active || expanded) && "border-primary",
                      )}
                    >
                      {section.href ? (
                        <>
                          <Link
                            href={hrefForCity(section.href, city)}
                            prefetch={false}
                            aria-current={active ? "page" : undefined}
                            onClick={close}
                            className={cn(
                              "flex min-h-11 min-w-0 flex-1 items-center px-3.5 py-2.5 text-sm font-semibold text-foreground transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
                              (active || expanded) && "text-primary",
                            )}
                          >
                            <span className="min-w-0 break-words">{section.label}</span>
                          </Link>
                          {hasOptions ? (
                            <Button
                              type="button"
                              variant="icon"
                              aria-label={`${section.label} categories`}
                              aria-expanded={expanded}
                              aria-controls={expanded ? id : undefined}
                              onClick={toggle}
                              className="mr-1 h-10 w-10 rounded-lg"
                            >
                              <ChevronDown
                                size={16}
                                className={cn(
                                  "text-slate-blue-700 transition-transform duration-base ease-architectural",
                                  expanded && "rotate-180 text-primary",
                                )}
                                aria-hidden="true"
                              />
                            </Button>
                          ) : null}
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={toggle}
                          aria-expanded={expanded}
                          aria-controls={expanded ? id : undefined}
                          className={cn(
                            "flex min-h-11 w-full items-center justify-between gap-2 px-3.5 py-2.5 text-left text-sm font-semibold text-foreground transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
                            (active || expanded) && "text-primary",
                          )}
                          aria-current={active ? "location" : undefined}
                        >
                          <span className="min-w-0 break-words">{section.label}</span>
                          <ChevronDown
                            size={16}
                            className={cn(
                              "shrink-0 text-slate-blue-700 transition-transform duration-base ease-architectural",
                              expanded && "rotate-180 text-primary",
                            )}
                            aria-hidden="true"
                          />
                        </button>
                      )}
                    </div>
                    {expanded && hasOptions ? (
                      <div id={id} className="border-t border-border/60 bg-surface-muted/40 pt-3">
                        <MarketplaceMenu section={section} city={city} onNavigate={close} compact />
                      </div>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          </nav>

          {hasPublicAccountMenu(account) ? (
            <section
              aria-labelledby={`${menuId}-account`}
              className="rounded-xl border border-border bg-warm/45 p-3"
            >
              <div className="mb-2 flex items-center justify-between gap-2 px-1">
                <h2
                  id={`${menuId}-account`}
                  className="min-w-0 break-words text-xs font-semibold uppercase tracking-[0.12em] text-slate-blue-700"
                >
                  {account.isAuthenticated ? account.name : "Account"}
                </h2>
                {notifications}
              </div>
              {showSavedProperties ? (
                <SavedPropertiesControl labeled showCount onNavigate={close} />
              ) : savedSignInHref ? (
                <Link
                  href={savedSignInHref}
                  prefetch={false}
                  onClick={close}
                  className="flex min-h-10 items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-foreground hover:bg-warm hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
                >
                  <Heart size={16} className="shrink-0 text-slate-blue-700" aria-hidden="true" />
                  <span>Saved Properties</span>
                </Link>
              ) : null}
              <PublicAccountLinks account={account} onNavigate={close} />
            </section>
          ) : null}

          {supportLinks.length > 0 ? (
            <nav aria-label="Support" className="border-t border-border pt-3">
              <p className="mb-1 px-2 text-xs font-semibold uppercase tracking-[0.12em] text-slate-blue-700">
                Support
              </p>
              <div className="space-y-0.5">
                {supportLinks.map(({ href, label }) => (
                  <Link
                    key={href}
                    href={href}
                    onClick={close}
                    className="flex min-h-10 items-center rounded-lg px-3 text-sm font-medium text-slate-blue-700 transition-colors hover:bg-warm hover:text-primary"
                  >
                    {label}
                  </Link>
                ))}
              </div>
            </nav>
          ) : null}
        </div>

        <div className="shrink-0 border-t border-border bg-surface px-4 pb-[max(1rem,var(--safe-bottom))] pt-3 shadow-subtle">
          {postLocked ? (
            <Button
              type="button"
              variant="primary"
              fullWidth
              className="h-11 rounded-lg font-semibold"
              onClick={() => {
                close();
                onRegisterClick();
              }}
            >
              <LockKeyhole size={16} aria-hidden="true" />
              {postLabel}
            </Button>
          ) : (
            <Button asChild variant="primary" fullWidth className="h-11 rounded-lg font-semibold">
              <Link href={postHref} onClick={close}>
                <Plus size={17} aria-hidden="true" />
                {postLabel}
              </Link>
            </Button>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
