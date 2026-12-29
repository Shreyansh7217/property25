"use client";

import * as React from "react";
import Link from "next/link";
import Image from "next/image";
import {
  Building2,
  CalendarClock,
  Check,
  CheckCircle2,
  Clock3,
  Copy,
  Edit3,
  ExternalLink,
  History,
  Info,
  Loader2,
  Mail,
  MapPin,
  MessageCircle,
  MessageSquareText,
  MoreHorizontal,
  Phone,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import {
  buildDefaultWhatsAppDraft,
  buildMailtoHref,
  buildOwnerEnquiryTimeline,
  buildTelHref,
  buildWhatsAppHref,
  formatIstCompact,
  formatIstDateBlock,
  getBuyerInitials,
  getEnquirySourceLabel,
  getOwnerEnquiryIntentLabel,
  getOwnerEnquiryStatusMeta,
  getPreferredChannelLabel,
  getSiteVisitStatusMeta,
  OWNER_STATUS_UPDATE_OPTIONS,
  type OwnerEnquiryPropertyOption,
  type OwnerEnquiryRecord,
  type OwnerEnquirySiteVisitRecord,
} from "@/components/owner/owner-enquiry-helpers";
import { PropertyStatusBadge } from "@/components/property/property-status-badge";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  buildIstIsoTimestamp,
  getIstDateKey,
  getIstQuickFollowUpPresets,
  splitIsoToIstDateAndTime,
} from "@/lib/crm/ist-calendar";
import { ownerVisitDecisionProblem } from "@/lib/crm/visit-transitions";
import { cn } from "@/lib/utils/cn";
import { formatIndianPrice } from "@/lib/utils/format";
import type { ListingStatusValue } from "@/validations/property";
import { needsOriginalPhoto } from "@/lib/media/media-utils";

export interface OwnerEnquiryDetailPanelProps {
  enquiry: OwnerEnquiryRecord;
  property: OwnerEnquiryPropertyOption | null;
  allowOwnerFollowUps: boolean;
  actionBusy: boolean;
  onRunAction: (
    enquiryId: string,
    payload: Record<string, unknown>,
    successMessage: string
  ) => Promise<boolean>;
  /** Optional mobile sheet close callback when clicking a property link */
  onNavigate?: () => void;
  /** Compact padding tweak when rendered inside a full-screen mobile sheet */
  inSheet?: boolean;
}

