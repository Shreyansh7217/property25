"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  ChevronDown,
  ChevronRight,
  FileText,
  Home,
  List,
  Mail,
  Phone,
  RotateCcw,
} from "lucide-react";
import { cn } from "@/lib/utils/cn";

export interface BreadcrumbItem {
  label: string;
  href?: string;
}

export function EditorialBreadcrumbs({
  items,
  className,
}: {
  items: BreadcrumbItem[];
  className?: string;
}) {
  if (!items.length) return null;

  return (
    <nav
      aria-label="Breadcrumb"
      className={cn("flex flex-wrap items-center gap-1.5 text-xs font-medium text-muted-foreground", className)}
    >
      <ol className="flex flex-wrap items-center gap-1.5">
        <li className="inline-flex items-center">
          <Link
            href="/"
            className="inline-flex items-center gap-1 rounded-md py-0.5 text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Home className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Home</span>
          </Link>
        </li>
        {items.map((item, idx) => {
          const isLast = idx === items.length - 1;
          return (
            <li key={`${item.label}-${idx}`} className="inline-flex min-w-0 items-center gap-1.5">
              <ChevronRight className="h-3.5 w-3.5 shrink-0 text-border" aria-hidden="true" />
              {item.href && !isLast ? (
                <Link
                  href={item.href}
                  className="max-w-[200px] truncate rounded-md py-0.5 text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:max-w-[260px]"
                >
                  {item.label}
                </Link>
              ) : (
                <span
                  aria-current={isLast ? "page" : undefined}
                  className="max-w-[240px] truncate font-semibold text-foreground sm:max-w-[420px]"
                >
                  {item.label}
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

export interface EditorialPageHeroProps {
  breadcrumbs?: BreadcrumbItem[];
  badge?: string;
  badgeIcon?: React.ReactNode;
  title: string;
  description?: string | null;
  actions?: React.ReactNode;
  meta?: React.ReactNode;
  children?: React.ReactNode;
  align?: "left" | "center";
  containerWidth?: "default" | "reading" | "compact";
  className?: string;
}

export function EditorialPageHero({
  breadcrumbs,
  badge,
  badgeIcon,
  title,
  description,
  actions,
  meta,
  children,
  align = "left",
  containerWidth = "default",
  className,
}: EditorialPageHeroProps) {
  const maxWidthClass =
    containerWidth === "reading"
      ? "max-w-5xl"
      : containerWidth === "compact"
        ? "max-w-4xl"
        : "max-w-[1440px]";

  const isCentered = align === "center";

  return (
    <section
      className={cn(
        "border-b border-border bg-warm",
        className
      )}
    >
      <div
        className={cn(
          "mx-auto px-4 py-8 sm:px-6 sm:py-10 lg:px-8 lg:py-12",
          maxWidthClass
        )}
      >
        {breadcrumbs && breadcrumbs.length > 0 ? (
          <EditorialBreadcrumbs
            items={breadcrumbs}
            className={cn("mb-5", isCentered && "justify-center")}
          />
        ) : null}

        <div
          className={cn(
            "flex flex-col gap-6",
            isCentered
              ? "mx-auto max-w-3xl items-center text-center"
              : "lg:flex-row lg:items-end lg:justify-between"
          )}
        >
          <div className={cn("min-w-0", isCentered ? "w-full" : "max-w-3xl")}>
            {badge ? (
              <span className="inline-flex items-center gap-2 rounded-full border border-accent/20 bg-surface/90 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.14em] text-accent shadow-subtle">
                {badgeIcon ? (
                  badgeIcon
                ) : (
                  <span className="h-1.5 w-1.5 rounded-full bg-accent" aria-hidden="true" />
                )}
                <span>{badge}</span>
              </span>
            ) : null}

            <h1 className="lsf-page-display mt-3.5">
              {title}
            </h1>

            {description ? (
              <p
                className={cn(
                  "mt-3 text-sm leading-[1.68] text-ink-slate sm:text-base lg:text-[17px]",
                  isCentered ? "mx-auto max-w-2xl" : "max-w-2xl"
                )}
              >
                {description}
              </p>
            ) : null}

            {meta ? (
              <div
                className={cn(
                  "mt-4 flex flex-wrap items-center gap-3 text-xs font-medium text-muted-foreground",
                  isCentered && "justify-center"
                )}
              >
                {meta}
              </div>
            ) : null}
          </div>

          {actions ? (
            <div
              className={cn(
                "flex shrink-0 flex-wrap items-center gap-2.5",
                isCentered && "justify-center"
              )}
            >
              {actions}
            </div>
          ) : null}
        </div>

        {children ? (
          <div className={cn("mt-6", isCentered && "mx-auto max-w-2xl")}>
            {children}
          </div>
        ) : null}
      </div>
    </section>
  );
}

export interface EditorialFaqItem {
  id: string;
  question: string;
  answer: string;
  category?: string;
  featured?: boolean;
}

export function EditorialFaqAccordion({
  items,
  defaultOpenId,
  allowMultiple = false,
  className,
}: {
  items: EditorialFaqItem[];
  defaultOpenId?: string | null;
  allowMultiple?: boolean;
  className?: string;
}) {
  const [openIds, setOpenIds] = React.useState<string[]>(() =>
    defaultOpenId ? [defaultOpenId] : items[0]?.id ? [items[0].id] : []
  );

  React.useEffect(() => {
    setOpenIds((prev) => {
      const validIds = new Set(items.map((item) => item.id));
      const filtered = prev.filter((id) => validIds.has(id));
      if (filtered.length > 0) return filtered;
      if (defaultOpenId && validIds.has(defaultOpenId)) return [defaultOpenId];
      return items[0]?.id ? [items[0].id] : [];
    });
  }, [items, defaultOpenId]);

  const toggleItem = (id: string) => {
    setOpenIds((prev) => {
      const isOpen = prev.includes(id);
      if (allowMultiple) {
        return isOpen ? prev.filter((item) => item !== id) : [...prev, id];
      }
      return isOpen ? [] : [id];
    });
  };

  if (!items.length) return null;

  return (
    <div className={cn("space-y-3", className)}>
      {items.map((item) => {
        const isOpen = openIds.includes(item.id);
        const buttonId = `editorial-faq-trigger-${item.id}`;
        const panelId = `editorial-faq-panel-${item.id}`;

        return (
          <div
            key={item.id}
            className={cn(
              "overflow-hidden rounded-2xl border bg-surface transition-colors",
              isOpen
                ? "border-accent/40 shadow-subtle"
                : "border-border hover:border-primary/25"
            )}
          >
            <h3 className="m-0">
              <button
                id={buttonId}
                type="button"
                aria-expanded={isOpen}
                aria-controls={panelId}
                onClick={() => toggleItem(item.id)}
                className="flex w-full items-start justify-between gap-4 px-5 py-4 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring sm:px-6 sm:py-5"
              >
                <div className="min-w-0 flex-1">
                  {item.category || item.featured ? (
                    <div className="mb-1.5 flex flex-wrap items-center gap-2">
                      {item.category ? (
                        <span className="rounded-full bg-surface-muted px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                          {item.category}
                        </span>
                      ) : null}
                      {item.featured ? (
                        <span className="rounded-full bg-accent-subtle px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-accent">
                          Common Question
                        </span>
                      ) : null}
                    </div>
                  ) : null}
                  <span className="block font-display text-[15px] font-semibold leading-snug text-primary sm:text-base">
                    {item.question}
                  </span>
                </div>
                <span
                  aria-hidden="true"
                  className={cn(
                    "mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border transition-all duration-200",
                    isOpen
                      ? "rotate-180 border-accent/30 bg-accent-subtle text-accent"
                      : "border-border bg-surface-muted text-muted-foreground"
                  )}
                >
                  <ChevronDown className="h-4 w-4" />
                </span>
              </button>
            </h3>
            <div
              id={panelId}
              role="region"
              aria-labelledby={buttonId}
              hidden={!isOpen}
              className="border-t border-border/70 bg-section/50 px-5 py-4 text-sm leading-relaxed text-muted-foreground sm:px-6 sm:py-5"
            >
              <p className="whitespace-pre-line">{item.answer}</p>
            </div>
          </div>
        );
      })}
    </div>
  );
}

export interface TocItem {
  id: string;
  label: string;
  subtitle?: string;
}

export function ArticleTableOfContents({
  items,
  title = "On This Page",
  className,
}: {
  items: TocItem[];
  title?: string;
  className?: string;
}) {
  const [activeId, setActiveId] = React.useState<string>(items[0]?.id ?? "");
  const [mobileOpen, setMobileOpen] = React.useState(false);

  React.useEffect(() => {
    if (!items.length || typeof window === "undefined" || typeof IntersectionObserver === "undefined") {
      return;
    }

    const elements = items
      .map((item) => document.getElementById(item.id))
      .filter((el): el is HTMLElement => Boolean(el));

    if (!elements.length) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.find((entry) => entry.isIntersecting);
        if (visible?.target?.id) {
          setActiveId(visible.target.id);
        }
      },
      { rootMargin: "-96px 0px -65% 0px", threshold: 0.1 }
    );

    for (const el of elements) {
      observer.observe(el);
    }

    return () => observer.disconnect();
  }, [items]);

  if (items.length === 0) return null;

  return (
    <div className={className}>
      {/* Mobile collapsible Table of Contents */}
      <div className="rounded-2xl border border-border bg-surface shadow-subtle lg:hidden">
        <button
          type="button"
          aria-expanded={mobileOpen}
          onClick={() => setMobileOpen((open) => !open)}
          className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left text-xs font-bold uppercase tracking-wider text-primary"
        >
          <span className="inline-flex items-center gap-2">
            <List className="h-4 w-4 text-accent" aria-hidden="true" />
            <span>
              {title} ({items.length})
            </span>
          </span>
          <ChevronDown
            className={cn(
              "h-4 w-4 text-muted-foreground transition-transform",
              mobileOpen && "rotate-180"
            )}
            aria-hidden="true"
          />
        </button>
        {mobileOpen ? (
          <nav aria-label={title} className="border-t border-border px-4 py-3">
            <ol className="space-y-1.5 text-sm">
              {items.map((item, idx) => (
                <li key={item.id}>
                  <a
                    href={`#${item.id}`}
                    onClick={() => setMobileOpen(false)}
                    className={cn(
                      "flex items-start gap-2 rounded-lg px-2.5 py-1.5 transition-colors",
                      activeId === item.id
                        ? "bg-accent-subtle font-semibold text-accent"
                        : "text-muted-foreground hover:bg-surface-muted hover:text-primary"
                    )}
                  >
                    <span className="mt-0.5 text-[11px] font-semibold text-muted-foreground">
                      {idx + 1}.
                    </span>
                    <span className="leading-snug">{item.label}</span>
                  </a>
                </li>
              ))}
            </ol>
          </nav>
        ) : null}
      </div>

      {/* Desktop sticky Table of Contents */}
      <nav
        aria-label={title}
        className="hidden rounded-2xl border border-border bg-surface p-5 shadow-subtle lg:block"
      >
        <div className="flex items-center gap-2 border-b border-border pb-3">
          <List className="h-4 w-4 text-accent" aria-hidden="true" />
          <h2 className="text-xs font-bold uppercase tracking-[0.14em] text-foreground">
            {title}
          </h2>
        </div>
        <ol className="mt-3 space-y-1 text-[13px]">
          {items.map((item, idx) => {
            const isActive = activeId === item.id;
            return (
              <li key={item.id}>
                <a
                  href={`#${item.id}`}
                  onClick={() => setActiveId(item.id)}
                  className={cn(
                    "group flex items-start gap-2.5 rounded-xl px-2.5 py-2 transition-colors",
                    isActive
                      ? "bg-accent-subtle font-semibold text-accent"
                      : "text-muted-foreground hover:bg-surface-muted hover:text-primary"
                  )}
                >
                  <span
                    className={cn(
                      "mt-0.5 shrink-0 text-[11px] font-semibold",
                      isActive ? "text-accent" : "text-muted-foreground"
                    )}
                  >
                    {String(idx + 1).padStart(2, "0")}
                  </span>
                  <span className="min-w-0 leading-snug">
                    <span className="block">{item.label}</span>
                    {item.subtitle ? (
                      <span className="mt-0.5 block text-[11px] font-normal text-muted-foreground">
                        {item.subtitle}
                      </span>
                    ) : null}
                  </span>
                </a>
              </li>
            );
          })}
        </ol>
      </nav>
    </div>
  );
}

export function EditorialCTASection({
  eyebrow,
  title,
  description,
  primaryAction,
  secondaryAction,
  variant = "navy",
  className,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  primaryAction: { label: string; href: string };
  secondaryAction?: { label: string; href: string };
  variant?: "navy" | "light";
  className?: string;
}) {
  const isNavy = variant === "navy";

  return (
    <section
      className={cn(
        "rounded-2xl border p-6 sm:p-8 lg:p-10",
        isNavy
          ? "p25-inverse border-inverse bg-inverse text-inverse-foreground shadow-card"
          : "border-border bg-surface text-foreground shadow-subtle",
        className
      )}
    >
      <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
        <div className="max-w-2xl">
          {eyebrow ? (
            <p
              className={cn(
                "text-[11px] font-semibold uppercase tracking-[0.16em]",
                isNavy ? "text-inverse-foreground/90" : "text-accent"
              )}
            >
              {eyebrow}
            </p>
          ) : null}
          <h2
            className={cn(
              "mt-2 font-display text-2xl font-bold tracking-tight sm:text-3xl",
              isNavy ? "text-inverse-foreground" : "text-foreground"
            )}
          >
            {title}
          </h2>
          {description ? (
            <p
              className={cn(
                "mt-2.5 text-sm leading-relaxed sm:text-base",
                isNavy ? "text-inverse-foreground/85" : "text-muted-foreground"
              )}
            >
              {description}
            </p>
          ) : null}
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-3">
          <Link
            href={primaryAction.href}
            className={cn(
              "inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              isNavy
                ? "bg-accent text-white hover:bg-accent-hover"
                : "bg-primary text-white hover:bg-primary-hover"
            )}
          >
            <span>{primaryAction.label}</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          {secondaryAction ? (
            <Link
              href={secondaryAction.href}
              className={cn(
                "inline-flex items-center gap-2 rounded-xl border px-5 py-3 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                isNavy
                  ? "border-white/20 bg-white/10 text-white hover:bg-white/20"
                  : "border-border bg-surface text-primary hover:bg-surface-muted"
              )}
            >
              {secondaryAction.label}
            </Link>
          ) : null}
        </div>
      </div>
    </section>
  );
}

/**
 * Displays ONLY verified CMS contact channels (email/phone) when configured.
 * Omits cleanly if neither channel is configured, never inventing placeholder contact info.
 */
export function ContactInfoCard({
  email,
  phone,
  title = "Direct Support Channels",
  subtitle = "Verified contact details managed via property25 site settings.",
  className,
}: {
  email?: string | null;
  phone?: string | null;
  title?: string;
  subtitle?: string;
  className?: string;
}) {
  const safeEmail =
    email && !/bhumisetu/i.test(email) && email.includes("@") ? email.trim() : null;
  const safePhone =
    phone && !/bhumisetu/i.test(phone) && phone.trim().length >= 7 ? phone.trim() : null;

  if (!safeEmail && !safePhone) return null;

  return (
    <div
      className={cn(
        "rounded-2xl border border-border bg-surface p-5 shadow-subtle sm:p-6",
        className
      )}
    >
      <h2 className="font-display text-base font-bold text-foreground">{title}</h2>
      <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{subtitle}</p>
      <div className="mt-4 space-y-2.5">
        {safeEmail ? (
          <a
            href={`mailto:${safeEmail}`}
            className="flex items-center gap-3 rounded-xl border border-border bg-section px-3.5 py-3 text-sm font-medium text-primary transition-colors hover:border-accent/40 hover:bg-accent-subtle/40"
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-accent-subtle text-accent">
              <Mail className="h-4 w-4" aria-hidden="true" />
            </span>
            <span className="min-w-0">
              <span className="block text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Email Desk
              </span>
              <span className="block truncate font-semibold text-primary">{safeEmail}</span>
            </span>
          </a>
        ) : null}

        {safePhone ? (
          <a
            href={`tel:${safePhone.replace(/\s+/g, "")}`}
            className="flex items-center gap-3 rounded-xl border border-border bg-section px-3.5 py-3 text-sm font-medium text-primary transition-colors hover:border-accent/40 hover:bg-accent-subtle/40"
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-accent-subtle text-accent">
              <Phone className="h-4 w-4" aria-hidden="true" />
            </span>
            <span className="min-w-0">
              <span className="block text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Phone Support
              </span>
              <span className="block truncate font-semibold text-primary">{safePhone}</span>
            </span>
          </a>
        ) : null}
      </div>
    </div>
  );
}

export function ContentEmptyState({
  title,
  description,
  icon,
  actionLabel,
  actionHref,
  onReset,
  resetLabel = "Reset Filters",
  className,
}: {
  title: string;
  description: string;
  icon?: React.ReactNode;
  actionLabel?: string;
  actionHref?: string;
  onReset?: () => void;
  resetLabel?: string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "rounded-2xl border border-dashed border-border bg-surface px-6 py-12 text-center shadow-subtle",
        className
      )}
    >
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-surface-muted text-muted-foreground">
        {icon ?? <FileText className="h-6 w-6" aria-hidden="true" />}
      </div>
      <h3 className="mt-4 font-display text-lg font-bold text-foreground">{title}</h3>
      <p className="mx-auto mt-1.5 max-w-md text-sm leading-relaxed text-muted-foreground">
        {description}
      </p>
      {onReset || (actionLabel && actionHref) ? (
        <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
          {onReset ? (
            <button
              type="button"
              onClick={onReset}
              className="inline-flex items-center gap-2 rounded-xl border border-border bg-surface px-4 py-2.5 text-sm font-semibold text-primary transition-colors hover:bg-surface-muted"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>{resetLabel}</span>
            </button>
          ) : null}
          {actionLabel && actionHref ? (
            <Link
              href={actionHref}
              className="inline-flex items-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-accent-hover"
            >
              <span>{actionLabel}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

export function ContentErrorState({
  title = "We could not load this content right now",
  description = "Please try refreshing the page or browse our active property directory.",
  onRetry,
  homeHref = "/",
  className,
}: {
  title?: string;
  description?: string;
  onRetry?: () => void;
  homeHref?: string;
  className?: string;
}) {
  return (
    <div
      role="alert"
      className={cn(
        "rounded-2xl border border-destructive/25 bg-destructive/5 px-6 py-10 text-center",
        className
      )}
    >
      <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-destructive/10 text-destructive">
        <AlertCircle className="h-5 w-5" aria-hidden="true" />
      </div>
      <h2 className="mt-4 font-display text-lg font-bold text-foreground">{title}</h2>
      <p className="mx-auto mt-1.5 max-w-md text-sm text-muted-foreground">{description}</p>
      <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
        {onRetry ? (
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white transition-colors duration-fast hover:bg-primary-hover"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>Try Again</span>
          </button>
        ) : null}
        <Link
          href={homeHref}
          className="inline-flex items-center gap-2 rounded-xl border border-border bg-surface px-4 py-2.5 text-sm font-semibold text-primary hover:bg-surface-muted"
        >
          Return Home
        </Link>
      </div>
    </div>
  );
}

export function ContentSkeleton({
  variant = "directory",
}: {
  variant?: "directory" | "article" | "form";
}) {
  return (
    <div className="min-h-[60vh] bg-section" aria-busy="true" aria-label="Loading content">
      <div className="border-b border-border bg-surface">
        <div className="mx-auto max-w-[1440px] px-4 py-10 sm:px-6 lg:px-8">
          <div className="h-3.5 w-36 animate-pulse rounded bg-surface-muted" />
          <div className="mt-4 h-6 w-28 animate-pulse rounded-full bg-surface-muted" />
          <div className="mt-4 h-10 w-2/3 max-w-xl animate-pulse rounded-xl bg-surface-muted" />
          <div className="mt-3 h-4 w-1/2 max-w-lg animate-pulse rounded bg-surface-muted" />
        </div>
      </div>

      <div className="mx-auto max-w-[1440px] px-4 py-10 sm:px-6 lg:px-8">
        {variant === "article" ? (
          <div className="grid gap-8 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-8">
              <div className="aspect-[16/9] w-full animate-pulse rounded-2xl bg-surface" />
              <div className="h-4 w-full animate-pulse rounded bg-surface" />
              <div className="h-4 w-11/12 animate-pulse rounded bg-surface" />
              <div className="h-4 w-4/5 animate-pulse rounded bg-surface" />
            </div>
            <div className="hidden space-y-3 lg:col-span-4 lg:block">
              <div className="h-56 animate-pulse rounded-2xl bg-surface" />
            </div>
          </div>
        ) : variant === "form" ? (
          <div className="grid gap-8 lg:grid-cols-12">
            <div className="h-[460px] animate-pulse rounded-2xl bg-surface lg:col-span-7" />
            <div className="h-[320px] animate-pulse rounded-2xl bg-surface lg:col-span-5" />
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="overflow-hidden rounded-2xl border border-border bg-surface p-5"
              >
                <div className="aspect-[16/10] w-full animate-pulse rounded-xl bg-surface-muted" />
                <div className="mt-4 h-4 w-24 animate-pulse rounded bg-surface-muted" />
                <div className="mt-3 h-5 w-4/5 animate-pulse rounded bg-surface-muted" />
                <div className="mt-2 h-4 w-full animate-pulse rounded bg-surface-muted" />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
