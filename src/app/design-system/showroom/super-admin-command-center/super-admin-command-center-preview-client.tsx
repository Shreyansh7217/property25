"use client";

import * as React from "react";
import { useSearchParams } from "next/navigation";
import {
  Activity,
  Building2,
  CheckCircle2,
  CreditCard,
  LayoutDashboard,
  Sparkles,
  Users,
} from "lucide-react";
import AdminErrorBoundary from "@/app/admin/error";
import { AdminExecutiveDashboard } from "@/components/admin/admin-executive-dashboard";
import {
  AdminExecutiveSkeleton,
  AdminMetricCard,
  AdminPanel,
} from "@/components/admin/admin-enterprise-primitives";
import { AdminFeatureProvider } from "@/components/admin/admin-feature-context";
import { AdminMarketplaceGrowthChart } from "@/components/admin/admin-marketplace-chart";
import { AdminShell } from "@/components/admin/admin-shell";
import type {
  AdminExecutiveOverviewDto,
  AdminReportingPeriod,
} from "@/modules/admin/executive-overview-service";
import { cn } from "@/lib/utils/cn";

const SYNTHETIC_FEATURE_KEYS = [
  "admin_dashboard_auth",
  "admin_feature_management",
  "admin_property_management",
  "admin_media_library",
  "admin_website_cms",
  "admin_enquiries_and_listing_requests",
  "admin_contact_and_essential_settings",
  "admin_location_management",
  "admin_category_management",
  "admin_seo_and_metadata",
];

