"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  GitCompareArrows,
  Heart,
  MessageSquare,
  Search,
  Settings,
} from "lucide-react";
import {
  AccountProfileSummary,
  SettingsSection,
} from "@/components/account/account-settings-primitives";
import {
  CustomerAccountLayout,
  CustomerActivitySummary,
  type ActivitySummaryTile,
  type CustomerAccountSectionKey,
} from "@/components/customer-account/customer-account-layout";
import {
  SavedSearchesManager,
  type SavedSearchCardItem,
} from "@/components/dashboard/saved-searches-manager";
import { PropertyCard } from "@/components/property/property-card";
import { ContinueBrowserSearchCard } from "@/components/search/recent-searches-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatIndianPrice } from "@/lib/utils/format";
import type { PropertySummary } from "@/types";
import { formatCustomerIstDateTime } from "./customer-account-utils";

export interface CustomerOverviewEnquiryPreview {
  id: string;
  propertyTitle: string;
  propertySlug: string | null;
  isLive: boolean;
  locality: string | null;
  city: string | null;
  price: number | null;
  buyerStatusLabel: string;
  buyerStatusTone: "neutral" | "accent" | "success" | "warning";
  createdAt: string;
  siteVisitCount: number;
}

export interface CustomerAccountOverviewProps {
  role: "BUYER" | "TENANT";
  account: {
    fullName: string;
    email: string;
    phone: string | null;
    avatarUrl?: string | null;
    status: string;
    emailVerified: boolean;
    phoneVerified: boolean;
    preferredCity: string | null;
    createdAt?: string | Date | null;
    lastLoginAt?: string | Date | null;
  };
  counts: {
    savedProperties: number;
    savedSearches: number;
    sentEnquiries: number;
    unreadNotifications: number;
  };
  savedPropertiesPreview: PropertySummary[];
  savedSearches: SavedSearchCardItem[];
  recentEnquiries: CustomerOverviewEnquiryPreview[];
  onSelectSection?: (section: CustomerAccountSectionKey) => void;
}

