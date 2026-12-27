"use client";

import * as React from "react";
import Link from "next/link";
import {
  Activity,
  AlertTriangle,
  BarChart3,
  Bell,
  BookOpen,
  CheckCircle2,
  Clock,
  FileText,
  Globe,
  History,
  Image as ImageIcon,
  LayoutTemplate,
  LifeBuoy,
  Lock,
  Palette,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { showActiveTab } from "@/components/admin/show-active-tab";
import { cn } from "@/lib/utils/cn";

export type CmsSubnavSection =
  | "control-center"
  | "homepage-cms"
  | "pages"
  | "blog"
  | "media"
  | "branding"
  | "seo"
  | "popup-campaign";

const CMS_SUBNAV_ITEMS: Array<{
  id: CmsSubnavSection;
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: "control-center", label: "CMS Hub", href: "/admin/website", icon: Globe },
  { id: "homepage-cms", label: "Homepage & Copy", href: "/admin/cms", icon: FileText },
  { id: "pages", label: "Page Builder", href: "/admin/website/pages", icon: LayoutTemplate },
  { id: "blog", label: "Blog & FAQs", href: "/admin/content/blog", icon: BookOpen },
  { id: "media", label: "Media Library", href: "/admin/media", icon: ImageIcon },
  { id: "branding", label: "Branding", href: "/admin/website/branding", icon: Palette },
  { id: "seo", label: "SEO & Redirects", href: "/admin/seo", icon: Search },
  {
    id: "popup-campaign",
    label: "₹25 Popup",
    href: "/admin/leads/early-access",
    icon: Sparkles,
  },
];

export function AdminCmsSubnav({
  active,
  rightSlot,
}: {
  active?: CmsSubnavSection;
  rightSlot?: React.ReactNode;
}) {
  return (
    <nav
      ref={showActiveTab}
      aria-label="Website CMS, content and SEO navigation"
      className="flex items-center justify-between gap-2 overflow-x-auto sm:flex-wrap sm:overflow-visible rounded-xl border border-p25-neutral-200 bg-surface px-2.5 py-2 shadow-subtle"
    >
      <div className="flex items-center gap-1 sm:flex-wrap">
        {CMS_SUBNAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isCurrent = item.id === active;
          return (
            <Link
              key={item.id}
              href={item.href}
              aria-current={isCurrent ? "page" : undefined}
              className={cn(
                "inline-flex shrink-0 h-8 items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                isCurrent
                  ? "bg-burgundy-700 text-white shadow-subtle"
                  : "text-slate-blue-700 hover:bg-ivory-100 hover:text-p25-neutral-900"
              )}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </div>
      {rightSlot ? <div className="flex flex-wrap items-center gap-2">{rightSlot}</div> : null}
    </nav>
  );
}

export type CommsSupportSubnavSection =
  | "support-inbox"
  | "notifications"
  | "delivery-logs"
  | "queue"
  | "analytics"
  | "audit-logs";

const COMMS_SUPPORT_SUBNAV_ITEMS: Array<{
  id: CommsSupportSubnavSection;
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    id: "support-inbox",
    label: "Support Inbox",
    href: "/admin/support/tickets",
    icon: LifeBuoy,
  },
  {
    id: "notifications",
    label: "Notifications & Templates",
    href: "/admin/notifications",
    icon: Bell,
  },
  {
    id: "delivery-logs",
    label: "Delivery Logs",
    href: "/admin/notifications/delivery-logs",
    icon: History,
  },
  {
    id: "queue",
    label: "Queue & Reminders",
    href: "/admin/notifications/queue",
    icon: Clock,
  },
  {
    id: "analytics",
    label: "Platform Analytics",
    href: "/admin/analytics/market-intelligence",
    icon: BarChart3,
  },
  {
    id: "audit-logs",
    label: "Audit Logs",
    href: "/admin/audit-logs",
    icon: Activity,
  },
];

export function AdminCommsSupportSubnav({
  active,
  openTicketsBadgeCount,
  rightSlot,
}: {
  active?: CommsSupportSubnavSection;
  openTicketsBadgeCount?: number;
  rightSlot?: React.ReactNode;
}) {
  return (
    <nav
      ref={showActiveTab}
      aria-label="Communications, support and analytics navigation"
      className="flex items-center justify-between gap-2 overflow-x-auto sm:flex-wrap sm:overflow-visible rounded-xl border border-p25-neutral-200 bg-surface px-2.5 py-2 shadow-subtle"
    >
      <div className="flex items-center gap-1 sm:flex-wrap">
        {COMMS_SUPPORT_SUBNAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isCurrent = item.id === active;
          return (
            <Link
              key={item.id}
              href={item.href}
              aria-current={isCurrent ? "page" : undefined}
              className={cn(
                "inline-flex shrink-0 h-8 items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                isCurrent
                  ? "bg-burgundy-700 text-white shadow-subtle"
                  : "text-slate-blue-700 hover:bg-ivory-100 hover:text-p25-neutral-900"
              )}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{item.label}</span>
              {item.id === "support-inbox" &&
              typeof openTicketsBadgeCount === "number" &&
              openTicketsBadgeCount > 0 ? (
                <span
                  className={cn(
                    "ml-0.5 rounded-full px-1.5 py-0.5 text-[10px] font-bold leading-none tabular-nums",
                    isCurrent ? "bg-white/20 text-white" : "bg-burgundy-50 text-burgundy-700"
                  )}
                >
                  {openTicketsBadgeCount}
                </span>
              ) : null}
            </Link>
          );
        })}
      </div>
      {rightSlot ? <div className="flex flex-wrap items-center gap-2">{rightSlot}</div> : null}
    </nav>
  );
}

