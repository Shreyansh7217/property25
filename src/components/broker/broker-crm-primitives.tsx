"use client";

import * as React from "react";
import Link from "next/link";
import Image from "next/image";
import {
  AlertCircle,
  ArrowUpRight,
  Building2,
  CalendarClock,
  Check,
  Clock,
  Copy,
  ExternalLink,
  Flame,
  Loader2,
  Lock,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  RefreshCw,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import {
  CustomerActivityTimeline,
  CustomerNotesSection,
  SiteVisitCard,
} from "@/components/broker/broker-activity-and-visits";
import { BrokerStatusBadge } from "@/components/broker/broker-dashboard-primitives";
import { getBrokerInitials } from "@/components/broker/broker-navigation-config";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  buildIstIsoTimestamp,
  formatCrmTimestampIst,
  getIstQuickFollowUpPresets,
} from "@/lib/crm/ist-calendar";
import { cn } from "@/lib/utils/cn";
import { formatIndianPrice } from "@/lib/utils/format";
import type { getBrokerLeadDetail } from "@/modules/crm/lead-crm-service";
import {
  ALLOWED_LEAD_STATUS_TRANSITIONS,
  LEAD_PRIORITIES,
  isCloseReasonRequired,
  type LeadPriorityValue,
  type LeadStatusValue,
} from "@/validations/crm";

export type BrokerLeadDetailDto = Awaited<ReturnType<typeof getBrokerLeadDetail>>;

/* ============================================================================
 * 1. Formatters & Domain Label Helpers
 * ============================================================================ */

export { formatCrmTimestampIst };

export function formatLeadIntentLabel(intent: string): string {
  switch (intent.toUpperCase()) {
    case "BUY_ENQUIRY":
      return "Buy Enquiry";
    case "RENT_ENQUIRY":
      return "Rent Enquiry";
    case "SITE_VISIT_REQUEST":
    case "SITE_VISIT":
      return "Site Visit";
    case "CALLBACK_REQUEST":
    case "CALLBACK":
      return "Callback";
    case "BROCHURE_REQUEST":
      return "Brochure";
    default:
      return intent
        .toLowerCase()
        .split("_")
        .map((part) => (part ? (part[0] ?? "").toUpperCase() + part.slice(1) : ""))
        .join(" ");
  }
}

export function formatLeadSourceLabel(source: string): string {
  switch (source.toUpperCase()) {
    case "PROPERTY_DETAIL":
      return "Property Page";
    case "SEARCH_LISTING":
      return "Search Listing";
    case "PROJECT_DETAIL":
      return "Project Page";
    case "CALLBACK_FORM":
      return "Callback Form";
    case "WHATSAPP":
      return "WhatsApp";
    case "LISTING_REQUEST":
      return "Listing Request";
    default:
      return source
        .toLowerCase()
        .split("_")
        .map((part) => (part ? (part[0] ?? "").toUpperCase() + part.slice(1) : ""))
        .join(" ");
  }
}

export function formatLeadStageLabel(status: string): string {
  switch (status.toUpperCase()) {
    case "NEW":
      return "New";
    case "CONTACTED":
      return "Contacted";
    case "QUALIFIED":
      return "Qualified";
    case "INTERESTED":
      return "Interested";
    case "SITE_VISIT_SCHEDULED":
      return "Site Visit";
    case "SITE_VISIT_COMPLETED":
      return "Visit Done";
    case "NEGOTIATION":
      return "Negotiation";
    case "CLOSED_WON":
      return "Closed Won";
    case "CLOSED_LOST":
      return "Closed Lost";
    case "NOT_INTERESTED":
      return "Not Interested";
    case "SPAM":
      return "Spam";
    default:
      return status.replaceAll("_", " ");
  }
}

export function formatPropertyAskingPrice(
  price: number | null | undefined,
  priceFrequency?: string | null
): string {
  if (!price || price <= 0) return "Price on request";
  const formatted = formatIndianPrice(price).compactFormatted;
  if (priceFrequency === "MONTHLY" || priceFrequency === "PER_MONTH") {
    return `${formatted} / mo`;
  }
  return formatted;
}

/* ============================================================================
 * 2. LeadPriorityBadge & LeadSourceBadge
 * ============================================================================ */

export function LeadPriorityBadge({
  priority,
  className,
}: {
  priority: string;
  className?: string;
}) {
  const key = priority.toUpperCase();
  const styles =
    key === "HOT"
      ? "border-destructive/25 bg-destructive/10 text-destructive"
      : key === "WARM"
        ? "border-warning/30 bg-warning/10 text-warning"
        : "border-border bg-secondary-subtle text-slate-blue-700";

  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.06em]",
        styles,
        className
      )}
    >
      {key === "HOT" ? <Flame className="h-2.5 w-2.5" aria-hidden="true" /> : null}
      <span>{key}</span>
    </span>
  );
}

export function LeadSourceBadge({
  source,
  className,
}: {
  source: string;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center whitespace-nowrap rounded-md border border-border bg-warm/70 px-2 py-0.5 text-[11px] font-medium text-slate-blue-700",
        className
      )}
    >
      {formatLeadSourceLabel(source)}
    </span>
  );
}

/* ============================================================================
 * 3. LeadIdentityCell & LeadRequirementCell (Table / Mobile Card Cells)
 * ============================================================================ */

