"use client";

import * as React from "react";
import Link from "next/link";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Eye,
  Loader2,
  Lock,
  MessageCircle,
  MessageSquare,
  Phone,
  PhoneCall,
  RefreshCw,
  ShieldCheck,
  UserCheck,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  PropertyContactIdentity,
  resolveRoleContactCopy,
} from "@/components/property/detail/property-contact-identity";
import { isPublicLaunchMode } from "@/lib/config/launch-mode";
import {
  DEFAULT_CONTACT_ADVERTISER_CMS_CONFIG,
  DEFAULT_CRM_PLATFORM_SETTINGS,
  VISIT_TIME_WINDOWS,
  normalizeIndianPhone,
  type ContactAdvertiserConfigPayload,
  type EnquiryContactMethodValue,
  type EnquiryIntentValue,
} from "@/validations/crm";
import type { PropertyDetailDto } from "@/types/property-detail";
import { trackAccountInterest } from "@/components/monitoring/account-interest-tracker";
import { usePublicReadOnly } from "@/components/shared/public-read-only-context";
import { formatIndianPrice } from "@/lib/utils/format";
import { isVisitTimeOpen, visitWindowStart } from "@/lib/property/visit-time";
import { cn } from "@/lib/utils/cn";
import { useReturnFocus } from "@/components/ui/use-return-focus";

export type ContactModalTab = "enquiry" | "callback" | "visit";

export type ConversionSubmissionState =
  | "IDLE"
  | "VALIDATING"
  | "SUBMITTING"
  | "SUCCESS"
  | "VALIDATION_ERROR"
  | "NETWORK_ERROR"
  | "SERVER_ERROR"
  | "ACCESS_RESTRICTED";

export interface ContactViewerPrefill {
  isAuthenticated: boolean;
  fullName?: string;
  email?: string;
  phone?: string | null;
}

export interface PropertyContactModalProps {
  open: boolean;
  initialTab?: ContactModalTab;
  onClose: () => void;
  property: PropertyDetailDto;
  contactCms?: ContactAdvertiserConfigPayload;
  viewerPrefill?: ContactViewerPrefill | null;
  allowGuestEnquiries?: boolean;
  allowGuestSiteVisits?: boolean;
  allowContactReveal?: boolean;
  consentTextVersion?: string;
  consentTextBody?: string;
}

interface FieldErrors {
  fullName?: string;
  phone?: string;
  email?: string;
  visitDateIst?: string;
  consentAccepted?: string;
}

const INDIAN_PHONE_VALIDATION_REGEX = /^(?:\+91[\-\s]?)?[6-9]\d{9}$/;
const BASIC_EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function getIstDateOffsetString(daysAhead = 0): string {
  const target = new Date(Date.now() + daysAhead * 86_400_000);
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(target);
}

function buildQuickVisitDateChips(): Array<{ iso: string; primary: string; secondary: string }> {
  return [0, 1, 2, 3, 4].map((offset) => {
    const dt = new Date(Date.now() + offset * 86_400_000);
    const iso = getIstDateOffsetString(offset);
    const weekday = new Intl.DateTimeFormat("en-IN", {
      timeZone: "Asia/Kolkata",
      weekday: "short",
    }).format(dt);
    const dayMonth = new Intl.DateTimeFormat("en-IN", {
      timeZone: "Asia/Kolkata",
      day: "numeric",
      month: "short",
    }).format(dt);
    return {
      iso,
      primary: offset === 0 ? "Today" : offset === 1 ? "Tomorrow" : weekday,
      secondary: dayMonth,
    };
  });
}

function sanitizePhoneDigitsForLink(rawPhone: string): string {
  const normalized = normalizeIndianPhone(rawPhone);
  return normalized.replace(/[^\d+]/g, "");
}

function buildWhatsAppSafeHref(rawPhone: string, property: PropertyDetailDto): string | null {
  const digits = sanitizePhoneDigitsForLink(rawPhone).replace(/^\+/, "");
  if (digits.length < 10) return null;
  const text = `Hi, I am interested in "${property.title}" (${property.referenceCode}) listed on Property25. Please share more details.`;
  return `https://wa.me/${encodeURIComponent(digits)}?text=${encodeURIComponent(text)}`;
}