export function CustomerAccountOverview({
  role,
  account,
  counts,
  savedPropertiesPreview,
  savedSearches,
  recentEnquiries,
  onSelectSection,
}: CustomerAccountOverviewProps) {
  const firstName = account.fullName.trim().split(/\s+/)[0] || "";
  const [savedPreview, setSavedPreview] = React.useState<PropertySummary[]>(
    savedPropertiesPreview
  );
  const [savedCount, setSavedCount] = React.useState<number>(
    counts.savedProperties
  );
  const isTenant = role === "TENANT";

  async function handleTogglePreviewSave(
    propertyId: string,
    nextSaved: boolean
  ) {
    if (nextSaved) return;
    const prevList = savedPreview;
    const prevCount = savedCount;
    setSavedPreview((curr) => curr.filter((p) => p.id !== propertyId));
    setSavedCount((c) => Math.max(0, c - 1));
    try {
      const res = await fetch(
        `/api/account/saved-properties/${encodeURIComponent(propertyId)}`,
        { method: "DELETE" }
      );
      if (!res.ok) throw new Error("Could not update shortlist.");
    } catch {
      setSavedPreview(prevList);
      setSavedCount(prevCount);
    }
  }
  const defaultPurpose = isTenant ? "rent" : "buy";
  const searchHref = isTenant ? "/properties?purpose=rent" : "/properties?purpose=buy";
  const savedHref = isTenant
    ? "/dashboard/buyer/saved-properties?purpose=rent"
    : "/dashboard/buyer/saved-properties";
  const enquiriesHref = isTenant
    ? "/dashboard/buyer/enquiries?purpose=rent"
    : "/dashboard/buyer/enquiries";

  const tiles: ActivitySummaryTile[] = [
    {
      label: isTenant ? "Shortlisted rentals" : "Saved properties",
      value: savedCount,
      note: "Synced to your account",
      href: savedHref,
      icon: "heart",
    },
    {
      label: "Saved searches",
      value: counts.savedSearches,
      note: "Active filter presets",
      href: searchHref,
      icon: "search",
    },
    {
      label: "Property enquiries",
      value: counts.sentEnquiries,
      note: "Status & site visits",
      href: enquiriesHref,
      icon: "enquiries",
    },
    {
      label: "Unread notifications",
      value: counts.unreadNotifications,
      note: "Inbox updates",
      href: "/dashboard/notifications",
      icon: "bell",
    },
  ];

  return (
    <CustomerAccountLayout
      activeSection="overview"
      eyebrow={isTenant ? "Tenant & Co-living Account" : "Property Seeker Account"}
      title={firstName ? `Welcome back, ${firstName}` : "Welcome back"}
      description={
        isTenant
          ? "Manage your shortlisted rentals, saved search alerts, landlord enquiries, and site visit updates."
          : "Manage your saved properties, saved searches, property enquiries, and notification updates in one place."
      }
      unreadNotifications={counts.unreadNotifications}
      overviewHref={isTenant ? "/dashboard/tenant" : "/dashboard/buyer"}
      onSelectSection={onSelectSection}
      headerAction={
        <>
          <Button asChild variant="primary" size="sm">
            <Link href={searchHref}>
              <Search className="h-4 w-4" aria-hidden="true" />
              <span>Explore properties</span>
            </Link>
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link href={savedHref}>
              <Heart className="h-4 w-4" aria-hidden="true" />
              <span>Saved ({savedCount})</span>
            </Link>
          </Button>
        </>
      }
    >
      {/* 1. Compact Activity Summary */}
      <CustomerActivitySummary tiles={tiles} />

      {/* 2. Personal Profile Summary (Reused from Prompt 27) */}
      <AccountProfileSummary
        fullName={account.fullName}
        email={account.email}
        phone={account.phone}
        avatarUrl={account.avatarUrl}
        accountType={role}
        accountStatus={account.status}
        emailVerified={account.emailVerified}
        phoneVerified={account.phoneVerified}
        createdAt={account.createdAt}
        lastLoginAt={account.lastLoginAt}
      />

      {/* 3. Saved Properties Preview (Progressive disclosure: rich grid when present, clean CTA when empty) */}
      <SettingsSection
        eyebrow="Shortlist"
        title={isTenant ? "Shortlisted rentals & PGs" : "Saved properties"}
        description={
          savedPreview.length > 0
            ? `Showing ${savedPreview.length} of ${savedCount} saved ${
                savedCount === 1 ? "property" : "properties"
              }.`
            : "Keep your favourite properties in one place so you can compare and enquire anytime."
        }
        action={
          <div className="flex flex-wrap items-center gap-2">
            <Button asChild variant="outline" size="sm">
              <Link href="/compare">
                <GitCompareArrows className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Compare</span>
              </Link>
            </Button>
            <Button asChild variant="outline" size="sm">
              <Link href={savedHref}>
                <span>View all saved</span>
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </Button>
          </div>
        }
      >
        {savedPreview.length > 0 ? (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {savedPreview.slice(0, 4).map((property) => (
              <PropertyCard
                key={property.id}
                property={property}
                variant="grid"
                isSaved
                onToggleSave={handleTogglePreviewSave}
              />
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-warm/40 px-5 py-8 text-center">
            <Heart className="h-8 w-8 text-primary/60" aria-hidden="true" />
            <p className="mt-3 font-display text-base font-bold text-foreground">
              Keep your favourite properties in one place
            </p>
            <p className="mt-1 max-w-md text-xs leading-5 text-muted-foreground">
              Tap the heart icon on any active listing to build your synced shortlist across devices.
            </p>
            <Button asChild variant="primary" size="sm" className="mt-4">
              <Link href={searchHref}>Explore properties</Link>
            </Button>
          </div>
        )}
      </SettingsSection>

      {/* 4. Saved Searches & Alerts */}
      <SettingsSection
        eyebrow="Saved Searches"
        title="Your saved searches & alert cadence"
        description="Reopen saved filter combinations in one click, rename presets, or adjust alert frequency."
        action={
          <Button asChild variant="outline" size="sm">
            <Link href={searchHref}>
              <span>New search</span>
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </Button>
        }
      >
        <SavedSearchesManager
          initialItems={savedSearches}
          defaultPurpose={defaultPurpose}
        />
      </SettingsSection>

      {/* 5. Recent Enquiries Preview */}
      <SettingsSection
        eyebrow="Enquiry Tracker"
        title="Recent property enquiries"
        description="Track submitted enquiries, advertiser responses, and scheduled site visit requests."
        action={
          <Button asChild variant="outline" size="sm">
            <Link href={enquiriesHref}>
              <span>View all enquiries</span>
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </Button>
        }
      >
        {recentEnquiries.length === 0 ? (
          <div className="flex flex-col items-start justify-between gap-3 rounded-xl border border-dashed border-border bg-warm/40 p-4 sm:flex-row sm:items-center">
            <div className="flex items-start gap-2.5">
              <MessageSquare
                className="mt-0.5 h-4 w-4 shrink-0 text-slate-blue-700"
                aria-hidden="true"
              />
              <div className="text-xs">
                <p className="font-semibold text-foreground">
                  Your property enquiries will appear here
                </p>
                <p className="mt-0.5 text-muted-foreground">
                  Submit an enquiry or site visit request on any live property page to track responses here.
                </p>
              </div>
            </div>
            <Button asChild variant="outline" size="sm" className="shrink-0">
              <Link href={searchHref}>Browse properties</Link>
            </Button>
          </div>
        ) : (
          <ul className="divide-y divide-border rounded-xl border border-border bg-surface">
            {recentEnquiries.slice(0, 4).map((enq) => (
              <li
                key={enq.id}
                className="flex flex-col justify-between gap-3 px-4 py-3.5 sm:flex-row sm:items-center"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge
                      variant={
                        enq.buyerStatusTone === "success"
                          ? "success"
                          : enq.buyerStatusTone === "warning"
                            ? "warning"
                            : enq.buyerStatusTone === "accent"
                              ? "warm"
                              : "secondary"
                      }
                      className="text-xs"
                    >
                      {enq.buyerStatusLabel}
                    </Badge>
                    {enq.siteVisitCount > 0 ? (
                      <Badge variant="outline" className="text-xs">
                        {enq.siteVisitCount} site{" "}
                        {enq.siteVisitCount === 1 ? "visit" : "visits"}
                      </Badge>
                    ) : null}
                    <span className="text-xs text-muted-foreground tabular-nums">
                      {formatCustomerIstDateTime(enq.createdAt)} IST
                    </span>
                  </div>
                  <p className="truncate text-sm font-semibold text-foreground">
                    {enq.isLive && enq.propertySlug ? (
                      <Link
                        href={`/property/${enq.propertySlug}`}
                        className="hover:text-primary hover:underline"
                      >
                        {enq.propertyTitle}
                      </Link>
                    ) : (
                      enq.propertyTitle
                    )}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {[enq.locality, enq.city].filter(Boolean).join(", ") ||
                      "Location recorded"}
                    {enq.price
                      ? ` · ${formatIndianPrice(enq.price).compactFormatted}`
                      : ""}
                  </p>
                </div>
                <Button asChild variant="outline" size="sm" className="shrink-0">
                  <Link href={enquiriesHref}>View details</Link>
                </Button>
              </li>
            ))}
          </ul>
        )}
      </SettingsSection>

      {/* 6. Continue Browser-Local Search History */}
      <ContinueBrowserSearchCard defaultSearchHref={searchHref} />

      {/* 7. Account Settings Bridge (Prompt 27 Integration) */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-warm/60 px-5 py-4 text-xs">
        <span className="inline-flex items-center gap-2 text-foreground">
          <Settings className="h-4 w-4 text-primary" aria-hidden="true" />
          <span>
            Update personal profile, password, active devices, or notification channels in Account Settings.
          </span>
        </span>
        <div className="flex flex-wrap items-center gap-3">
          <Link
            href="/dashboard/profile"
            className="font-semibold text-primary underline-offset-4 hover:underline"
          >
            Personal profile
          </Link>
          <Link
            href="/dashboard/settings"
            className="font-semibold text-primary underline-offset-4 hover:underline"
          >
            Security &amp; privacy
          </Link>
          <Link
            href="/dashboard/settings/notifications"
            className="font-semibold text-primary underline-offset-4 hover:underline"
          >
            Notification settings
          </Link>
        </div>
      </div>
    </CustomerAccountLayout>
  );
}