export function LeadIdentityCell({
  name,
  intent,
  preferredContactMethod,
  isProtected = false,
  subtitle,
  href,
  onInspect,
}: {
  name: string;
  intent: string;
  preferredContactMethod: string;
  isProtected?: boolean;
  subtitle?: string | null;
  href?: string;
  onInspect?: () => void;
}) {
  const initials = getBrokerInitials(name);
  return (
    <div className="flex min-w-0 items-start gap-3">
      <span
        aria-hidden="true"
        className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-primary/15 bg-primary-subtle font-display text-xs font-bold text-primary"
      >
        {initials}
      </span>
      <div className="min-w-0">
        <div className="flex items-center gap-1.5">
          {href ? (
            <Link
              href={href}
              onClick={(e) => e.stopPropagation()}
              className="truncate text-sm font-semibold text-foreground transition-colors hover:text-primary hover:underline"
            >
              {name}
            </Link>
          ) : onInspect ? (
            <button
              type="button"
              onClick={onInspect}
              className="truncate text-left text-sm font-semibold text-foreground transition-colors hover:text-primary hover:underline"
            >
              {name}
            </button>
          ) : (
            <span className="truncate text-sm font-semibold text-foreground">{name}</span>
          )}
          {isProtected ? (
            <span
              title="Contact details protected for read-only role"
              className="inline-flex shrink-0 items-center text-muted-foreground"
            >
              <Lock className="h-3 w-3" aria-hidden="true" />
              <span className="sr-only">Protected contact</span>
            </span>
          ) : null}
        </div>
        <p className="mt-0.5 truncate text-xs text-muted-foreground">
          {formatLeadIntentLabel(intent)} · {preferredContactMethod}
        </p>
        {subtitle ? (
          <p className="mt-0.5 truncate text-[11px] text-muted-foreground/90">{subtitle}</p>
        ) : null}
      </div>
    </div>
  );
}

export function LeadRequirementCell({
  property,
}: {
  property: {
    id: string;
    title: string;
    referenceCode: string;
    city: string;
    locality: string;
    price: number;
    priceFrequency?: string | null;
  } | null;
}) {
  if (!property) {
    return <span className="text-xs text-muted-foreground">General enquiry</span>;
  }

  return (
    <div className="min-w-0">
      <p className="truncate text-xs font-semibold text-foreground" title={property.title}>
        {property.title}
      </p>
      <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
        <span className="font-semibold tabular-nums text-foreground">
          {formatPropertyAskingPrice(property.price, property.priceFrequency)}
        </span>{" "}
        · {property.locality}, {property.city}
      </p>
      <p className="mt-0.5 font-mono text-[10px] text-muted-foreground">
        {property.referenceCode}
      </p>
    </div>
  );
}

/* ============================================================================
 * 4. LockedContactState & AuthorizedContactActions (Privacy-First Contact UI)
 * ============================================================================ */

export function LockedContactState({
  reason = "Agency Staff accounts have read-only pipeline visibility. Direct buyer phone numbers and emails require Broker, Manager, or Assigned Agent permissions.",
  className,
}: {
  reason?: string;
  className?: string;
}) {
  return (
    <div
      data-contact-state="protected"
      className={cn(
        "rounded-xl border border-warning/30 bg-warning/10 p-4 text-xs",
        className
      )}
    >
      <div className="flex items-start gap-3">
        <span
          aria-hidden="true"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-warning/30 bg-surface text-warning"
        >
          <Lock className="h-4 w-4" />
        </span>
        <div className="min-w-0">
          <p className="font-semibold text-foreground">Contact details are protected</p>
          <p className="mt-1 leading-relaxed text-muted-foreground">{reason}</p>
        </div>
      </div>
    </div>
  );
}

