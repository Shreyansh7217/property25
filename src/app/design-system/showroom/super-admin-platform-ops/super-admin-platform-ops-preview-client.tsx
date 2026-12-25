"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowRight,
  Bell,
  BookOpen,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileText,
  Globe,
  HelpCircle,
  History,
  Image as ImageIcon,
  LayoutTemplate,
  Lock,
  Monitor,
  Palette,
  Search,
  Settings2,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Upload,
} from "lucide-react";
import { AdminMetricCard } from "@/components/admin/admin-enterprise-primitives";
import { AdminShell } from "@/components/admin/admin-shell";
import {
  AdminMarketIntelligenceConsole,
  type SuperAdminBiReportDto,
} from "@/components/admin/admin-market-intelligence-console";
import {
  AdminSupportTicketsConsole,
  type AdminSupportTicketRow,
} from "@/components/admin/admin-support-tickets-console";
import {
  AdminCmsSubnav,
  AdminCommsSupportSubnav,
  LockedPlatformOpsCapabilitiesCard,
  PlatformStatusBadge,
  SearchResultSnippetPreview,
} from "@/components/admin/platform-ops-primitives";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

type PreviewView = "cms-hub" | "seo" | "notifications" | "support-inbox" | "analytics";

const PREVIEW_TICKETS: AdminSupportTicketRow[] = [
  {
    id: "tkt_qa_1",
    reference: "P25-SUP-2026-0412",
    userId: "usr_qa_1",
    name: "Ananya Sharma",
    email: "ananya.sharma@example.in",
    phone: "+91 98111 22334",
    category: "REPORT_LISTING",
    subject: "Duplicate listing price mismatch on Golf Course Road 3 BHK",
    message:
      "The advertised price on this Golf Course Road apartment listing differs from the official developer sheet shared during my call. Please verify before other buyers submit enquiries.",
    reportedPropertyRef: "PROP-GGN-9921",
    status: "OPEN",
    priority: "URGENT",
    assignedAdminName: "Trust Desk Lead",
    createdAt: "2026-12-16T08:30:00.000Z",
    updatedAt: "2026-12-16T11:15:00.000Z",
    resolvedAt: null,
    replies: [
      {
        id: "rep_qa_1",
        authorName: "Raghavendra Rao",
        authorRoleLabel: "Super Admin",
        message:
          "Checked broker RERA registration HRERA-GGM-2024-819. Contacting advertiser for updated price sheet before pausing listing.",
        visibility: "INTERNAL_ADMIN_NOTE",
        createdAt: "2026-12-16T10:10:00.000Z",
      },
      {
        id: "rep_qa_2",
        authorName: "Property25 Trust Support",
        authorRoleLabel: "Support Specialist",
        message:
          "Thank you for flagging this listing. Our moderation team is currently verifying the advertised price with the listing broker and will update you within 24 hours.",
        visibility: "PUBLIC_THREAD",
        createdAt: "2026-12-16T11:15:00.000Z",
      },
    ],
  },
  {
    id: "tkt_qa_2",
    reference: "P25-SUP-2026-0411",
    userId: "usr_qa_2",
    name: "Vikramaditya Joshi",
    email: "vikram.joshi@example.in",
    phone: "+91 98200 44119",
    category: "BROKER_AGENCY_SUPPORT",
    subject: "RERA document re-verification for Mumbai agency profile",
    message:
      "We uploaded our renewed MahaRERA certificate yesterday. Requesting verification review so our Verified Agency badge stays active.",
    reportedPropertyRef: null,
    status: "IN_PROGRESS",
    priority: "HIGH",
    assignedAdminName: "Verification Ops",
    createdAt: "2026-12-15T14:20:00.000Z",
    updatedAt: "2026-12-16T09:40:00.000Z",
    resolvedAt: null,
    replies: [],
  },
  {
    id: "tkt_qa_3",
    reference: "P25-SUP-2026-0409",
    userId: "usr_qa_3",
    name: "Meera Nair",
    email: "meera.nair@example.in",
    phone: null,
    category: "PROPERTY_LISTING_HELP",
    subject: "Need help reordering floor plan photos on Bengaluru villa listing",
    message:
      "I uploaded 12 photos for my Whitefield villa and want the exterior facade set as the primary cover photo.",
    reportedPropertyRef: null,
    status: "WAITING_FOR_CUSTOMER",
    priority: "MEDIUM",
    assignedAdminName: "Owner Onboarding",
    createdAt: "2026-12-14T12:10:00.000Z",
    updatedAt: "2026-12-15T16:00:00.000Z",
    resolvedAt: null,
    replies: [],
  },
  {
    id: "tkt_qa_4",
    reference: "P25-SUP-2026-0404",
    userId: "usr_qa_4",
    name: "Siddharth Malhotra",
    email: "siddharth.m@example.in",
    phone: "+91 98711 55220",
    category: "ACCOUNT_SUPPORT",
    subject: "Tax invoice GSTIN correction for November broker plan",
    message: "Updated our GSTIN in business profile; confirmed PDF reflects the revised entity name.",
    reportedPropertyRef: null,
    status: "RESOLVED",
    priority: "LOW",
    assignedAdminName: "Billing Support",
    createdAt: "2026-12-12T09:00:00.000Z",
    updatedAt: "2026-12-13T11:30:00.000Z",
    resolvedAt: "2026-12-13T11:30:00.000Z",
    replies: [],
  },
];