function createIdempotencyKey(): string {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

/**
 * Production Property Conversion Modal (Desktop Dialog / Mobile Bottom Sheet).
 * - Built on `@radix-ui/react-dialog` for full focus trapping, Escape handling,
 *   background scroll locking, and automatic focus restoration.
 * - Keeps Primary Submit button permanently visible in a sticky bottom footer on both
 *   desktop (`max-w-[500px]`) and mobile (`92dvh` full-width bottom sheet).
 * - Implements an explicit submission state machine, synchronous double-submit lock,
 *   client + backend validation, one-tap IST visit date chips, consent-gated authorized
 *   contact desk reveal with direct `tel:` + safe `wa.me` actions, and zero fabricated leads.
 */
export function PropertyContactModal({
  open,
  initialTab = "enquiry",
  onClose,
  property,
  contactCms = DEFAULT_CONTACT_ADVERTISER_CMS_CONFIG,
  viewerPrefill = null,
  allowGuestEnquiries = DEFAULT_CRM_PLATFORM_SETTINGS.allowGuestEnquiries,
  allowGuestSiteVisits = DEFAULT_CRM_PLATFORM_SETTINGS.allowGuestSiteVisits,
  allowContactReveal = DEFAULT_CRM_PLATFORM_SETTINGS.allowContactReveal,
  consentTextVersion = DEFAULT_CRM_PLATFORM_SETTINGS.consentTextVersion,
  consentTextBody = DEFAULT_CRM_PLATFORM_SETTINGS.consentTextBody,
}: PropertyContactModalProps) {
  const publicReadOnly = usePublicReadOnly();
  const defaultEnquiryIntent: EnquiryIntentValue =
    property.transactionType === "RENT" || property.transactionType === "PG"
      ? "RENT_ENQUIRY"
      : "BUY_ENQUIRY";

  const [tab, setTab] = React.useState<ContactModalTab>(initialTab);
  const [intent, setIntent] = React.useState<EnquiryIntentValue>(defaultEnquiryIntent);
  const [fullName, setFullName] = React.useState(viewerPrefill?.fullName ?? "");
  const [email, setEmail] = React.useState(viewerPrefill?.email ?? "");
  const [phone, setPhone] = React.useState(viewerPrefill?.phone ?? "");
  const [preferredContactMethod, setPreferredContactMethod] =
    React.useState<EnquiryContactMethodValue>("PHONE");
  const [preferredTimeSlot, setPreferredTimeSlot] = React.useState("");
  const [visitDateIst, setVisitDateIst] = React.useState(() => getIstDateOffsetString(1));
  const [visitTimeWindow, setVisitTimeWindow] = React.useState<string>(VISIT_TIME_WINDOWS[0]);
  const [budgetNote, setBudgetNote] = React.useState("");
  const [message, setMessage] = React.useState("");
  const [showOptionalNotes, setShowOptionalNotes] = React.useState(false);
  const [consentAccepted, setConsentAccepted] = React.useState(false);
  const [whatsappOptIn, setWhatsappOptIn] = React.useState(false);
  const [idempotencyKey, setIdempotencyKey] = React.useState(createIdempotencyKey);

  const [submissionState, setSubmissionState] =
    React.useState<ConversionSubmissionState>("IDLE");
  const [fieldErrors, setFieldErrors] = React.useState<FieldErrors>({});
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);
  const [submittedResult, setSubmittedResult] = React.useState<{
    enquiryId: string;
    siteVisitId?: string | null;
    deduplicated?: boolean;
    message?: string;
    isVisit: boolean;
    isCallback: boolean;
  } | null>(null);

  const [revealingPhone, setRevealingPhone] = React.useState(false);
  const returnFocus = useReturnFocus();
  const [revealError, setRevealError] = React.useState<string | null>(null);
  const [revealedDesk, setRevealedDesk] = React.useState<{
    available: boolean;
    displayName: string | null;
    phone: string | null;
    reason?: string | null;
  } | null>(null);

  // Synchronous duplicate-submit lock, stale property guard, and success focus ref
  const submitLockRef = React.useRef(false);
  const activePropertyIdRef = React.useRef(property.id);
  const doneButtonRef = React.useRef<HTMLButtonElement | null>(null);

  React.useEffect(() => {
    if (submittedResult) {
      doneButtonRef.current?.focus();
    }
  }, [submittedResult]);

  React.useEffect(() => {
    activePropertyIdRef.current = property.id;
    setSubmittedResult(null);
    setRevealedDesk(null);
    setErrorMsg(null);
    setRevealError(null);
    setFieldErrors({});
    setSubmissionState("IDLE");
    setIdempotencyKey(createIdempotencyKey());
  }, [property.id]);

  React.useEffect(() => {
    if (open && viewerPrefill?.isAuthenticated) {
      void trackAccountInterest({
        event: "ENQUIRY_INITIATED",
        propertyId: property.id,
      });
    }
  }, [open, viewerPrefill?.isAuthenticated, property.id]);

  React.useEffect(() => {
    if (open) {
      setTab(initialTab);
      setIntent(
        initialTab === "callback"
          ? "CALLBACK_REQUEST"
          : initialTab === "visit"
            ? "SITE_VISIT_REQUEST"
            : defaultEnquiryIntent
      );
      setErrorMsg(null);
      setRevealError(null);
      setFieldErrors({});
      setSubmissionState((prev) => (prev === "SUCCESS" ? prev : "IDLE"));
    }
  }, [open, initialTab, defaultEnquiryIntent]);

  // Built again on each opening, so a page left open overnight does not offer yesterday.
  const quickDateChips = React.useMemo(() => (open ? buildQuickVisitDateChips() : []), [open]);
  const windowIsOpen = (date: string, slot: string) =>
    isVisitTimeOpen(`${date}T${visitWindowStart(slot)}`, DEFAULT_CRM_PLATFORM_SETTINGS.siteVisitMinLeadHours);
  const firstOpenWindow = (date: string) => VISIT_TIME_WINDOWS.find((slot) => windowIsOpen(date, slot));
  /** Moves off a time that has already gone when the date changes. */
  const chooseVisitDate = (date: string) => {
    setVisitDateIst(date);
    if (!windowIsOpen(date, visitTimeWindow)) {
      const next = firstOpenWindow(date);
      if (next) setVisitTimeWindow(next);
    }
    if (fieldErrors.visitDateIst) setFieldErrors((prev) => ({ ...prev, visitDateIst: undefined }));
  };
  const minVisitDate = quickDateChips[0]?.iso ?? getIstDateOffsetString(0);
  const roleCopy = React.useMemo(
    () => resolveRoleContactCopy(property.advertiser),
    [property.advertiser]
  );

  const isNonInteractiveListing =
    property.isDemoPreview || property.status !== "ACTIVE";
  const isAuthenticated = Boolean(viewerPrefill?.isAuthenticated);
  const launchMode = isPublicLaunchMode();
  const requiresLoginForTab =
    !launchMode &&
    !isAuthenticated &&
    ((tab === "visit" && !allowGuestSiteVisits) ||
      (tab !== "visit" && !allowGuestEnquiries));

  const submitting = submissionState === "SUBMITTING";
  const compactPrice = formatIndianPrice(property.price).compactFormatted;
  const isRental =
    property.transactionType === "RENT" || property.transactionType === "PG";

  const switchTab = (nextTab: ContactModalTab) => {
    if (submitting) return;
    setTab(nextTab);
    setSubmittedResult(null);
    setErrorMsg(null);
    setFieldErrors({});
    setSubmissionState("IDLE");
    if (nextTab === "callback") {
      setIntent("CALLBACK_REQUEST");
    } else if (nextTab === "visit") {
      setIntent("SITE_VISIT_REQUEST");
    } else {
      setIntent(defaultEnquiryIntent);
    }
  };

  const validateFields = (): FieldErrors => {
    const errors: FieldErrors = {};
    const trimmedName = fullName.trim();
    const trimmedEmail = email.trim();
    const compactPhone = phone.replace(/[\s\-()]/g, "").trim();

    if (trimmedName.length < 2) {
      errors.fullName = "Enter your full name (minimum 2 characters).";
    }
    if (!INDIAN_PHONE_VALIDATION_REGEX.test(compactPhone)) {
      errors.phone = "Enter a valid 10-digit Indian mobile number (e.g., 98111 22334).";
    }
    if (!BASIC_EMAIL_REGEX.test(trimmedEmail)) {
      errors.email = "Enter a valid email address.";
    }
    if (tab === "visit") {
      if (!visitDateIst || visitDateIst < minVisitDate) {
        errors.visitDateIst = "Select today or an upcoming visit date (IST).";
      } else if (!windowIsOpen(visitDateIst, visitTimeWindow)) {
        errors.visitDateIst = "That time has passed or is too soon. Choose a later time or another day.";
      }
    }
    if (!consentAccepted) {
      errors.consentAccepted =
        "Please accept the contact consent checkbox so your enquiry can be shared with the advertiser.";
    }
    return errors;
  };

  async function handleRevealContactDesk() {
    if (isNonInteractiveListing || revealingPhone) return;
    if (!consentAccepted) {
      setFieldErrors((prev) => ({
        ...prev,
        consentAccepted: "Accept contact consent before revealing authorized desk details.",
      }));
      setRevealError("Please accept the contact consent checkbox first.");
      return;
    }

    const requestPropertyId = property.id;
    setRevealingPhone(true);
    setRevealError(null);
    try {
      const response = await fetch(`/api/properties/${property.id}/contact-reveal`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ consentAccepted: true }),
      });
      const data = await response.json();
      if (activePropertyIdRef.current !== requestPropertyId) return;
      if (!response.ok) {
        setRevealError(
          data?.message ?? data?.error ?? "Unable to reveal advertiser phone desk."
        );
        return;
      }
      setRevealedDesk(data);
    } catch {
      if (activePropertyIdRef.current !== requestPropertyId) return;
      setRevealError("Network error while fetching authorized contact details.");
    } finally {
      if (activePropertyIdRef.current === requestPropertyId) {
        setRevealingPhone(false);
      }
    }
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (isNonInteractiveListing || requiresLoginForTab || submitLockRef.current) {
      return;
    }

    setSubmissionState("VALIDATING");
    const nextErrors = validateFields();
    setFieldErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      setSubmissionState("VALIDATION_ERROR");
      setErrorMsg("Please review the highlighted fields before submitting.");
      return;
    }

    submitLockRef.current = true;
    setSubmissionState("SUBMITTING");
    setErrorMsg(null);

    const requestPropertyId = property.id;
    const activeIntent: EnquiryIntentValue =
      tab === "callback"
        ? "CALLBACK_REQUEST"
        : tab === "visit"
          ? "SITE_VISIT_REQUEST"
          : intent;

    const fallbackMessage =
      tab === "callback"
        ? `Please call me back regarding "${property.title}" (${property.referenceCode}).`
        : tab === "visit"
          ? `Requesting a site visit on ${visitDateIst} (${visitTimeWindow}) for "${property.title}".`
          : `I am interested in "${property.title}" (${property.referenceCode}). Please share pricing breakup and availability.`;

    const visitHourIst = `${visitWindowStart(visitTimeWindow)}:00`;

    const trimmedMsg = message.trim();
    const normalizedPhone = normalizeIndianPhone(phone.replace(/[\s\-()]/g, ""));
    const payload = {
      propertyId: property.id,
      intent: activeIntent,
      fullName: fullName.trim(),
      email: email.trim(),
      phone: normalizedPhone,
      preferredContactMethod,
      preferredCallbackTime:
        tab === "callback"
          ? preferredTimeSlot.trim() || "Between 10:00 AM and 7:00 PM IST"
          : preferredTimeSlot.trim() || null,
      message: trimmedMsg.length >= 10 ? trimmedMsg : fallbackMessage,
      consentAccepted,
      whatsappOptIn,
      idempotencyKey,
      ...(budgetNote.trim() ? { timelineNote: budgetNote.trim() } : {}),
      ...(tab === "visit"
        ? {
            preferredVisitAt: `${visitDateIst}T${visitHourIst}+05:30`,
            preferredVisitWindow: visitTimeWindow,
          }
        : {}),
    };
    void consentTextVersion;

    try {
      const response = await fetch("/api/enquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await response.json().catch(() => ({}));
      if (activePropertyIdRef.current !== requestPropertyId) return;

      if (!response.ok) {
        if (response.status === 401 || response.status === 403) {
          setSubmissionState("ACCESS_RESTRICTED");
        } else if (response.status === 400 || response.status === 422) {
          setSubmissionState("VALIDATION_ERROR");
        } else {
          setSubmissionState("SERVER_ERROR");
        }
        setErrorMsg(
          data?.message ?? data?.error ?? contactCms.errorMessageFallback
        );
        return;
      }

      setSubmissionState("SUCCESS");
      setSubmittedResult({
        enquiryId: data.enquiryId ?? data.id ?? "submitted",
        siteVisitId: data.siteVisitId ?? null,
        deduplicated: Boolean(data.deduplicated),
        message: data.message,
        isVisit: tab === "visit",
        isCallback: tab === "callback",
      });

      // Rotate idempotency key strictly AFTER confirmed backend acceptance
      setIdempotencyKey(createIdempotencyKey());
    } catch {
      if (activePropertyIdRef.current !== requestPropertyId) return;
      setSubmissionState("NETWORK_ERROR");
      setErrorMsg(
        "Unable to reach Property25 right now. Your details are preserved — please retry."
      );
    } finally {
      submitLockRef.current = false;
    }
  }

  const submitButtonLabel = submitting
    ? tab === "callback"
      ? "Requesting callback..."
      : tab === "visit"
        ? "Requesting visit..."
        : "Sending enquiry..."
    : tab === "callback"
      ? contactCms.submitCallbackCtaLabel
      : tab === "visit"
        ? contactCms.submitVisitCtaLabel
        : contactCms.submitEnquiryCtaLabel;

  const modalTitleText =
    tab === "callback"
      ? contactCms.callbackHeading
      : tab === "visit"
        ? contactCms.visitHeading
        : roleCopy.modalHeadingFallback;

  const inputBaseClass = (hasError?: boolean) =>
    cn(
      "h-11 w-full rounded-[10px] border bg-surface px-3.5 text-sm text-foreground transition-colors duration-fast placeholder:text-muted-foreground/75 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none",
      hasError
        ? "border-destructive focus-visible:ring-destructive/40"
        : "border-border hover:border-border-strong focus-visible:border-primary"
    );

  const showStickySubmitFooter =
    !publicReadOnly &&
    !isNonInteractiveListing &&
    !requiresLoginForTab &&
    !submittedResult;

  const safeWhatsAppHref =
    revealedDesk?.available && revealedDesk.phone
      ? buildWhatsAppSafeHref(revealedDesk.phone, property)
      : null;

  return (
    <DialogPrimitive.Root
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) onClose();
      }}
    >
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-[var(--z-lightbox,60)] bg-ink-slate/60 backdrop-blur-[2px] data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 motion-reduce:animate-none" />

        <DialogPrimitive.Content
          {...returnFocus}
          data-testid="property-contact-dialog"
          aria-describedby="property-contact-modal-description"
          className={cn(
            "fixed z-[var(--z-lightbox,60)] flex flex-col overflow-hidden border border-border bg-surface shadow-modal focus:outline-none",
            // Mobile: full-width responsive bottom sheet
            "inset-x-0 bottom-0 max-h-[92dvh] rounded-t-2xl",
            // Desktop: tailored 500px centered architectural dialog
            "sm:inset-auto sm:left-1/2 sm:top-1/2 sm:max-h-[90dvh] sm:w-[94vw] sm:max-w-[500px] sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-2xl"
          )}
        >
          {/* Mobile sheet drag handle indicator */}
          <div className="flex justify-center pt-2.5 sm:hidden" aria-hidden="true">
            <span className="h-1 w-10 rounded-full bg-border" />
          </div>

          {publicReadOnly ? (
            <div className="p-6">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2 text-primary">
                  <Lock className="h-5 w-5" aria-hidden="true" />
                  <DialogPrimitive.Title className="font-display text-lg font-bold text-foreground">
                    Contact locked for launch
                  </DialogPrimitive.Title>
                </div>
                <DialogPrimitive.Close
                  aria-label="Close contact dialog"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-surface text-foreground hover:bg-warm/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </DialogPrimitive.Close>
              </div>
              <DialogPrimitive.Description
                id="property-contact-modal-description"
                className="mt-3 text-sm leading-6 text-muted-foreground"
              >
                You can continue browsing property details. Enquiries and advertiser contact open
                after launch.
              </DialogPrimitive.Description>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="mt-5"
                onClick={onClose}
              >
                Continue browsing
              </Button>
            </div>
          ) : (
            <>
              {/* Clean Warm Ivory Architectural Header */}
              <div className="shrink-0 border-b border-border bg-warm/50 px-5 pb-3.5 pt-3 sm:px-6 sm:pt-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold uppercase tracking-[0.08em] text-slate-blue-700 tabular-nums">
                      {compactPrice}
                      {isRental ? " / mo" : ""} · {property.referenceCode} ·{" "}
                      {property.location.locality}
                    </p>
                    <DialogPrimitive.Title className="mt-0.5 font-display text-lg font-bold tracking-tight text-foreground">
                      {modalTitleText}
                    </DialogPrimitive.Title>
                    <DialogPrimitive.Description
                      id="property-contact-modal-description"
                      className="mt-0.5 truncate text-xs text-muted-foreground"
                    >
                      {property.title}
                    </DialogPrimitive.Description>
                  </div>
                  <DialogPrimitive.Close
                    aria-label="Close contact dialog"
                    className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border bg-surface text-foreground transition-colors hover:bg-warm/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </DialogPrimitive.Close>
                </div>

                {/* Action Mode Tabs */}
                <div
                  role="tablist"
                  aria-label="Enquiry options"
                  className="mt-3 grid grid-cols-3 gap-1 rounded-xl border border-border bg-surface p-1"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={tab === "enquiry"}
                    onClick={() => switchTab("enquiry")}
                    className={cn(
                      "inline-flex min-h-[36px] items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      tab === "enquiry"
                        ? "bg-primary text-primary-foreground shadow-subtle"
                        : "text-slate-blue-700 hover:bg-warm/60 hover:text-foreground"
                    )}
                  >
                    <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Enquiry</span>
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={tab === "callback"}
                    onClick={() => switchTab("callback")}
                    className={cn(
                      "inline-flex min-h-[36px] items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      tab === "callback"
                        ? "bg-primary text-primary-foreground shadow-subtle"
                        : "text-slate-blue-700 hover:bg-warm/60 hover:text-foreground"
                    )}
                  >
                    <PhoneCall className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Callback</span>
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={tab === "visit"}
                    onClick={() => switchTab("visit")}
                    className={cn(
                      "inline-flex min-h-[36px] items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      tab === "visit"
                        ? "bg-primary text-primary-foreground shadow-subtle"
                        : "text-slate-blue-700 hover:bg-warm/60 hover:text-foreground"
                    )}
                  >
                    <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Site Visit</span>
                  </button>
                </div>
              </div>

              {/* Scrollable Form / Confirmation Body + Sticky Bottom Footer (wrapped inside <form> when active so native submit works universally) */}
              {showStickySubmitFooter ? (
                <form
                  noValidate
                  onSubmit={handleSubmit}
                  className="flex min-h-0 flex-1 flex-col"
                >
                  <div className="flex-1 space-y-3.5 overflow-y-auto px-5 py-4 sm:px-6">
                    {/* Compact Listing Contact Identity */}
                    <PropertyContactIdentity
                      advertiser={property.advertiser}
                      sectionLabel="Recipient"
                      compact
                    />

                    {isAuthenticated ? (
                      <div className="flex items-center gap-2 rounded-lg border border-border/75 bg-warm/35 px-3 py-2 text-xs font-medium text-slate-blue-700">
                        <UserCheck className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
                        <span>
                          Contact fields prefilled from your signed-in account. Review and confirm
                          consent below to send.
                        </span>
                      </div>
                    ) : null}

                    {/* Core Contact Fields */}
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="crm-full-name"
                          className="mb-1 block text-[13px] font-semibold text-foreground"
                        >
                          Your Full Name <span className="text-primary">*</span>
                        </label>
                        <input
                          id="crm-full-name"
                          type="text"
                          autoComplete="name"
                          required
                          minLength={2}
                          maxLength={100}
                          value={fullName}
                          aria-invalid={Boolean(fieldErrors.fullName)}
                          aria-describedby={fieldErrors.fullName ? "crm-full-name-err" : undefined}
                          onChange={(e) => {
                            setFullName(e.target.value);
                            if (fieldErrors.fullName) {
                              setFieldErrors((p) => ({ ...p, fullName: undefined }));
                            }
                          }}
                          placeholder="e.g., Aarav Sharma"
                          className={inputBaseClass(Boolean(fieldErrors.fullName))}
                        />
                        {fieldErrors.fullName ? (
                          <p id="crm-full-name-err" className="mt-1 text-xs font-medium text-destructive">
                            {fieldErrors.fullName}
                          </p>
                        ) : null}
                      </div>

                      <div>
                        <label
                          htmlFor="crm-phone"
                          className="mb-1 block text-[13px] font-semibold text-foreground"
                        >
                          Mobile Number (+91) <span className="text-primary">*</span>
                        </label>
                        <input
                          id="crm-phone"
                          type="tel"
                          inputMode="tel"
                          autoComplete="tel"
                          required
                          value={phone}
                          aria-invalid={Boolean(fieldErrors.phone)}
                          aria-describedby={fieldErrors.phone ? "crm-phone-err" : undefined}
                          onChange={(e) => {
                            setPhone(e.target.value);
                            if (fieldErrors.phone) {
                              setFieldErrors((p) => ({ ...p, phone: undefined }));
                            }
                          }}
                          placeholder="+91 98111 22334"
                          className={inputBaseClass(Boolean(fieldErrors.phone))}
                        />
                        {fieldErrors.phone ? (
                          <p id="crm-phone-err" className="mt-1 text-xs font-medium text-destructive">
                            {fieldErrors.phone}
                          </p>
                        ) : null}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="crm-email"
                          className="mb-1 block text-[13px] font-semibold text-foreground"
                        >
                          Email Address <span className="text-primary">*</span>
                        </label>
                        <input
                          id="crm-email"
                          type="email"
                          inputMode="email"
                          autoComplete="email"
                          required
                          value={email}
                          aria-invalid={Boolean(fieldErrors.email)}
                          aria-describedby={fieldErrors.email ? "crm-email-err" : undefined}
                          onChange={(e) => {
                            setEmail(e.target.value);
                            if (fieldErrors.email) {
                              setFieldErrors((p) => ({ ...p, email: undefined }));
                            }
                          }}
                          placeholder="name@example.com"
                          className={inputBaseClass(Boolean(fieldErrors.email))}
                        />
                        {fieldErrors.email ? (
                          <p id="crm-email-err" className="mt-1 text-xs font-medium text-destructive">
                            {fieldErrors.email}
                          </p>
                        ) : null}
                      </div>

                      <div>
                        <label
                          htmlFor="crm-contact-method"
                          className="mb-1 block text-[13px] font-semibold text-foreground"
                        >
                          Preferred Contact
                        </label>
                        <select
                          id="crm-contact-method"
                          value={preferredContactMethod}
                          onChange={(e) =>
                            setPreferredContactMethod(
                              e.target.value as EnquiryContactMethodValue
                            )
                          }
                          className={inputBaseClass(false)}
                        >
                          <option value="PHONE">Phone Call</option>
                          <option value="WHATSAPP">WhatsApp</option>
                          <option value="EMAIL">Email</option>
                          <option value="ANY">Any Channel</option>
                        </select>
                      </div>
                    </div>

                    {/* Site Visit Quick Date Selector + Time Windows */}
                    {tab === "visit" ? (
                      <div
                        data-testid="visit-request-schedule-fields"
                        className="space-y-3 rounded-xl border border-border bg-warm/35 p-3.5"
                      >
                        <div className="space-y-2">
                          <span className="block text-xs font-bold uppercase tracking-[0.06em] text-slate-blue-700">
                            Select Preferred Visit Date (IST)
                          </span>
                          <div className="grid grid-cols-5 gap-1.5">
                            {quickDateChips.map((chip) => {
                              const selected = visitDateIst === chip.iso;
                              const closed = !firstOpenWindow(chip.iso);
                              return (
                                <button
                                  key={chip.iso}
                                  type="button"
                                  disabled={closed}
                                  aria-pressed={selected}
                                  onClick={() => chooseVisitDate(chip.iso)}
                                  className={cn(
                                    "flex min-h-[44px] disabled:cursor-not-allowed disabled:opacity-45 flex-col items-center justify-center rounded-lg border px-1 py-1.5 text-center transition-colors duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                                    selected
                                      ? "border-primary bg-primary text-primary-foreground"
                                      : "border-border bg-surface text-foreground hover:bg-warm/60"
                                  )}
                                >
                                  <span className="text-xs font-bold leading-tight">
                                    {chip.primary}
                                  </span>
                                  <span
                                    className={cn(
                                      "mt-0.5 text-xs",
                                      selected ? "text-white/90" : "text-muted-foreground"
                                    )}
                                  >
                                    {chip.secondary}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-[165px_minmax(0,1fr)]">
                          <div>
                            <label
                              htmlFor="crm-visit-date"
                              className="mb-1 block text-xs font-semibold text-foreground"
                            >
                              Custom Date <span className="text-primary">*</span>
                            </label>
                            <input
                              id="crm-visit-date"
                              type="date"
                              required
                              min={minVisitDate}
                              value={visitDateIst}
                              aria-invalid={Boolean(fieldErrors.visitDateIst)}
                              aria-describedby={
                                fieldErrors.visitDateIst ? "crm-visit-date-err" : undefined
                              }
                              onChange={(e) => chooseVisitDate(e.target.value)}
                              className={inputBaseClass(Boolean(fieldErrors.visitDateIst))}
                            />
                            {fieldErrors.visitDateIst ? (
                              <p
                                id="crm-visit-date-err"
                                className="mt-1 text-xs font-medium text-destructive"
                              >
                                {fieldErrors.visitDateIst}
                              </p>
                            ) : null}
                          </div>

                          <div>
                            <label
                              htmlFor="crm-visit-window"
                              className="mb-1 block text-xs font-semibold text-foreground"
                            >
                              Preferred Time Window <span className="text-primary">*</span>
                            </label>
                            <select
                              id="crm-visit-window"
                              value={visitTimeWindow}
                              onChange={(e) => setVisitTimeWindow(e.target.value)}
                              className={inputBaseClass(false)}
                            >
                              {VISIT_TIME_WINDOWS.map((slot) => (
                                <option key={slot} value={slot} disabled={!windowIsOpen(visitDateIst, slot)}>
                                  {slot}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>

                        <p className="text-xs leading-relaxed text-muted-foreground">
                          Visits are submitted as requests and remain pending confirmation until
                          the advertiser confirms availability.
                        </p>
                      </div>
                    ) : null}

                    {/* Callback Window */}
                    {tab === "callback" ? (
                      <div>
                        <label
                          htmlFor="crm-callback-slot"
                          className="mb-1 block text-[13px] font-semibold text-foreground"
                        >
                          Preferred Callback Window (Optional)
                        </label>
                        <input
                          id="crm-callback-slot"
                          type="text"
                          maxLength={80}
                          value={preferredTimeSlot}
                          onChange={(e) => setPreferredTimeSlot(e.target.value)}
                          placeholder="e.g., Today 5:00 PM – 7:00 PM IST"
                          className={inputBaseClass(false)}
                        />
                      </div>
                    ) : null}

                    {/* Optional Message & Enquiry Context Accordion (reduces form height so Submit stays immediately visible) */}
                    <div className="rounded-xl border border-border/80 bg-surface">
                      <button
                        type="button"
                        aria-expanded={showOptionalNotes}
                        onClick={() => setShowOptionalNotes((prev) => !prev)}
                        className="flex w-full items-center justify-between gap-2 px-3.5 py-2.5 text-left text-xs font-semibold text-slate-blue-700 transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        <span>Add custom message or requirement note (optional)</span>
                        {showOptionalNotes ? (
                          <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                        ) : (
                          <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                      </button>

                      {showOptionalNotes ? (
                        <div className="space-y-3 border-t border-border/75 px-3.5 pb-3.5 pt-3">
                          {tab === "enquiry" ? (
                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                              <div>
                                <label
                                  htmlFor="crm-enquiry-intent"
                                  className="mb-1 block text-xs font-semibold text-foreground"
                                >
                                  Enquiry Purpose
                                </label>
                                <select
                                  id="crm-enquiry-intent"
                                  value={intent}
                                  onChange={(e) =>
                                    setIntent(e.target.value as EnquiryIntentValue)
                                  }
                                  className={inputBaseClass(false)}
                                >
                                  <option value={defaultEnquiryIntent}>
                                    {defaultEnquiryIntent === "RENT_ENQUIRY"
                                      ? "Rental Availability & Terms"
                                      : "Pricing & Availability"}
                                  </option>
                                  <option value="BROCHURE_REQUEST">
                                    Floor Plans &amp; Details
                                  </option>
                                </select>
                              </div>
                              <div>
                                <label
                                  htmlFor="crm-budget-note"
                                  className="mb-1 block text-xs font-semibold text-foreground"
                                >
                                  Timeline Note (Optional)
                                </label>
                                <input
                                  id="crm-budget-note"
                                  type="text"
                                  maxLength={120}
                                  value={budgetNote}
                                  onChange={(e) => setBudgetNote(e.target.value)}
                                  placeholder="e.g., Moving within 60 days"
                                  className={inputBaseClass(false)}
                                />
                              </div>
                            </div>
                          ) : null}

                          <div>
                            <label
                              htmlFor="crm-message"
                              className="mb-1 block text-xs font-semibold text-foreground"
                            >
                              Message for {roleCopy.recipientRoleSummary}
                            </label>
                            <textarea
                              id="crm-message"
                              rows={3}
                              maxLength={1000}
                              value={message}
                              onChange={(e) => setMessage(e.target.value)}
                              placeholder={contactCms.inputHelpText}
                              className="w-full rounded-[10px] border border-border bg-surface px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted-foreground/75 focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                            />
                          </div>
                        </div>
                      ) : null}
                    </div>

                    {/* Explicit Unchecked Consent & Separate Optional WhatsApp Opt-In */}
                    <div
                      data-testid="property-consent-field"
                      className={cn(
                        "space-y-2.5 rounded-xl border bg-warm/35 p-3.5 text-xs",
                        fieldErrors.consentAccepted ? "border-destructive" : "border-border/80"
                      )}
                    >
                      <label className="flex cursor-pointer items-start gap-2.5">
                        <input
                          id="crm-consent-checkbox"
                          type="checkbox"
                          checked={consentAccepted}
                          aria-invalid={Boolean(fieldErrors.consentAccepted)}
                          aria-describedby={
                            fieldErrors.consentAccepted ? "crm-consent-err" : undefined
                          }
                          onChange={(e) => {
                            setConsentAccepted(e.target.checked);
                            if (fieldErrors.consentAccepted) {
                              setFieldErrors((p) => ({ ...p, consentAccepted: undefined }));
                            }
                            if (revealError) setRevealError(null);
                          }}
                          className="mt-0.5 h-4 w-4 shrink-0 rounded border-border accent-primary"
                        />
                        <span className="leading-relaxed text-foreground">
                          {consentTextBody}{" "}
                          <Link
                            href="/privacy"
                            target="_blank"
                            className="font-semibold text-slate-blue-700 underline hover:text-primary"
                          >
                            Privacy Policy
                          </Link>
                        </span>
                      </label>

                      {fieldErrors.consentAccepted ? (
                        <p
                          id="crm-consent-err"
                          className="pl-6 text-xs font-medium text-destructive"
                        >
                          {fieldErrors.consentAccepted}
                        </p>
                      ) : null}

                      <label className="flex cursor-pointer items-start gap-2.5">
                        <input
                          id="crm-whatsapp-optin"
                          type="checkbox"
                          checked={whatsappOptIn}
                          onChange={(e) => setWhatsappOptIn(e.target.checked)}
                          className="mt-0.5 h-4 w-4 shrink-0 rounded border-border accent-primary"
                        />
                        <span className="leading-relaxed text-muted-foreground">
                          {contactCms.whatsappConsentLabel}
                        </span>
                      </label>

                      <p className="flex items-center gap-1.5 pt-0.5 text-xs text-slate-blue-700">
                        <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>{contactCms.privacyGuidance}</span>
                      </p>
                    </div>

                    {/* Authorized Contact Desk Reveal Result (Strictly post-consent & backend-authorized) */}
                    {revealError ? (
                      <p role="alert" className="text-xs font-medium text-destructive">
                        {revealError}
                      </p>
                    ) : null}

                    {revealedDesk ? (
                      <div
                        data-testid="revealed-contact-desk"
                        className="space-y-2.5 rounded-xl border border-border bg-warm/45 p-3.5 text-xs"
                      >
                        <div className="flex items-center gap-2 font-semibold text-foreground">
                          <Phone className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                          <span>{revealedDesk.displayName ?? "Authorized Advertiser Desk"}</span>
                        </div>
                        {revealedDesk.available && revealedDesk.phone ? (
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <p className="font-mono text-sm font-bold text-foreground">
                              {revealedDesk.phone}
                            </p>
                            <div className="flex items-center gap-2">
                              <Button
                                asChild
                                size="sm"
                                variant="outline"
                                className="h-8 gap-1.5 border-border bg-surface text-xs font-semibold text-foreground hover:bg-warm/60"
                              >
                                <a href={`tel:${sanitizePhoneDigitsForLink(revealedDesk.phone)}`}>
                                  <PhoneCall className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                                  <span>Call Desk</span>
                                </a>
                              </Button>
                              {safeWhatsAppHref ? (
                                <Button
                                  asChild
                                  size="sm"
                                  variant="outline"
                                  className="h-8 gap-1.5 border-border bg-surface text-xs font-semibold text-foreground hover:bg-warm/60"
                                >
                                  <a
                                    href={safeWhatsAppHref}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                  >
                                    <MessageCircle
                                      className="h-3.5 w-3.5 text-slate-blue-700"
                                      aria-hidden="true"
                                    />
                                    <span>WhatsApp</span>
                                  </a>
                                </Button>
                              ) : null}
                            </div>
                          </div>
                        ) : (
                          <p className="leading-relaxed text-muted-foreground">
                            {revealedDesk.reason ??
                              "Advertiser prefers direct platform enquiry messaging before sharing a phone line."}
                          </p>
                        )}
                      </div>
                    ) : null}
                  </div>

                  {/* Sticky Bottom Safe-Area Action Bar (Direct descendant of <form>; hosts visible Error Alert + Primary Submit) */}
                  <div className="shrink-0 space-y-2.5 border-t border-border bg-surface px-5 pb-[max(0.875rem,env(safe-area-inset-bottom))] pt-3 sm:px-6">
                    {errorMsg ? (
                      <div
                        data-testid="enquiry-error-state"
                        role="alert"
                        className="flex flex-col gap-1.5 rounded-xl border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-xs text-destructive"
                      >
                        <div className="flex items-start gap-2 font-medium">
                          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                          <span>{errorMsg}</span>
                        </div>
                        {submissionState === "ACCESS_RESTRICTED" ? (
                          <Link
                            href={`/login?redirectTo=${encodeURIComponent(`/property/${property.slug}`)}`}
                            className="pl-6 font-semibold text-primary underline"
                          >
                            Sign in to continue →
                          </Link>
                        ) : submissionState === "NETWORK_ERROR" ? (
                          <button
                            type="submit"
                            className="inline-flex w-fit items-center gap-1 pl-6 font-semibold text-primary hover:underline"
                          >
                            <RefreshCw className="h-3 w-3" aria-hidden="true" />
                            <span>Retry submission</span>
                          </button>
                        ) : null}
                      </div>
                    ) : null}

                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                      {allowContactReveal ? (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={revealingPhone || submitting}
                          onClick={handleRevealContactDesk}
                          className="h-10 gap-1.5 border-border bg-surface text-xs font-semibold text-slate-blue-700 hover:border-border-strong hover:bg-warm/60 hover:text-foreground"
                        >
                          {revealingPhone ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                          ) : (
                            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                          )}
                          <span>{contactCms.revealPhoneCtaLabel}</span>
                        </Button>
                      ) : (
                        <span />
                      )}

                      <Button
                        type="submit"
                        disabled={submitting}
                        data-testid="enquiry-submit-button"
                        className="h-12 w-full gap-2 bg-primary px-6 text-sm font-semibold text-primary-foreground shadow-subtle hover:bg-primary-hover disabled:bg-primary/85 disabled:text-primary-foreground disabled:opacity-90 sm:w-auto sm:min-w-[200px]"
                      >
                        {submitting ? (
                          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                        ) : null}
                        <span>{submitButtonLabel}</span>
                      </Button>
                    </div>
                  </div>
                </form>
              ) : (
                <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4 sm:px-6">
                  <PropertyContactIdentity
                    advertiser={property.advertiser}
                    sectionLabel="Recipient"
                    compact
                  />

                  {isNonInteractiveListing ? (
                    <div
                      role="status"
                      className="rounded-xl border border-warning/40 bg-warning/10 p-4 text-xs leading-relaxed text-foreground"
                    >
                      <p className="font-bold">
                        Enquiries disabled for preview or inactive listings
                      </p>
                      <p className="mt-1 text-muted-foreground">
                        This page is rendered in preview or non-active status. Genuine buyer
                        enquiries and site visit requests can only be submitted on live published
                        properties.
                      </p>
                    </div>
                  ) : requiresLoginForTab ? (
                    <div
                      data-testid="enquiry-auth-gate"
                      className="rounded-xl border border-border bg-warm/40 p-5 text-center"
                    >
                      <Lock className="mx-auto h-7 w-7 text-primary" aria-hidden="true" />
                      <p className="mt-2 font-display text-sm font-bold text-foreground">
                        Sign in required for {tab === "visit" ? "site visit requests" : "enquiries"}
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                        Sign in with your Property25 account so your request stays linked to this
                        listing and tracked in your account portal.
                      </p>
                      <div className="mt-4 flex justify-center gap-2">
                        <Button
                          asChild
                          size="sm"
                          className="bg-primary text-primary-foreground hover:bg-primary-hover"
                        >
                          <Link
                            href={`/login?redirectTo=${encodeURIComponent(`/property/${property.slug}`)}`}
                          >
                            Sign in to Continue
                          </Link>
                        </Button>
                        <Button type="button" variant="outline" size="sm" onClick={onClose}>
                          Close
                        </Button>
                      </div>
                    </div>
                  ) : submittedResult ? (
                    <div
                      data-testid="enquiry-success-state"
                      role="status"
                      aria-live="polite"
                      className="space-y-4 rounded-xl border border-[#18794E]/25 bg-[#E7F5EE]/55 p-5"
                    >
                      <div className="flex items-start gap-3">
                        <CheckCircle2
                          className="mt-0.5 h-5 w-5 shrink-0 text-[#18794E]"
                          aria-hidden="true"
                        />
                        <div className="space-y-1.5">
                          <h3 className="font-display text-base font-bold text-foreground">
                            {submittedResult.isVisit
                              ? contactCms.visitSuccessHeading
                              : submittedResult.isCallback
                                ? "Callback request submitted"
                                : contactCms.successHeading}
                          </h3>
                          <p className="text-xs leading-relaxed text-ink-slate">
                            {submittedResult.message ||
                              (submittedResult.isVisit
                                ? contactCms.visitSuccessBody
                                : contactCms.successBody)}
                          </p>
                          {submittedResult.isVisit ? (
                            <p className="text-xs font-semibold text-[#18794E]">
                              Status: Requested — Pending Advertiser Confirmation
                            </p>
                          ) : null}
                          {submittedResult.enquiryId !== "submitted" ? (
                            <p className="text-xs text-ink-slate">
                              Reference{" "}
                              <span className="font-mono font-semibold text-foreground">
                                {submittedResult.enquiryId.slice(-8).toUpperCase()}
                              </span>
                            </p>
                          ) : null}
                          {submittedResult.deduplicated ? (
                            <Badge
                              variant="outline"
                              className="border-warning/40 bg-surface text-xs font-medium text-foreground"
                            >
                              You had already sent this request; it is still open
                            </Badge>
                          ) : null}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-end gap-2 border-t border-[#18794E]/15 pt-3">
                        {isAuthenticated && !launchMode ? (
                          <Button
                            asChild
                            variant="outline"
                            size="sm"
                            className="border-border bg-surface text-foreground hover:bg-warm/60"
                          >
                            <Link href="/my-enquiries">View My Enquiries</Link>
                          </Button>
                        ) : null}
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="border-border bg-surface text-foreground hover:bg-warm/60"
                          onClick={() => {
                            setSubmittedResult(null);
                            setSubmissionState("IDLE");
                            setMessage("");
                          }}
                        >
                          Send Another Request
                        </Button>
                        <Button
                          ref={doneButtonRef}
                          type="button"
                          size="sm"
                          className="bg-primary text-primary-foreground hover:bg-primary-hover"
                          onClick={onClose}
                        >
                          Done
                        </Button>
                      </div>
                    </div>
                  ) : null}
                </div>
              )}
            </>
          )}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