function buildSyntheticOverview(
  period: AdminReportingPeriod,
  mode: "populated" | "empty" | "degraded" | "moderator"
): AdminExecutiveOverviewDto {
  const periodLabel =
    period === "7d"
      ? "Last 7 days"
      : period === "30d"
        ? "Last 30 days"
        : period === "90d"
          ? "Last 90 days"
          : "All time";

  const isModerator = mode === "moderator";

  const basePermissions = {
    canModerateProperties: true,
    canViewUsers: !isModerator,
    canReviewVerifications: !isModerator,
    canViewFinancials: !isModerator,
    canViewAuditLogs: !isModerator,
    canAccessSupport: !isModerator,
    canManageCms: !isModerator,
  };

  if (mode === "degraded") {
    return {
      period,
      periodLabel,
      fetchedAtIso: "2026-12-17T05:10:00.000Z",
      databaseAvailable: false,
      permissions: basePermissions,
      attentionItems: [],
      users: {
        available: false,
        totalRegistered: 0,
        activeUsers: 0,
        emailVerifiedUsers: 0,
        newInPeriod: 0,
        roleDistribution: [],
        multiRoleNote:
          "Accounts on Property25 can hold multiple active roles (for example Buyer + Property Owner), so role bars reflect active role assignments rather than mutually exclusive slices.",
      },
      properties: {
        available: false,
        total: 0,
        active: 0,
        pendingModeration: 0,
        changesRequested: 0,
        drafts: 0,
        rejected: 0,
        pausedOrExpired: 0,
        newInPeriod: 0,
        totalProjects: 0,
        pendingProjects: 0,
        categoryBreakdown: [],
        moderationQueue: [],
      },
      verifications: { available: false, pendingCount: 0, queue: [] },
      leadsAndEnquiries: {
        available: false,
        totalEnquiries: 0,
        newEnquiries: 0,
        enquiriesInPeriod: 0,
        listingRequests: 0,
        callbackRequests: 0,
        totalLeads: 0,
        assignedLeads: 0,
        unassignedLeads: 0,
        convertedLeads: 0,
        recentEnquiries: [],
      },
      commercial: {
        available: false,
        currency: "INR",
        capturedCount: 0,
        pendingCount: 0,
        failedCount: 0,
        refundedCount: 0,
        grossCapturedPaise: 0,
        refundedPaise: 0,
        netCapturedPaise: 0,
        brokerRevenuePaise: 0,
        ownerRevenuePaise: 0,
        recentTransactions: [],
      },
      earlyAccessOffer: {
        available: false,
        campaignEnabled: false,
        offerPriceInr: 25,
        totalRegistrations: 0,
        periodRegistrations: 0,
        consentedCount: 0,
        newCount: 0,
        contactedCount: 0,
      },
      supportAndContent: {
        available: false,
        openSupportTickets: 0,
        publishedCmsPages: 0,
        draftCmsPages: 0,
        totalCmsPages: 0,
        publishedArticles: 0,
        totalMediaAssets: 0,
      },
      growthSeries: { available: false, hasObservedActivity: false, buckets: [] },
      locations: { available: false, activeCitiesCount: 0, topCities: [] },
      recentActivity: { available: false, items: [] },
    };
  }

  if (mode === "empty") {
    return {
      period,
      periodLabel,
      fetchedAtIso: "2026-12-17T05:10:00.000Z",
      databaseAvailable: true,
      permissions: basePermissions,
      attentionItems: [],
      users: {
        available: true,
        totalRegistered: 1,
        activeUsers: 1,
        emailVerifiedUsers: 1,
        newInPeriod: 0,
        roleDistribution: [
          { id: "buyers-tenants", label: "Buyers & Tenants", count: 0, href: "/admin/users?role=BUYER" },
          { id: "owners", label: "Property Owners", count: 0, href: "/admin/users/owners" },
          { id: "brokers", label: "Brokers & Agencies", count: 0, href: "/admin/users/brokers" },
          { id: "builders", label: "Builders & Developers", count: 0, href: "/admin/developers" },
          { id: "admin-staff", label: "Admin & Moderation Staff", count: 1, href: "/admin/users?role=ADMIN" },
        ],
        multiRoleNote:
          "Accounts on Property25 can hold multiple active roles (for example Buyer + Property Owner), so role bars reflect active role assignments rather than mutually exclusive slices.",
      },
      properties: {
        available: true,
        total: 0,
        active: 0,
        pendingModeration: 0,
        changesRequested: 0,
        drafts: 0,
        rejected: 0,
        pausedOrExpired: 0,
        newInPeriod: 0,
        totalProjects: 0,
        pendingProjects: 0,
        categoryBreakdown: [
          { id: "res-sale", label: "Residential Sale", count: 0, href: "/admin/properties?category=RESIDENTIAL" },
          { id: "res-rent", label: "Residential Rent & PG", count: 0, href: "/admin/properties?transactionType=RENT" },
          { id: "commercial", label: "Commercial", count: 0, href: "/admin/properties?category=COMMERCIAL" },
          { id: "plots-land", label: "Plots & Land", count: 0, href: "/admin/properties?category=PLOT_LAND" },
          { id: "projects", label: "New Projects", count: 0, href: "/admin/projects" },
        ],
        moderationQueue: [],
      },
      verifications: { available: true, pendingCount: 0, queue: [] },
      leadsAndEnquiries: {
        available: true,
        totalEnquiries: 0,
        newEnquiries: 0,
        enquiriesInPeriod: 0,
        listingRequests: 0,
        callbackRequests: 0,
        totalLeads: 0,
        assignedLeads: 0,
        unassignedLeads: 0,
        convertedLeads: 0,
        recentEnquiries: [],
      },
      commercial: {
        available: true,
        currency: "INR",
        capturedCount: 0,
        pendingCount: 0,
        failedCount: 0,
        refundedCount: 0,
        grossCapturedPaise: 0,
        refundedPaise: 0,
        netCapturedPaise: 0,
        brokerRevenuePaise: 0,
        ownerRevenuePaise: 0,
        recentTransactions: [],
      },
      earlyAccessOffer: {
        available: true,
        campaignEnabled: true,
        offerPriceInr: 25,
        totalRegistrations: 0,
        periodRegistrations: 0,
        consentedCount: 0,
        newCount: 0,
        contactedCount: 0,
      },
      supportAndContent: {
        available: true,
        openSupportTickets: 0,
        publishedCmsPages: 6,
        draftCmsPages: 0,
        totalCmsPages: 6,
        publishedArticles: 0,
        totalMediaAssets: 0,
      },
      growthSeries: { available: true, hasObservedActivity: false, buckets: [] },
      locations: { available: true, activeCitiesCount: 42, topCities: [] },
      recentActivity: { available: true, items: [] },
    };
  }

  const scale = period === "7d" ? 0.35 : period === "90d" ? 2.1 : period === "all" ? 3.2 : 1;

  return {
    period,
    periodLabel,
    fetchedAtIso: "2026-12-17T05:10:00.000Z",
    databaseAvailable: true,
    permissions: basePermissions,
    attentionItems: [
      {
        id: "attn-properties-moderation",
        category: "Moderation",
        title: "9 properties awaiting moderation review",
        count: 9,
        urgency: "high",
        href: "/admin/properties/pending",
        ctaLabel: "Review Queue",
      },
      ...(!isModerator
        ? [
            {
              id: "attn-verifications",
              category: "Verifications",
              title: "4 business verification requests pending",
              count: 4,
              urgency: "high" as const,
              href: "/admin/verifications",
              ctaLabel: "Review Requests",
            },
            {
              id: "attn-support",
              category: "Support",
              title: "3 unresolved support tickets",
              count: 3,
              urgency: "high" as const,
              href: "/admin/support/tickets",
              ctaLabel: "Open Desk",
            },
            {
              id: "attn-enquiries",
              category: "Enquiries",
              title: "14 new buyer enquiries awaiting first response",
              count: 14,
              urgency: "normal" as const,
              href: "/admin/enquiries?status=NEW",
              ctaLabel: "Open Inbox",
            },
            {
              id: "attn-projects",
              category: "Projects",
              title: "2 developer projects awaiting publication",
              count: 2,
              urgency: "normal" as const,
              href: "/admin/projects",
              ctaLabel: "Inspect Projects",
            },
            {
              id: "attn-payments",
              category: "Payments",
              title: "2 pending or failed listing payment orders",
              count: 2,
              urgency: "normal" as const,
              href: "/admin/payments",
              ctaLabel: "Inspect Ledger",
            },
          ]
        : []),
    ],
    users: {
      available: !isModerator,
      totalRegistered: 1842,
      activeUsers: 1796,
      emailVerifiedUsers: 1712,
      newInPeriod: Math.round(186 * scale),
      roleDistribution: [
        { id: "buyers-tenants", label: "Buyers & Tenants", count: 1124, href: "/admin/users?role=BUYER" },
        { id: "owners", label: "Property Owners", count: 438, href: "/admin/users/owners" },
        { id: "brokers", label: "Brokers & Agencies", count: 294, href: "/admin/users/brokers" },
        { id: "builders", label: "Builders & Developers", count: 46, href: "/admin/developers" },
        { id: "admin-staff", label: "Admin & Moderation Staff", count: 11, href: "/admin/users?role=ADMIN" },
      ],
      multiRoleNote:
        "Accounts on Property25 can hold multiple active roles (for example Buyer + Property Owner), so role bars reflect active role assignments rather than mutually exclusive slices.",
    },
    properties: {
      available: true,
      total: 412,
      active: 318,
      pendingModeration: 7,
      changesRequested: 2,
      drafts: 44,
      rejected: 15,
      pausedOrExpired: 26,
      newInPeriod: Math.round(64 * scale),
      totalProjects: 28,
      pendingProjects: 2,
      categoryBreakdown: [
        { id: "res-sale", label: "Residential Sale", count: 196, href: "/admin/properties?category=RESIDENTIAL" },
        { id: "res-rent", label: "Residential Rent & PG", count: 108, href: "/admin/properties?transactionType=RENT" },
        { id: "commercial", label: "Commercial", count: 64, href: "/admin/properties?category=COMMERCIAL" },
        { id: "plots-land", label: "Plots & Land", count: 44, href: "/admin/properties?category=PLOT_LAND" },
        { id: "projects", label: "New Projects", count: 28, href: "/admin/projects" },
      ],
      moderationQueue: [
        {
          id: "prop-syn-101",
          title: "Sunlit 3 BHK Sky Residence near Metro, Indiranagar",
          referenceCode: "P25-BLR-8401",
          category: "RESIDENTIAL",
          transactionType: "BUY",
          status: "PENDING_MODERATION",
          price: 24500000,
          city: "Bengaluru",
          locality: "Indiranagar",
          submitterName: "Aarav Mehta (Owner)",
          thumbnailUrl: "/images/marketplace-hero.jpg",
          updatedAt: "2026-12-17T04:15:00.000Z",
        },
        {
          id: "prop-syn-102",
          title: "Grade-A Managed Office Floor, Cyber City Tower B",
          referenceCode: "P25-GGN-8398",
          category: "COMMERCIAL",
          transactionType: "RENT",
          status: "PENDING_MODERATION",
          price: 285000,
          city: "Gurugram",
          locality: "DLF Cyber City",
          submitterName: "Vikramaditya Rao (Broker)",
          thumbnailUrl: null,
          updatedAt: "2026-12-16T18:30:00.000Z",
        },
        {
          id: "prop-syn-103",
          title: "East-Facing Corner Residential Plot, Sarjapur Road",
          referenceCode: "P25-BLR-8390",
          category: "PLOT_LAND",
          transactionType: "BUY",
          status: "CHANGES_REQUESTED",
          price: 11200000,
          city: "Bengaluru",
          locality: "Sarjapur Road",
          submitterName: "Neha Kulkarni (Owner)",
          thumbnailUrl: null,
          updatedAt: "2026-12-16T11:20:00.000Z",
        },
        {
          id: "prop-syn-104",
          title: "Sea-View 4 BHK Duplex Penthouse, Bandra West",
          referenceCode: "P25-MUM-8384",
          category: "RESIDENTIAL",
          transactionType: "BUY",
          status: "PENDING_MODERATION",
          price: 89000000,
          city: "Mumbai",
          locality: "Bandra West",
          submitterName: "Harish Menon (Agency)",
          thumbnailUrl: "/images/marketplace-hero.jpg",
          updatedAt: "2026-12-15T16:40:00.000Z",
        },
      ],
    },
    verifications: {
      available: !isModerator,
      pendingCount: 4,
      queue: [
        {
          id: "ver-1",
          userId: "u-brk-1",
          fullName: "Karanveer Singh Estates",
          verificationType: "BROKER",
          status: "PENDING_REVIEW",
          submittedAt: "2026-12-16T15:10:00.000Z",
        },
        {
          id: "ver-2",
          userId: "u-bld-2",
          fullName: "Narmada Skyline Developers",
          verificationType: "BUILDER",
          status: "PENDING_REVIEW",
          submittedAt: "2026-12-16T09:45:00.000Z",
        },
        {
          id: "ver-3",
          userId: "u-brk-3",
          fullName: "Priya Nair Realty Advisory",
          verificationType: "BROKER",
          status: "PENDING_REVIEW",
          submittedAt: "2026-12-15T17:25:00.000Z",
        },
      ],
    },
    leadsAndEnquiries: {
      available: true,
      totalEnquiries: 648,
      newEnquiries: 14,
      enquiriesInPeriod: Math.round(142 * scale),
      listingRequests: 23,
      callbackRequests: 41,
      totalLeads: 214,
      assignedLeads: 178,
      unassignedLeads: 36,
      convertedLeads: 31,
      recentEnquiries: [
        {
          id: "enq-syn-1",
          propertyTitle: "Sunlit 3 BHK Sky Residence near Metro",
          propertyReferenceCode: "P25-BLR-8401",
          senderLabel: "Rohan Deshmukh",
          enquiryTypeLabel: "Site Visit",
          status: "NEW",
          createdAt: "2026-12-17T03:45:00.000Z",
        },
        {
          id: "enq-syn-2",
          propertyTitle: "2 BHK Semi-Furnished Flat, Koramangala",
          propertyReferenceCode: "P25-BLR-8355",
          senderLabel: "Ananya Krishnan",
          enquiryTypeLabel: "Property Enquiry",
          status: "CONTACTED",
          createdAt: "2026-12-16T14:20:00.000Z",
        },
        {
          id: "enq-syn-3",
          propertyTitle: null,
          propertyReferenceCode: null,
          senderLabel: "Suresh Iyer",
          enquiryTypeLabel: "Listing Request",
          status: "NEW",
          createdAt: "2026-12-16T10:15:00.000Z",
        },
      ],
    },
    commercial: {
      available: !isModerator,
      currency: "INR",
      capturedCount: Math.round(148 * scale),
      pendingCount: 1,
      failedCount: 1,
      refundedCount: 2,
      grossCapturedPaise: Math.round(2845000 * scale),
      refundedPaise: 24800,
      netCapturedPaise: Math.round(2845000 * scale) - 24800,
      brokerRevenuePaise: Math.round(1625000 * scale),
      ownerRevenuePaise: Math.round(1220000 * scale),
      recentTransactions: [
        {
          id: "ord-syn-1",
          reference: "order_P25Brk9821",
          accountType: "BROKER",
          purchaseKind: "INITIAL",
          propertyCount: 10,
          totalPaise: 25000,
          currency: "INR",
          status: "CAPTURED",
          createdAt: "2026-12-17T03:20:00.000Z",
        },
        {
          id: "ord-syn-2",
          reference: "order_P25Own4412",
          accountType: "OWNER",
          purchaseKind: "RENEWAL",
          propertyCount: 1,
          totalPaise: 14900,
          currency: "INR",
          status: "CAPTURED",
          createdAt: "2026-12-16T16:12:00.000Z",
        },
        {
          id: "ord-syn-3",
          reference: "order_P25Own4409",
          accountType: "OWNER",
          purchaseKind: "INITIAL",
          propertyCount: 1,
          totalPaise: 9900,
          currency: "INR",
          status: "CAPTURED",
          createdAt: "2026-12-16T11:05:00.000Z",
        },
        {
          id: "ord-syn-4",
          reference: "order_P25Brk9804",
          accountType: "BROKER",
          purchaseKind: "INITIAL",
          propertyCount: 4,
          totalPaise: 10000,
          currency: "INR",
          status: "FAILED",
          createdAt: "2026-12-15T19:40:00.000Z",
        },
        {
          id: "ord-syn-5",
          reference: "order_P25Own4398",
          accountType: "OWNER",
          purchaseKind: "INITIAL",
          propertyCount: 1,
          totalPaise: 9900,
          currency: "INR",
          status: "REFUNDED",
          createdAt: "2026-12-14T12:18:00.000Z",
        },
      ],
    },
    earlyAccessOffer: {
      available: !isModerator,
      campaignEnabled: true,
      offerPriceInr: 25,
      totalRegistrations: 312,
      periodRegistrations: Math.round(94 * scale),
      consentedCount: 312,
      newCount: 47,
      contactedCount: 265,
    },
    supportAndContent: {
      available: true,
      openSupportTickets: 3,
      publishedCmsPages: 12,
      draftCmsPages: 2,
      totalCmsPages: 14,
      publishedArticles: 18,
      totalMediaAssets: 264,
    },
    growthSeries: {
      available: true,
      hasObservedActivity: true,
      buckets: [
        { bucketKey: "b0", label: "20 Nov", properties: 8, enquiries: 14, users: 19 },
        { bucketKey: "b1", label: "23 Nov", properties: 11, enquiries: 18, users: 24 },
        { bucketKey: "b2", label: "26 Nov", properties: 9, enquiries: 16, users: 21 },
        { bucketKey: "b3", label: "29 Nov", properties: 14, enquiries: 25, users: 31 },
        { bucketKey: "b4", label: "02 Dec", properties: 12, enquiries: 22, users: 27 },
        { bucketKey: "b5", label: "05 Dec", properties: 17, enquiries: 29, users: 35 },
        { bucketKey: "b6", label: "08 Dec", properties: 15, enquiries: 26, users: 29 },
        { bucketKey: "b7", label: "11 Dec", properties: 19, enquiries: 33, users: 38 },
        { bucketKey: "b8", label: "14 Dec", properties: 21, enquiries: 31, users: 41 },
        { bucketKey: "b9", label: "17 Dec", properties: 24, enquiries: 38, users: 46 },
      ],
    },
    locations: {
      available: true,
      activeCitiesCount: 42,
      topCities: [
        { city: "Bengaluru", totalProperties: 118, activeProperties: 94 },
        { city: "Mumbai", totalProperties: 86, activeProperties: 68 },
        { city: "Gurugram", totalProperties: 64, activeProperties: 52 },
        { city: "Pune", totalProperties: 58, activeProperties: 45 },
        { city: "Hyderabad", totalProperties: 49, activeProperties: 36 },
        { city: "Noida", totalProperties: 37, activeProperties: 23 },
      ],
    },
    recentActivity: {
      available: !isModerator,
      items: [
        {
          id: "act-1",
          action: "property.publish",
          entityType: "Property",
          actorName: "Aarav Mehta",
          createdAt: "2026-12-17T04:40:00.000Z",
        },
        {
          id: "act-2",
          action: "business_verification.approved",
          entityType: "BusinessVerification",
          actorName: "Aarav Mehta",
          createdAt: "2026-12-17T03:15:00.000Z",
        },
        {
          id: "act-3",
          action: "cms.page.published",
          entityType: "CmsPage",
          actorName: "Riya Sharma",
          createdAt: "2026-12-16T18:50:00.000Z",
        },
        {
          id: "act-4",
          action: "listing_pricing.updated",
          entityType: "ListingPricing",
          actorName: "Aarav Mehta",
          createdAt: "2026-12-16T14:05:00.000Z",
        },
        {
          id: "act-5",
          action: "admin.user.suspended",
          entityType: "User",
          actorName: "Aarav Mehta",
          createdAt: "2026-12-15T19:22:00.000Z",
        },
      ],
    },
  };
}

