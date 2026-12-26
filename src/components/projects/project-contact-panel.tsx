"use client";

import * as React from "react";
import Link from "next/link";
import * as Dialog from "@radix-ui/react-dialog";
import {
  AlertCircle,
  Building2,
  Calendar,
  CheckCircle2,
  FileText,
  Info,
  Loader2,
  Mail,
  MessageSquare,
  Phone,
  PhoneCall,
  ShieldCheck,
  User,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  openLaunchRegistration,
  usePublicReadOnly,
} from "@/components/shared/public-read-only-context";
import { indiaTimeToIso, isVisitTimeOpen, toIndiaTimeField } from "@/lib/property/visit-time";
import { cn } from "@/lib/utils/cn";
import { DEFAULT_CRM_PLATFORM_SETTINGS } from "@/validations/crm";

export type ProjectContactTab = "enquiry" | "callback" | "visit" | "brochure";

export interface ProjectContactPanelProps {
  projectId: string;
  projectName: string;
  builderName: string;
  builderSlug?: string | null;
  localityCity: string;
  priceDisplay: string;
  reraRegistrationNo?: string | null;
  brochureUrl?: string | null;
  externalActiveTab?: ProjectContactTab;
  externalSelectedConfig?: string | null;
  externalOpenSignal?: number;
}

const TAB_CONFIG: Array<{
  id: ProjectContactTab;
  label: string;
  shortLabel: string;
  intent:
    | "BUY_ENQUIRY"
    | "CALLBACK_REQUEST"
    | "SITE_VISIT_REQUEST"
    | "BROCHURE_REQUEST";
  cta: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    id: "enquiry",
    label: "Enquire",
    shortLabel: "Enquire",
    intent: "BUY_ENQUIRY",
    cta: "Send Project Enquiry",
    icon: MessageSquare,
  },
  {
    id: "visit",
    label: "Site Visit",
    shortLabel: "Visit",
    intent: "SITE_VISIT_REQUEST",
    cta: "Request Site Visit",
    icon: Calendar,
  },
  {
    id: "callback",
    label: "Callback",
    shortLabel: "Callback",
    intent: "CALLBACK_REQUEST",
    cta: "Request Callback",
    icon: PhoneCall,
  },
  {
    id: "brochure",
    label: "Brochure",
    shortLabel: "Brochure",
    intent: "BROCHURE_REQUEST",
    cta: "Request Project Brochure",
    icon: FileText,
  },
];

const VISIT_LEAD_HOURS = DEFAULT_CRM_PLATFORM_SETTINGS.siteVisitMinLeadHours;

interface FieldErrors {
  fullName?: string;
  phone?: string;
  email?: string;
  visitDateTime?: string;
  consent?: string;
}

/** Tomorrow at 11 AM in India. */
function getDefaultVisitDateTime(): string {
  return `${toIndiaTimeField(new Date(Date.now() + 86_400_000)).slice(0, 10)}T11:00`;
}

interface QuickVisitSlot {
  id: string;
  label: string;
  value: string;
}

function buildQuickVisitSlots(): QuickVisitSlot[] {
  const now = new Date();
  const istOffsetMs = 5.5 * 60 * 60 * 1000;
  const istNow = new Date(now.getTime() + istOffsetMs);
  const makeSlot = (daysFromToday: number, hourIst: number): string => {
    const target = new Date(
      Date.UTC(
        istNow.getUTCFullYear(),
        istNow.getUTCMonth(),
        istNow.getUTCDate() + daysFromToday,
        hourIst,
        0,
        0
      )
    );
    const pad = (n: number) => String(n).padStart(2, "0");
    return `${target.getUTCFullYear()}-${pad(target.getUTCMonth() + 1)}-${pad(target.getUTCDate())}T${pad(target.getUTCHours())}:${pad(target.getUTCMinutes())}`;
  };

  const weekday = istNow.getUTCDay(); // 0=Sun..6=Sat
  const daysToSat = ((6 - weekday + 7) % 7) || 7;
  const daysToSun = ((0 - weekday + 7) % 7) || 7;

  return [
    { id: "tmrw-11", label: "Tomorrow 11 AM", value: makeSlot(1, 11) },
    { id: "tmrw-16", label: "Tomorrow 4 PM", value: makeSlot(1, 16) },
    { id: "plus2-11", label: "+2 Days 11 AM", value: makeSlot(2, 11) },
    { id: "sat-11", label: "Saturday 11 AM", value: makeSlot(daysToSat, 11) },
    { id: "sun-11", label: "Sunday 11 AM", value: makeSlot(daysToSun, 11) },
  ];
}

