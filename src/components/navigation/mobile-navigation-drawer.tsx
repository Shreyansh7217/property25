"use client";

import * as React from "react";
import Link from "next/link";
import { ChevronDown, LockKeyhole, MapPin, Menu, Plus, Search } from "lucide-react";
import { BrandIdentity } from "@/components/brand/brand-logo";
import { MarketplaceMenu } from "@/components/navigation/mega-menu";
import { hasPublicAccountMenu, PublicAccountLinks, type PublicAccountNavigation } from "@/components/navigation/public-account-navigation";
import { SavedPropertiesControl } from "@/components/navigation/saved-properties-control";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { hrefForCity, SUPPORT_LINKS, type MarketplaceSection } from "@/lib/constants/public-navigation";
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
}: {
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
  const supportLinks = SUPPORT_LINKS.filter(({ href }) => sections.some(({ groups }) =>
    groups.some(({ links }) => links.some((link) => link.href === href)),
  ));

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
    <Sheet open={open} onOpenChange={(next) => next ? setOpen(true) : close()}>
      <SheetTrigger asChild>
        <Button type="button" variant="icon" aria-label="Open main navigation menu" className="shrink-0 xl:hidden">
          <Menu size={21} className="text-foreground" aria-hidden="true" />
        </Button>
      </SheetTrigger>
      <SheetContent
        side="left"
        closeLabel="Close navigation"
        className="flex h-dvh w-[calc(100%-1rem)] max-w-sm flex-col gap-0 overflow-hidden p-0 pl-[var(--safe-left)] [&>button:last-child]:top-[max(.5rem,var(--safe-top))]"
      >
        <SheetHeader className="shrink-0 border-b border-border bg-surface px-4 pb-3 pr-14 pt-[max(1rem,var(--safe-top))]">
          <SheetTitle className="sr-only">Browse {siteName}</SheetTitle>
          <SheetDescription className="sr-only">Property categories, account access and support.</SheetDescription>
          <BrandIdentity href="/" variant="mobile-header" siteName={siteName} customLogoUrl={logoUrl} onClick={close} className="min-h-8 self-start" />
          <p className="flex min-w-0 items-center gap-1.5 text-xs font-medium text-muted-foreground">
            <MapPin size={14} className="shrink-0 text-supporting" aria-hidden="true" />
            <span className="break-words">{city === "ALL_INDIA" ? "All India" : city}</span>
          </p>
        </SheetHeader>

        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain px-4 pb-4 pt-3">
          <Link
            href={searchHref}
            onClick={close}
            className="flex min-h-11 items-center gap-2.5 rounded-md border border-border bg-surface-muted px-3 text-sm font-semibold text-foreground hover:bg-secondary-subtle"
          >
            <Search size={17} className="text-supporting" aria-hidden="true" />
            Search properties
          </Link>

          <nav aria-label="Mobile Marketplace Navigation">
            <ul className="divide-y divide-border">
              {sections.map((section) => {
                const expanded = expandedId === section.id;
                const active = activeId === section.id;
                const hasOptions = section.groups.length > 0 || Boolean(section.feature);
                const id = `${menuId}-${section.id}`;
                const toggle = () => setExpandedId(expanded ? null : section.id);
                return (
                  <li key={section.id} className="py-1">
                    <div className={cn("flex items-center rounded-md border-l-2 border-transparent", (expanded || active) && "bg-primary-subtle", active && "border-primary")}>
                      {section.href ? (
                        <>
                          <Link
                            href={hrefForCity(section.href, city)}
                            prefetch={false}
                            aria-current={active ? "page" : undefined}
                            onClick={close}
                            className={cn("flex min-h-11 min-w-0 flex-1 items-center rounded-md px-3 py-2 text-sm font-semibold", active && "text-primary")}
                          >
                            <span className="min-w-0 break-words">{section.label}</span>
                          </Link>
                          {hasOptions && <Button type="button" variant="icon" aria-label={`${section.label} categories`} aria-expanded={expanded} aria-controls={expanded ? id : undefined} onClick={toggle}>
                            <ChevronDown size={16} className={cn("text-supporting transition-transform duration-base", expanded && "rotate-180")} aria-hidden="true" />
                          </Button>}
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={toggle}
                          aria-expanded={expanded}
                          aria-controls={expanded ? id : undefined}
                          className={cn("flex min-h-11 w-full items-center justify-between gap-2 rounded-md px-3 py-2 text-left text-sm font-semibold", active && "text-primary")}
                          aria-current={active ? "location" : undefined}
                        >
                          <span className="min-w-0 break-words">{section.label}</span>
                          <ChevronDown size={16} className={cn("shrink-0 text-supporting transition-transform duration-base", expanded && "rotate-180")} aria-hidden="true" />
                        </button>
                      )}
                    </div>
                    {expanded && hasOptions && (
                      <div id={id} className="pt-3">
                        <MarketplaceMenu section={section} city={city} onNavigate={close} compact />
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          </nav>

          {hasPublicAccountMenu(account) && (
            <section aria-labelledby={`${menuId}-account`} className="border-t border-border pt-3">
              <div className="flex items-center justify-between gap-2">
                <h2 id={`${menuId}-account`} className="min-w-0 break-words px-3 text-sm font-semibold text-foreground">
                  {account.isAuthenticated ? account.name : "Account"}
                </h2>
                {notifications}
              </div>
              {showSavedProperties && <SavedPropertiesControl labeled onNavigate={close} />}
              <PublicAccountLinks account={account} onNavigate={close} />
            </section>
          )}

          {supportLinks.length > 0 && <nav aria-label="Support" className="border-t border-border pt-2">
            {supportLinks.map(({ href, label }) => (
              <Link key={href} href={href} onClick={close} className="flex min-h-11 items-center rounded-md px-3 text-sm text-supporting hover:bg-secondary-subtle">
                {label}
              </Link>
            ))}
          </nav>}
        </div>

        <div className="shrink-0 border-t border-border bg-surface px-4 pb-[max(1rem,var(--safe-bottom))] pt-3">
          {postLocked ? (
            <Button
              type="button"
              variant="primary"
              fullWidth
              onClick={() => {
                close();
                onRegisterClick();
              }}
            >
              <LockKeyhole size={17} aria-hidden="true" />
              {postLabel}
            </Button>
          ) : (
            <Button asChild variant="primary" fullWidth>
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