const PREVIEW_BI_REPORT: SuperAdminBiReportDto = {
  generatedAtIso: "2026-12-17T08:30:00.000Z",
  coverageDisclaimer:
    "Factual PostgreSQL marketplace metrics only. No simulated traffic funnels, estimated visitor heatmaps, or synthetic transaction volumes are shown.",
  platformInventory: {
    totalProperties: 148,
    activePublishedProperties: 124,
    nonActiveProperties: 24,
    saleListingsCount: 92,
    rentalListingsCount: 32,
    categoryBreakdown: [
      { category: "RESIDENTIAL_APARTMENT", count: 78 },
      { category: "INDEPENDENT_VILLA", count: 24 },
      { category: "COMMERCIAL_OFFICE", count: 22 },
    ],
  },
  cityCoverage: {
    canonicalCitiesInRegistry: 320,
    citiesWithListingsCount: 14,
    rows: [
      { city: "Gurugram", total: 38, active: 34, sale: 26, rent: 8 },
      { city: "Mumbai", total: 31, active: 28, sale: 21, rent: 7 },
      { city: "Bengaluru", total: 29, active: 24, sale: 17, rent: 7 },
    ],
  },
  localityCoverage: {
    canonicalLocalitiesInRegistry: 1850,
    localitiesWithListingsCount: 32,
    rows: [
      { city: "Gurugram", locality: "Golf Course Road", total: 14, active: 12, sale: 10, rent: 2 },
      { city: "Mumbai", locality: "Bandra West", total: 11, active: 10, sale: 7, rent: 3 },
      { city: "Bengaluru", locality: "Whitefield", total: 13, active: 11, sale: 8, rent: 3 },
      { city: "Hyderabad", locality: "Jubilee Hills", total: 9, active: 8, sale: 7, rent: 1 },
      { city: "Pune", locality: "Baner", total: 10, active: 9, sale: 6, rent: 3 },
    ],
  },
  priceDistributions: {
    saleAskingPriceInr: {
      sampleCount: 92,
      min: 6200000,
      median: 19500000,
      max: 145000000,
      dataCategory: "ASKING_ONLY",
    },
    monthlyRentalAskingInr: {
      sampleCount: 32,
      min: 24000,
      median: 62000,
      max: 240000,
      dataCategory: "ASKING_ONLY",
    },
  },
  historicalSnapshots: {
    propertyPriceSnapshotsCount: 612,
    flaggedOutlierSnapshotsCount: 5,
    verifiedTransactionSnapshotsCount: 0,
    localityMarketSnapshotsCount: 64,
  },
  dataQualityScorecard: {
    propertiesMissingPrice: 0,
    propertiesMissingArea: 2,
    invalidOrUnknownAreaBasis: 1,
    duplicateListingCandidates: 2,
    propertiesMissingCoordinates: 4,
    propertiesMissingLocality: 0,
    stalePriceObservations: 3,
    poorComparableCoverageLocalities: 11,
    verifiedTransactionsAvailable: 0,
    completenessScorePct: 95,
  },
  propertyEngagement: {
    totalListingViews: 14280,
    totalUniqueViews: 9410,
    dailyAnalyticsRecordsCount: 420,
    totalRecordedEnquiries: 386,
    disclosure: "Aggregated listing views and enquiries only; individual visitor session heatmaps remain locked.",
  },
  projectInventory: {
    publishedProjectsCount: 18,
    disclosure: "Verified developer residential and commercial projects published in PostgreSQL.",
  },
  dataProcessingJobs: {
    recentRunsCount: 2,
    recentRuns: [
      {
        runId: "run_qa_2",
        jobType: "PRICE_SNAPSHOT_SWEEP",
        mode: "APPLY",
        status: "COMPLETED",
        processedCount: 124,
        insertedCount: 124,
        skippedDuplicateCount: 0,
        flaggedQualityCount: 1,
        durationMs: 284,
        startedAtIso: "2026-12-17T06:00:00.000Z",
      },
      {
        runId: "run_qa_1",
        jobType: "LOCALITY_AGGREGATION",
        mode: "APPLY",
        status: "COMPLETED",
        processedCount: 32,
        insertedCount: 32,
        skippedDuplicateCount: 0,
        flaggedQualityCount: 0,
        durationMs: 96,
        startedAtIso: "2026-12-16T06:00:00.000Z",
      },
    ],
  },
  statisticalReadiness: {
    valuationPolicyMinComparables: 5,
    localitiesMeetingValuationThreshold: 8,
    backtestingStatus: "BLOCKED_INSUFFICIENT_VERIFIED_TRANSACTIONS",
    backtestingBlockingReason:
      "Automated AVM predictions remain locked until minimum closed-transaction backtesting benchmarks are recorded.",
    futureMlReadiness: {
      modelId: "p25-valuation-v1",
      status: "LOCKED",
      enabledInProduction: false,
      prerequisitesRemaining: ["Verified closed transactions dataset"],
    },
    fairnessDiagnostics: {
      totalActiveSaleListings: 92,
      luxurySharePct: 34,
      budgetSharePct: 28,
      geographicConcentrationTopCitySharePct: 27,
      warnings: [],
    },
  },
};