function sanitizeIndianPhone(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("91")) {
    return digits.slice(2);
  }
  if (digits.length === 11 && digits.startsWith("0")) {
    return digits.slice(1);
  }
  return digits;
}

function buildDefaultMessage(
  tab: ProjectContactTab,
  projectName: string,
  config?: string | null
): string {
  const configSuffix = config ? ` (${config})` : "";
  switch (tab) {
    case "visit":
      return `I would like to request a guided site visit for ${projectName}${configSuffix}.`;
    case "callback":
      return `Please call me back regarding availability and pricing for ${projectName}${configSuffix}.`;
    case "brochure":
      return `Please share the official project brochure, floor plans, and price sheet for ${projectName}${configSuffix}.`;
    default:
      return `I am interested in ${projectName}${configSuffix}. Please share current pricing, available units, and payment schedule.`;
  }
}

function generateIdempotencyKey(projectId: string, intent: string): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `prj-${projectId.slice(0, 8)}-${intent}-${crypto.randomUUID()}`;
  }
  return `prj-${projectId.slice(0, 8)}-${intent}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

/**
 * Sticky Desktop Project Enquiry, Site Visit, Callback & Brochure Panel (Property25 Phase 21)
 * + Accessible Radix Mobile Bottom Sheet + Auto-Hiding Mobile Sticky Conversion Bar
 * - Connects directly to real POST /api/enquiries with projectId & idempotency key.
 * - Synchronous submitLockRef prevents duplicate submissions under rapid taps.
 * - Inline field validation with aria-invalid / aria-describedby; preserves inputs on API failure.
 * - Keeps exactly one consent checkbox for clean compliance and deterministic accessibility.
 */
export function ProjectContactPanel({
  projectId,
  projectName,
  builderName,
  builderSlug,
  localityCity,
  priceDisplay,
  reraRegistrationNo,
  brochureUrl,
  externalActiveTab,
  externalSelectedConfig,
  externalOpenSignal,
}: ProjectContactPanelProps) {
  const isPublicReadOnly = usePublicReadOnly();
  const [activeTab, setActiveTab] = React.useState<ProjectContactTab>(
    externalActiveTab ?? "enquiry"
  );
  const [selectedConfig, setSelectedConfig] = React.useState<string | null>(
    externalSelectedConfig ?? null
  );
  const [mobileSheetOpen, setMobileSheetOpen] = React.useState(false);

  const [fullName, setFullName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [message, setMessage] = React.useState(() =>
    buildDefaultMessage(externalActiveTab ?? "enquiry", projectName, externalSelectedConfig)
  );
  const [preferredVisitAt, setPreferredVisitAt] = React.useState(getDefaultVisitDateTime);
  const [consentAccepted, setConsentAccepted] = React.useState(false);

  const [fieldErrors, setFieldErrors] = React.useState<FieldErrors>({});
  const [submitting, setSubmitting] = React.useState(false);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const [result, setResult] = React.useState<{
    enquiryId: string;
    siteVisitId: string | null;
    siteVisitStatus: string | null;
    intent: string;
    deduplicated: boolean;
  } | null>(null);

  const submitLockRef = React.useRef(false);
  const attemptRef = React.useRef<{ attempt: string; key: string } | null>(null);
  const panelRef = React.useRef<HTMLDivElement>(null);
  const quickSlots = React.useMemo(() => buildQuickVisitSlots(), []);

  // React to external triggers (e.g. clicking "Enquire" on a configuration row or "Request Brochure")
  React.useEffect(() => {
    if (!externalOpenSignal) return;
    const nextTab = externalActiveTab ?? "enquiry";
    setActiveTab(nextTab);
    setSelectedConfig(externalSelectedConfig ?? null);
    setMessage(buildDefaultMessage(nextTab, projectName, externalSelectedConfig));
    setResult(null);
    setErrorMessage(null);
    setFieldErrors({});
    if (typeof window !== "undefined" && window.innerWidth < 1024) {
      setMobileSheetOpen(true);
    } else if (panelRef.current) {
      panelRef.current.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }, [externalOpenSignal, externalActiveTab, externalSelectedConfig, projectName]);

  const currentTabConfig =
    TAB_CONFIG.find((t) => t.id === activeTab) ?? TAB_CONFIG[0]!;

  const switchTab = (next: ProjectContactTab) => {
    setActiveTab(next);
    setResult(null);
    setErrorMessage(null);
    setFieldErrors({});
    // Only the suggested text changes with the tab; words the visitor typed stay.
    setMessage((current) =>
      current === buildDefaultMessage(activeTab, projectName, selectedConfig)
        ? buildDefaultMessage(next, projectName, selectedConfig)
        : current
    );
  };

  const validateFields = (): FieldErrors => {
    const errors: FieldErrors = {};
    if (fullName.trim().length < 2) {
      errors.fullName = "Enter your full name (at least 2 characters).";
    }
    const cleanPhone = sanitizeIndianPhone(phone);
    if (!/^[6-9]\d{9}$/.test(cleanPhone)) {
      errors.phone = "Enter a valid 10-digit Indian mobile number.";
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      errors.email = "Enter a valid email address.";
    }
    if (activeTab === "visit" && !preferredVisitAt.trim()) {
      errors.visitDateTime = "Select a preferred visit date and time.";
    } else if (activeTab === "visit" && !isVisitTimeOpen(preferredVisitAt, VISIT_LEAD_HOURS)) {
      errors.visitDateTime = `Choose a time at least ${VISIT_LEAD_HOURS} hours from now.`;
    }
    if (!consentAccepted) {
      errors.consent = "Please confirm consent before submitting your enquiry.";
    }
    return errors;
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (submitLockRef.current) return;

    setErrorMessage(null);
    const errors = validateFields();
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) {
      return;
    }

    submitLockRef.current = true;
    setSubmitting(true);
    try {
      const isoVisit = activeTab === "visit" ? (indiaTimeToIso(preferredVisitAt) ?? undefined) : undefined;
      // A retry after a lost reply carries the same key, so the developer gets one enquiry.
      const attempt = JSON.stringify([currentTabConfig.intent, isoVisit, fullName, phone, email, message]);
      if (attemptRef.current?.attempt !== attempt) {
        attemptRef.current = { attempt, key: generateIdempotencyKey(projectId, currentTabConfig.intent) };
      }

      const payload = {
        projectId,
        fullName: fullName.trim(),
        email: email.trim(),
        phone: sanitizeIndianPhone(phone),
        intent: currentTabConfig.intent,
        message: message.trim(),
        timelineNote: selectedConfig ? `Config: ${selectedConfig}` : undefined,
        preferredVisitAt: isoVisit,
        consentAccepted: true,
        idempotencyKey: attemptRef.current.key,
      };

      const res = await fetch("/api/enquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMessage(
          data.message ||
            data.error ||
            "Unable to record your enquiry right now. Please verify your details and retry."
        );
        return;
      }

      setResult({
        enquiryId: data.enquiryId ?? "recorded",
        siteVisitId: data.siteVisitId ?? null,
        siteVisitStatus: data.siteVisitStatus ?? null,
        intent: currentTabConfig.intent,
        deduplicated: Boolean(data.deduplicated),
      });
    } catch {
      setErrorMessage("Network error while sending your enquiry. Please try again.");
    } finally {
      submitLockRef.current = false;
      setSubmitting(false);
    }
  };

  const formContent = (idPrefix: string, isMobileSheet = false) => {
    const formId = `${idPrefix}-project-contact-form`;

    if (isPublicReadOnly) {
      return (
        <div className="space-y-4">
          <div className="rounded-xl border border-amber-300/70 bg-amber-50/75 p-4 text-xs leading-relaxed text-amber-950">
            <div className="flex items-start gap-2.5">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-800" aria-hidden="true" />
              <div className="space-y-1.5">
                <p className="font-semibold text-amber-950">
                  Preview Lock Active — Direct Project Enquiries Paused
                </p>
                <p>
                  Direct project enquiries are paused while Property25 runs in public preview mode. Register for early access to receive updates when live bookings open.
                </p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => openLaunchRegistration()}
                  className="mt-1 h-8 rounded-[8px] border-amber-300 bg-surface text-xs font-semibold text-amber-950 hover:bg-amber-100/50"
                >
                  Register for Early Access
                </Button>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-border bg-warm/45 p-4 text-xs text-muted-foreground">
            <p className="font-semibold text-foreground">{projectName}</p>
            <p className="mt-1">
              Developed by <strong className="text-foreground">{builderName}</strong> ·{" "}
              {localityCity}
            </p>
            <p className="mt-1 font-display text-sm font-bold text-foreground tabular-nums">
              {priceDisplay}
            </p>
          </div>
        </div>
      );
    }

    if (result) {
      const isVisit = result.intent === "SITE_VISIT_REQUEST";
      const isBrochure = result.intent === "BROCHURE_REQUEST";
      return (
        <div
          role="status"
          aria-live="polite"
          className="space-y-4 rounded-xl border border-[#18794E]/30 bg-[#18794E]/[0.07] p-5"
        >
          <div className="flex items-start gap-3">
            <CheckCircle2
              className="mt-0.5 h-5 w-5 shrink-0 text-[#18794E]"
              aria-hidden="true"
            />
            <div className="space-y-1">
              <p className="font-display text-base font-bold text-foreground">
                {isVisit
                  ? "Site Visit Request Recorded"
                  : isBrochure
                    ? "Brochure Request Recorded"
                    : "Project Enquiry Sent"}
              </p>
              <p className="text-xs leading-relaxed text-foreground/85">
                {isVisit
                  ? `Your site visit request for ${projectName} has been shared with ${builderName}'s sales desk to confirm your preferred slot.`
                  : `Your enquiry for ${projectName} has been routed to ${builderName}.`}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <Badge
              variant="outline"
              className="border-[#18794E]/35 bg-surface font-mono text-foreground"
            >
              Reference {result.enquiryId.slice(-8).toUpperCase()}
            </Badge>
            {isVisit ? (
              <Badge
                variant="outline"
                className="border-amber-300 bg-amber-50 text-amber-900"
              >
                Status: Pending Developer Confirmation
              </Badge>
            ) : null}
            {result.deduplicated ? (
              <Badge variant="outline" className="bg-surface text-muted-foreground">
                Existing Active Request Linked
              </Badge>
            ) : null}
          </div>

          {isBrochure && brochureUrl ? (
            <Button
              asChild
              variant="primary"
              size="sm"
              className="w-full gap-1.5 rounded-[10px] font-semibold"
            >
              <a href={brochureUrl} target="_blank" rel="noopener noreferrer">
                <FileText className="h-4 w-4" aria-hidden="true" />
                <span>Open Approved Brochure</span>
              </a>
            </Button>
          ) : null}

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              setResult(null);
              setErrorMessage(null);
              setFieldErrors({});
            }}
            className="w-full rounded-[10px] border-border bg-surface text-xs font-semibold text-foreground"
          >
            Submit Another Request
          </Button>
        </div>
      );
    }

    const inputClass = (hasErr?: string) =>
      cn(
        "h-10 w-full rounded-[10px] border bg-surface pl-9 pr-3 text-sm text-foreground placeholder:text-muted-foreground transition-colors focus:outline-none focus:ring-2",
        hasErr
          ? "border-destructive focus:border-destructive focus:ring-destructive/15"
          : "border-border hover:border-border-strong focus:border-primary focus:ring-primary/15"
      );

    return (
      <div className="space-y-4">
        {/* Intent Tabs */}
        <div
          role="tablist"
          aria-label="Project enquiry type"
          className="grid grid-cols-4 gap-1 rounded-[10px] border border-border bg-warm/50 p-1"
        >
          {TAB_CONFIG.map((tab) => {
            const Icon = tab.icon;
            const selected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={selected}
                aria-label={tab.label}
                onClick={() => switchTab(tab.id)}
                className={cn(
                  "flex flex-col items-center justify-center gap-0.5 rounded-[8px] px-1.5 py-2 text-xs font-semibold transition-colors",
                  selected
                    ? "bg-primary text-white shadow-sm"
                    : "text-foreground/80 hover:bg-surface hover:text-foreground"
                )}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Selected Configuration Context Pill */}
        {selectedConfig ? (
          <div className="flex items-center justify-between gap-2 rounded-[10px] border border-primary/25 bg-primary-subtle px-3 py-2 text-xs">
            <span className="truncate font-semibold text-foreground">
              Configuration: <span className="text-primary">{selectedConfig}</span>
            </span>
            <button
              type="button"
              onClick={() => setSelectedConfig(null)}
              aria-label="Clear selected configuration"
              className="rounded p-0.5 text-muted-foreground hover:text-foreground"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        ) : null}

        <form id={formId} onSubmit={handleSubmit} noValidate className="space-y-3">
          <div>
            <label
              htmlFor={`${idPrefix}-name`}
              className="mb-1 block text-xs font-semibold text-foreground"
            >
              Full Name <span className="text-destructive">*</span>
            </label>
            <div className="relative">
              <User
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <input
                id={`${idPrefix}-name`}
                type="text"
                autoComplete="name"
                value={fullName}
                onChange={(e) => {
                  setFullName(e.target.value);
                  if (fieldErrors.fullName) {
                    setFieldErrors((prev) => ({ ...prev, fullName: undefined }));
                  }
                }}
                aria-invalid={Boolean(fieldErrors.fullName)}
                aria-describedby={
                  fieldErrors.fullName ? `${idPrefix}-name-error` : undefined
                }
                placeholder="Your full name"
                className={inputClass(fieldErrors.fullName)}
              />
            </div>
            {fieldErrors.fullName ? (
              <p
                id={`${idPrefix}-name-error`}
                role="alert"
                className="mt-1 text-xs font-medium text-destructive"
              >
                {fieldErrors.fullName}
              </p>
            ) : null}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-1">
            <div>
              <label
                htmlFor={`${idPrefix}-phone`}
                className="mb-1 block text-xs font-semibold text-foreground"
              >
                Mobile Number (+91) <span className="text-destructive">*</span>
              </label>
              <div className="relative">
                <Phone
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <input
                  id={`${idPrefix}-phone`}
                  type="tel"
                  inputMode="numeric"
                  autoComplete="tel"
                  value={phone}
                  onChange={(e) => {
                    setPhone(e.target.value);
                    if (fieldErrors.phone) {
                      setFieldErrors((prev) => ({ ...prev, phone: undefined }));
                    }
                  }}
                  aria-invalid={Boolean(fieldErrors.phone)}
                  aria-describedby={
                    fieldErrors.phone ? `${idPrefix}-phone-error` : undefined
                  }
                  placeholder="10-digit mobile number"
                  className={inputClass(fieldErrors.phone)}
                />
              </div>
              {fieldErrors.phone ? (
                <p
                  id={`${idPrefix}-phone-error`}
                  role="alert"
                  className="mt-1 text-xs font-medium text-destructive"
                >
                  {fieldErrors.phone}
                </p>
              ) : null}
            </div>

            <div>
              <label
                htmlFor={`${idPrefix}-email`}
                className="mb-1 block text-xs font-semibold text-foreground"
              >
                Email Address <span className="text-destructive">*</span>
              </label>
              <div className="relative">
                <Mail
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <input
                  id={`${idPrefix}-email`}
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (fieldErrors.email) {
                      setFieldErrors((prev) => ({ ...prev, email: undefined }));
                    }
                  }}
                  aria-invalid={Boolean(fieldErrors.email)}
                  aria-describedby={
                    fieldErrors.email ? `${idPrefix}-email-error` : undefined
                  }
                  placeholder="you@example.com"
                  className={inputClass(fieldErrors.email)}
                />
              </div>
              {fieldErrors.email ? (
                <p
                  id={`${idPrefix}-email-error`}
                  role="alert"
                  className="mt-1 text-xs font-medium text-destructive"
                >
                  {fieldErrors.email}
                </p>
              ) : null}
            </div>
          </div>

          {activeTab === "visit" ? (
            <div className="space-y-2">
              <label
                htmlFor={`${idPrefix}-visit`}
                className="block text-xs font-semibold text-foreground"
              >
                Preferred Visit Date &amp; Time (IST){" "}
                <span className="text-destructive">*</span>
              </label>
              <div className="flex flex-wrap gap-1.5" aria-label="Quick site visit slots">
                {quickSlots.map((slot) => {
                  const active = preferredVisitAt === slot.value;
                  return (
                    <button
                      key={slot.id}
                      type="button"
                      onClick={() => {
                        setPreferredVisitAt(slot.value);
                        if (fieldErrors.visitDateTime) {
                          setFieldErrors((prev) => ({
                            ...prev,
                            visitDateTime: undefined,
                          }));
                        }
                      }}
                      className={cn(
                        "rounded-[8px] border px-2.5 py-1 text-xs font-semibold transition-colors",
                        active
                          ? "border-primary bg-primary text-white"
                          : "border-border bg-warm/45 text-foreground hover:border-slate-blue-400"
                      )}
                    >
                      {slot.label}
                    </button>
                  );
                })}
              </div>
              <input
                id={`${idPrefix}-visit`}
                type="datetime-local"
                min={toIndiaTimeField(new Date(Date.now() + VISIT_LEAD_HOURS * 3_600_000))}
                value={preferredVisitAt}
                onChange={(e) => {
                  setPreferredVisitAt(e.target.value);
                  if (fieldErrors.visitDateTime) {
                    setFieldErrors((prev) => ({ ...prev, visitDateTime: undefined }));
                  }
                }}
                aria-invalid={Boolean(fieldErrors.visitDateTime)}
                aria-describedby={
                  fieldErrors.visitDateTime ? `${idPrefix}-visit-error` : undefined
                }
                className={cn(
                  "h-10 w-full rounded-[10px] border bg-surface px-3 text-sm text-foreground focus:outline-none focus:ring-2",
                  fieldErrors.visitDateTime
                    ? "border-destructive focus:border-destructive focus:ring-destructive/15"
                    : "border-border focus:border-primary focus:ring-primary/15"
                )}
              />
              {fieldErrors.visitDateTime ? (
                <p
                  id={`${idPrefix}-visit-error`}
                  role="alert"
                  className="text-xs font-medium text-destructive"
                >
                  {fieldErrors.visitDateTime}
                </p>
              ) : null}
              <p className="text-xs text-muted-foreground">
                Site visits are submitted as requests and require confirmation from{" "}
                {builderName}.
              </p>
            </div>
          ) : null}

          <div>
            <label
              htmlFor={`${idPrefix}-msg`}
              className="mb-1 block text-xs font-semibold text-foreground"
            >
              Message
            </label>
            <textarea
              id={`${idPrefix}-msg`}
              rows={3}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="w-full rounded-[10px] border border-border bg-surface p-3 text-xs leading-relaxed text-foreground placeholder:text-muted-foreground transition-colors hover:border-border-strong focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/15"
            />
          </div>

          <div>
            <label className="flex cursor-pointer items-start gap-2.5 text-xs leading-relaxed text-muted-foreground">
              <input
                type="checkbox"
                checked={consentAccepted}
                onChange={(e) => {
                  setConsentAccepted(e.target.checked);
                  if (fieldErrors.consent) {
                    setFieldErrors((prev) => ({ ...prev, consent: undefined }));
                  }
                }}
                aria-invalid={Boolean(fieldErrors.consent)}
                aria-describedby={
                  fieldErrors.consent ? `${idPrefix}-consent-error` : undefined
                }
                className="mt-0.5 h-4 w-4 shrink-0 rounded border-border accent-primary"
              />
              <span>
                I consent to Property25 sharing my enquiry details with{" "}
                <strong className="text-foreground">{builderName}</strong> regarding{" "}
                {projectName}.
              </span>
            </label>
            {fieldErrors.consent ? (
              <p
                id={`${idPrefix}-consent-error`}
                role="alert"
                className="mt-1 text-xs font-medium text-destructive"
              >
                {fieldErrors.consent}
              </p>
            ) : null}
          </div>

          {errorMessage ? (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-[10px] border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{errorMessage}</span>
            </div>
          ) : null}

          {!isMobileSheet ? (
            <Button
              type="submit"
              variant="primary"
              disabled={submitting}
              className="h-11 w-full gap-2 rounded-[10px] font-semibold"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>Submitting...</span>
                </>
              ) : (
                <span>{currentTabConfig.cta}</span>
              )}
            </Button>
          ) : null}
        </form>

        <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-slate-blue-700" aria-hidden="true" />
          <span>Your details go to {builderName} for this enquiry.</span>
        </p>
      </div>
    );
  };

  return (
    <>
      {/* Desktop Sticky Sidebar Panel */}
      <div
        ref={panelRef}
        id="project-enquiry-panel"
        className="lg:sticky lg:top-[calc(var(--public-header-offset,68px)+64px)]"
      >
        <Card className="border-border bg-surface shadow-card">
          <CardHeader className="border-b border-border/80 bg-warm/45 pb-4">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="text-xs font-bold uppercase tracking-[0.12em] text-slate-blue-700">
                  Contact the developer
                </p>
                <CardTitle className="mt-1 truncate font-display text-lg font-bold text-foreground">
                  {builderSlug ? (
                    <Link
                      href={`/developers/${encodeURIComponent(builderSlug)}`}
                      className="transition-colors hover:text-primary hover:underline"
                    >
                      {builderName}
                    </Link>
                  ) : (
                    builderName
                  )}
                </CardTitle>
                <p className="mt-0.5 truncate text-xs text-muted-foreground">
                  {projectName} · {localityCity}
                </p>
              </div>
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] border border-border bg-surface text-slate-blue-700">
                <Building2 className="h-5 w-5" aria-hidden="true" />
              </div>
            </div>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-3">
              <span className="font-display text-base font-bold text-foreground tabular-nums">
                {priceDisplay}
              </span>
              {reraRegistrationNo ? (
                <Badge
                  variant="outline"
                  className="border-border bg-surface font-mono text-xs text-slate-blue-700"
                >
                  RERA Recorded
                </Badge>
              ) : null}
            </div>
          </CardHeader>

          <CardContent className="p-5">{formContent("desktop", false)}</CardContent>
        </Card>
      </div>

      {/* Mobile Sticky Bottom Conversion Bar — Auto-Hides While Sheet Is Open */}
      {!mobileSheetOpen ? (
        <div
          aria-label="Quick project actions"
          className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-surface/95 px-4 pt-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))] shadow-floating backdrop-blur-md lg:hidden"
        >
          <div className="mx-auto flex max-w-xl items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="truncate font-display text-sm font-bold text-foreground tabular-nums">
                {priceDisplay}
              </p>
              <p className="truncate text-xs text-muted-foreground">
                {builderName}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  switchTab("visit");
                  setMobileSheetOpen(true);
                }}
                className="h-10 gap-1.5 rounded-[10px] border-border bg-surface px-3 text-xs font-semibold text-foreground"
              >
                <Calendar className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
                <span>Site Visit</span>
              </Button>
              <Button
                type="button"
                variant="primary"
                size="sm"
                onClick={() => {
                  switchTab("enquiry");
                  setMobileSheetOpen(true);
                }}
                className="h-10 gap-1.5 rounded-[10px] px-4 text-xs font-semibold"
              >
                <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Enquire</span>
              </Button>
            </div>
          </div>
        </div>
      ) : null}

      {/* Accessible Radix Mobile Enquiry Bottom Sheet with Sticky Submit Footer */}
      <Dialog.Root open={mobileSheetOpen} onOpenChange={setMobileSheetOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-inverse/65 backdrop-blur-[2px] lg:hidden" />
          <Dialog.Content
            aria-label={`Contact ${builderName} about ${projectName}`}
            aria-labelledby={undefined}
            aria-describedby={undefined}
            className="fixed inset-x-0 bottom-0 z-50 flex max-h-[88dvh] w-full flex-col rounded-t-2xl border-t border-border bg-surface shadow-modal focus:outline-none lg:hidden"
          >
            <div className="flex justify-center pt-2.5 pb-1">
              <span
                className="h-1 w-10 rounded-full bg-border-strong/70"
                aria-hidden="true"
              />
            </div>

            <div className="flex items-center justify-between gap-2 border-b border-border px-5 py-3">
              <div className="min-w-0">
                <Dialog.Title className="truncate font-display text-base font-bold text-foreground">
                  <span className="sr-only">Contact {builderName} about </span>
                  {projectName}
                </Dialog.Title>
                <p className="truncate text-xs text-muted-foreground">
                  {builderName} · {priceDisplay}
                </p>
              </div>
              <Dialog.Close asChild>
                <button
                  type="button"
                  aria-label="Close contact drawer"
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] border border-border bg-surface text-foreground hover:bg-section"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </Dialog.Close>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-4">
              {formContent("mobile", true)}
            </div>

            {!isPublicReadOnly && !result ? (
              <div className="border-t border-border bg-surface px-5 pt-3 pb-[max(0.875rem,env(safe-area-inset-bottom))]">
                <Button
                  type="submit"
                  form="mobile-project-contact-form"
                  variant="primary"
                  disabled={submitting}
                  className="h-11 w-full gap-2 rounded-[10px] font-semibold"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      <span>Submitting...</span>
                    </>
                  ) : (
                    <span>{currentTabConfig.cta}</span>
                  )}
                </Button>
              </div>
            ) : null}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </>
  );
}