function ConceptComparisonStudio({ overview }: { overview: AdminExecutiveOverviewDto }) {
  const [selectedConcept, setSelectedConcept] = React.useState<"A" | "B" | "C">("C");

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-burgundy-200 bg-ivory-50 p-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-burgundy-700">
            Section 06 — Visual Design Studio (Synthetic Benchmark Dataset)
          </p>
          <h1 className="font-display text-xl font-bold text-p25-neutral-900">
            Super Admin Visual Concept Comparison
          </h1>
        </div>
        <div className="inline-flex rounded-lg border border-p25-neutral-200 bg-surface p-1">
          {(
            [
              { id: "A", label: "Concept A: Enterprise Ops" },
              { id: "B", label: "Concept B: Exec Intelligence" },
              { id: "C", label: "Concept C: P25 Command Center (Selected)" },
            ] as const
          ).map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setSelectedConcept(c.id)}
              className={cn(
                "rounded-md px-3 py-1.5 text-xs font-semibold transition-colors",
                selectedConcept === c.id
                  ? "bg-burgundy-700 text-white"
                  : "text-slate-blue-700 hover:bg-ivory-50"
              )}
            >
              {c.label}
            </button>
          ))}
        </div>
      </div>

      {selectedConcept === "A" ? (
        <div className="space-y-4">
          <div className="rounded-xl border border-p25-neutral-200 bg-surface p-4">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-blue-700">
              Concept A — Enterprise Operations (Stripe / Shopify Queue-First Pattern)
            </p>
            <p className="mt-1 text-xs text-slate-blue-700">
              Compact 4-metric strip prioritizing immediate tables and moderation queues above analytical charts.
            </p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <AdminMetricCard label="Active Listings" value="318" supportingText="of 412 total" icon={<Building2 className="h-4 w-4" />} tone="brand" />
            <AdminMetricCard label="Pending Review" value="9" supportingText="7 new · 2 changes" icon={<CheckCircle2 className="h-4 w-4" />} tone="warning" />
            <AdminMetricCard label="Registered Users" value="1,842" supportingText="1,796 active" icon={<Users className="h-4 w-4" />} tone="slate" />
            <AdminMetricCard label="Net Collections" value="₹28,202" supportingText="148 captured orders" icon={<CreditCard className="h-4 w-4" />} tone="success" />
          </div>
          <AdminPanel title="Queue-First Moderation Focus" description="Minimal charts; heavy table density immediately in first fold." icon={<LayoutDashboard className="h-4 w-4" />}>
            <p className="text-xs text-slate-blue-700">
              Strong for day-to-day moderators, but omits executive trend visibility and commercial ₹25 offer oversight above the fold.
            </p>
          </AdminPanel>
        </div>
      ) : selectedConcept === "B" ? (
        <div className="space-y-4">
          <div className="rounded-xl border border-p25-neutral-200 bg-surface p-4">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-blue-700">
              Concept B — Executive Intelligence (Vercel / Datadog Chart-First Pattern)
            </p>
            <p className="mt-1 text-xs text-slate-blue-700">
              Hero full-width analytics chart dominating the first viewport with compact metric pills above.
            </p>
          </div>
          <AdminPanel title="Full-Width Marketplace Telemetry" description="Analytics-first presentation." icon={<Activity className="h-4 w-4" />}>
            <AdminMarketplaceGrowthChart
              buckets={overview.growthSeries.buckets}
              hasObservedActivity
              periodLabel={overview.periodLabel}
            />
          </AdminPanel>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-2.5 text-xs font-semibold text-emerald-900">
            <Sparkles className="h-4 w-4 text-emerald-700" aria-hidden="true" />
            <span>
              Selected Production Direction — Concept C: Signature Property25 Command Center (Attention Strip + 6-KPI Strip + Growth Chart + Moderation, Verification, Leads, Commercials &amp; Cities)
            </span>
          </div>
          <AdminExecutiveDashboard overview={overview} />
        </div>
      )}
    </div>
  );
}