const CMS_MODULES = [
  {
    title: "Simple Content & Homepage Studio",
    description: "Edit Homepage hero copy, category/city showcases, footer text, and section images with 1-click publish.",
    href: "/admin/cms",
    icon: FileText,
    status: "ACTIVE" as const,
    meta: "18 published pages",
  },
  {
    title: "Visual Page Builder & Revisions",
    description: "Build structured page sections, preview Desktop/Tablet/Mobile viewports, and inspect version history.",
    href: "/admin/website/pages",
    icon: LayoutTemplate,
    status: "ACTIVE" as const,
    meta: "22 total pages",
  },
  {
    title: "Centralized Media Library",
    description: "Upload photos, walkthrough videos, and PDFs, manage alt text, and reuse CDN assets across pages.",
    href: "/admin/media",
    icon: ImageIcon,
    status: "ACTIVE" as const,
    meta: "64 media assets",
  },
  {
    title: "Branding, Logos & Favicons",
    description: "Manage Property25 horizontal/white logos, favicons, Apple Touch icons, and Open Graph share previews.",
    href: "/admin/website/branding",
    icon: Palette,
    status: "ACTIVE" as const,
    meta: "Light & Dark Lockup",
  },
  {
    title: "Blog, Guides, Help & FAQs",
    description: "Author real estate articles, buying guides, help center docs, categories, tags, and platform FAQs.",
    href: "/admin/content/blog",
    icon: BookOpen,
    status: "ACTIVE" as const,
    meta: "14 published · 28 FAQs",
  },
  {
    title: "Technical SEO & Redirects",
    description: "Configure global meta templates, city/locality SEO overrides, JSON-LD validation, and 308 redirects.",
    href: "/admin/seo",
    icon: Search,
    status: "ACTIVE" as const,
    meta: "6 active redirects",
  },
  {
    title: "₹25 Promotional Popup & Campaign",
    description: "Configure the once-per-visitor ₹25 registration popup headline, offer price, CTA text, and active window.",
    href: "/admin/leads/early-access",
    icon: Sparkles,
    status: "ACTIVE" as const,
    meta: "Single-Offer Launch Popup",
  },
  {
    title: "Feature Lock Governance",
    description: "Control active launch modules, inspect readiness dependencies, and maintain strict locks on roadmap portals.",
    href: "/admin/settings/features",
    icon: Lock,
    status: "ACTIVE" as const,
    meta: "26 active · 14 locked",
  },
];