const STATUS_BADGE_MAP: Record<
  string,
  { label: string; dot: string; classes: string }
> = {
  PUBLISHED: {
    label: "Published",
    dot: "bg-emerald-600",
    classes: "border-emerald-200 bg-emerald-50 text-emerald-900",
  },
  ACTIVE: {
    label: "Active",
    dot: "bg-emerald-600",
    classes: "border-emerald-200 bg-emerald-50 text-emerald-900",
  },
  CONFIGURED: {
    label: "Configured",
    dot: "bg-emerald-600",
    classes: "border-emerald-200 bg-emerald-50 text-emerald-900",
  },
  RESOLVED: {
    label: "Resolved",
    dot: "bg-emerald-600",
    classes: "border-emerald-200 bg-emerald-50 text-emerald-900",
  },
  SENT: {
    label: "Sent",
    dot: "bg-emerald-600",
    classes: "border-emerald-200 bg-emerald-50 text-emerald-900",
  },
  PROVIDER_ACCEPTED: {
    label: "Accepted",
    dot: "bg-emerald-600",
    classes: "border-emerald-200 bg-emerald-50 text-emerald-900",
  },
  OPEN: {
    label: "Open",
    dot: "bg-burgundy-700",
    classes: "border-burgundy-200 bg-burgundy-50 text-burgundy-800",
  },
  IN_PROGRESS: {
    label: "In Progress",
    dot: "bg-slate-blue-700",
    classes: "border-slate-blue-200 bg-slate-blue-50 text-slate-blue-900",
  },
  WAITING_FOR_CUSTOMER: {
    label: "Waiting on Customer",
    dot: "bg-amber-600",
    classes: "border-amber-200 bg-amber-50 text-amber-900",
  },
  DEV_CAPTURE: {
    label: "Dev Capture",
    dot: "bg-slate-blue-700",
    classes: "border-slate-blue-200 bg-slate-blue-50 text-slate-blue-900",
  },
  DEV_CAPTURED: {
    label: "Dev Captured",
    dot: "bg-slate-blue-700",
    classes: "border-slate-blue-200 bg-slate-blue-50 text-slate-blue-900",
  },
  SIMULATED: {
    label: "Demo Simulated",
    dot: "bg-slate-blue-600",
    classes: "border-slate-blue-200 bg-slate-blue-50 text-slate-blue-800",
  },
  DRAFT: {
    label: "Draft",
    dot: "bg-amber-600",
    classes: "border-amber-200 bg-amber-50 text-amber-900",
  },
  SCHEDULED: {
    label: "Scheduled",
    dot: "bg-amber-600",
    classes: "border-amber-200 bg-amber-50 text-amber-900",
  },
  PENDING: {
    label: "Pending",
    dot: "bg-amber-600",
    classes: "border-amber-200 bg-amber-50 text-amber-900",
  },
  QUEUED: {
    label: "Queued",
    dot: "bg-amber-600",
    classes: "border-amber-200 bg-amber-50 text-amber-900",
  },
  NOT_CONFIGURED: {
    label: "Not Configured",
    dot: "bg-amber-600",
    classes: "border-amber-200 bg-amber-50 text-amber-900",
  },
  SUPPRESSED: {
    label: "Opt-Out Suppressed",
    dot: "bg-p25-neutral-500",
    classes: "border-p25-neutral-200 bg-ivory-100 text-p25-neutral-700",
  },
  CLOSED: {
    label: "Closed",
    dot: "bg-p25-neutral-500",
    classes: "border-p25-neutral-200 bg-ivory-100 text-p25-neutral-700",
  },
  ARCHIVED: {
    label: "Archived",
    dot: "bg-p25-neutral-500",
    classes: "border-p25-neutral-200 bg-ivory-100 text-p25-neutral-700",
  },
  UNPUBLISHED: {
    label: "Unpublished",
    dot: "bg-p25-neutral-500",
    classes: "border-p25-neutral-200 bg-ivory-100 text-p25-neutral-700",
  },
  LOCKED: {
    label: "Locked",
    dot: "bg-slate-blue-700",
    classes: "border-p25-neutral-200 bg-ivory-100 text-slate-blue-800",
  },
  URGENT: {
    label: "Urgent",
    dot: "bg-rose-600",
    classes: "border-rose-200 bg-rose-50 text-rose-900",
  },
  HIGH: {
    label: "High Priority",
    dot: "bg-burgundy-700",
    classes: "border-burgundy-200 bg-burgundy-50 text-burgundy-900",
  },
  MEDIUM: {
    label: "Medium",
    dot: "bg-amber-600",
    classes: "border-amber-200 bg-amber-50 text-amber-900",
  },
  LOW: {
    label: "Low",
    dot: "bg-slate-blue-600",
    classes: "border-p25-neutral-200 bg-ivory-50 text-slate-blue-800",
  },
  FAILED: {
    label: "Failed",
    dot: "bg-rose-600",
    classes: "border-rose-200 bg-rose-50 text-rose-900",
  },
  DEAD_LETTER: {
    label: "Dead Letter",
    dot: "bg-rose-700",
    classes: "border-rose-300 bg-rose-50 text-rose-950",
  },
};

