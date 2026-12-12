"use client";

import * as React from "react";
import Link from "next/link";
import {
  Calendar,
  CheckCircle2,
  Eye,
  Loader2,
  Lock,
  MessageSquare,
  Phone,
  PhoneCall,
  ShieldCheck,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { isPublicLaunchMode } from "@/lib/config/launch-mode";
import {
  DEFAULT_CONTACT_ADVERTISER_CMS_CONFIG,
  DEFAULT_CRM_PLATFORM_SETTINGS,
  VISIT_TIME_WINDOWS,
  type ContactAdvertiserConfigPayload,
  type EnquiryContactMethodValue,
  type EnquiryIntentValue,
} from "@/validations/crm";
import type { PropertyDetailDto } from "@/types/property-detail";
import { trackAccountInterest } from "@/components/monitoring/account-interest-tracker";
import { usePublicReadOnly } from "@/components/shared/public-read-only-context";

export type ContactModalTab = "enquiry" | "callback" | "visit";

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

function getTodayIstDateString(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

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
  const [visitDateIst, setVisitDateIst] = React.useState(getTodayIstDateString);
  const [visitTimeWindow, setVisitTimeWindow] = React.useState<string>(VISIT_TIME_WINDOWS[0]);
  const [budgetNote, setBudgetNote] = React.useState("");
  const [message, setMessage] = React.useState("");
  const [consentAccepted, setConsentAccepted] = React.useState(false);
  const [whatsappOptIn, setWhatsappOptIn] = React.useState(false);
  const [idempotencyKey, setIdempotencyKey] = React.useState(() =>
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2)}`
  );

  const [submitting, setSubmitting] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);
  const [submittedResult, setSubmittedResult] = React.useState<{
    enquiryId: string;
    siteVisitId?: string | null;
    deduplicated?: boolean;
    message?: string;
    isVisit: boolean;
  } | null>(null);

  const [revealingPhone, setRevealingPhone] = React.useState(false);
  const [revealError, setRevealError] = React.useState<string | null>(null);
  const [revealedDesk, setRevealedDesk] = React.useState<{
    available: boolean;
    displayName: string | null;
    phone: string | null;
    reason?: string | null;
  } | null>(null);

  React.useEffect(() => {
    if(open && viewerPrefill?.isAuthenticated)void trackAccountInterest({event:"ENQUIRY_INITIATED",propertyId:property.id});
  },[open,viewerPrefill?.isAuthenticated,property.id]);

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
    }
  }, [open, initialTab, defaultEnquiryIntent]);

  React.useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  if (publicReadOnly) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="property-contact-modal-title">
        <div className="w-full max-w-md rounded-2xl border border-border bg-surface p-6 shadow-modal">
          <div className="flex items-center gap-2 text-primary">
            <Lock className="size-5" aria-hidden="true" />
            <h2 id="property-contact-modal-title" className="font-display text-lg font-bold">Contact locked for launch</h2>
          </div>
          <p className="mt-3 text-sm leading-6 text-muted-foreground">
            You can continue browsing property details. Enquiries and advertiser contact open after launch.
          </p>
          <Button type="button" variant="outline" size="sm" className="mt-5" onClick={onClose}>
            Continue browsing
          </Button>
        </div>
      </div>
    );
  }

  const isNonInteractiveListing = property.isDemoPreview || property.status !== "ACTIVE";
  const isAuthenticated = Boolean(viewerPrefill?.isAuthenticated);
  const launchMode = isPublicLaunchMode();
  const requiresLoginForTab =
    !launchMode &&
    !isAuthenticated &&
    ((tab === "visit" && !allowGuestSiteVisits) || (tab !== "visit" && !allowGuestEnquiries));

  const switchTab = (nextTab: ContactModalTab) => {
    setTab(nextTab);
    setSubmittedResult(null);
    setErrorMsg(null);
    if (nextTab === "callback") {
      setIntent("CALLBACK_REQUEST");
    } else if (nextTab === "visit") {
      setIntent("SITE_VISIT_REQUEST");
    } else {
      setIntent(defaultEnquiryIntent);
    }
  };

  async function handleRevealContactDesk() {
    if (isNonInteractiveListing) return;
    if (!consentAccepted) {
      setRevealError("Please accept the contact consent checkbox below first.");
      return;
    }

    setRevealingPhone(true);
    setRevealError(null);
    try {
      const response = await fetch(`/api/properties/${property.id}/contact-reveal`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ consentAccepted: true }),
      });
      const data = await response.json();
      if (!response.ok) {
        setRevealError(data?.error ?? data?.message ?? "Unable to reveal advertiser phone desk.");
        return;
      }
      setRevealedDesk(data);
    } catch {
      setRevealError("Network error while fetching authorized contact details.");
    } finally {
      setRevealingPhone(false);
    }
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (isNonInteractiveListing || requiresLoginForTab) return;

    setSubmitting(true);
    setErrorMsg(null);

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

    const visitHourIst = visitTimeWindow.includes("Evening")
      ? "17:00:00"
      : visitTimeWindow.includes("Afternoon")
        ? "14:00:00"
        : "10:30:00";

    const trimmedMsg = message.trim();
    const payload = {
      propertyId: property.id,
      intent: activeIntent,
      fullName: fullName.trim(),
      email: email.trim(),
      phone: phone.trim(),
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
      const data = await response.json();
      if (!response.ok) {
        setErrorMsg(
          data?.error ?? data?.message ?? contactCms.errorMessageFallback
        );
        return;
      }

      setSubmittedResult({
        enquiryId: data.enquiryId ?? data.id ?? "submitted",
        siteVisitId: data.siteVisitId ?? null,
        deduplicated: Boolean(data.deduplicated),
        message: data.message,
        isVisit: tab === "visit",
      });

      setIdempotencyKey(
        typeof crypto !== "undefined" && "randomUUID" in crypto
          ? crypto.randomUUID()
          : `${Date.now()}-${Math.random().toString(36).slice(2)}`
      );
    } catch {
      setErrorMsg(contactCms.errorMessageFallback);
    } finally {
      setSubmitting(false);
    }
  }

  const minVisitDate = getTodayIstDateString();

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="property-contact-modal-title"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div className="relative max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-border bg-surface shadow-modal">
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-border p25-inverse bg-inverse px-6 py-4 text-inverse-foreground">
          <div className="min-w-0">
            <p className="truncate text-[11px] font-semibold uppercase tracking-[0.14em] text-inverse-foreground/85">
              {property.referenceCode} • {property.location.locality}, {property.location.city}
            </p>
            <h2
              id="property-contact-modal-title"
              className="mt-1 font-display text-lg font-bold text-white"
            >
              {tab === "callback"
                ? contactCms.callbackHeading
                : tab === "visit"
                  ? contactCms.visitHeading
                  : contactCms.modalHeading}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close contact dialog"
            className="shrink-0 rounded-lg border border-white/15 bg-white/10 p-1.5 text-white transition hover:bg-white/20"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="space-y-5 p-5 sm:p-6">
          <p className="text-xs leading-relaxed text-muted-foreground">
            {contactCms.modalDescription}
          </p>

          {/* Tabs */}
          <div
            role="tablist"
            aria-label="Enquiry options"
            className="grid grid-cols-3 gap-1.5 rounded-xl border border-border bg-section p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={tab === "enquiry"}
              onClick={() => switchTab("enquiry")}
              className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition ${
                tab === "enquiry"
                  ? "bg-primary text-primary-foreground shadow-subtle"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
              Enquiry
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === "callback"}
              onClick={() => switchTab("callback")}
              className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition ${
                tab === "callback"
                  ? "bg-primary text-primary-foreground shadow-subtle"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <PhoneCall className="h-3.5 w-3.5" aria-hidden="true" />
              Callback
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === "visit"}
              onClick={() => switchTab("visit")}
              className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition ${
                tab === "visit"
                  ? "bg-primary text-primary-foreground shadow-subtle"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
              Site Visit
            </button>
          </div>

          {isNonInteractiveListing ? (
            <div className="rounded-xl border border-warning/40 bg-warning/10 p-4 text-xs leading-relaxed text-foreground">
              <p className="font-semibold">Enquiries disabled for preview or inactive listings</p>
              <p className="mt-1 text-muted-foreground">
                This page is rendered in preview or non-active status. Genuine buyer enquiries and
                site visit requests can only be submitted on live published properties.
              </p>
            </div>
          ) : requiresLoginForTab ? (
            <div className="rounded-xl border border-border bg-section p-5 text-center">
              <Lock className="mx-auto h-7 w-7 text-accent" aria-hidden="true" />
              <p className="mt-2 font-display text-sm font-bold text-foreground">
                Sign in required for {tab === "visit" ? "site visit requests" : "enquiries"}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Sign in with your property25 account so your requests are tracked in your
                enquiry portal.
              </p>
              <div className="mt-4 flex justify-center gap-2">
                <Button asChild variant="accent" size="sm">
                  <Link href={`/login?redirectTo=${encodeURIComponent(`/property/${property.slug}`)}`}>
                    Sign in to Continue
                  </Link>
                </Button>
                <Button type="button" variant="outline" size="sm" onClick={onClose}>
                  Close
                </Button>
              </div>
            </div>
          ) : submittedResult ? (
            <div className="space-y-4 rounded-xl border border-emerald-200 bg-emerald-50/70 p-5">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" aria-hidden="true" />
                <div>
                  <h3 className="font-display text-base font-bold text-foreground">
                    {submittedResult.isVisit
                      ? contactCms.visitSuccessHeading
                      : contactCms.successHeading}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">
                    {submittedResult.message ||
                      (submittedResult.isVisit
                        ? contactCms.visitSuccessBody
                        : contactCms.successBody)}
                  </p>
                  {submittedResult.isVisit ? (
                    <p className="mt-1.5 text-[11px] font-medium text-emerald-800">
                      Status: Request Pending Advertiser Confirmation
                    </p>
                  ) : null}
                  {submittedResult.deduplicated ? (
                    <Badge className="mt-2 border border-amber-300 bg-amber-50 text-[11px] font-medium text-amber-800">
                      Recent enquiry already active — updated thread cleanly
                    </Badge>
                  ) : null}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
                {isAuthenticated && !launchMode ? (
                  <Button asChild variant="accent" size="sm">
                    <Link href="/dashboard/buyer/enquiries">View My Enquiries</Link>
                  </Button>
                ) : null}
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setSubmittedResult(null);
                    setMessage("");
                  }}
                >
                  Send Another Request
                </Button>
                <Button type="button" variant="accent" size="sm" onClick={onClose}>
                  Done
                </Button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {tab === "enquiry" ? (
                <div>
                  <label
                    htmlFor="crm-enquiry-intent"
                    className="mb-1.5 block text-xs font-semibold text-foreground"
                  >
                    Enquiry Type
                  </label>
                  <select
                    id="crm-enquiry-intent"
                    value={intent}
                    onChange={(e) => setIntent(e.target.value as EnquiryIntentValue)}
                    className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-foreground focus:border-accent focus:outline-none focus:ring-2 focus:ring-ring/20"
                  >
                    <option value={defaultEnquiryIntent}>
                      {defaultEnquiryIntent === "RENT_ENQUIRY"
                        ? "Rental Availability & Terms"
                        : "Purchase Pricing & Availability"}
                    </option>
                    <option value="BROCHURE_REQUEST">Request Floor Plans &amp; Details</option>
                  </select>
                </div>
              ) : null}

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="crm-full-name"
                    className="mb-1 block text-xs font-semibold text-foreground"
                  >
                    Your Full Name *
                  </label>
                  <input
                    id="crm-full-name"
                    type="text"
                    required
                    minLength={2}
                    maxLength={100}
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g., Aarav Sharma"
                    className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-foreground focus:border-accent focus:outline-none focus:ring-2 focus:ring-ring/20"
                  />
                </div>
                <div>
                  <label
                    htmlFor="crm-phone"
                    className="mb-1 block text-xs font-semibold text-foreground"
                  >
                    Mobile Number (+91) *
                  </label>
                  <input
                    id="crm-phone"
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98XXXXXXXX"
                    className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-foreground focus:border-accent focus:outline-none focus:ring-2 focus:ring-ring/20"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="crm-email"
                    className="mb-1 block text-xs font-semibold text-foreground"
                  >
                    Email Address *
                  </label>
                  <input
                    id="crm-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@example.com"
                    className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-foreground focus:border-accent focus:outline-none focus:ring-2 focus:ring-ring/20"
                  />
                </div>
                <div>
                  <label
                    htmlFor="crm-contact-method"
                    className="mb-1 block text-xs font-semibold text-foreground"
                  >
                    Preferred Contact Method
                  </label>
                  <select
                    id="crm-contact-method"
                    value={preferredContactMethod}
                    onChange={(e) =>
                      setPreferredContactMethod(e.target.value as EnquiryContactMethodValue)
                    }
                    className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-foreground focus:border-accent focus:outline-none focus:ring-2 focus:ring-ring/20"
                  >
                    <option value="PHONE">Phone Call</option>
                    <option value="WHATSAPP">WhatsApp</option>
                    <option value="EMAIL">Email</option>
                    <option value="ANY">Any Channel</option>
                  </select>
                </div>
              </div>

              {tab === "visit" ? (
                <div className="space-y-3 rounded-xl border border-border bg-section/80 p-3.5">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="crm-visit-date"
                        className="mb-1 block text-xs font-semibold text-foreground"
                      >
                        Preferred Visit Date (IST) *
                      </label>
                      <input
                        id="crm-visit-date"
                        type="date"
                        required
                        min={minVisitDate}
                        value={visitDateIst}
                        onChange={(e) => setVisitDateIst(e.target.value)}
                        className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-foreground focus:border-accent focus:outline-none focus:ring-2 focus:ring-ring/20"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="crm-visit-window"
                        className="mb-1 block text-xs font-semibold text-foreground"
                      >
                        Preferred Time Window *
                      </label>
                      <select
                        id="crm-visit-window"
                        value={visitTimeWindow}
                        onChange={(e) => setVisitTimeWindow(e.target.value)}
                        className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-foreground focus:border-accent focus:outline-none focus:ring-2 focus:ring-ring/20"
                      >
                        {VISIT_TIME_WINDOWS.map((slot) => (
                          <option key={slot} value={slot}>
                            {slot}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <p className="text-[11px] text-muted-foreground">
                    Site visit requests are sent directly to the advertiser and remain pending
                    confirmation until scheduled.
                  </p>
                </div>
              ) : null}

              {tab === "callback" ? (
                <div>
                  <label
                    htmlFor="crm-callback-slot"
                    className="mb-1 block text-xs font-semibold text-foreground"
                  >
                    Preferred Callback Window (IST)
                  </label>
                  <input
                    id="crm-callback-slot"
                    type="text"
                    maxLength={80}
                    value={preferredTimeSlot}
                    onChange={(e) => setPreferredTimeSlot(e.target.value)}
                    placeholder="e.g., Today 5:00 PM – 7:00 PM IST"
                    className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-foreground focus:border-accent focus:outline-none focus:ring-2 focus:ring-ring/20"
                  />
                </div>
              ) : null}

              {tab === "enquiry" ? (
                <div>
                  <label
                    htmlFor="crm-budget-note"
                    className="mb-1 block text-xs font-semibold text-foreground"
                  >
                    Requirement / Timeline Note (Optional)
                  </label>
                  <input
                    id="crm-budget-note"
                    type="text"
                    maxLength={120}
                    value={budgetNote}
                    onChange={(e) => setBudgetNote(e.target.value)}
                    placeholder="e.g., Looking to finalize within 60 days, home loan pre-approved"
                    className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-foreground focus:border-accent focus:outline-none focus:ring-2 focus:ring-ring/20"
                  />
                </div>
              ) : null}

              <div>
                <label
                  htmlFor="crm-message"
                  className="mb-1 block text-xs font-semibold text-foreground"
                >
                  Message for Advertiser
                </label>
                <textarea
                  id="crm-message"
                  rows={3}
                  maxLength={1000}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder={contactCms.inputHelpText}
                  className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-foreground focus:border-accent focus:outline-none focus:ring-2 focus:ring-ring/20"
                />
              </div>

              {/* Consent & Privacy */}
              <div className="space-y-2.5 rounded-xl border border-border bg-section/80 p-3.5 text-xs">
                <label className="flex cursor-pointer items-start gap-2.5">
                  <input
                    type="checkbox"
                    checked={consentAccepted}
                    onChange={(e) => setConsentAccepted(e.target.checked)}
                    required
                    className="mt-0.5 h-4 w-4 rounded border-border accent-accent"
                  />
                  <span className="leading-relaxed text-foreground">{consentTextBody}</span>
                </label>
                <label className="flex cursor-pointer items-start gap-2.5">
                  <input
                    type="checkbox"
                    checked={whatsappOptIn}
                    onChange={(e) => setWhatsappOptIn(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-border accent-accent"
                  />
                  <span className="leading-relaxed text-muted-foreground">
                    {contactCms.whatsappConsentLabel}
                  </span>
                </label>
                <p className="flex items-center gap-1.5 pt-1 text-[11px] text-muted-foreground">
                  <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-emerald-600" aria-hidden="true" />
                  <span>{contactCms.privacyGuidance}</span>
                </p>
              </div>

              {errorMsg ? (
                <div
                  role="alert"
                  className="rounded-lg border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-xs font-medium text-destructive"
                >
                  {errorMsg}
                </div>
              ) : null}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                {allowContactReveal ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={revealingPhone}
                    onClick={handleRevealContactDesk}
                    className="gap-1.5"
                  >
                    {revealingPhone ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    ) : (
                      <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    {contactCms.revealPhoneCtaLabel}
                  </Button>
                ) : (
                  <span />
                )}

                <div className="flex items-center gap-2">
                  <Button type="button" variant="outline" size="sm" onClick={onClose}>
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    variant="accent"
                    size="sm"
                    disabled={submitting}
                    className="gap-1.5 font-semibold"
                  >
                    {submitting ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" /> : null}
                    {tab === "callback"
                      ? contactCms.submitCallbackCtaLabel
                      : tab === "visit"
                        ? contactCms.submitVisitCtaLabel
                        : contactCms.submitEnquiryCtaLabel}
                  </Button>
                </div>
              </div>

              {revealError ? (
                <p className="text-xs font-medium text-destructive">{revealError}</p>
              ) : null}

              {revealedDesk ? (
                <div className="rounded-xl border border-border bg-section p-3.5 text-xs">
                  <div className="flex items-center gap-2 font-semibold text-primary">
                    <Phone className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                    <span>{revealedDesk.displayName ?? "Authorized Advertiser Desk"}</span>
                  </div>
                  {revealedDesk.available && revealedDesk.phone ? (
                    <p className="mt-1 font-mono text-sm font-bold text-primary">
                      {revealedDesk.phone}
                    </p>
                  ) : (
                    <p className="mt-1 text-muted-foreground">
                      {revealedDesk.reason ??
                        "Advertiser prefers direct platform enquiry messaging before sharing a phone line."}
                    </p>
                  )}
                </div>
              ) : null}
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