export function SuperAdminPlatformOpsPreviewClient() {
  const searchParams = useSearchParams();
  const rawView = (searchParams.get("view") ?? "cms-hub") as PreviewView;
  const view: PreviewView = ["cms-hub", "seo", "notifications", "support-inbox", "analytics"].includes(
    rawView
  )
    ? rawView
    : "cms-hub";
  const [notifViewport, setNotifViewport] = React.useState<"desktop" | "mobile">("desktop");

  if (view === "analytics") {
    return <AdminMarketIntelligenceConsole initialReport={PREVIEW_BI_REPORT} />;
  }

  if (view === "support-inbox") {
    return (
      <AdminShell
        title="Support Tickets"
        eyebrow="Support & Trust Operations"
        description="Review buyer, owner, and broker support tickets, listing reports, and resolution responses."
      >
        <AdminSupportTicketsConsole initialTickets={PREVIEW_TICKETS} />
      </AdminShell>
    );
  }

  if (view === "seo") {
    return (
      <AdminShell
        title="Technical SEO & Discovery Governance"
        eyebrow="Website CMS & SEO"
        description="Manage dynamic metadata templates, canonical indexability rules, XML sitemaps, JSON-LD structured data, location SEO overrides, and safe redirects."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button type="button" variant="outline" size="sm">
              View Live Sitemap
            </Button>
            <Button type="button" variant="outline" size="sm">
              View robots.txt
            </Button>
          </div>
        }
      >
        <div className="space-y-6">
          <AdminCmsSubnav active="seo" />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <AdminMetricCard
              label="Published CMS Pages"
              value={18}
              supportingText="0 missing meta · 0 duplicate titles"
              icon={<Globe className="h-4 w-4" aria-hidden="true" />}
              tone="brand"
            />
            <AdminMetricCard
              label="Eligible Active Properties"
              value={124}
              supportingText="0 demo in sitemap · 0 fallback alt"
              icon={<Search className="h-4 w-4" aria-hidden="true" />}
              tone="success"
            />
            <AdminMetricCard
              label="Location & Category SEO"
              value={16}
              supportingText="Published city & category discovery overrides"
              icon={<Sparkles className="h-4 w-4" aria-hidden="true" />}
              tone="slate"
            />
            <AdminMetricCard
              label="Redirects / Editorial"
              value="6 / 14"
              supportingText="0 redirect cycles · 0 missing meta"
              icon={<Settings2 className="h-4 w-4" aria-hidden="true" />}
              tone="warning"
            />
          </div>

          <Card className="border-p25-neutral-200 bg-ivory-50/70">
            <CardContent className="grid grid-cols-1 gap-4 p-5 md:grid-cols-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-burgundy-700" aria-hidden="true" />
                  <span className="text-xs font-bold uppercase tracking-wider text-p25-neutral-900">
                    Protected Admin &amp; Private Paths
                  </span>
                </div>
                <p className="text-xs leading-relaxed text-slate-blue-700">
                  <code>/robots.txt</code> disallows crawling of <code>/admin/</code>,{" "}
                  <code>/dashboard/</code>, <code>/api/</code>, <code>/login</code>,{" "}
                  <code>/register</code>, and <code>/dev-mail</code>.
                </p>
              </div>
              <div className="space-y-1">
                <span className="text-xs font-bold uppercase tracking-wider text-p25-neutral-900">
                  Dynamic Sitemap Scope
                </span>
                <p className="text-xs leading-relaxed text-slate-blue-700">
                  <code>/sitemap.xml</code> indexes active public properties, published CMS
                  pages, editorial guides, projects, and canonical city pages only.
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-start gap-2 md:justify-end">
                <PlatformStatusBadge status="PUBLISHED" />
                <PlatformStatusBadge status="ACTIVE" />
              </div>
            </CardContent>
          </Card>

          <SearchResultSnippetPreview
            headingLabel="Live Search Engine Snippet Preview (Sample 3 BHK Gurugram Listing)"
            title="3 BHK Apartment for Sale in Golf Course Road, Gurugram | Property25"
            description="Explore verified 3 BHK residences on Golf Course Road, Gurugram with RERA details, floor plans, and direct advertiser contact on Property25."
            canonicalUrl="https://property25.in/property/3-bhk-corner-residence-golf-course-road-gurugram"
            isIndexable={true}
          />

          <LockedPlatformOpsCapabilitiesCard domain="seo-marketing" />
        </div>
      </AdminShell>
    );
  }

  if (view === "notifications") {
    return (
      <AdminShell
        title="Notification & Communication Engine"
        eyebrow="CRM & Communications"
        description="Monitor in-app notifications, email/SMS/WhatsApp delivery health, scheduled reminders, outbox queue jobs, and communication templates."
      >
        <div className="space-y-5">
          <AdminCommsSupportSubnav active="notifications" />

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
            <AdminMetricCard
              label="In-App Notifications"
              value={312}
              supportingText="24 unread across accounts"
              icon={<Bell className="h-4 w-4" aria-hidden="true" />}
              tone="brand"
            />
            <AdminMetricCard
              label="Delivered / Accepted"
              value={184}
              supportingText="18 dev capture or demo logs"
              icon={<CheckCircle2 className="h-4 w-4" aria-hidden="true" />}
              tone="success"
            />
            <AdminMetricCard
              label="Pending Queue & Reminders"
              value={9}
              supportingText="7 scheduled site visit reminders"
              icon={<Clock className="h-4 w-4" aria-hidden="true" />}
              tone="warning"
            />
            <AdminMetricCard
              label="Failed & Suppressed"
              value={2}
              supportingText="2 opt-out suppressed"
              icon={<History className="h-4 w-4" aria-hidden="true" />}
              tone="danger"
            />
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            {[
              {
                channel: "EMAIL",
                providerName: "Resend Transactional Email",
                status: "CONFIGURED",
                details: "Authenticated transactional email sender configured via server environment.",
                sender: "noreply@property25.in",
              },
              {
                channel: "SMS",
                providerName: "MSG91 DLT Adapter",
                status: "NOT_CONFIGURED",
                details: "SMS transactional delivery disabled until DLT entity & template IDs are enabled.",
                sender: null,
              },
              {
                channel: "WHATSAPP",
                providerName: "Meta WhatsApp Cloud API",
                status: "DEV_CAPTURE",
                details: "Templates stored locally; outbound Meta Business approval required before live sends.",
                sender: "Local Preview Mode",
              },
            ].map((prov) => (
              <div
                key={prov.channel}
                className="rounded-2xl border border-p25-neutral-200 bg-surface p-5 shadow-subtle"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-burgundy-700">
                    {prov.channel} Provider
                  </span>
                  <PlatformStatusBadge status={prov.status} />
                </div>
                <h3 className="mt-2 font-display text-sm font-bold text-p25-neutral-900">
                  {prov.providerName}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-blue-700">
                  {prov.details}
                </p>
                {prov.sender ? (
                  <p className="mt-2 truncate font-mono text-[11px] text-slate-blue-600">
                    Sender: {prov.sender}
                  </p>
                ) : null}
              </div>
            ))}
          </div>

          <div className="rounded-2xl border border-p25-neutral-200 bg-ivory-50/70 p-5 shadow-subtle">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-blue-700">
                Live Branded Template Preview (EMAIL · Safe Sample Interpolation)
              </span>
              <div className="inline-flex rounded-lg border border-p25-neutral-200 bg-surface p-0.5 text-[11px]">
                <button
                  type="button"
                  onClick={() => setNotifViewport("desktop")}
                  className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-semibold ${
                    notifViewport === "desktop" ? "bg-burgundy-700 text-white" : "text-slate-blue-700"
                  }`}
                >
                  <Monitor className="h-3 w-3" aria-hidden="true" />
                  <span>Desktop</span>
                </button>
                <button
                  type="button"
                  onClick={() => setNotifViewport("mobile")}
                  className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-semibold ${
                    notifViewport === "mobile" ? "bg-burgundy-700 text-white" : "text-slate-blue-700"
                  }`}
                >
                  <Smartphone className="h-3 w-3" aria-hidden="true" />
                  <span>Mobile</span>
                </button>
              </div>
            </div>

            <div
              className={`mx-auto mt-3 overflow-hidden rounded-xl border border-p25-neutral-200 bg-surface shadow-subtle ${
                notifViewport === "mobile" ? "max-w-[320px]" : "max-w-2xl"
              }`}
            >
              <div className="bg-burgundy-700 px-5 py-3 text-white">
                <p className="text-[10px] font-bold uppercase tracking-wider opacity-85">
                  Property25 Notifications
                </p>
                <p className="mt-0.5 text-xs font-semibold">
                  Subject: Site Visit Confirmed — 3 BHK Residence, Golf Course Road
                </p>
              </div>
              <div className="space-y-2.5 p-5">
                <h4 className="font-display text-sm font-bold text-p25-neutral-900">
                  Hello Aarav Mehta,
                </h4>
                <p className="text-xs leading-relaxed text-slate-blue-800">
                  Your site visit for 3 BHK Residence · Golf Course Road, Gurugram is confirmed for
                  24 Dec 2026 at 11:30 AM IST. View directions and contact details from your dashboard.
                </p>
                <span className="inline-flex rounded-lg bg-burgundy-700 px-3.5 py-1.5 text-xs font-semibold text-white">
                  View Visit Details
                </span>
              </div>
            </div>
          </div>

          <LockedPlatformOpsCapabilitiesCard domain="comms" />
        </div>
      </AdminShell>
    );
  }

  return (
    <AdminShell
      title="Website Management"
      eyebrow="Website Control Center"
      description="Manage the content, appearance, media assets, navigation, and publishing of Property25."
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <Button asChild variant="outline" size="sm" className="gap-1.5">
            <Link href="/" target="_blank">
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Open Live Site</span>
            </Link>
          </Button>
          <Button asChild variant="outline" size="sm" className="gap-1.5">
            <Link href="/admin/media">
              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Upload Media</span>
            </Link>
          </Button>
          <Button
            asChild
            size="sm"
            className="gap-1.5 bg-burgundy-700 text-white hover:bg-burgundy-800"
          >
            <Link href="/admin/website/pages">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Open Page Builder</span>
            </Link>
          </Button>
        </div>
      }
    >
      <div className="space-y-6">
        <AdminCmsSubnav active="control-center" />

        <section
          aria-label="Website publishing metrics"
          className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-6"
        >
          <AdminMetricCard
            label="Published Pages"
            value={18}
            supportingText="4 drafts · 22 total"
            icon={<Globe className="h-4 w-4" aria-hidden="true" />}
            tone="success"
          />
          <AdminMetricCard
            label="Media Assets"
            value={64}
            supportingText="Images, videos & brochures"
            icon={<ImageIcon className="h-4 w-4" aria-hidden="true" />}
            tone="brand"
          />
          <AdminMetricCard
            label="Editorial Articles"
            value={14}
            supportingText="3 drafts in studio"
            icon={<BookOpen className="h-4 w-4" aria-hidden="true" />}
            tone="slate"
          />
          <AdminMetricCard
            label="FAQ Entries"
            value={28}
            supportingText="Help & FAQ knowledge base"
            icon={<HelpCircle className="h-4 w-4" aria-hidden="true" />}
            tone="slate"
          />
          <AdminMetricCard
            label="Active Redirects"
            value={6}
            supportingText="Permanent 308/301 rules"
            icon={<Settings2 className="h-4 w-4" aria-hidden="true" />}
            tone="warning"
          />
          <AdminMetricCard
            label="Active Modules"
            value={26}
            supportingText="14 modules safely locked"
            icon={<Lock className="h-4 w-4" aria-hidden="true" />}
            tone="brand"
          />
        </section>

        <section className="space-y-3">
          <div>
            <h2 className="font-display text-base font-bold text-p25-neutral-900">
              Website Management Studios
            </h2>
            <p className="text-xs text-slate-blue-700">
              All CMS editors read and write directly to the published snapshot database with version tracking.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {CMS_MODULES.map((mod) => {
              const Icon = mod.icon;
              return (
                <Link
                  key={mod.href}
                  href={mod.href}
                  className="group flex flex-col justify-between rounded-xl border border-p25-neutral-200 bg-surface p-5 shadow-subtle transition-all hover:-translate-y-0.5 hover:border-burgundy-700/40 hover:shadow-card"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-burgundy-200 bg-burgundy-50 text-burgundy-700">
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <Badge variant="success" className="text-[10px]">
                        Active
                      </Badge>
                    </div>
                    <h3 className="mt-3.5 font-display text-sm font-bold text-p25-neutral-900 group-hover:text-burgundy-700">
                      {mod.title}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-blue-700">
                      {mod.description}
                    </p>
                  </div>
                  <div className="mt-4 flex items-center justify-between border-t border-p25-neutral-200 pt-3 text-xs">
                    <span className="truncate text-[11px] font-medium text-slate-blue-700">
                      {mod.meta}
                    </span>
                    <span className="inline-flex shrink-0 items-center gap-1 font-semibold text-burgundy-700">
                      <span>Open</span>
                      <ArrowRight className="h-3 w-3" aria-hidden="true" />
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>

        <div className="grid gap-6 xl:grid-cols-12">
          <Card className="overflow-hidden border-p25-neutral-200 bg-surface shadow-subtle xl:col-span-8">
            <CardHeader className="flex flex-row items-center justify-between gap-3 border-b border-p25-neutral-200 py-4">
              <div>
                <CardTitle className="font-display text-base font-bold text-p25-neutral-900">
                  Recently Updated CMS Pages
                </CardTitle>
                <p className="mt-0.5 text-xs text-slate-blue-700">
                  Draft and published snapshot status across Property25 public pages.
                </p>
              </div>
              <Button asChild size="sm" variant="outline" className="h-8 text-xs">
                <Link href="/admin/website/pages">All Pages</Link>
              </Button>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[580px] border-collapse text-left text-xs">
                  <thead className="border-b border-p25-neutral-200 bg-ivory-50/70 text-[11px] uppercase tracking-wider text-slate-blue-700">
                    <tr>
                      <th className="px-4 py-2.5 font-semibold">Page</th>
                      <th className="px-4 py-2.5 font-semibold">URL Path</th>
                      <th className="px-4 py-2.5 font-semibold">Status</th>
                      <th className="px-4 py-2.5 font-semibold">Versions</th>
                      <th className="px-4 py-2.5 font-semibold">Updated</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-p25-neutral-200">
                    {[
                      { title: "Homepage", path: "/", status: "PUBLISHED", ver: "Draft v6 · Live v6", date: "16 Dec 2026" },
                      { title: "About Property25", path: "/about", status: "PUBLISHED", ver: "Draft v3 · Live v3", date: "15 Dec 2026" },
                      { title: "For Brokers & Agencies", path: "/for-brokers", status: "DRAFT", ver: "Draft v4 · Live v3", date: "15 Dec 2026" },
                      { title: "Privacy Policy", path: "/privacy-policy", status: "PUBLISHED", ver: "Draft v2 · Live v2", date: "12 Dec 2026" },
                    ].map((row) => (
                      <tr key={row.path} className="hover:bg-ivory-50/40">
                        <td className="px-4 py-3 font-semibold text-p25-neutral-900">{row.title}</td>
                        <td className="px-4 py-3 font-mono text-[11px] text-slate-blue-700">{row.path}</td>
                        <td className="px-4 py-3">
                          <PlatformStatusBadge status={row.status} />
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 font-mono text-[11px] text-slate-blue-700">
                          {row.ver}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-slate-blue-700">
                          {row.date}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>

          <Card className="border-p25-neutral-200 bg-surface shadow-subtle xl:col-span-4">
            <CardHeader className="border-b border-p25-neutral-200 py-4">
              <CardTitle className="flex items-center gap-2 font-display text-base font-bold text-p25-neutral-900">
                <History className="h-4 w-4 text-burgundy-700" aria-hidden="true" />
                <span>Recent CMS Activity</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <ul className="divide-y divide-p25-neutral-200">
                {[
                  { action: "CMS_PAGE_PUBLISHED", actor: "Super Admin", entity: "CmsPage · Homepage", date: "16 Dec 2026" },
                  { action: "SEO_CONFIG_PUBLISHED", actor: "Super Admin", entity: "SeoConfig · Global", date: "15 Dec 2026" },
                  { action: "ARTICLE_PUBLISHED", actor: "Editorial Lead", entity: "EditorialArticle", date: "14 Dec 2026" },
                  { action: "BRANDING_UPDATED", actor: "Super Admin", entity: "CmsSiteSettings", date: "12 Dec 2026" },
                ].map((log, i) => (
                  <li key={i} className="px-4 py-3 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <code className="truncate rounded bg-burgundy-50 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-burgundy-700">
                        {log.action}
                      </code>
                      <span className="shrink-0 text-[11px] text-slate-blue-700">{log.date}</span>
                    </div>
                    <p className="mt-1 text-slate-blue-700">
                      <strong className="font-semibold text-p25-neutral-900">{log.actor}</strong> ·{" "}
                      {log.entity}
                    </p>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        </div>

        <LockedPlatformOpsCapabilitiesCard domain="cms" />
      </div>
    </AdminShell>
  );
}