export function PlatformStatusBadge({
  status,
  className,
}: {
  status: string;
  className?: string;
}) {
  const normalized = status.toUpperCase();
  const entry = STATUS_BADGE_MAP[normalized] ?? {
    label: status.replaceAll("_", " "),
    dot: "bg-slate-blue-600",
    classes: "border-p25-neutral-200 bg-ivory-50 text-p25-neutral-800",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tracking-tight",
        entry.classes,
        className
      )}
    >
      <span className={cn("h-1.5 w-1.5 shrink-0 rounded-full", entry.dot)} aria-hidden="true" />
      <span>{entry.label}</span>
    </span>
  );
}

export function formatPlatformIstDateTime(value: string | Date | null | undefined): string {
  if (!value) return "—";
  try {
    const dt = new Date(value);
    if (Number.isNaN(dt.getTime())) return "—";
    return new Intl.DateTimeFormat("en-IN", {
      timeZone: "Asia/Kolkata",
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(dt);
  } catch {
    return String(value).slice(0, 16);
  }
}

export function SearchResultSnippetPreview({
  title,
  description,
  canonicalUrl,
  isIndexable = true,
  headingLabel = "Live Search Result Preview",
}: {
  title: string;
  description: string;
  canonicalUrl: string;
  isIndexable?: boolean;
  headingLabel?: string;
}) {
  const cleanTitle = title.trim() || "Untitled Property25 Page";
  const cleanDesc =
    description.trim() ||
    "Add a concise meta description (120–160 characters) to improve organic click-through rates.";
  const titleLen = cleanTitle.length;
  const descLen = cleanDesc.length;
  const titleOver = titleLen > 60;
  const descOver = descLen > 160;

  return (
    <div
      data-testid="search-result-snippet-preview"
      className="rounded-xl border border-p25-neutral-200 bg-ivory-50/70 p-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-blue-700">
          <Search className="h-3.5 w-3.5 text-burgundy-700" aria-hidden="true" />
          <span>{headingLabel}</span>
        </span>
        <div className="flex flex-wrap items-center gap-2 text-[11px]">
          <span
            className={cn(
              "rounded-full border px-2 py-0.5 font-semibold tabular-nums",
              titleOver
                ? "border-amber-300 bg-amber-50 text-amber-900"
                : "border-emerald-200 bg-emerald-50 text-emerald-900"
            )}
          >
            Title: {titleLen}/60
          </span>
          <span
            className={cn(
              "rounded-full border px-2 py-0.5 font-semibold tabular-nums",
              descOver
                ? "border-amber-300 bg-amber-50 text-amber-900"
                : "border-emerald-200 bg-emerald-50 text-emerald-900"
            )}
          >
            Description: {descLen}/160
          </span>
          <PlatformStatusBadge status={isIndexable ? "PUBLISHED" : "UNPUBLISHED"} />
        </div>
      </div>

      <div className="mt-3 rounded-lg border border-p25-neutral-200 bg-surface p-4 shadow-subtle">
        <p className="truncate font-mono text-[11px] text-slate-blue-700">
          {canonicalUrl}
        </p>
        <p className="mt-1 line-clamp-1 font-display text-base font-bold text-burgundy-800">
          {cleanTitle}
        </p>
        <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-p25-neutral-700">
          {cleanDesc}
        </p>
      </div>
    </div>
  );
}

export function PublishingConfirmationDialog({
  open,
  onOpenChange,
  title,
  description,
  scopeSummary,
  confirmLabel = "Publish Live",
  busy = false,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  scopeSummary: string;
  confirmLabel?: string;
  busy?: boolean;
  onConfirm: () => void | Promise<void>;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md border-p25-neutral-200 bg-surface">
        <DialogHeader>
          <div className="mb-2 inline-flex h-10 w-10 items-center justify-center rounded-xl border border-burgundy-200 bg-burgundy-50 text-burgundy-700">
            <Send className="h-4 w-4" aria-hidden="true" />
          </div>
          <DialogTitle className="font-display text-lg font-bold text-p25-neutral-900">
            {title}
          </DialogTitle>
          <DialogDescription className="text-xs leading-relaxed text-slate-blue-700">
            {description}
          </DialogDescription>
        </DialogHeader>

        <div className="rounded-xl border border-amber-200 bg-amber-50/80 p-3.5 text-xs leading-relaxed text-amber-950">
          <div className="flex items-start gap-2">
            <AlertTriangle
              className="mt-0.5 h-4 w-4 shrink-0 text-amber-700"
              aria-hidden="true"
            />
            <div>
              <p className="font-semibold">Live Production Impact</p>
              <p className="mt-0.5 text-amber-900">{scopeSummary}</p>
            </div>
          </div>
        </div>

        <DialogFooter className="gap-2 sm:justify-end">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={busy}
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button
            type="button"
            size="sm"
            disabled={busy}
            className="bg-burgundy-700 text-white hover:bg-burgundy-800"
            onClick={() => void onConfirm()}
          >
            <CheckCircle2 className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
            <span>{busy ? "Publishing..." : confirmLabel}</span>
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export type LockedPlatformOpsDomain =
  | "cms"
  | "seo-marketing"
  | "comms"
  | "support"
  | "analytics"
  | "all";

interface LockedCapabilityItem {
  id: string;
  title: string;
  category: string;
  domain: Exclude<LockedPlatformOpsDomain, "all">;
  description: string;
}

const LOCKED_PLATFORM_OPS_CAPABILITIES: LockedCapabilityItem[] = [
  {
    id: "visual-dnd-builder",
    title: "Visual Drag-and-Drop Website Builder",
    category: "Website CMS",
    domain: "cms",
    description:
      "Freeform canvas builder with custom responsive breakpoints; structured section builder remains active today.",
  },
  {
    id: "multi-campaign-popups",
    title: "Multi-Campaign Popup Scheduler",
    category: "Website CMS",
    domain: "cms",
    description:
      "Audience-segmented popup rules beyond the active single-offer ₹25 Registration Campaign.",
  },
  {
    id: "multi-language-cms",
    title: "Multi-Language Localization CMS",
    category: "Website CMS",
    domain: "cms",
    description:
      "Regional Indian language translation workflows (Hindi, Marathi, Kannada, Tamil) with locale routing.",
  },
  {
    id: "ai-content-seo",
    title: "AI Content & SEO Generator",
    category: "SEO & Editorial",
    domain: "seo-marketing",
    description:
      "Automated editorial drafting, keyword rank tracking, and Google Search Console API sync.",
  },
  {
    id: "ab-testing-heatmaps",
    title: "A/B Experimentation & Heatmaps",
    category: "Marketing & Growth",
    domain: "seo-marketing",
    description:
      "Controlled landing-page split tests, click heatmaps, and sponsored advertisement slot bidding.",
  },
  {
    id: "sponsored-ad-slots",
    title: "Sponsored Ad Slots & Banner Campaigns",
    category: "Marketing & Growth",
    domain: "seo-marketing",
    description:
      "Banner ads for builders with limits and billing.",
  },
  {
    id: "automated-drip-campaigns",
    title: "Automated Email, WhatsApp & SMS Drip Campaigns",
    category: "Communications",
    domain: "comms",
    description:
      "Multi-step promotional drip sequences triggered by search intent and lead lifecycle stages.",
  },
  {
    id: "audience-segmentation-lists",
    title: "Audience Segmentation & Broadcast Lists",
    category: "Communications",
    domain: "comms",
    description:
      "Consent-verified city and role cohorts for scheduled marketplace announcements.",
  },
  {
    id: "push-notification-campaigns",
    title: "Web & Mobile Push Campaigns",
    category: "Communications",
    domain: "comms",
    description:
      "Browser and native app push alerts for saved searches, price drops, and new launches.",
  },
  {
    id: "live-chat-ai-support",
    title: "Live Chat & AI Support Assistant",
    category: "Customer Support",
    domain: "support",
    description:
      "Real-time WebSocket chat inbox and AI-assisted draft suggestions for support staff.",
  },
  {
    id: "support-sla-automation",
    title: "Support SLA Timers & Escalation Routing",
    category: "Customer Support",
    domain: "support",
    description:
      "Automated first-response SLA clocks, breach alerts, and round-robin ticket assignment.",
  },
  {
    id: "customer-csat-feedback",
    title: "Customer Feedback & CSAT Surveys",
    category: "Customer Support",
    domain: "support",
    description:
      "Post-resolution satisfaction scoring and structured marketplace feedback aggregation.",
  },
  {
    id: "traffic-behavior-heatmaps",
    title: "Traffic & User Behavior Analytics",
    category: "Platform Analytics",
    domain: "analytics",
    description:
      "Bot-filtered organic discovery trends, search query logs, and session heatmaps.",
  },
  {
    id: "conversion-retention-funnels",
    title: "Conversion Funnel & Retention Cohorts",
    category: "Platform Analytics",
    domain: "analytics",
    description:
      "Buyer signup-to-enquiry funnels, owner renewal cohorts, and broker response benchmarks.",
  },
  {
    id: "scheduled-bi-exports",
    title: "Scheduled BI Reports & ML Valuation",
    category: "Platform Analytics",
    domain: "analytics",
    description:
      "Automated weekly executive PDF digests and closed-transaction statistical valuation models.",
  },
];

export function LockedPlatformOpsCapabilitiesCard({
  domain = "all",
  title = "Planned, not available yet",
  description = "Modules below remain intentionally locked in Property25's Super Admin feature registry until backend services, consent workflows, and data pipelines are approved.",
}: {
  domain?: LockedPlatformOpsDomain;
  title?: string;
  description?: string;
}) {
  const items =
    domain === "all"
      ? LOCKED_PLATFORM_OPS_CAPABILITIES
      : LOCKED_PLATFORM_OPS_CAPABILITIES.filter((i) => i.domain === domain);

  return (
    <section
      aria-label={title}
      data-testid="locked-platform-ops-card"
      className="rounded-2xl border border-p25-neutral-200 bg-ivory-50/70 p-5 shadow-subtle"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-p25-neutral-200 pb-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-p25-neutral-200 bg-surface text-slate-blue-700">
              <Lock className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
            <h2 className="font-display text-base font-bold text-p25-neutral-900">
              {title}
            </h2>
          </div>
          <p className="max-w-3xl text-xs leading-relaxed text-slate-blue-700">
            {description}
          </p>
        </div>

        <Button asChild variant="outline" size="sm" className="h-8 gap-1.5 text-xs">
          <Link href="/admin/settings/features">
            <ShieldCheck className="h-3.5 w-3.5 text-burgundy-700" aria-hidden="true" />
            <span>Feature Governance</span>
          </Link>
        </Button>
      </div>

      <div
        className={cn(
          "mt-4 grid gap-3",
          items.length === 1
            ? "grid-cols-1 max-w-2xl"
            : items.length === 2
              ? "grid-cols-1 sm:grid-cols-2"
              : "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3"
        )}
      >
        {items.map((item) => (
          <div
            key={item.id}
            className="flex flex-col justify-between rounded-xl border border-p25-neutral-200 bg-surface p-4"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-blue-700">
                  {item.category}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full border border-p25-neutral-200 bg-ivory-100 px-2 py-0.5 text-[10px] font-semibold text-slate-blue-800">
                  <Lock className="h-2.5 w-2.5" aria-hidden="true" />
                  <span>Coming Soon</span>
                </span>
              </div>
              <h3 className="mt-2 font-display text-sm font-bold text-p25-neutral-900">
                {item.title}
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-blue-700">
                {item.description}
              </p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

/**
 * Neutralizes spreadsheet formula injection (=, +, -, @, tab, CR) and applies RFC-4180 CSV escaping.
 */
export function sanitizeCsvCell(value: unknown): string {
  const raw = value === null || value === undefined ? "" : String(value);
  const formulaSafe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  if (/[",\r\n]/.test(formulaSafe)) {
    return `"${formulaSafe.replaceAll('"', '""')}"`;
  }
  return formulaSafe;
}

export function buildFormulaSafeCsv(
  headers: string[],
  rows: Array<Array<string | number | boolean | null | undefined>>
): string {
  const headerLine = headers.map((h) => sanitizeCsvCell(h)).join(",");
  const bodyLines = rows.map((row) => row.map((cell) => sanitizeCsvCell(cell)).join(","));
  return [headerLine, ...bodyLines].join("\r\n");
}
