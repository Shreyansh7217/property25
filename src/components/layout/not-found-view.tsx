"use client";

// A client component on purpose. Next.js adds the 404 screen to the data of every page; on the
// server its links and footer made each dashboard page download the public homepage bundle too.
// The footer is the heavy part, so it is downloaded only when this screen is shown.

import dynamic from "next/dynamic";
import Link from "next/link";
import {
  Building2,
  Calculator,
  Compass,
  HelpCircle,
  Home,
  Mail,
  MapPin,
  Search,
} from "lucide-react";
import { BrandIdentity, BrandSymbol } from "@/components/brand/brand-logo";
import { Button } from "@/components/ui/button";
import { BRAND_NAME, BRAND_TAGLINE } from "@/lib/constants/brand";

const SiteFooter = dynamic(() => import("@/components/layout/site-footer").then((module) => module.SiteFooter));

const RECOVERY_DESTINATIONS = [
  {
    label: "Search Properties",
    description: "Filter homes, rentals, plots & commercial listings",
    href: "/search",
    icon: Search,
  },
  {
    label: "Explore Cities",
    description: "Browse active listings across Indian markets",
    href: "/cities",
    icon: MapPin,
  },
  {
    label: "New Projects",
    description: "Inspect RERA-disclosed residential developments",
    href: "/projects",
    icon: Building2,
  },
  {
    label: "Property Tools",
    description: "EMI, affordability, yield & area calculators",
    href: "/resources",
    icon: Calculator,
  },
  {
    label: "Help Center",
    description: "Read step-by-step platform guides & FAQs",
    href: "/help",
    icon: HelpCircle,
  },
  {
    label: "Contact Support",
    description: "Reach the Property25 support desk directly",
    href: "/contact",
    icon: Mail,
  },
] as const;

export function NotFoundView() {
  return (
    <div className="property25-theme flex min-h-screen flex-col bg-section text-foreground">
      {/* Branded Recovery Header */}
      <header className="border-b border-border bg-surface">
        <div className="mx-auto flex h-16 max-w-[1280px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <BrandIdentity
            href="/"
            variant="header"
            siteName={BRAND_NAME}
            subtitle={BRAND_TAGLINE}
            className="max-[419px]:[&_.brand-tagline]:hidden"
          />
          <nav
            aria-label="Recovery navigation"
            className="flex items-center gap-4 text-sm font-medium text-foreground"
          >
            <Link
              href="/search"
              className="hidden transition-colors hover:text-primary sm:inline-block"
            >
              Properties
            </Link>
            <Link
              href="/help"
              className="hidden transition-colors hover:text-primary sm:inline-block"
            >
              Help Center
            </Link>
            <Link
              href="/contact"
              className="shrink-0 whitespace-nowrap rounded-md border border-border px-3 py-1.5 text-xs font-semibold text-foreground transition-colors hover:border-primary hover:text-primary"
            >
              Contact Us
            </Link>
          </nav>
        </div>
      </header>

      {/* Main 404 Recovery Experience */}
      <main className="mx-auto flex w-full max-w-[1280px] flex-1 flex-col items-center justify-center px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
        <div className="w-full max-w-2xl rounded-2xl border border-border bg-surface p-7 text-center shadow-card sm:p-10">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-xl border border-primary/20 bg-primary/5">
            <BrandSymbol framed className="h-11 w-11 shadow-subtle" />
          </div>

          <p className="mt-5 inline-flex items-center gap-2 rounded-md border border-primary/20 bg-primary/5 px-3 py-1 text-xs font-bold uppercase tracking-[0.14em] text-primary">
            <Compass className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Error 404 • Page Not Found</span>
          </p>

          <h1 className="mt-4 font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            This page could not be found
          </h1>

          <p className="mx-auto mt-2.5 max-w-lg text-sm leading-relaxed text-muted-foreground">
            The address you requested does not exist, may have been moved, or the property listing is no longer active on {BRAND_NAME}.
          </p>

          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <Button asChild variant="primary" size="lg">
              <Link href="/">
                <Home className="h-4 w-4" aria-hidden="true" />
                <span>Return to Homepage</span>
              </Link>
            </Button>
            <Button asChild variant="outline" size="lg">
              <Link href="/search">
                <Search className="h-4 w-4" aria-hidden="true" />
                <span>Browse Properties</span>
              </Link>
            </Button>
          </div>
        </div>

        {/* Structured Marketplace Destinations */}
        <section aria-label="Helpful marketplace links" className="mt-10 w-full max-w-4xl">
          <p className="mb-4 text-center text-xs font-bold uppercase tracking-[0.14em] text-slate-blue-700">
            Continue Exploring {BRAND_NAME}
          </p>
          <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
            {RECOVERY_DESTINATIONS.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className="group flex items-start gap-3.5 rounded-xl border border-border bg-surface p-4 text-left shadow-subtle transition-all hover:border-primary/40 hover:shadow-card"
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary transition-colors group-hover:bg-primary group-hover:text-white">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span className="min-w-0">
                    <span className="block font-display text-sm font-bold text-foreground group-hover:text-primary">
                      {item.label}
                    </span>
                    <span className="mt-0.5 block text-xs leading-relaxed text-muted-foreground">
                      {item.description}
                    </span>
                  </span>
                </Link>
              );
            })}
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