export function AuthorizedContactActions({
  phone,
  email,
  preferredContactMethod,
  preferredCallbackTime,
  whatsappOptIn,
  consentAccepted,
  consentVersion,
  className,
}: {
  phone: string | null;
  email: string | null;
  preferredContactMethod: string;
  preferredCallbackTime?: string | null;
  whatsappOptIn: boolean;
  consentAccepted: boolean;
  consentVersion: string;
  className?: string;
}) {
  const [copiedField, setCopiedField] = React.useState<"phone" | "email" | null>(null);

  if (!phone && !email) {
    return <LockedContactState className={className} />;
  }

  async function copyValue(field: "phone" | "email", value: string) {
    try {
      if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(value);
      }
      setCopiedField(field);
      window.setTimeout(() => {
        setCopiedField((curr) => (curr === field ? null : curr));
      }, 1800);
    } catch {
      // Ignore clipboard failures in restricted frames
    }
  }

  const sanitizedWhatsAppDigits = phone ? phone.replace(/\D/g, "") : "";
  const showWhatsAppLink = Boolean(whatsappOptIn && sanitizedWhatsAppDigits.length >= 10);

  return (
    <div data-contact-state="authorized" className={cn("space-y-3", className)}>
      <div className="grid gap-2.5 sm:grid-cols-2">
        {phone ? (
          <div className="flex items-center justify-between gap-2 rounded-xl border border-border bg-warm/45 p-3">
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
                Mobile Phone
              </p>
              <p className="mt-1 truncate font-mono text-sm font-bold tabular-nums text-foreground">
                {phone}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                onClick={() => void copyValue("phone", phone)}
                aria-label="Copy phone number"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-surface text-slate-blue-700 transition-colors hover:border-primary/40 hover:text-primary"
              >
                {copiedField === "phone" ? (
                  <Check className="h-3.5 w-3.5 text-success" aria-hidden="true" />
                ) : (
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                )}
              </button>
              <a
                href={`tel:${phone}`}
                aria-label={`Call ${phone}`}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-primary/25 bg-primary-subtle text-primary transition-colors hover:bg-primary hover:text-primary-foreground"
              >
                <Phone className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </div>
          </div>
        ) : null}

        {email ? (
          <div className="flex items-center justify-between gap-2 rounded-xl border border-border bg-warm/45 p-3">
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
                Email Address
              </p>
              <p className="mt-1 truncate text-xs font-semibold text-foreground" title={email}>
                {email}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                onClick={() => void copyValue("email", email)}
                aria-label="Copy email address"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-surface text-slate-blue-700 transition-colors hover:border-primary/40 hover:text-primary"
              >
                {copiedField === "email" ? (
                  <Check className="h-3.5 w-3.5 text-success" aria-hidden="true" />
                ) : (
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                )}
              </button>
              <a
                href={`mailto:${email}`}
                aria-label={`Email ${email}`}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-surface text-slate-blue-700 transition-colors hover:border-primary/40 hover:text-primary"
              >
                <Mail className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </div>
          </div>
        ) : null}
      </div>

      {/* Explicit Consent & Channel Metadata */}
      <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
        <span className="inline-flex items-center gap-1 rounded-full border border-border bg-surface px-2.5 py-0.5 font-medium text-foreground">
          Prefers: {preferredContactMethod}
        </span>
        {preferredCallbackTime ? (
          <span className="inline-flex items-center gap-1 rounded-full border border-border bg-surface px-2.5 py-0.5 font-medium text-muted-foreground">
            <Clock className="h-3 w-3 text-slate-blue-700" aria-hidden="true" />
            {preferredCallbackTime}
          </span>
        ) : null}
        <span
          className={cn(
            "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 font-medium",
            whatsappOptIn
              ? "border-success/25 bg-success/10 text-success"
              : "border-border bg-surface-muted text-muted-foreground"
          )}
        >
          WhatsApp Opt-In: {whatsappOptIn ? "Yes" : "No"}
        </span>
        <span className="inline-flex items-center gap-1 rounded-full border border-border bg-surface px-2.5 py-0.5 font-medium text-muted-foreground">
          <ShieldCheck className="h-3 w-3 text-success" aria-hidden="true" />
          Consent {consentVersion}: {consentAccepted ? "Accepted" : "No"}
        </span>
        {showWhatsAppLink ? (
          <a
            href={`https://wa.me/${sanitizedWhatsAppDigits}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 rounded-full border border-success/30 bg-success/10 px-2.5 py-0.5 font-semibold text-success transition-colors hover:bg-success hover:text-white"
          >
            <MessageCircle className="h-3 w-3" aria-hidden="true" />
            <span>Open WhatsApp</span>
          </a>
        ) : null}
      </div>

      {copiedField ? (
        <p role="status" aria-live="polite" className="text-[11px] font-semibold text-success">
          {copiedField === "phone" ? "Phone number copied to clipboard." : "Email copied to clipboard."}
        </p>
      ) : null}
    </div>
  );
}

/* ============================================================================
 * 5. LeadAssociatedPropertyCard
 * ============================================================================ */

export function LeadAssociatedPropertyCard({
  property,
}: {
  property: {
    id: string;
    slug: string;
    referenceCode: string;
    title: string;
    price: number;
    priceFrequency?: string | null;
    status?: string;
    city: string;
    locality: string;
    coverImageUrl?: string | null;
  };
}) {
  return (
    <div className="flex flex-col justify-between gap-3 rounded-xl border border-border bg-warm/45 p-3.5 sm:flex-row sm:items-center">
      <div className="flex min-w-0 items-center gap-3">
        <div className="relative h-14 w-20 shrink-0 overflow-hidden rounded-lg border border-border bg-surface-muted">
          {property.coverImageUrl ? (
            <Image
              src={property.coverImageUrl}
              alt={property.title}
              fill
              unoptimized
              sizes="80px"
              className="object-cover"
            />
          ) : (
            <div className="flex h-full items-center justify-center text-slate-blue-700/60">
              <Building2 className="h-4 w-4" aria-hidden="true" />
            </div>
          )}
        </div>
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-1.5">
            {property.status ? <BrokerStatusBadge status={property.status} /> : null}
            <span className="font-mono text-[10px] text-muted-foreground">
              {property.referenceCode}
            </span>
          </div>
          <p className="truncate text-xs font-semibold text-foreground">{property.title}</p>
          <p className="truncate text-[11px] text-muted-foreground">
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-3 w-3 shrink-0" aria-hidden="true" />
              {property.locality}, {property.city}
            </span>{" "}
            ·{" "}
            <strong className="font-semibold tabular-nums text-foreground">
              {formatPropertyAskingPrice(property.price, property.priceFrequency)}
            </strong>
          </p>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-1.5">
        <Button asChild size="compact" variant="outline" className="h-8 px-2.5 text-xs">
          <Link href={`/dashboard/broker/properties/${property.id}`}>Manage</Link>
        </Button>
        <Button asChild size="compact" variant="ghost" className="h-8 gap-1 px-2.5 text-xs text-primary">
          <Link href={`/property/${property.slug}`}>
            <span>Public</span>
            <ExternalLink className="h-3 w-3" aria-hidden="true" />
          </Link>
        </Button>
      </div>
    </div>
  );
}

/* ============================================================================
 * 6. Layout-Matched LeadTableSkeleton & LeadDetailSkeleton
 * ============================================================================ */

export function LeadTableSkeleton({ rows = 6 }: { rows?: number }) {
  return (
    <div
      aria-busy="true"
      aria-label="Loading broker leads"
      className="overflow-hidden rounded-2xl border border-border bg-surface shadow-subtle"
    >
      <div className="grid grid-cols-12 gap-3 border-b border-border bg-warm/50 px-5 py-3">
        <div className="col-span-3 h-3 rounded bg-surface-muted motion-safe:animate-pulse" />
        <div className="col-span-3 h-3 rounded bg-surface-muted motion-safe:animate-pulse" />
        <div className="col-span-2 h-3 rounded bg-surface-muted motion-safe:animate-pulse" />
        <div className="col-span-2 h-3 rounded bg-surface-muted motion-safe:animate-pulse" />
        <div className="col-span-2 h-3 rounded bg-surface-muted motion-safe:animate-pulse" />
      </div>
      <div className="divide-y divide-border">
        {Array.from({ length: rows }, (_, i) => (
          <div key={i} className="grid grid-cols-12 items-center gap-3 px-5 py-4">
            <div className="col-span-3 flex items-center gap-3">
              <div className="h-9 w-9 shrink-0 rounded-xl bg-surface-muted motion-safe:animate-pulse" />
              <div className="flex-1 space-y-1.5">
                <div className="h-3.5 w-32 max-w-full rounded bg-surface-muted motion-safe:animate-pulse" />
                <div className="h-2.5 w-24 max-w-full rounded bg-surface-muted motion-safe:animate-pulse" />
              </div>
            </div>
            <div className="col-span-3 space-y-1.5">
              <div className="h-3.5 w-40 max-w-full rounded bg-surface-muted motion-safe:animate-pulse" />
              <div className="h-2.5 w-28 max-w-full rounded bg-surface-muted motion-safe:animate-pulse" />
            </div>
            <div className="col-span-2 flex gap-1.5">
              <div className="h-5 w-16 rounded-full bg-surface-muted motion-safe:animate-pulse" />
              <div className="h-5 w-12 rounded-full bg-surface-muted motion-safe:animate-pulse" />
            </div>
            <div className="col-span-2">
              <div className="h-3.5 w-24 max-w-full rounded bg-surface-muted motion-safe:animate-pulse" />
            </div>
            <div className="col-span-2 flex justify-end">
              <div className="h-8 w-20 rounded-lg bg-surface-muted motion-safe:animate-pulse" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function LeadDetailSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading lead details" className="space-y-5 p-6">
      <div className="flex items-center gap-3">
        <div className="h-12 w-12 shrink-0 rounded-xl bg-surface-muted motion-safe:animate-pulse" />
        <div className="flex-1 space-y-2">
          <div className="h-5 w-44 rounded bg-surface-muted motion-safe:animate-pulse" />
          <div className="h-3 w-64 max-w-full rounded bg-surface-muted motion-safe:animate-pulse" />
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="h-20 rounded-xl bg-surface-muted motion-safe:animate-pulse" />
        <div className="h-20 rounded-xl bg-surface-muted motion-safe:animate-pulse" />
      </div>
      <div className="h-28 rounded-xl bg-surface-muted motion-safe:animate-pulse" />
      <div className="h-24 rounded-xl bg-surface-muted motion-safe:animate-pulse" />
    </div>
  );
}

/* ============================================================================
 * 7. BrokerLeadDetailDrawer — Attio-Grade Slide-Over Quick Inspection Drawer
 * ============================================================================ */

export interface BrokerLeadDetailDrawerProps {
  leadId: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Optional custom loader for tests & dev showroom preview */
  onLoadDetail?: (leadId: string, signal: AbortSignal) => Promise<BrokerLeadDetailDto>;
  /** Called after any status, priority, or note update so parent table syncs */
  onLeadMutated?: () => void;
}

export function BrokerLeadDetailDrawer({
  leadId,
  open,
  onOpenChange,
  onLoadDetail,
  onLeadMutated,
}: BrokerLeadDetailDrawerProps) {
  const [detail, setDetail] = React.useState<BrokerLeadDetailDto | null>(null);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [activeTab, setActiveTab] = React.useState<"overview" | "schedule" | "notes" | "activity">(
    "overview"
  );
  const [mutating, setMutating] = React.useState(false);
  const [feedback, setFeedback] = React.useState<{ type: "success" | "error"; text: string } | null>(
    null
  );

  const [targetStatus, setTargetStatus] = React.useState<string>("");
  const [closeReason, setCloseReason] = React.useState("");
  const [fuDate, setFuDate] = React.useState("");
  const [fuTime, setFuTime] = React.useState("10:00");
  const [fuNote, setFuNote] = React.useState("");

  const requestSeqRef = React.useRef(0);

  const loadLead = React.useCallback(
    async (targetId: string, preserveTab = false) => {
      const seq = ++requestSeqRef.current;
      const controller = new AbortController();
      if (!preserveTab) {
        setLoading(true);
        setDetail(null);
        setActiveTab("overview");
      }
      setError(null);
      setFeedback(null);
      setCloseReason("");

      try {
        let data: BrokerLeadDetailDto;
        if (onLoadDetail) {
          data = await onLoadDetail(targetId, controller.signal);
        } else {
          const res = await fetch(`/api/broker/leads/${encodeURIComponent(targetId)}`, {
            cache: "no-store",
            signal: controller.signal,
          });
          if (!res.ok) {
            throw new Error(
              res.status === 403
                ? "You do not have permission to view this lead."
                : "Unable to load lead details right now."
            );
          }
          data = (await res.json()) as BrokerLeadDetailDto;
        }
        if (seq !== requestSeqRef.current) return;
        setDetail(data);
        const allowed = ALLOWED_LEAD_STATUS_TRANSITIONS[data.status] ?? [];
        setTargetStatus(allowed[0] ?? data.status);
        const presets = getIstQuickFollowUpPresets();
        if (presets[0] && !fuDate) {
          setFuDate(presets[0].dateKey);
          setFuTime(presets[0].time);
        }
      } catch (err) {
        if ((err as Error)?.name === "AbortError" || seq !== requestSeqRef.current) return;
        setError(err instanceof Error ? err.message : "Could not load lead details.");
      } finally {
        if (seq === requestSeqRef.current) setLoading(false);
      }
    },
    [onLoadDetail, fuDate]
  );

  React.useEffect(() => {
    if (open && leadId) {
      void loadLead(leadId);
    } else if (!open) {
      requestSeqRef.current += 1;
    }
  }, [open, leadId, loadLead]);

  async function patchDrawerLead(body: Record<string, unknown>, successText: string) {
    if (!detail) return;
    setMutating(true);
    setFeedback(null);
    try {
      const res = await fetch(`/api/broker/leads/${encodeURIComponent(detail.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setFeedback({
          type: "error",
          text: json?.message ?? json?.error ?? "Unable to update lead.",
        });
        return;
      }
      await loadLead(detail.id, true);
      setFeedback({ type: "success", text: successText });
      onLeadMutated?.();
    } catch {
      setFeedback({ type: "error", text: "Network error while saving lead update." });
    } finally {
      setMutating(false);
    }
  }

  async function createDrawerNote(content: string): Promise<boolean> {
    if (!detail) return false;
    setMutating(true);
    setFeedback(null);
    try {
      const res = await fetch(`/api/broker/leads/${encodeURIComponent(detail.id)}/notes`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setFeedback({ type: "error", text: json?.message ?? json?.error ?? "Unable to save internal note." });
        return false;
      }
      await loadLead(detail.id, true);
      setActiveTab("notes");
      setFeedback({ type: "success", text: "Internal agency note saved." });
      onLeadMutated?.();
      return true;
    } catch {
      setFeedback({ type: "error", text: "Network error while saving note." });
      return false;
    } finally {
      setMutating(false);
    }
  }

  async function editDrawerNote(noteId: string, content: string): Promise<boolean> {
    if (!detail) return false;
    setMutating(true);
    setFeedback(null);
    try {
      const res = await fetch(`/api/broker/leads/${encodeURIComponent(detail.id)}/notes`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ noteId, content }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setFeedback({ type: "error", text: json?.message ?? json?.error ?? "Unable to update note." });
        return false;
      }
      await loadLead(detail.id, true);
      setFeedback({ type: "success", text: "Internal note updated." });
      onLeadMutated?.();
      return true;
    } catch {
      setFeedback({ type: "error", text: "Network error while editing note." });
      return false;
    } finally {
      setMutating(false);
    }
  }

  async function scheduleDrawerFollowUp(e: React.FormEvent) {
    e.preventDefault();
    if (!detail) return;
    const dueIso = buildIstIsoTimestamp(fuDate, fuTime);
    if (!dueIso) {
      setFeedback({ type: "error", text: "Select a valid follow-up date and time (IST)." });
      return;
    }
    setMutating(true);
    setFeedback(null);
    try {
      const res = await fetch(`/api/broker/leads/${encodeURIComponent(detail.id)}/follow-ups`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dueAt: dueIso, note: fuNote.trim() || null }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setFeedback({ type: "error", text: json?.message ?? json?.error ?? "Unable to schedule follow-up." });
        return;
      }
      setFuNote("");
      await loadLead(detail.id, true);
      setFeedback({ type: "success", text: "Follow-up scheduled (IST reminder queued)." });
      onLeadMutated?.();
    } catch {
      setFeedback({ type: "error", text: "Network error scheduling follow-up." });
    } finally {
      setMutating(false);
    }
  }

  async function actDrawerFollowUp(
    followUpId: string,
    action: "COMPLETE" | "CANCEL"
  ) {
    if (!detail) return;
    setMutating(true);
    setFeedback(null);
    try {
      const res = await fetch(
        `/api/broker/leads/${encodeURIComponent(detail.id)}/follow-ups/${encodeURIComponent(followUpId)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action }),
        }
      );
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setFeedback({ type: "error", text: json?.message ?? json?.error ?? "Unable to update follow-up." });
        return;
      }
      await loadLead(detail.id, true);
      setFeedback({
        type: "success",
        text: action === "COMPLETE" ? "Follow-up marked completed." : "Follow-up cancelled.",
      });
      onLeadMutated?.();
    } catch {
      setFeedback({ type: "error", text: "Network error updating follow-up." });
    } finally {
      setMutating(false);
    }
  }

  async function respondDrawerVisit(
    visitId: string,
    action: "CONFIRM" | "RESCHEDULE" | "DECLINE" | "COMPLETE" | "CANCEL" | "NO_SHOW",
    extra?: { scheduledAt?: string; note?: string }
  ) {
    if (!detail) return;
    setMutating(true);
    setFeedback(null);
    try {
      const res = await fetch(`/api/broker/site-visits/${encodeURIComponent(visitId)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          ...(extra?.scheduledAt ? { scheduledAt: extra.scheduledAt } : {}),
          agentNotes: extra?.note?.trim() || null,
          outcomeNote: extra?.note?.trim() || null,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setFeedback({ type: "error", text: json?.message ?? json?.error ?? "Unable to update site visit." });
        return;
      }
      await loadLead(detail.id, true);
      setFeedback({ type: "success", text: `Site visit updated (${action.toLowerCase()}).` });
      onLeadMutated?.();
    } catch {
      setFeedback({ type: "error", text: "Network error updating site visit." });
    } finally {
      setMutating(false);
    }
  }

  const allowedTransitions = detail ? ALLOWED_LEAD_STATUS_TRANSITIONS[detail.status] ?? [] : [];

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        closeLabel="Close lead details"
        className="property25-theme property25-broker-shell flex w-full flex-col gap-0 p-0 sm:max-w-[560px]"
      >
        <SheetTitle className="sr-only">
          {detail ? `${detail.contact.fullName} lead details` : "Lead details drawer"}
        </SheetTitle>
        <SheetDescription className="sr-only">
          Inspect buyer requirements, contact permissions, status transitions, and notes.
        </SheetDescription>

        {loading ? (
          <LeadDetailSkeleton />
        ) : error ? (
          <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
            <AlertCircle className="h-8 w-8 text-destructive" aria-hidden="true" />
            <p className="mt-3 text-sm font-semibold text-foreground">{error}</p>
            {leadId ? (
              <Button
                type="button"
                variant="outline"
                size="compact"
                className="mt-4 gap-1.5"
                onClick={() => void loadLead(leadId)}
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                Retry
              </Button>
            ) : null}
          </div>
        ) : detail ? (
          <>
            {/* Sticky Drawer Header */}
            <div className="shrink-0 border-b border-border bg-surface px-5 py-4 pr-14">
              <div className="flex items-start gap-3">
                <span
                  aria-hidden="true"
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-primary/20 bg-primary-subtle font-display text-sm font-bold text-primary"
                >
                  {getBrokerInitials(detail.contact.fullName)}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <h2 className="truncate font-display text-lg font-bold text-foreground">
                      {detail.contact.fullName}
                    </h2>
                    <BrokerStatusBadge
                      status={detail.status}
                      customLabel={formatLeadStageLabel(detail.status)}
                    />
                    <LeadPriorityBadge priority={detail.priority} />
                  </div>
                  <p suppressHydrationWarning className="mt-1 text-xs text-muted-foreground">
                    {formatLeadSourceLabel(detail.source)} · Received{" "}
                    {formatCrmTimestampIst(detail.createdAt, true)} IST
                  </p>
                </div>
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs">
                  {detail.assignedAgent ? (
                    <Badge variant="outline" className="gap-1 bg-warm/70 text-[11px]">
                      <UserCheck className="h-3 w-3 text-primary" aria-hidden="true" />
                      {detail.assignedAgent.fullName}
                    </Badge>
                  ) : (
                    <Badge variant="outline" className="text-[11px] text-muted-foreground">
                      Unassigned
                    </Badge>
                  )}
                </div>

                <Button asChild size="compact" variant="outline" className="h-8 gap-1 text-xs">
                  <Link href={`/dashboard/broker/leads/${detail.id}`}>
                    <span>Full Workspace</span>
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </Button>
              </div>

              {/* Drawer Section Tabs */}
              <div
                role="tablist"
                aria-label="Lead detail sections"
                className="mt-3.5 flex items-center gap-1 border-t border-border pt-2.5"
              >
                {(
                  [
                    { id: "overview", label: "Overview" },
                    {
                      id: "schedule",
                      label: `Schedule (${detail.followUps.length + detail.siteVisits.length})`,
                    },
                    { id: "notes", label: `Notes (${detail.notes.length})` },
                    { id: "activity", label: `Activity (${detail.activities.length})` },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={activeTab === tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={cn(
                      "rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors",
                      activeTab === tab.id
                        ? "bg-primary-subtle text-primary"
                        : "text-muted-foreground hover:bg-warm hover:text-foreground"
                    )}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5 text-xs">
              {feedback ? (
                <div
                  role={feedback.type === "error" ? "alert" : "status"}
                  className={cn(
                    "rounded-xl border px-3.5 py-2.5 text-xs font-medium",
                    feedback.type === "error"
                      ? "border-destructive/30 bg-destructive/10 text-destructive"
                      : "border-success/30 bg-success/10 text-success"
                  )}
                >
                  {feedback.text}
                </div>
              ) : null}

              {activeTab === "overview" ? (
                <>
                  {/* Contact Access Card */}
                  <section aria-label="Contact access" className="space-y-2">
                    <h3 className="text-[11px] font-bold uppercase tracking-[0.14em] text-muted-foreground">
                      Contact Access
                    </h3>
                    <AuthorizedContactActions
                      phone={detail.contact.phone}
                      email={detail.contact.email}
                      preferredContactMethod={detail.contact.preferredContactMethod}
                      preferredCallbackTime={detail.contact.preferredCallbackTime}
                      whatsappOptIn={detail.contact.whatsappOptIn}
                      consentAccepted={detail.contact.consentAccepted}
                      consentVersion={detail.contact.consentVersion}
                    />
                  </section>

                  {/* Customer Requirement Profile */}
                  <section aria-label="Customer requirements" className="space-y-2.5">
                    <h3 className="text-[11px] font-bold uppercase tracking-[0.14em] text-muted-foreground">
                      Customer Requirement Profile
                    </h3>
                    <dl className="grid grid-cols-2 gap-x-4 gap-y-3 rounded-xl border border-border bg-surface p-4">
                      <div>
                        <dt className="text-[11px] text-muted-foreground">Enquiry Intent</dt>
                        <dd className="mt-0.5 font-semibold text-foreground">
                          {formatLeadIntentLabel(detail.contact.intent)}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[11px] text-muted-foreground">Budget Note</dt>
                        <dd className="mt-0.5 font-semibold text-foreground">
                          {detail.budgetNote || "Not specified"}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[11px] text-muted-foreground">Preferred Locality</dt>
                        <dd className="mt-0.5 font-semibold text-foreground">
                          {detail.preferredLocality ||
                            detail.property?.locality ||
                            "Not specified"}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[11px] text-muted-foreground">Timeline</dt>
                        <dd className="mt-0.5 font-semibold text-foreground">
                          {detail.timelineNote || "Not specified"}
                        </dd>
                      </div>
                      <div className="col-span-2">
                        <dt className="text-[11px] text-muted-foreground">Financing Readiness</dt>
                        <dd className="mt-0.5 font-semibold text-foreground">
                          {detail.financingStatus || "Not specified"}
                        </dd>
                      </div>
                    </dl>

                    <div className="rounded-xl border border-border bg-warm/45 p-3.5">
                      <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
                        Customer Message
                      </p>
                      <p className="mt-1.5 whitespace-pre-wrap leading-relaxed text-foreground">
                        {detail.contact.message || "No additional message included."}
                      </p>
                    </div>
                  </section>

                  {/* Associated Property */}
                  {detail.property ? (
                    <section aria-label="Associated property" className="space-y-2">
                      <h3 className="text-[11px] font-bold uppercase tracking-[0.14em] text-muted-foreground">
                        Associated Property
                      </h3>
                      <LeadAssociatedPropertyCard property={detail.property} />
                    </section>
                  ) : null}

                  {/* Quick Stage & Priority Management */}
                  {detail.canEdit ? (
                    <section
                      aria-label="Quick stage and priority update"
                      className="space-y-3 rounded-xl border border-border bg-surface p-4"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-[11px] font-bold uppercase tracking-[0.14em] text-muted-foreground">
                          Lead Stage &amp; Priority
                        </h3>
                        <span className="font-mono text-[10px] text-muted-foreground">
                          v{detail.version}
                        </span>
                      </div>

                      <div className="grid grid-cols-3 gap-1.5">
                        {LEAD_PRIORITIES.map((prio: LeadPriorityValue) => (
                          <Button
                            key={prio}
                            type="button"
                            size="compact"
                            disabled={mutating}
                            variant={detail.priority === prio ? "default" : "outline"}
                            className="h-8 text-xs"
                            onClick={() =>
                              void patchDrawerLead(
                                {
                                  action: "PRIORITY",
                                  priority: prio,
                                  expectedVersion: detail.version,
                                },
                                `Priority updated to ${prio}.`
                              )
                            }
                          >
                            {prio}
                          </Button>
                        ))}
                      </div>

                      {allowedTransitions.length > 0 ? (
                        <div className="space-y-2 border-t border-border pt-3">
                          <label
                            htmlFor="drawer-stage-select"
                            className="block text-[11px] font-semibold text-foreground"
                          >
                            Move Pipeline Stage
                          </label>
                          <select
                            id="drawer-stage-select"
                            value={targetStatus}
                            disabled={mutating}
                            onChange={(e) => setTargetStatus(e.target.value)}
                            className="h-9 w-full rounded-lg border border-border bg-surface px-3 text-xs text-foreground focus:border-primary focus:outline-none"
                          >
                            {allowedTransitions.map((st) => (
                              <option key={st} value={st}>
                                {formatLeadStageLabel(st)}
                              </option>
                            ))}
                          </select>

                          {isCloseReasonRequired(targetStatus as LeadStatusValue) ? (
                            <input
                              type="text"
                              value={closeReason}
                              onChange={(e) => setCloseReason(e.target.value)}
                              placeholder="Reason required to close or mark spam"
                              className="h-9 w-full rounded-lg border border-border bg-surface px-3 text-xs text-foreground focus:border-primary focus:outline-none"
                            />
                          ) : null}

                          <Button
                            type="button"
                            size="compact"
                            className="h-9 w-full"
                            disabled={
                              mutating ||
                              (isCloseReasonRequired(targetStatus as LeadStatusValue) &&
                                closeReason.trim().length < 3)
                            }
                            onClick={() =>
                              void patchDrawerLead(
                                {
                                  action: "STATUS",
                                  status: targetStatus,
                                  reason: closeReason.trim() || null,
                                  expectedVersion: detail.version,
                                },
                                `Stage updated to ${formatLeadStageLabel(targetStatus)}.`
                              )
                            }
                          >
                            {mutating ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                            ) : (
                              "Update Stage"
                            )}
                          </Button>
                        </div>
                      ) : (
                        <p className="border-t border-border pt-2.5 text-[11px] text-muted-foreground">
                          Terminal stage reached ({formatLeadStageLabel(detail.status)}).
                        </p>
                      )}
                    </section>
                  ) : null}

                  {/* Follow-Up & Site Visit Snapshot */}
                  <section className="grid gap-3 sm:grid-cols-2">
                    <div className="rounded-xl border border-border bg-surface p-3.5">
                      <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
                        <Clock className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                        Follow-Ups ({detail.followUps.length})
                      </p>
                      <p suppressHydrationWarning className="mt-1.5 font-semibold text-foreground">
                        {detail.nextFollowUpAt
                          ? `Next: ${formatCrmTimestampIst(detail.nextFollowUpAt)} IST`
                          : "No pending follow-up"}
                      </p>
                    </div>
                    <div className="rounded-xl border border-border bg-surface p-3.5">
                      <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
                        <CalendarClock className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
                        Site Visits ({detail.siteVisits.length})
                      </p>
                      <p className="mt-1.5 font-semibold text-foreground">
                        {detail.siteVisits[0]
                          ? `${detail.siteVisits[0].status.replaceAll("_", " ")}`
                          : "No site visits yet"}
                      </p>
                    </div>
                  </section>
                </>
              ) : activeTab === "schedule" ? (
                <div className="space-y-5">
                  {/* Inline Follow-Up Scheduling & List */}
                  <section className="space-y-3">
                    <h3 className="text-[11px] font-bold uppercase tracking-[0.14em] text-muted-foreground">
                      Follow-Ups ({detail.followUps.length})
                    </h3>
                    {detail.canEdit ? (
                      <form
                        onSubmit={scheduleDrawerFollowUp}
                        className="space-y-2 rounded-xl border border-border bg-warm/40 p-3"
                      >
                        <div className="grid grid-cols-2 gap-2">
                          <input
                            type="date"
                            required
                            value={fuDate}
                            onChange={(e) => setFuDate(e.target.value)}
                            aria-label="Follow-up date (IST)"
                            className="h-9 rounded-lg border border-border bg-surface px-2.5 text-xs"
                          />
                          <input
                            type="time"
                            required
                            value={fuTime}
                            onChange={(e) => setFuTime(e.target.value)}
                            aria-label="Follow-up time (IST)"
                            className="h-9 rounded-lg border border-border bg-surface px-2.5 text-xs"
                          />
                        </div>
                        <input
                          type="text"
                          value={fuNote}
                          onChange={(e) => setFuNote(e.target.value)}
                          placeholder="Call agenda or reminder note…"
                          className="h-9 w-full rounded-lg border border-border bg-surface px-2.5 text-xs"
                        />
                        <Button
                          type="submit"
                          size="compact"
                          disabled={mutating || !fuDate}
                          className="h-8 w-full"
                        >
                          Schedule Follow-Up (IST)
                        </Button>
                      </form>
                    ) : null}

                    {detail.followUps.length === 0 ? (
                      <p className="rounded-xl border border-dashed border-border bg-warm/30 px-4 py-5 text-center text-muted-foreground">
                        No follow-ups scheduled for this lead.
                      </p>
                    ) : (
                      <div className="space-y-2">
                        {detail.followUps.map((fu) => (
                          <div
                            key={fu.id}
                            className="rounded-xl border border-border bg-surface p-3"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <BrokerStatusBadge status={fu.status} />
                              <span
                                suppressHydrationWarning
                                className="font-semibold tabular-nums text-foreground"
                              >
                                {formatCrmTimestampIst(fu.dueAt, true)} IST
                              </span>
                            </div>
                            {fu.note ? (
                              <p className="mt-1.5 text-foreground">{fu.note}</p>
                            ) : null}
                            {detail.canEdit && fu.status === "PENDING" ? (
                              <div className="mt-2 flex items-center gap-1.5 border-t border-border pt-2">
                                <Button
                                  type="button"
                                  size="compact"
                                  variant="outline"
                                  disabled={mutating}
                                  onClick={() => void actDrawerFollowUp(fu.id, "COMPLETE")}
                                  className="h-7 px-2.5 text-[11px]"
                                >
                                  Complete
                                </Button>
                                <Button
                                  type="button"
                                  size="compact"
                                  variant="ghost"
                                  disabled={mutating}
                                  onClick={() => void actDrawerFollowUp(fu.id, "CANCEL")}
                                  className="h-7 px-2 text-[11px] text-destructive"
                                >
                                  Cancel
                                </Button>
                              </div>
                            ) : null}
                          </div>
                        ))}
                      </div>
                    )}
                  </section>

                  {/* Site Visits */}
                  <section className="space-y-2.5">
                    <h3 className="text-[11px] font-bold uppercase tracking-[0.14em] text-muted-foreground">
                      Site Visits ({detail.siteVisits.length})
                    </h3>
                    {detail.siteVisits.length === 0 ? (
                      <p className="rounded-xl border border-dashed border-border bg-warm/30 px-4 py-5 text-center text-muted-foreground">
                        No site visits requested yet.
                      </p>
                    ) : (
                      <div className="space-y-2.5">
                        {detail.siteVisits.map((visit) => (
                          <SiteVisitCard
                            key={visit.id}
                            visit={visit}
                            customerName={detail.contact.fullName}
                            property={detail.property}
                            canEdit={detail.canEdit}
                            busy={mutating}
                            onRespond={respondDrawerVisit}
                          />
                        ))}
                      </div>
                    )}
                  </section>
                </div>
              ) : activeTab === "notes" ? (
                <CustomerNotesSection
                  notes={detail.notes}
                  canEdit={detail.canEdit}
                  busy={mutating}
                  onCreateNote={createDrawerNote}
                  onEditNote={editDrawerNote}
                />
              ) : (
                <CustomerActivityTimeline
                  activities={detail.activities}
                  maxHeightClass="max-h-none"
                />
              )}
            </div>
          </>
        ) : null}
      </SheetContent>
    </Sheet>
  );
}