export function OwnerEnquiryDetailPanel({
  enquiry,
  property,
  allowOwnerFollowUps,
  actionBusy,
  onRunAction,
  onNavigate,
  inSheet = false,
}: OwnerEnquiryDetailPanelProps) {
  const statusMeta = getOwnerEnquiryStatusMeta(enquiry.status);
  const intentLabel = getOwnerEnquiryIntentLabel(enquiry.intent);

  const [nextStatus, setNextStatus] = React.useState<string>(() => {
    const matching = OWNER_STATUS_UPDATE_OPTIONS.find((opt) => opt.value === enquiry.status);
    return matching ? matching.value : "CONTACTED";
  });
  const [closeReason, setCloseReason] = React.useState("");
  const [followUpDate, setFollowUpDate] = React.useState("");
  const [followUpTime, setFollowUpTime] = React.useState("11:00");
  const [followUpNote, setFollowUpNote] = React.useState("");
  const [copiedField, setCopiedField] = React.useState<"phone" | "email" | null>(null);
  const [menuOpen, setMenuOpen] = React.useState(false);

  // WhatsApp reviewable draft dialog (never auto-sends, never fabricates sent status)
  const [whatsAppOpen, setWhatsAppOpen] = React.useState(false);
  const [whatsAppDraft, setWhatsAppDraft] = React.useState("");

  // Site visit dialogs (Reschedule, Decline, Mark Completed)
  const [rescheduleVisit, setRescheduleVisit] =
    React.useState<OwnerEnquirySiteVisitRecord | null>(null);
  const [rescheduleDate, setRescheduleDate] = React.useState("");
  const [rescheduleTime, setRescheduleTime] = React.useState("11:00");
  const [rescheduleNote, setRescheduleNote] = React.useState("");

  const [declineVisit, setDeclineVisit] =
    React.useState<OwnerEnquirySiteVisitRecord | null>(null);
  const [declineNote, setDeclineNote] = React.useState("");

  const [completeVisit, setCompleteVisit] =
    React.useState<OwnerEnquirySiteVisitRecord | null>(null);

  // Reset form drafts whenever selected enquiry changes
  React.useEffect(() => {
    const matching = OWNER_STATUS_UPDATE_OPTIONS.find((opt) => opt.value === enquiry.status);
    setNextStatus(matching ? matching.value : "CONTACTED");
    setCloseReason("");
    setFollowUpNote("");
    if (enquiry.nextFollowUpAt) {
      const parts = splitIsoToIstDateAndTime(enquiry.nextFollowUpAt);
      setFollowUpDate(parts.dateKey);
      setFollowUpTime(parts.time);
    } else {
      setFollowUpDate("");
      setFollowUpTime("11:00");
    }
    setWhatsAppDraft(buildDefaultWhatsAppDraft(enquiry.senderDisplayName, enquiry.propertyTitle));
    setCopiedField(null);
  }, [enquiry.id, enquiry.status, enquiry.nextFollowUpAt, enquiry.senderDisplayName, enquiry.propertyTitle]);

  const quickPresets = React.useMemo(() => getIstQuickFollowUpPresets(), []);
  const timeline = React.useMemo(() => buildOwnerEnquiryTimeline(enquiry), [enquiry]);

  const telHref = buildTelHref(enquiry.senderPhone);
  const mailtoHref = buildMailtoHref(
    enquiry.senderEmail,
    enquiry.propertyTitle,
    enquiry.senderDisplayName
  );
  const whatsAppPreviewHref = buildWhatsAppHref(enquiry.senderPhone, whatsAppDraft);
  const hasAuthorizedDirectContact = Boolean(enquiry.senderPhone || enquiry.senderEmail);

  const selectedStatusOption = OWNER_STATUS_UPDATE_OPTIONS.find(
    (opt) => opt.value === nextStatus
  );
  const requiresCloseReason = Boolean(selectedStatusOption?.requiresReason);
  const canSubmitStatus =
    !actionBusy && (!requiresCloseReason || closeReason.trim().length >= 3);

  const followUpIso = React.useMemo(
    () => (followUpDate && followUpTime ? buildIstIsoTimestamp(followUpDate, followUpTime) : null),
    [followUpDate, followUpTime]
  );

  const rescheduleIso = React.useMemo(
    () =>
      rescheduleDate && rescheduleTime
        ? buildIstIsoTimestamp(rescheduleDate, rescheduleTime)
        : null,
    [rescheduleDate, rescheduleTime]
  );

  async function handleCopy(value: string, field: "phone" | "email") {
    try {
      if (typeof navigator !== "undefined" && navigator.clipboard) {
        await navigator.clipboard.writeText(value);
        setCopiedField(field);
        window.setTimeout(() => {
          setCopiedField((prev) => (prev === field ? null : prev));
        }, 2000);
      }
    } catch {
      // Silently ignore clipboard restrictions
    }
  }

  function openRescheduleDialog(visit: OwnerEnquirySiteVisitRecord) {
    const parts = splitIsoToIstDateAndTime(visit.scheduledAt);
    setRescheduleVisit(visit);
    setRescheduleDate(parts.dateKey);
    setRescheduleTime(parts.time);
    setRescheduleNote(visit.agentNotes ?? "");
  }

  const isRental =
    property?.purposeCode === "RENT" || property?.purposeCode === "LEASE";
  const formattedPrice =
    property?.price && property.price > 0
      ? `${formatIndianPrice(property.price).compactFormatted}${isRental ? " / mo" : ""}`
      : null;

  return (
    <div
      className={cn(
        "flex flex-col gap-5",
        inSheet ? "pb-24" : "rounded-2xl border border-border bg-surface p-5 shadow-subtle sm:p-6"
      )}
    >
      {/* 1. BUYER IDENTITY & ENQUIRY DETAIL HEADER */}
      <header className="flex flex-col justify-between gap-4 border-b border-border/80 pb-5 sm:flex-row sm:items-start">
        <div className="flex min-w-0 items-start gap-3.5">
          <div
            aria-hidden="true"
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-slate-blue-200 bg-slate-blue-50 font-display text-sm font-bold text-slate-blue-700"
          >
            {getBuyerInitials(enquiry.senderDisplayName)}
          </div>
          <div className="min-w-0 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-xl font-bold leading-tight text-foreground sm:text-[22px]">
                {enquiry.senderDisplayName}
              </h2>
              <Badge
                variant="outline"
                className={cn("gap-1.5 text-[11px] font-semibold", statusMeta.badgeClass)}
              >
                <span
                  aria-hidden="true"
                  className={cn("h-1.5 w-1.5 rounded-full", statusMeta.dotClass)}
                />
                {statusMeta.label}
              </Badge>
            </div>
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-muted-foreground">
              <span className="font-medium text-slate-blue-700">{intentLabel}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">
                Received {formatIstCompact(enquiry.createdAt)} IST
              </span>
              {enquiry.propertyReferenceCode ? (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono text-[11px] text-muted-foreground">
                    Ref {enquiry.propertyReferenceCode}
                  </span>
                </>
              ) : null}
            </div>
          </div>
        </div>

        {/* Top Primary Action + Contextual Menu */}
        <div className="flex shrink-0 items-center gap-2">
          {telHref ? (
            <Button
              asChild
              size="sm"
              className="h-11 gap-1.5 rounded-xl bg-primary px-4 text-xs font-semibold text-primary-foreground hover:bg-primary-hover sm:h-10"
            >
              <a href={telHref}>
                <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Call Buyer</span>
              </a>
            </Button>
          ) : mailtoHref ? (
            <Button
              asChild
              size="sm"
              className="h-11 gap-1.5 rounded-xl bg-primary px-4 text-xs font-semibold text-primary-foreground hover:bg-primary-hover sm:h-10"
            >
              <a href={mailtoHref}>
                <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Email Buyer</span>
              </a>
            </Button>
          ) : null}

          <Popover open={menuOpen} onOpenChange={setMenuOpen}>
            <PopoverTrigger asChild>
              <Button
                type="button"
                variant="outline"
                size="icon"
                aria-label="More enquiry actions"
                aria-expanded={menuOpen}
                className="h-11 w-11 rounded-xl border-border bg-surface text-muted-foreground hover:bg-background hover:text-foreground sm:h-10 sm:w-10"
              >
                <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
              </Button>
            </PopoverTrigger>
            <PopoverContent
              align="end"
              className="property25-theme property25-owner-shell w-56 rounded-xl border border-border bg-surface p-1.5 shadow-dropdown"
            >
              {enquiry.status === "NEW" ? (
                <button
                  type="button"
                  disabled={actionBusy}
                  onClick={() => {
                    setMenuOpen(false);
                    void onRunAction(
                      enquiry.id,
                      { action: "UPDATE_STATUS", status: "CONTACTED", closeReason: null },
                      "Enquiry marked as responded."
                    );
                  }}
                  className="flex min-h-[38px] w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs font-medium text-foreground transition-colors hover:bg-background"
                >
                  <CheckCircle2 className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
                  <span>Mark as Responded</span>
                </button>
              ) : null}
              {enquiry.senderPhone ? (
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    void handleCopy(enquiry.senderPhone!, "phone");
                  }}
                  className="flex min-h-[38px] w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs font-medium text-foreground transition-colors hover:bg-background"
                >
                  <Copy className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
                  <span>Copy Phone Number</span>
                </button>
              ) : null}
              {enquiry.senderEmail ? (
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    void handleCopy(enquiry.senderEmail!, "email");
                  }}
                  className="flex min-h-[38px] w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs font-medium text-foreground transition-colors hover:bg-background"
                >
                  <Copy className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
                  <span>Copy Email Address</span>
                </button>
              ) : null}
              {enquiry.propertyId ? (
                <Link
                  href={`/dashboard/owner/properties/${enquiry.propertyId}`}
                  onClick={() => {
                    setMenuOpen(false);
                    onNavigate?.();
                  }}
                  className="flex min-h-[38px] items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium text-foreground transition-colors hover:bg-background"
                >
                  <Building2 className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
                  <span>Open Property Details</span>
                </Link>
              ) : null}
            </PopoverContent>
          </Popover>
        </div>
      </header>

      {/* 2. RELATED PROPERTY CONTEXT CARD (PHOTOGRAPHY-FIRST) */}
      {(enquiry.propertyTitle || property) ? (
        <section
          aria-label="Related property"
          className="rounded-xl border border-border/90 bg-background/70 p-3.5 sm:p-4"
        >
          <div className="flex flex-col gap-3.5 sm:flex-row sm:items-center">
            <div className="relative h-20 w-full shrink-0 overflow-hidden rounded-lg border border-border bg-surface sm:h-[76px] sm:w-[108px]">
              {property?.coverImageUrl ? (
                <Image
                  src={property.coverImageUrl}
                  alt={property.title}
                  fill
                  unoptimized={needsOriginalPhoto(property.coverImageUrl)}
                  sizes="108px"
                  className="object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-surface text-slate-blue-700">
                  <Building2 className="h-5 w-5" aria-hidden="true" />
                </div>
              )}
            </div>

            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-blue-700">
                  Enquired Property
                </span>
                {property?.status ? (
                  <PropertyStatusBadge
                    status={property.status as ListingStatusValue}
                    className="text-[10px]"
                  />
                ) : null}
              </div>
              <p className="truncate font-display text-sm font-semibold text-foreground sm:text-[15px]">
                {enquiry.propertyTitle ?? property?.title}
              </p>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                {(property?.locality || property?.city) ? (
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3 w-3 text-slate-blue-700" aria-hidden="true" />
                    {[property?.locality, property?.city].filter(Boolean).join(", ")}
                  </span>
                ) : null}
                {formattedPrice ? (
                  <span className="font-semibold text-foreground tabular-nums">
                    {formattedPrice}
                  </span>
                ) : null}
              </div>
            </div>

            {enquiry.propertyId ? (
              <div className="flex shrink-0 flex-wrap items-center gap-2">
                <Button
                  asChild
                  size="sm"
                  variant="outline"
                  className="h-9 rounded-lg border-border bg-surface text-xs font-medium text-foreground hover:bg-background"
                >
                  <Link
                    href={`/dashboard/owner/properties/${enquiry.propertyId}`}
                    onClick={onNavigate}
                  >
                    <span>View Property</span>
                  </Link>
                </Button>
                <Button
                  asChild
                  size="sm"
                  variant="ghost"
                  className="h-9 gap-1 rounded-lg px-2.5 text-xs font-medium text-slate-blue-700 hover:bg-surface hover:text-primary"
                >
                  <Link
                    href={`/dashboard/owner/properties/${enquiry.propertyId}/edit`}
                    onClick={onNavigate}
                  >
                    <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Edit</span>
                  </Link>
                </Button>
                {property?.status === "ACTIVE" && enquiry.propertySlug ? (
                  <Button
                    asChild
                    size="icon"
                    variant="ghost"
                    aria-label="Open live public listing in new tab"
                    className="h-9 w-9 rounded-lg text-slate-blue-700 hover:bg-surface hover:text-primary"
                  >
                    <Link href={`/property/${enquiry.propertySlug}`} target="_blank">
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </Button>
                ) : null}
              </div>
            ) : null}
          </div>
        </section>
      ) : null}

      {/* 3. BUYER ENQUIRY MESSAGE */}
      <section
        aria-labelledby={`enquiry-msg-${enquiry.id}`}
        className="rounded-xl border border-border bg-surface p-4 sm:p-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3
            id={`enquiry-msg-${enquiry.id}`}
            className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.12em] text-slate-blue-700"
          >
            <MessageSquareText className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
            <span>Buyer Message</span>
          </h3>
          <span className="text-[11px] text-muted-foreground">
            Source: {getEnquirySourceLabel(enquiry.source)}
          </span>
        </div>

        <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-relaxed text-foreground sm:text-[15px]">
          {enquiry.message || "No additional message was included with this enquiry."}
        </p>

        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-border/70 pt-3 text-xs text-muted-foreground">
          <span>
            Preferred contact:{" "}
            <strong className="font-semibold text-foreground">
              {getPreferredChannelLabel(enquiry.preferredContactMethod)}
            </strong>
          </span>
          {enquiry.preferredCallbackTime ? (
            <span>
              Preferred time:{" "}
              <strong className="font-semibold text-foreground">
                {enquiry.preferredCallbackTime}
              </strong>
            </span>
          ) : null}
        </div>
      </section>

      {/* 4. AUTHORIZED BUYER CONTACT & DIRECT COMMUNICATION ACTIONS */}
      <section
        aria-labelledby={`buyer-contact-${enquiry.id}`}
        className="rounded-xl border border-border bg-background/60 p-4 sm:p-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3
            id={`buyer-contact-${enquiry.id}`}
            className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.12em] text-slate-blue-700"
          >
            <ShieldCheck className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
            <span>Buyer Contact Details</span>
          </h3>
          <span className="text-[11px] font-medium text-muted-foreground">
            {hasAuthorizedDirectContact
              ? "Authorized for this property enquiry"
              : "Contact details restricted"}
          </span>
        </div>

        {hasAuthorizedDirectContact ? (
          <div className="mt-3.5 space-y-4">
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {enquiry.senderPhone ? (
                <div className="flex items-center justify-between gap-2 rounded-lg border border-border bg-surface px-3 py-2.5">
                  <div className="min-w-0">
                    <p className="text-[11px] font-medium text-muted-foreground">Phone</p>
                    <p className="truncate font-mono text-sm font-semibold text-foreground tabular-nums">
                      {enquiry.senderPhone}
                    </p>
                  </div>
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    aria-label="Copy buyer phone number"
                    onClick={() => void handleCopy(enquiry.senderPhone!, "phone")}
                    className="h-9 w-9 shrink-0 rounded-lg text-slate-blue-700 hover:bg-background hover:text-primary"
                  >
                    {copiedField === "phone" ? (
                      <Check className="h-4 w-4 text-emerald-700" aria-hidden="true" />
                    ) : (
                      <Copy className="h-4 w-4" aria-hidden="true" />
                    )}
                  </Button>
                </div>
              ) : null}

              {enquiry.senderEmail ? (
                <div className="flex items-center justify-between gap-2 rounded-lg border border-border bg-surface px-3 py-2.5">
                  <div className="min-w-0">
                    <p className="text-[11px] font-medium text-muted-foreground">Email</p>
                    <p className="truncate text-sm font-medium text-foreground">
                      {enquiry.senderEmail}
                    </p>
                  </div>
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    aria-label="Copy buyer email address"
                    onClick={() => void handleCopy(enquiry.senderEmail!, "email")}
                    className="h-9 w-9 shrink-0 rounded-lg text-slate-blue-700 hover:bg-background hover:text-primary"
                  >
                    {copiedField === "email" ? (
                      <Check className="h-4 w-4 text-emerald-700" aria-hidden="true" />
                    ) : (
                      <Copy className="h-4 w-4" aria-hidden="true" />
                    )}
                  </Button>
                </div>
              ) : null}
            </div>

            {/* User-triggered Communication Buttons (never auto-initiated) */}
            <div className="grid grid-cols-1 gap-2 sm:flex sm:flex-wrap sm:items-center">
              {telHref ? (
                <Button
                  asChild
                  className="h-11 gap-2 rounded-xl bg-primary px-4 text-xs font-semibold text-primary-foreground hover:bg-primary-hover sm:h-10"
                >
                  <a href={telHref}>
                    <Phone className="h-4 w-4" aria-hidden="true" />
                    <span>Call Buyer</span>
                  </a>
                </Button>
              ) : null}

              {whatsAppPreviewHref ? (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setWhatsAppOpen(true)}
                  className="h-11 gap-2 rounded-xl border-border bg-surface px-4 text-xs font-semibold text-foreground hover:border-primary/35 hover:bg-background sm:h-10"
                >
                  <MessageCircle className="h-4 w-4 text-emerald-700" aria-hidden="true" />
                  <span>WhatsApp</span>
                </Button>
              ) : null}

              {mailtoHref ? (
                <Button
                  asChild
                  variant="outline"
                  className="h-11 gap-2 rounded-xl border-border bg-surface px-4 text-xs font-semibold text-foreground hover:border-primary/35 hover:bg-background sm:h-10"
                >
                  <a href={mailtoHref}>
                    <Mail className="h-4 w-4 text-slate-blue-700" aria-hidden="true" />
                    <span>Email Buyer</span>
                  </a>
                </Button>
              ) : null}
            </div>

            <p className="flex items-start gap-1.5 text-[11px] leading-relaxed text-muted-foreground">
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-blue-700" aria-hidden="true" />
              <span>
                Calls, WhatsApp, and emails open directly on your device and never send automatically. Update the enquiry status below once you have connected.
              </span>
            </p>
          </div>
        ) : (
          <div className="mt-3 rounded-lg border border-dashed border-border bg-surface p-3.5 text-xs">
            <p className="font-semibold text-foreground">
              Direct phone and email are not exposed on this record
            </p>
            <p className="mt-1 leading-relaxed text-muted-foreground">
              {enquiry.senderContactSummary
                ? enquiry.senderContactSummary
                : "Buyer contact details are protected according to enquiry consent and privacy rules. Use status updates or site visit coordination below where available."}
            </p>
          </div>
        )}
      </section>

      {/* 5. SITE VISIT REQUESTS & APPOINTMENTS (ONLY WHEN RECORDED VISITS EXIST) */}
      {enquiry.siteVisits && enquiry.siteVisits.length > 0 ? (
        <section
          aria-labelledby={`site-visits-${enquiry.id}`}
          className="space-y-3 rounded-xl border border-border bg-surface p-4 sm:p-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3
              id={`site-visits-${enquiry.id}`}
              className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.12em] text-slate-blue-700"
            >
              <CalendarClock className="h-4 w-4 text-primary" aria-hidden="true" />
              <span>Site Visit Requests ({enquiry.siteVisits.length})</span>
            </h3>
            <span className="text-[11px] text-muted-foreground">
              Times shown in Asia/Kolkata (IST)
            </span>
          </div>

          <div className="space-y-3">
            {enquiry.siteVisits.map((visit) => {
              const vMeta = getSiteVisitStatusMeta(visit.status);
              const dateBlock = formatIstDateBlock(visit.scheduledAt);
              const canConfirm = !ownerVisitDecisionProblem("CONFIRM", visit);
              const canComplete = !ownerVisitDecisionProblem("COMPLETE", visit);
              const canModify = !ownerVisitDecisionProblem("DECLINE", visit);

              return (
                <div
                  key={visit.id}
                  className="rounded-xl border border-border bg-background/60 p-3.5 sm:p-4"
                >
                  <div className="flex items-start gap-3">
                    <div className="flex w-14 shrink-0 flex-col items-center justify-center rounded-lg border border-border bg-surface py-2 text-center">
                      <span className="text-[10px] font-bold tracking-wider text-primary">
                        {dateBlock.monthShort}
                      </span>
                      <span className="font-display text-lg font-bold leading-tight text-foreground tabular-nums">
                        {dateBlock.dayNumber}
                      </span>
                      <span className="text-[10px] text-muted-foreground">
                        {dateBlock.weekdayShort}
                      </span>
                    </div>

                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge
                          variant="outline"
                          className={cn("text-[11px] font-semibold", vMeta.badgeClass)}
                        >
                          {vMeta.label}
                        </Badge>
                        <span className="text-sm font-semibold text-foreground tabular-nums">
                          {dateBlock.timeIst} IST
                        </span>
                      </div>

                      {visit.requestedWindow ? (
                        <p className="text-xs text-muted-foreground">
                          Requested window: {visit.requestedWindow}
                        </p>
                      ) : null}

                      <p className="text-xs leading-relaxed text-muted-foreground">
                        {vMeta.explanation}
                      </p>

                      {visit.agentNotes ? (
                        <p className="rounded-md border border-border/70 bg-surface px-2.5 py-1.5 text-xs text-foreground">
                          <span className="font-semibold text-slate-blue-700">Visit note: </span>
                          {visit.agentNotes}
                        </p>
                      ) : null}
                    </div>
                  </div>

                  {canConfirm ? (
                    <p className="mt-3 rounded-lg border border-amber-200/80 bg-amber-50/70 px-3 py-2 text-[11px] leading-relaxed text-amber-950">
                      Confirming updates this request to a confirmed appointment and sends an in-app update to {enquiry.senderDisplayName}.
                    </p>
                  ) : null}

                  <div className="mt-3.5 flex flex-wrap items-center gap-2 border-t border-border/70 pt-3">
                    {canConfirm ? (
                      <Button
                        type="button"
                        size="sm"
                        disabled={actionBusy}
                        onClick={() =>
                          void onRunAction(
                            enquiry.id,
                            {
                              action: "RESPOND_VISIT",
                              siteVisitId: visit.id,
                              visitDecision: "CONFIRM",
                            },
                            "Site visit confirmed. The buyer's Property25 enquiry tracker has been updated."
                          )
                        }
                        className="h-10 gap-1.5 rounded-lg bg-primary px-3.5 text-xs font-semibold text-primary-foreground hover:bg-primary-hover sm:h-9"
                      >
                        {actionBusy ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                        ) : (
                          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                        <span>Confirm Visit</span>
                      </Button>
                    ) : null}

                    {canComplete ? (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={actionBusy}
                        onClick={() => setCompleteVisit(visit)}
                        className="h-10 gap-1.5 rounded-lg border-emerald-300 bg-emerald-50/70 px-3 text-xs font-semibold text-emerald-900 hover:bg-emerald-100 sm:h-9"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Mark Completed</span>
                      </Button>
                    ) : null}

                    {canModify ? (
                      <>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={actionBusy}
                          onClick={() => openRescheduleDialog(visit)}
                          className="h-10 gap-1.5 rounded-lg border-border bg-surface px-3 text-xs font-medium text-foreground hover:bg-background sm:h-9"
                        >
                          <Clock3 className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
                          <span>Propose New Time</span>
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          disabled={actionBusy}
                          onClick={() => {
                            setDeclineVisit(visit);
                            setDeclineNote("");
                          }}
                          className="h-10 gap-1 rounded-lg px-3 text-xs font-medium text-destructive hover:bg-destructive/10 sm:h-9"
                        >
                          <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Decline Visit</span>
                        </Button>
                      </>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      ) : null}

      {/* 6. UPDATE ENQUIRY STATUS */}
      <section
        aria-labelledby={`status-update-${enquiry.id}`}
        className="space-y-3 rounded-xl border border-border bg-surface p-4 sm:p-5"
      >
        <div>
          <h3
            id={`status-update-${enquiry.id}`}
            className="text-xs font-semibold uppercase tracking-[0.12em] text-slate-blue-700"
          >
            Update Enquiry Status
          </h3>
          <p className="mt-1 text-xs text-muted-foreground">
            Keep track of where this buyer stands. Closing an enquiry does not mark your property as sold or rented.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-[minmax(0,220px)_minmax(0,1fr)_auto]">
          <select
            aria-label="Enquiry status update"
            value={nextStatus}
            onChange={(e) => setNextStatus(e.target.value)}
            className="h-10 rounded-xl border border-border bg-background px-3 text-xs font-medium text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {OWNER_STATUS_UPDATE_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>

          {requiresCloseReason ? (
            <input
              type="text"
              value={closeReason}
              onChange={(e) => setCloseReason(e.target.value)}
              placeholder="Brief reason (required, min 3 chars)"
              aria-label="Reason for closing enquiry"
              className="h-10 rounded-xl border border-border bg-background px-3 text-xs text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          ) : (
            <div className="hidden items-center text-xs text-muted-foreground sm:flex">
              Buyer sees a privacy-safe progress label in their account.
            </div>
          )}

          <Button
            type="button"
            size="sm"
            disabled={!canSubmitStatus}
            onClick={() =>
              void onRunAction(
                enquiry.id,
                {
                  action: "UPDATE_STATUS",
                  status: nextStatus,
                  closeReason: requiresCloseReason ? closeReason.trim() : null,
                },
                "Enquiry status saved."
              )
            }
            className="h-10 rounded-xl bg-primary px-4 text-xs font-semibold text-primary-foreground hover:bg-primary-hover"
          >
            {actionBusy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : "Save Status"}
          </Button>
        </div>
      </section>

      {/* 7. PRIVATE FOLLOW-UP REMINDER (OPERATIONAL WHEN ENABLED IN CRM SETTINGS) */}
      {allowOwnerFollowUps ? (
        <section
          aria-labelledby={`followup-section-${enquiry.id}`}
          className="space-y-3 rounded-xl border border-border bg-surface p-4 sm:p-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3
                id={`followup-section-${enquiry.id}`}
                className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.12em] text-slate-blue-700"
              >
                <Clock3 className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                <span>Private Follow-Up Reminder</span>
              </h3>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {enquiry.nextFollowUpAt
                  ? `Next reminder: ${formatIstCompact(enquiry.nextFollowUpAt)} IST · Visible only to you.`
                  : "Set a personal callback reminder in IST. Reminders are private and never contact the buyer automatically."}
              </p>
            </div>
            <Badge variant="outline" className="border-border bg-background text-[10px] font-medium text-slate-blue-700">
              IST (UTC+5:30)
            </Badge>
          </div>

          {/* Deterministic IST Quick Shortcuts */}
          <div className="flex flex-wrap gap-1.5">
            {quickPresets.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => {
                  setFollowUpDate(preset.dateKey);
                  setFollowUpTime(preset.time);
                }}
                className="rounded-lg border border-border bg-background px-2.5 py-1.5 text-[11px] font-medium text-foreground transition-colors hover:border-primary/40 hover:text-primary"
              >
                {preset.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <label className="space-y-1 text-xs">
              <span className="font-medium text-muted-foreground">Date (IST)</span>
              <input
                type="date"
                min={getIstDateKey(new Date())}
                value={followUpDate}
                onChange={(e) => setFollowUpDate(e.target.value)}
                aria-label="Follow-up date in IST"
                className="h-10 w-full rounded-xl border border-border bg-background px-3 text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
            </label>
            <label className="space-y-1 text-xs">
              <span className="font-medium text-muted-foreground">Time (IST)</span>
              <input
                type="time"
                value={followUpTime}
                onChange={(e) => setFollowUpTime(e.target.value)}
                aria-label="Follow-up time in IST"
                className="h-10 w-full rounded-xl border border-border bg-background px-3 text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
            </label>
          </div>

          <div className="flex flex-col gap-2.5 sm:flex-row">
            <input
              type="text"
              value={followUpNote}
              onChange={(e) => setFollowUpNote(e.target.value)}
              placeholder="Private note (e.g., Share society maintenance receipt)"
              aria-label="Private follow-up reminder note"
              maxLength={600}
              className="h-10 flex-1 rounded-xl border border-border bg-background px-3 text-xs text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={actionBusy || !followUpIso || new Date(followUpIso).getTime() <= Date.now()}
              onClick={async () => {
                if (!followUpIso) return;
                const ok = await onRunAction(
                  enquiry.id,
                  {
                    action: "SCHEDULE_FOLLOW_UP",
                    dueAt: followUpIso,
                    note: followUpNote.trim() || null,
                  },
                  "Private follow-up reminder scheduled."
                );
                if (ok) {
                  setFollowUpNote("");
                }
              }}
              className="h-10 shrink-0 rounded-xl border-border bg-surface px-4 text-xs font-semibold text-foreground hover:border-primary/40 hover:text-primary"
            >
              Schedule Reminder
            </Button>
          </div>
        </section>
      ) : null}

      {/* 8. RECORDED INTERACTION TIMELINE (STRICTLY ACTUAL PERSISTED EVENTS) */}
      <section
        aria-labelledby={`timeline-${enquiry.id}`}
        className="space-y-3 rounded-xl border border-border bg-surface p-4 sm:p-5"
      >
        <h3
          id={`timeline-${enquiry.id}`}
          className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.12em] text-slate-blue-700"
        >
          <History className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
          <span>Recorded Activity</span>
        </h3>

        <ol className="relative space-y-3 border-l border-border/90 pl-4">
          {timeline.map((event) => (
            <li key={event.id} className="relative space-y-0.5 text-xs">
              <span
                aria-hidden="true"
                className={cn(
                  "absolute -left-[21px] top-1.5 h-2.5 w-2.5 rounded-full border-2 border-surface",
                  event.tone === "primary"
                    ? "bg-primary"
                    : event.tone === "success"
                      ? "bg-emerald-600"
                      : event.tone === "warning"
                        ? "bg-amber-500"
                        : event.tone === "slate"
                          ? "bg-slate-blue-700"
                          : "bg-muted-foreground"
                )}
              />
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="font-semibold text-foreground">{event.title}</p>
                <time className="text-[11px] text-muted-foreground tabular-nums">
                  {formatIstCompact(event.timestampIso)} IST
                </time>
              </div>
              <p className="leading-relaxed text-muted-foreground">{event.detail}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* DIALOG 1 — REVIEWABLE WHATSAPP MESSAGE DRAFT */}
      <Dialog open={whatsAppOpen} onOpenChange={setWhatsAppOpen}>
        <DialogContent className="property25-theme property25-owner-shell max-w-[480px] rounded-2xl border border-border bg-surface p-6">
          <DialogHeader>
            <DialogTitle className="font-display text-lg text-foreground">
              Review WhatsApp message
            </DialogTitle>
            <DialogDescription className="text-xs leading-relaxed text-muted-foreground">
              Edit your greeting before opening WhatsApp for {enquiry.senderDisplayName}. Property25 does not send WhatsApp messages automatically or track WhatsApp delivery.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <label className="block text-xs font-medium text-foreground">
              Message draft
              <textarea
                rows={4}
                value={whatsAppDraft}
                onChange={(e) => setWhatsAppDraft(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-border bg-background p-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
            </label>
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setWhatsAppOpen(false)}
              className="rounded-xl"
            >
              Cancel
            </Button>
            {whatsAppPreviewHref ? (
              <Button
                asChild
                className="gap-1.5 rounded-xl bg-primary text-primary-foreground hover:bg-primary-hover"
              >
                <a
                  href={whatsAppPreviewHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setWhatsAppOpen(false)}
                >
                  <MessageCircle className="h-4 w-4" aria-hidden="true" />
                  <span>Open WhatsApp</span>
                </a>
              </Button>
            ) : null}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* DIALOG 2 — ACCESSIBLE SITE VISIT RESCHEDULING DIALOG */}
      <Dialog
        open={Boolean(rescheduleVisit)}
        onOpenChange={(open) => {
          if (!open) setRescheduleVisit(null);
        }}
      >
        <DialogContent className="property25-theme property25-owner-shell max-w-[480px] rounded-2xl border border-border bg-surface p-6">
          <DialogHeader>
            <DialogTitle className="font-display text-lg text-foreground">
              Propose a new visit time
            </DialogTitle>
            <DialogDescription className="text-xs leading-relaxed text-muted-foreground">
              {rescheduleVisit
                ? `Current requested slot: ${formatIstCompact(rescheduleVisit.scheduledAt)} IST. Proposing a new slot updates the visit status to "New Time Proposed" and alerts ${enquiry.senderDisplayName} without assuming buyer acceptance.`
                : ""}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3.5">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="space-y-1 text-xs">
                <span className="font-medium text-foreground">New date (IST)</span>
                <input
                  type="date"
                  min={getIstDateKey(new Date())}
                  value={rescheduleDate}
                  onChange={(e) => setRescheduleDate(e.target.value)}
                  className="h-10 w-full rounded-xl border border-border bg-background px-3 text-xs text-foreground"
                />
              </label>
              <label className="space-y-1 text-xs">
                <span className="font-medium text-foreground">New time (IST)</span>
                <input
                  type="time"
                  value={rescheduleTime}
                  onChange={(e) => setRescheduleTime(e.target.value)}
                  className="h-10 w-full rounded-xl border border-border bg-background px-3 text-xs text-foreground"
                />
              </label>
            </div>

            <label className="block space-y-1 text-xs">
              <span className="font-medium text-foreground">Optional note for this visit</span>
              <input
                type="text"
                value={rescheduleNote}
                onChange={(e) => setRescheduleNote(e.target.value)}
                placeholder="e.g., Available after 4:30 PM at Gate 2"
                maxLength={600}
                className="h-10 w-full rounded-xl border border-border bg-background px-3 text-xs text-foreground"
              />
            </label>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setRescheduleVisit(null)}
              className="rounded-xl"
            >
              Cancel
            </Button>
            <Button
              type="button"
              disabled={actionBusy || !rescheduleIso || new Date(rescheduleIso).getTime() <= Date.now() || !rescheduleVisit}
              onClick={async () => {
                if (!rescheduleVisit || !rescheduleIso) return;
                const ok = await onRunAction(
                  enquiry.id,
                  {
                    action: "RESPOND_VISIT",
                    siteVisitId: rescheduleVisit.id,
                    visitDecision: "RESCHEDULE_REQUEST",
                    proposedAt: rescheduleIso,
                    note: rescheduleNote.trim() || null,
                  },
                  "Proposed new visit timing to the buyer."
                );
                if (ok) setRescheduleVisit(null);
              }}
              className="rounded-xl bg-primary text-primary-foreground hover:bg-primary-hover"
            >
              {actionBusy ? "Saving..." : "Propose New Time"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* DIALOG 3 — SITE VISIT DECLINE / CANCELLATION CONFIRMATION */}
      <AlertDialog
        open={Boolean(declineVisit)}
        onOpenChange={(open) => {
          if (!open) setDeclineVisit(null);
        }}
      >
        <AlertDialogContent className="property25-theme property25-owner-shell max-w-[460px] rounded-2xl border border-border bg-surface p-6">
          <div className="space-y-2">
            <AlertDialogTitle className="font-display text-lg font-bold text-foreground">
              Decline this site visit request?
            </AlertDialogTitle>
            <AlertDialogDescription className="text-xs leading-relaxed text-muted-foreground">
              {declineVisit
                ? `This marks the ${formatIstCompact(declineVisit.scheduledAt)} IST visit with ${enquiry.senderDisplayName} as Declined and notifies them in their Property25 account. Your enquiry record and history will be preserved.`
                : ""}
            </AlertDialogDescription>
          </div>

          <label className="mt-3 block space-y-1 text-xs">
            <span className="font-medium text-foreground">Optional note</span>
            <input
              type="text"
              value={declineNote}
              onChange={(e) => setDeclineNote(e.target.value)}
              placeholder="e.g., Property unavailable on this date"
              maxLength={600}
              className="h-10 w-full rounded-xl border border-border bg-background px-3 text-xs text-foreground"
            />
          </label>

          <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <AlertDialogCancel className="rounded-xl">Keep Visit</AlertDialogCancel>
            <AlertDialogAction
              disabled={actionBusy || !declineVisit}
              onClick={async (e) => {
                e.preventDefault();
                if (!declineVisit) return;
                const ok = await onRunAction(
                  enquiry.id,
                  {
                    action: "RESPOND_VISIT",
                    siteVisitId: declineVisit.id,
                    visitDecision: "DECLINE",
                    note: declineNote.trim() || null,
                  },
                  "Site visit request declined."
                );
                if (ok) setDeclineVisit(null);
              }}
              className="rounded-xl bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Confirm Decline
            </AlertDialogAction>
          </div>
        </AlertDialogContent>
      </AlertDialog>

      {/* DIALOG 4 — MARK VISIT COMPLETED CONFIRMATION */}
      <AlertDialog
        open={Boolean(completeVisit)}
        onOpenChange={(open) => {
          if (!open) setCompleteVisit(null);
        }}
      >
        <AlertDialogContent className="property25-theme property25-owner-shell max-w-[460px] rounded-2xl border border-border bg-surface p-6">
          <div className="space-y-2">
            <AlertDialogTitle className="font-display text-lg font-bold text-foreground">
              Mark site visit as completed?
            </AlertDialogTitle>
            <AlertDialogDescription className="text-xs leading-relaxed text-muted-foreground">
              {completeVisit
                ? `This records that the ${formatIstCompact(completeVisit.scheduledAt)} IST walkthrough with ${enquiry.senderDisplayName} took place. Marking a visit completed does not change your property listing status or record a sale.`
                : ""}
            </AlertDialogDescription>
          </div>

          <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <AlertDialogCancel className="rounded-xl">Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={actionBusy || !completeVisit}
              onClick={async (e) => {
                e.preventDefault();
                if (!completeVisit) return;
                const ok = await onRunAction(
                  enquiry.id,
                  {
                    action: "RESPOND_VISIT",
                    siteVisitId: completeVisit.id,
                    visitDecision: "COMPLETE",
                  },
                  "Site visit recorded as completed."
                );
                if (ok) setCompleteVisit(null);
              }}
              className="rounded-xl bg-primary text-primary-foreground hover:bg-primary-hover"
            >
              Mark Completed
            </AlertDialogAction>
          </div>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
