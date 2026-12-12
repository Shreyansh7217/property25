"use client";

import * as React from "react";
import {
  Calendar,
  CheckCircle2,
  FileText,
  LockKeyhole,
  Loader2,
  MessageSquare,
  PhoneCall,
  ShieldCheck,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { usePublicReadOnly } from "@/components/shared/public-read-only-context";
import {
  DEFAULT_CRM_PLATFORM_SETTINGS,
  VISIT_TIME_WINDOWS,
  type EnquiryContactMethodValue,
  type EnquiryIntentValue,
} from "@/validations/crm";

export type ProjectContactMode = "enquiry" | "callback" | "visit";

interface ProjectContactPanelProps {
  projectId: string;
  projectName: string;
  builderName: string;
  localityCity: string;
  priceDisplay: string;
  selectedConfiguration?: string | null;
  hasBrochure?: boolean;
  brochureUrl?: string | null;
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

function createIdempotencyKey(): string {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `prj-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

/**
 * Shared Project Enquiry & Site Visit Form wired to real POST /api/enquiries (UI-12 Phase 26)
 * - Supports Request Project Details, Request Callback, Brochure Request, and Request Site Visit.
 * - Never fabricates confirmed site visit bookings — explicitly shows "Pending Confirmation".
 */
function ProjectContactFormBody({
  projectId,
  projectName,
  builderName,
  selectedConfiguration,
  mode,
  onModeChange,
  consentTextBody = DEFAULT_CRM_PLATFORM_SETTINGS.consentTextBody,
  onSubmittedSuccess,
}: {
  projectId: string;
  projectName: string;
  builderName: string;
  selectedConfiguration?: string | null;
  mode: ProjectContactMode;
  onModeChange: (next: ProjectContactMode) => void;
  consentTextBody?: string;
  onSubmittedSuccess?: () => void;
}) {
  const [fullName, setFullName] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [preferredContactMethod, setPreferredContactMethod] =
    React.useState<EnquiryContactMethodValue>("PHONE");
  const [callbackWindow, setCallbackWindow] = React.useState("");
  const [visitDateIst, setVisitDateIst] = React.useState(getTodayIstDateString);
  const [visitTimeWindow, setVisitTimeWindow] = React.useState<string>(
    VISIT_TIME_WINDOWS[0]
  );
  const [requestBrochure, setRequestBrochure] = React.useState(false);
  const [message, setMessage] = React.useState("");
  const [consentAccepted, setConsentAccepted] = React.useState(false);
  const [idempotencyKey, setIdempotencyKey] = React.useState(createIdempotencyKey);

  const [submitting, setSubmitting] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);
  const [submitted, setSubmitted] = React.useState<{
    enquiryId: string;
    isVisit: boolean;
    deduplicated: boolean;
  } | null>(null);

  React.useEffect(() => {
    if (selectedConfiguration) {
      setMessage(
        `I am interested in the ${selectedConfiguration} configuration at ${projectName}. Please share pricing details and availability.`
      );
      setSubmitted(null);
    }
  }, [selectedConfiguration, projectName]);

  const minVisitDate = getTodayIstDateString();

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setSubmitting(true);
    setErrorMsg(null);

    const activeIntent: EnquiryIntentValue =
      mode === "visit"
        ? "SITE_VISIT_REQUEST"
        : mode === "callback"
          ? "CALLBACK_REQUEST"
          : requestBrochure
            ? "BROCHURE_REQUEST"
            : "BUY_ENQUIRY";

    const visitHourIst = visitTimeWindow.includes("Evening")
      ? "17:00:00"
      : visitTimeWindow.includes("Afternoon")
        ? "14:00:00"
        : "10:30:00";

    const defaultMessage =
      mode === "visit"
        ? `Requesting an in-person site visit for ${projectName} on ${visitDateIst} (${visitTimeWindow}).`
        : mode === "callback"
          ? `Please call me back regarding ${projectName}${selectedConfiguration ? ` (${selectedConfiguration})` : ""}.`
          : requestBrochure
            ? `Please share official brochure, floor plans, and payment schedule for ${projectName}.`
            : `I would like complete pricing details and availability for ${projectName}${selectedConfiguration ? ` (${selectedConfiguration})` : ""}.`;

    const trimmedMsg = message.trim();
    const payload = {
      projectId,
      intent: activeIntent,
      fullName: fullName.trim(),
      email: email.trim(),
      phone: phone.trim(),
      preferredContactMethod,
      preferredCallbackTime:
        mode === "callback"
          ? callbackWindow.trim() || "Between 10:00 AM and 7:00 PM IST"
          : null,
      message: trimmedMsg.length >= 10 ? trimmedMsg : defaultMessage,
      consentAccepted,
      whatsappOptIn: false,
      idempotencyKey,
      ...(selectedConfiguration ? { timelineNote: `Config: ${selectedConfiguration}` } : {}),
      ...(mode === "visit"
        ? {
            preferredVisitAt: `${visitDateIst}T${visitHourIst}+05:30`,
            preferredVisitWindow: visitTimeWindow,
          }
        : {}),
    };

    try {
      const response = await fetch("/api/enquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await response.json();
      if (!response.ok) {
        setErrorMsg(
          data?.error ??
            data?.message ??
            "We could not record your project enquiry right now. Please check your details and try again."
        );
        return;
      }

      setSubmitted({
        enquiryId: data.enquiryId ?? "recorded",
        isVisit: mode === "visit",
        deduplicated: Boolean(data.deduplicated),
      });
      setIdempotencyKey(createIdempotencyKey());
      onSubmittedSuccess?.();
    } catch {
      setErrorMsg(
        "Unable to connect right now. Please verify your internet connection and retry."
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-4">
      {/* Mode Switcher */}
      <div
        role="tablist"
        aria-label="Project enquiry options"
        className="grid grid-cols-3 gap-1 rounded-xl border border-border bg-section p-1"
      >
        <button
          type="button"
          role="tab"
          aria-selected={mode === "enquiry"}
          onClick={() => {
            onModeChange("enquiry");
            setSubmitted(null);
            setErrorMsg(null);
          }}
          className={`inline-flex min-h-[36px] items-center justify-center gap-1 rounded-lg px-2 py-1.5 text-xs font-semibold transition ${
            mode === "enquiry"
              ? "bg-primary text-white shadow-subtle"
              : "text-slate-600 hover:text-primary"
          }`}
        >
          <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Details</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === "callback"}
          onClick={() => {
            onModeChange("callback");
            setSubmitted(null);
            setErrorMsg(null);
          }}
          className={`inline-flex min-h-[36px] items-center justify-center gap-1 rounded-lg px-2 py-1.5 text-xs font-semibold transition ${
            mode === "callback"
              ? "bg-primary text-white shadow-subtle"
              : "text-slate-600 hover:text-primary"
          }`}
        >
          <PhoneCall className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Callback</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === "visit"}
          onClick={() => {
            onModeChange("visit");
            setSubmitted(null);
            setErrorMsg(null);
          }}
          className={`inline-flex min-h-[36px] items-center justify-center gap-1 rounded-lg px-2 py-1.5 text-xs font-semibold transition ${
            mode === "visit"
              ? "bg-primary text-white shadow-subtle"
              : "text-slate-600 hover:text-primary"
          }`}
        >
          <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Site Visit</span>
        </button>
      </div>

      {submitted ? (
        <div
          role="status"
          className="space-y-3 rounded-xl border border-emerald-200 bg-emerald-50/75 p-4"
        >
          <div className="flex items-start gap-2.5">
            <CheckCircle2
              className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700"
              aria-hidden="true"
            />
            <div className="space-y-1">
              <h3 className="font-display text-sm font-bold text-foreground">
                {submitted.isVisit
                  ? "Site Visit Request Recorded"
                  : "Project Enquiry Received"}
              </h3>
              <p className="text-xs leading-relaxed text-slate-700">
                {submitted.isVisit
                  ? `Your preferred visit window for ${projectName} has been sent to ${builderName}. Site visit requests remain pending confirmation until scheduled by the developer team.`
                  : `Your enquiry for ${projectName} has been stored cleanly and routed to ${builderName} and our review desk.`}
              </p>
              {submitted.isVisit ? (
                <Badge className="mt-1 border border-emerald-300 bg-white text-[10px] font-semibold text-emerald-800">
                  Status: Requested — Pending Developer Confirmation
                </Badge>
              ) : null}
            </div>
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              setSubmitted(null);
              setMessage("");
            }}
            className="w-full bg-surface text-xs"
          >
            Submit Another Request
          </Button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-3">
          {selectedConfiguration ? (
            <div className="rounded-lg border border-accent/25 bg-accent/5 px-3 py-2 text-xs text-primary">
              Enquiring about:{" "}
              <strong className="font-semibold">{selectedConfiguration}</strong>
            </div>
          ) : null}

          <div>
            <label
              htmlFor={`prj-name-${projectId}`}
              className="mb-1 block text-xs font-semibold text-primary"
            >
              Full Name *
            </label>
            <input
              id={`prj-name-${projectId}`}
              type="text"
              required
              minLength={2}
              maxLength={100}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="e.g., Priya Nair"
              className="h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm text-primary focus:border-accent focus:outline-none focus:ring-2 focus:ring-ring/20"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-1">
            <div>
              <label
                htmlFor={`prj-phone-${projectId}`}
                className="mb-1 block text-xs font-semibold text-primary"
              >
                Mobile Number (+91) *
              </label>
              <input
                id={`prj-phone-${projectId}`}
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98XXXXXXXX"
                className="h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm text-primary focus:border-accent focus:outline-none focus:ring-2 focus:ring-ring/20"
              />
            </div>

            <div>
              <label
                htmlFor={`prj-email-${projectId}`}
                className="mb-1 block text-xs font-semibold text-primary"
              >
                Email Address *
              </label>
              <input
                id={`prj-email-${projectId}`}
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className="h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm text-primary focus:border-accent focus:outline-none focus:ring-2 focus:ring-ring/20"
              />
            </div>
          </div>

          {mode === "visit" ? (
            <div className="space-y-2.5 rounded-xl border border-border bg-section/70 p-3">
              <div>
                <label
                  htmlFor={`prj-visit-date-${projectId}`}
                  className="mb-1 block text-xs font-semibold text-primary"
                >
                  Preferred Visit Date (IST) *
                </label>
                <input
                  id={`prj-visit-date-${projectId}`}
                  type="date"
                  required
                  min={minVisitDate}
                  value={visitDateIst}
                  onChange={(e) => setVisitDateIst(e.target.value)}
                  className="h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm text-primary focus:border-accent focus:outline-none"
                />
              </div>
              <div>
                <label
                  htmlFor={`prj-visit-window-${projectId}`}
                  className="mb-1 block text-xs font-semibold text-primary"
                >
                  Preferred Time Slot *
                </label>
                <select
                  id={`prj-visit-window-${projectId}`}
                  value={visitTimeWindow}
                  onChange={(e) => setVisitTimeWindow(e.target.value)}
                  className="h-10 w-full rounded-lg border border-border bg-surface px-3 text-xs font-medium text-primary focus:border-accent focus:outline-none"
                >
                  {VISIT_TIME_WINDOWS.map((slot) => (
                    <option key={slot} value={slot}>
                      {slot}
                    </option>
                  ))}
                </select>
              </div>
              <p className="text-[11px] leading-relaxed text-muted-foreground">
                Submitting a request does not guarantee an appointment until
                confirmed by the developer representative.
              </p>
            </div>
          ) : null}

          {mode === "callback" ? (
            <div>
              <label
                htmlFor={`prj-cb-time-${projectId}`}
                className="mb-1 block text-xs font-semibold text-primary"
              >
                Preferred Callback Time (IST)
              </label>
              <input
                id={`prj-cb-time-${projectId}`}
                type="text"
                maxLength={80}
                value={callbackWindow}
                onChange={(e) => setCallbackWindow(e.target.value)}
                placeholder="e.g., Weekdays 5 PM – 7 PM IST"
                className="h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm text-primary focus:border-accent focus:outline-none"
              />
            </div>
          ) : null}

          {mode === "enquiry" ? (
            <div className="flex items-center justify-between gap-2">
              <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-700">
                <input
                  type="checkbox"
                  checked={requestBrochure}
                  onChange={(e) => setRequestBrochure(e.target.checked)}
                  className="h-4 w-4 rounded border-border accent-accent"
                />
                <span>Also request brochure &amp; floor plan sheet</span>
              </label>
            </div>
          ) : null}

          <div>
            <label
              htmlFor={`prj-contact-method-${projectId}`}
              className="mb-1 block text-xs font-semibold text-primary"
            >
              Preferred Contact Channel
            </label>
            <select
              id={`prj-contact-method-${projectId}`}
              value={preferredContactMethod}
              onChange={(e) =>
                setPreferredContactMethod(
                  e.target.value as EnquiryContactMethodValue
                )
              }
              className="h-10 w-full rounded-lg border border-border bg-surface px-3 text-xs font-medium text-primary focus:border-accent focus:outline-none"
            >
              <option value="PHONE">Phone Call</option>
              <option value="EMAIL">Email</option>
              <option value="WHATSAPP">WhatsApp</option>
              <option value="ANY">Any Channel</option>
            </select>
          </div>

          <div>
            <label
              htmlFor={`prj-msg-${projectId}`}
              className="mb-1 block text-xs font-semibold text-primary"
            >
              Notes / Specific Questions (Optional)
            </label>
            <textarea
              id={`prj-msg-${projectId}`}
              rows={2}
              maxLength={1000}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Share configuration preference, budget, or possession questions..."
              className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-xs text-primary focus:border-accent focus:outline-none focus:ring-2 focus:ring-ring/20"
            />
          </div>

          <label className="flex cursor-pointer items-start gap-2 rounded-xl border border-border/80 bg-section/60 p-3 text-[11px] leading-relaxed text-slate-700">
            <input
              type="checkbox"
              required
              checked={consentAccepted}
              onChange={(e) => setConsentAccepted(e.target.checked)}
              className="mt-0.5 h-4 w-4 shrink-0 rounded border-border accent-accent"
            />
            <span>{consentTextBody}</span>
          </label>

          {errorMsg ? (
            <div
              role="alert"
              className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs font-medium text-destructive"
            >
              {errorMsg}
            </div>
          ) : null}

          <Button
            type="submit"
            variant="accent"
            disabled={submitting}
            className="h-11 w-full gap-1.5 font-semibold"
          >
            {submitting ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : null}
            <span>
              {mode === "visit"
                ? "Request Site Visit"
                : mode === "callback"
                  ? "Request Developer Callback"
                  : requestBrochure
                    ? "Request Brochure & Pricing"
                    : "Request Project Details"}
            </span>
          </Button>

          <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
            <ShieldCheck
              className="h-3.5 w-3.5 shrink-0 text-emerald-700"
              aria-hidden="true"
            />
            <span>
              Shared privately with {builderName} only. No login required.
            </span>
          </p>
        </form>
      )}
    </div>
  );
}

/**
 * Desktop Sticky Project Contact Card + Mobile Sticky Bottom CTA Bar & Slide-Up Sheet
 */
export function ProjectContactPanel({
  projectId,
  projectName,
  builderName,
  localityCity,
  priceDisplay,
  selectedConfiguration,
  hasBrochure,
  brochureUrl,
  consentTextBody,
}: ProjectContactPanelProps) {
  const publicReadOnly = usePublicReadOnly();
  const [mode, setMode] = React.useState<ProjectContactMode>("enquiry");
  const [mobileSheetOpen, setMobileSheetOpen] = React.useState(false);

  React.useEffect(() => {
    if (selectedConfiguration && !publicReadOnly) {
      setMode("enquiry");
      if (typeof window !== "undefined" && window.innerWidth < 1024) {
        setMobileSheetOpen(true);
      }
    }
  }, [selectedConfiguration, publicReadOnly]);

  React.useEffect(() => {
    if (!mobileSheetOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileSheetOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      document.removeEventListener("keydown", onKey);
    };
  }, [mobileSheetOpen]);

  if (publicReadOnly) {
    return (
      <Card id="project-enquiry" className="scroll-mt-32 border-border bg-surface shadow-card">
        <CardHeader className="border-b border-border/80 p25-inverse bg-inverse px-5 py-4 text-inverse-foreground">
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-inverse-foreground/85">
            Project Information
          </p>
          <CardTitle className="mt-1 font-display text-lg font-bold text-white">
            {projectName}
          </CardTitle>
          <p className="text-xs text-slate-200">{builderName} · {localityCity}</p>
        </CardHeader>
        <CardContent className="space-y-4 p-5">
          <div className="flex items-center justify-between rounded-xl border border-border/80 bg-section/70 px-3.5 py-2.5">
            <div>
              <span className="block text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                Disclosed Price Range
              </span>
              <span className="font-display text-base font-bold text-primary">{priceDisplay}</span>
            </div>
            {hasBrochure && brochureUrl ? (
              <Button asChild size="sm" variant="outline" className="h-8 gap-1 bg-surface text-xs">
                <a href={brochureUrl} target="_blank" rel="noopener noreferrer">
                  <FileText className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                  <span>Brochure</span>
                </a>
              </Button>
            ) : null}
          </div>
          <div className="rounded-xl border border-border bg-section/70 p-4">
            <p className="flex items-center gap-2 text-sm font-semibold text-foreground">
              <LockKeyhole className="size-4 text-primary" aria-hidden="true" />
              Enquiries locked for launch
            </p>
            <p className="mt-1.5 text-xs leading-5 text-muted-foreground">
              You can browse project details and documents. Enquiry and visit requests will open after launch.
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      {/* Desktop Sticky Right-Side Contact Panel */}
      <Card
        id="project-enquiry"
        className="scroll-mt-32 border-border bg-surface shadow-card lg:sticky lg:top-[128px]"
      >
        <CardHeader className="border-b border-border/80 p25-inverse bg-inverse px-5 py-4 text-inverse-foreground">
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-inverse-foreground/85">
            Direct Project Enquiry
          </p>
          <CardTitle className="mt-1 font-display text-lg font-bold text-white">
            {projectName}
          </CardTitle>
          <p className="text-xs text-slate-200">
            {builderName} · {localityCity}
          </p>
        </CardHeader>

        <CardContent className="space-y-4 p-5">
          <div className="flex items-center justify-between rounded-xl border border-border/80 bg-section/70 px-3.5 py-2.5">
            <div>
              <span className="block text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                Disclosed Price Range
              </span>
              <span className="font-display text-base font-bold text-primary">
                {priceDisplay}
              </span>
            </div>
            {hasBrochure && brochureUrl ? (
              <Button asChild size="sm" variant="outline" className="h-8 gap-1 bg-surface text-xs">
                <a href={brochureUrl} target="_blank" rel="noopener noreferrer">
                  <FileText className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                  <span>Brochure</span>
                </a>
              </Button>
            ) : null}
          </div>

          <ProjectContactFormBody
            projectId={projectId}
            projectName={projectName}
            builderName={builderName}
            selectedConfiguration={selectedConfiguration}
            mode={mode}
            onModeChange={setMode}
            consentTextBody={consentTextBody}
          />
        </CardContent>
      </Card>

      {/* Mobile Sticky Bottom Action Bar */}
      <div
        className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-surface/95 px-3 py-2.5 shadow-elevated backdrop-blur-sm lg:hidden"
        role="region"
        aria-label="Quick project contact actions"
      >
        <div className="mx-auto flex max-w-xl items-center gap-2">
          <div className="min-w-0 flex-1 pr-1">
            <span className="block truncate text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
              {projectName}
            </span>
            <span className="block truncate font-display text-sm font-bold text-primary">
              {priceDisplay}
            </span>
          </div>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => {
              setMode("visit");
              setMobileSheetOpen(true);
            }}
            className="min-h-[42px] shrink-0 gap-1.5 text-xs font-semibold"
          >
            <Calendar className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
            <span>Site Visit</span>
          </Button>
          <Button
            type="button"
            size="sm"
            variant="accent"
            onClick={() => {
              setMode("enquiry");
              setMobileSheetOpen(true);
            }}
            className="min-h-[42px] shrink-0 gap-1.5 text-xs font-semibold"
          >
            <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Enquire</span>
          </Button>
        </div>
      </div>

      {/* Mobile Slide-Up Contact Sheet */}
      {mobileSheetOpen ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Contact ${builderName} about ${projectName}`}
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/65 backdrop-blur-sm lg:hidden"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setMobileSheetOpen(false);
          }}
        >
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-t-2xl border-t border-border bg-surface shadow-modal">
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-border p25-inverse bg-inverse px-5 py-4 text-inverse-foreground">
              <div className="min-w-0">
                <p className="truncate font-display text-base font-bold text-white">
                  {projectName}
                </p>
                <p className="truncate text-xs text-inverse-foreground/85">{builderName}</p>
              </div>
              <button
                type="button"
                onClick={() => setMobileSheetOpen(false)}
                aria-label="Close project enquiry sheet"
                className="rounded-lg border border-white/20 p-1.5 text-white hover:bg-white/10"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <div className="p-5">
              <ProjectContactFormBody
                projectId={projectId}
                projectName={projectName}
                builderName={builderName}
                selectedConfiguration={selectedConfiguration}
                mode={mode}
                onModeChange={setMode}
                consentTextBody={consentTextBody}
              />
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