export function SuperAdminCommandCenterPreviewClient() {
  const searchParams = useSearchParams();
  const view = searchParams.get("view") ?? "executive";
  const [period, setPeriod] = React.useState<AdminReportingPeriod>("30d");

  const mode =
    view === "empty"
      ? "empty"
      : view === "error"
        ? "degraded"
        : view === "moderator"
          ? "moderator"
          : "populated";

  const overview = React.useMemo(
    () => buildSyntheticOverview(period, mode),
    [period, mode]
  );

  const isModerator = view === "moderator";

  return (
    <AdminFeatureProvider
      initialActiveFeatureKeys={SYNTHETIC_FEATURE_KEYS}
      adminProfile={
        isModerator
          ? {
              fullName: "Meera Nair",
              email: "moderator@property25.test",
              roleLabel: "MODERATOR",
              roles: ["MODERATOR"],
            }
          : {
              fullName: "Aarav Mehta",
              email: "superadmin@property25.test",
              roleLabel: "SUPER ADMIN",
              roles: ["SUPER_ADMIN"],
            }
      }
    >
      {view === "boundary" ? (
        <AdminErrorBoundary
          error={Object.assign(new Error("Synthetic preview failure"), {
            digest: "P25-ADM-4100",
          })}
          reset={() => undefined}
        />
      ) : (
        <AdminShell
          title="Executive Dashboard"
          eyebrow="Platform Overview"
          hidePageHeader={view !== "loading"}
        >
          {view === "loading" ? (
            <AdminExecutiveSkeleton />
          ) : view === "concepts" ? (
            <ConceptComparisonStudio overview={overview} />
          ) : (
            <AdminExecutiveDashboard
              overview={overview}
              onPeriodChangeOverride={setPeriod}
            />
          )}
        </AdminShell>
      )}
    </AdminFeatureProvider>
  );
}
