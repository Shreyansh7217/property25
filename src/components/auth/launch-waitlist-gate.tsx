"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, ArrowRight, Check, Sparkles } from "lucide-react";
import { BrandLogo } from "@/components/brand/brand-logo";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PhoneInput } from "@/components/ui/specialized-inputs";
import {
  EARLY_ACCESS_PROFESSIONS,
  EARLY_ACCESS_POPUP_INTERVAL_MS,
  EARLY_ACCESS_PROPERTY_COUNT_OPTIONS,
  getEarlyAccessConsentText,
  LAUNCH_WAITLIST_OPEN_EVENT,
} from "@/lib/constants/launch-waitlist";
import type { EarlyAccessCampaignConfig } from "@/lib/config/early-access";

const SESSION_ID_KEY = "property25-early-access-analytics-session";
const POPUP_SEEN_KEY_PREFIX = "property25-early-access-popup-seen:";

type PopupStep = "offer" | "form";

function getSeenStorageKey(campaignId: string): string {
  return `${POPUP_SEEN_KEY_PREFIX}${campaignId || "default"}`;
}

function hasAlreadySeenPopup(campaignId: string): boolean {
  if (typeof window === "undefined") return false;
  const key = getSeenStorageKey(campaignId);
  try {
    if (window.localStorage.getItem(key) === "1") return true;
  } catch {
    // Ignore storage access errors in restricted browsing modes
  }
  try {
    if (window.sessionStorage.getItem(key) === "1") return true;
  } catch {
    // Ignore storage access errors
  }
  return false;
}

function markPopupSeen(campaignId: string): void {
  if (typeof window === "undefined") return;
  const key = getSeenStorageKey(campaignId);
  try {
    window.localStorage.setItem(key, "1");
  } catch {
    // Ignore quota or privacy-mode storage errors
  }
  try {
    window.sessionStorage.setItem(key, "1");
  } catch {
    // Ignore storage errors
  }
}

function safeUtmValue(value: string | null): string | undefined {
  if (!value || value.includes("@") || value.replace(/\D/g, "").length >= 10) return undefined;
  return value.replace(/[^\p{L}\p{N} ._-]/gu, "").slice(0, 120) || undefined;
}

function getAnalyticsSessionId(): string | null {
  try {
    const existing = window.sessionStorage.getItem(SESSION_ID_KEY);
    if (existing) return existing;
    const sessionId = window.crypto.randomUUID().replace(/[^A-Za-z0-9_-]/g, "");
    window.sessionStorage.setItem(SESSION_ID_KEY, sessionId);
    return sessionId;
  } catch {
    return null;
  }
}

function trackEarlyAccessEvent(
  event: string,
  config: EarlyAccessCampaignConfig,
) {
  if (typeof window === "undefined") return;
  const params = new URLSearchParams(window.location.search);
  const fields = {
    event,
    campaignId: config.campaignId,
    landingPage: window.location.pathname || "/",
    utmSource: safeUtmValue(params.get("utm_source")),
    utmMedium: safeUtmValue(params.get("utm_medium")),
    utmCampaign: safeUtmValue(params.get("utm_campaign")),
  };

  const analyticsWindow = window as Window & {
    gtag?: (command: string, eventName: string, eventParams: Record<string, string>) => void;
    dataLayer?: Array<Record<string, string>>;
  };
  if (analyticsWindow.gtag) {
    analyticsWindow.gtag("event", event, {
      campaign_id: config.campaignId,
      landing_page: fields.landingPage === "/" ? "/" : "other-public-page",
      utm_source: fields.utmSource ?? "",
      utm_medium: fields.utmMedium ?? "",
      utm_campaign: fields.utmCampaign ?? "",
    });
  } else if (analyticsWindow.dataLayer) {
    analyticsWindow.dataLayer.push({
      event,
      campaign_id: config.campaignId,
      landing_page: fields.landingPage,
      utm_source: fields.utmSource ?? "",
      utm_medium: fields.utmMedium ?? "",
      utm_campaign: fields.utmCampaign ?? "",
    });
  }

  const sessionId = getAnalyticsSessionId();
  if (!sessionId) return;
  void fetch("/api/launch-waitlist/analytics", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...fields, sessionId }),
    keepalive: true,
  }).catch(() => undefined);
}

function getUtmValues() {
  const params = new URLSearchParams(window.location.search);
  return {
    utmSource: safeUtmValue(params.get("utm_source")),
    utmMedium: safeUtmValue(params.get("utm_medium")),
    utmCampaign: safeUtmValue(params.get("utm_campaign")),
  };
}

/**
 * True while someone is typing, choosing from a menu, already has a dialog or drawer open, or is
 * part-way through posting a property.
 */
function isVisitorBusy() {
  const active = document.activeElement;
  return (
    document.querySelector("[data-posting-form]") !== null ||
    (active instanceof HTMLElement && active.matches("input, textarea, select, [contenteditable=true], [role=combobox]")) ||
    document.querySelector('[role="dialog"], [role="alertdialog"], [role="menu"], [role="listbox"]') !== null
  );
}

export function LaunchWaitlistGate({
  enabled,
  config,
  cityOptions = [],
  autoOpen = true,
  openRequested = false,
  onListening,
}: {
  enabled: boolean;
  config: EarlyAccessCampaignConfig;
  cityOptions?: readonly string[];
  /** Whether the offer may open by itself on this page. Buttons and links open it regardless. */
  autoOpen?: boolean;
  /** Someone asked for the offer before this component had loaded. */
  openRequested?: boolean;
  /** Called once this component answers open requests itself. */
  onListening?: () => void;
}) {
  const searchParams = useSearchParams();
  const registerRequested = searchParams?.get("register") === "1";
  const [open, setOpen] = React.useState(false);
  const [step, setStep] = React.useState<PopupStep>("offer");
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState("");
  const [submitted, setSubmitted] = React.useState(false);
  const [formStarted, setFormStarted] = React.useState(false);
  const registeredRef = React.useRef(false);
  const hasAutoShownRef = React.useRef(false);
  const registerRequestHandledRef = React.useRef(false);
  const openRequestHandledRef = React.useRef(false);

  const openCampaign = React.useCallback((nextStep: PopupStep = "offer") => {
    registeredRef.current = false;
    setSubmitted(false);
    setError("");
    setFormStarted(false);
    setStep(nextStep);
    setOpen(true);
    markPopupSeen(config.campaignId);
    trackEarlyAccessEvent("welcome_popup_viewed", config);
    if (nextStep === "form") trackEarlyAccessEvent("registration_form_viewed", config);
  }, [config]);

  React.useEffect(() => {
    if (!enabled) return;

    const openRegistration = () => {
      hasAutoShownRef.current = true;
      openCampaign("offer");
    };
    window.addEventListener(LAUNCH_WAITLIST_OPEN_EVENT, openRegistration);
    onListening?.();
    if (openRequested && !openRequestHandledRef.current) {
      openRequestHandledRef.current = true;
      openRegistration();
      return () => window.removeEventListener(LAUNCH_WAITLIST_OPEN_EVENT, openRegistration);
    }

    if (!registerRequested) registerRequestHandledRef.current = false;
    if (registerRequested && !registerRequestHandledRef.current) {
      registerRequestHandledRef.current = true;
      hasAutoShownRef.current = true;
      openCampaign("form");
      return () => window.removeEventListener(LAUNCH_WAITLIST_OPEN_EVENT, openRegistration);
    }

    // Strict show-once behavior: never schedule another auto-popup once shown, dismissed, or submitted.
    if (!autoOpen || hasAutoShownRef.current || hasAlreadySeenPopup(config.campaignId)) {
      return () => window.removeEventListener(LAUNCH_WAITLIST_OPEN_EVENT, openRegistration);
    }

    const delayMs =
      Number.isFinite(config.displayDelayMs) && config.displayDelayMs >= 500
        ? config.displayDelayMs
        : EARLY_ACCESS_POPUP_INTERVAL_MS;

    let timeout = 0;
    const openWhenIdle = () => {
      if (hasAutoShownRef.current || hasAlreadySeenPopup(config.campaignId)) return;
      if (isVisitorBusy()) {
        timeout = window.setTimeout(openWhenIdle, delayMs);
        return;
      }
      hasAutoShownRef.current = true;
      openCampaign("offer");
    };
    timeout = window.setTimeout(openWhenIdle, delayMs);

    return () => {
      window.clearTimeout(timeout);
      window.removeEventListener(LAUNCH_WAITLIST_OPEN_EVENT, openRegistration);
    };
  }, [autoOpen, config.campaignId, config.displayDelayMs, enabled, onListening, openCampaign, openRequested, registerRequested]);

  function changeOpen(nextOpen: boolean) {
    setOpen(nextOpen);
    if (nextOpen) return;
    hasAutoShownRef.current = true;
    markPopupSeen(config.campaignId);
    if (registeredRef.current || submitted) return;

    trackEarlyAccessEvent("welcome_popup_dismissed", config);
  }

  function startForm() {
    trackEarlyAccessEvent("offer_cta_clicked", config);
    trackEarlyAccessEvent("registration_form_viewed", config);
    setError("");
    setStep("form");
  }

  function handleFormStart() {
    if (formStarted) return;
    setFormStarted(true);
    trackEarlyAccessEvent("registration_form_started", config);
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    trackEarlyAccessEvent("registration_form_submitted", config);

    try {
      const formData = new FormData(event.currentTarget);
      const response = await fetch("/api/launch-waitlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: formData.get("name"),
          phone: formData.get("phone"),
          countryCode: "+91",
          propertiesCount: formData.get("propertiesCount"),
          profession: formData.get("profession"),
          city: formData.get("city"),
          contactConsent: formData.get("contactConsent") === "on",
          landingPage: window.location.pathname || "/",
          ...getUtmValues(),
          website: formData.get("website"),
        }),
      });
      const result = (await response.json().catch(() => ({}))) as { success?: boolean; message?: string };
      if (!response.ok || result.success !== true) {
        trackEarlyAccessEvent("registration_failed", config);
        setError(result.message ?? "Registration couldn’t be saved. Please check your details and try again.");
        return;
      }
      registeredRef.current = true;
      hasAutoShownRef.current = true;
      markPopupSeen(config.campaignId);
      trackEarlyAccessEvent("registration_success", config);
      setSubmitted(true);
    } catch {
      trackEarlyAccessEvent("registration_failed", config);
      setError("Registration couldn’t be saved. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  if (!enabled) return null;

  const formattedPrice = config.offerPrice.toLocaleString("en-IN");

  return (
    <Dialog open={open} onOpenChange={changeOpen}>
      <DialogContent
        closeLabel="Close offer"
        overlayClassName="backdrop-blur-sm"
        className="max-h-[92dvh] w-[calc(100vw-1.25rem)] max-w-[640px] gap-0 overflow-y-auto rounded-2xl border border-border bg-surface p-0 shadow-modal duration-200 ease-out data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95 motion-reduce:animate-none sm:w-full"
      >
        <div key={submitted ? "success" : step} className="animate-in fade-in-0 duration-150 motion-reduce:animate-none">
          <div className="flex items-center justify-between gap-2 border-b border-border bg-warm px-5 py-4 sm:px-8">
            <BrandLogo variant="header" className="origin-left scale-[0.92]" />
            <p className="mr-8 hidden items-center gap-1.5 whitespace-nowrap rounded-full border border-primary/20 bg-primary-subtle px-2.5 py-1 text-xs font-bold text-primary min-[360px]:inline-flex sm:px-3 sm:uppercase sm:tracking-[0.12em]">
              <Sparkles className="size-3.5" aria-hidden="true" />
              Early Access Offer
            </p>
          </div>

          {submitted ? (
            <section className="px-5 py-9 text-center sm:px-10 sm:py-12" role="status" aria-live="polite">
              <div className="mx-auto mb-5 flex size-16 items-center justify-center rounded-full bg-primary-subtle text-primary ring-8 ring-warm">
                <Check className="size-8 animate-in zoom-in-50 duration-200 motion-reduce:animate-none" strokeWidth={2.4} aria-hidden="true" />
              </div>
              <p className="mb-2 text-xs font-bold uppercase tracking-[0.14em] text-slate-blue-700">Interest Registration Confirmed</p>
              <h2 className="font-display text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">Your Interest Is Registered</h2>
              <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-muted-foreground">
                Thank you for registering with Property25. No payment has been collected today — our team will contact you via phone or WhatsApp regarding the ₹{formattedPrice} onboarding offer and your listing requirements.
              </p>
              <Button type="button" variant="primary" size="lg" className="mt-7" onClick={() => changeOpen(false)}>
                Continue Exploring Properties
                <ArrowRight className="ml-2 size-4" aria-hidden="true" />
              </Button>
            </section>
          ) : step === "offer" ? (
            <section className="px-5 pb-6 pt-6 sm:px-9 sm:pb-8 sm:pt-7">
              <DialogHeader className="space-y-2.5 text-left">
                <p className="text-xs font-bold uppercase tracking-[0.12em] text-slate-blue-700">
                  A structured way to reach serious property seekers
                </p>
                <DialogTitle className="max-w-[560px] font-display text-2xl font-extrabold leading-[1.2] tracking-tight text-foreground sm:text-[28px]">
                  {config.headline}
                </DialogTitle>
                <DialogDescription className="text-sm leading-6 text-muted-foreground">
                  Property25 connects brokers, dealers, builders, and property owners with homebuyers and tenants exploring listings across India.
                </DialogDescription>
              </DialogHeader>

              <div className="relative mt-5 overflow-hidden rounded-xl border border-primary/20 bg-primary p-5 text-primary-foreground shadow-subtle sm:px-7 sm:py-6">
                <p className="text-xs font-bold uppercase tracking-[0.14em] text-warm">
                  Early access onboarding offer
                </p>
                <div className="mt-1.5 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                  <span className="font-display text-5xl font-extrabold leading-none tracking-tight text-white tabular-nums sm:text-[56px]">
                    ₹{formattedPrice}
                  </span>
                  <span className="text-sm font-semibold text-warm">
                    interest registration
                  </span>
                </div>
                <p className="mt-3 max-w-md text-sm font-semibold leading-6 text-white">
                  Ab sirf ₹{formattedPrice} mein Property25 ke onboarding offer ke liye apna interest register karein.
                </p>
                <p className="mt-1 max-w-lg text-xs leading-5 text-white/85 sm:text-sm sm:leading-6">
                  Aaj koi payment collect nahi ki ja rahi hai. Register karne ke baad hamari team aapko phone ya WhatsApp par listing aur offer details share karegi.
                </p>
              </div>

              <Button type="button" variant="primary" size="lg" fullWidth className="mt-5 min-h-12" onClick={startForm}>
                {config.ctaText}
                <ArrowRight className="ml-2 size-4" aria-hidden="true" />
              </Button>
              <p className="mt-3 text-center text-xs font-medium text-muted-foreground">
                For Real Estate Brokers, Property Dealers, Builders &amp; Owners
              </p>
              <div className="mt-2 text-center">
                <button
                  type="button"
                  onClick={() => changeOpen(false)}
                  className="rounded px-3 py-1.5 text-sm font-semibold text-slate-blue-700 underline decoration-border-strong underline-offset-4 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  Maybe Later
                </button>
              </div>
            </section>
          ) : (
            <section className="px-5 pb-6 pt-6 sm:px-9 sm:pb-8 sm:pt-7">
              <DialogHeader className="space-y-2 text-left">
                <DialogTitle className="font-display text-2xl font-extrabold tracking-tight text-foreground sm:text-[26px]">
                  Register Your Interest — ₹{formattedPrice} Offer
                </DialogTitle>
                <DialogDescription className="text-sm leading-6 text-muted-foreground">
                  Share your contact and portfolio details so our onboarding desk can reach out regarding the ₹{formattedPrice} offer.
                </DialogDescription>
              </DialogHeader>

              <form className="mt-5 space-y-4" onSubmit={submit} onFocusCapture={handleFormStart}>
                <div className="space-y-1.5">
                  <label htmlFor="early-access-name" className="text-sm font-semibold text-foreground">
                    Full Name <span className="text-destructive">*</span>
                  </label>
                  <Input
                    id="early-access-name"
                    name="name"
                    autoComplete="name"
                    minLength={2}
                    maxLength={100}
                    placeholder="Enter your full name"
                    required
                    onInput={(event) => { event.currentTarget.value = event.currentTarget.value.replace(/[\u0000-\u001f\u007f]/g, "").slice(0, 100); }}
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="early-access-phone" className="text-sm font-semibold text-foreground">
                    Mobile / WhatsApp Number <span className="text-destructive">*</span>
                  </label>
                  <PhoneInput
                    id="early-access-phone"
                    name="phone"
                    pattern="[6-9][0-9]{9}"
                    minLength={10}
                    maxLength={10}
                    placeholder="9876543210"
                    required
                    aria-describedby="early-access-phone-help"
                    onInput={(event) => { event.currentTarget.value = event.currentTarget.value.replace(/\D/g, "").slice(0, 10); }}
                  />
                  <p id="early-access-phone-help" className="text-xs leading-5 text-muted-foreground">
                    Enter your 10-digit Indian mobile number.
                  </p>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <label htmlFor="early-access-properties" className="text-sm font-semibold text-foreground">
                      Number of Properties You Want to List <span className="text-destructive">*</span>
                    </label>
                    <select id="early-access-properties" name="propertiesCount" required defaultValue="" className="h-[var(--control-height)] w-full rounded-md border border-input bg-surface px-3 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring">
                      <option value="" disabled>Select a range</option>
                      {EARLY_ACCESS_PROPERTY_COUNT_OPTIONS.map((option) => <option key={option} value={option}>{option}</option>)}
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <label htmlFor="early-access-profession" className="text-sm font-semibold text-foreground">
                      Your Profession <span className="font-normal text-muted-foreground">(optional)</span>
                    </label>
                    <select id="early-access-profession" name="profession" defaultValue="" className="h-[var(--control-height)] w-full rounded-md border border-input bg-surface px-3 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring">
                      <option value="">Select your role</option>
                      {EARLY_ACCESS_PROFESSIONS.map((profession) => <option key={profession} value={profession}>{profession}</option>)}
                    </select>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="early-access-city" className="text-sm font-semibold text-foreground">
                    City / Operating Location <span className="font-normal text-muted-foreground">(optional)</span>
                  </label>
                  <Input id="early-access-city" name="city" autoComplete="address-level2" maxLength={100} placeholder="Enter your city" list="early-access-city-options" />
                  <datalist id="early-access-city-options">
                    {cityOptions.map((city) => <option key={city} value={city} />)}
                  </datalist>
                </div>

                <div className="flex items-start gap-3 rounded-lg border border-border bg-warm/70 p-3.5">
                  <input id="early-access-consent" name="contactConsent" type="checkbox" required className="mt-0.5 size-4 shrink-0 accent-primary" />
                  <label htmlFor="early-access-consent" className="text-xs leading-5 text-foreground">
                    {getEarlyAccessConsentText(config.offerPrice)}{" "}
                    <Link href="/privacy-policy" target="_blank" rel="noreferrer" className="font-semibold text-primary underline underline-offset-2">
                      Privacy Policy
                    </Link>
                    {" · "}
                    <Link href="/terms-and-conditions" target="_blank" rel="noreferrer" className="font-semibold text-primary underline underline-offset-2">
                      Terms of Use
                    </Link>
                  </label>
                </div>

                <input name="website" type="text" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />
                {error ? (
                  <p role="alert" className="rounded-lg border border-destructive/25 bg-destructive/10 px-3.5 py-2.5 text-sm font-medium text-destructive">
                    {error}
                  </p>
                ) : null}
                <Button type="submit" variant="primary" size="lg" fullWidth loading={busy} loadingText="Saving your registration…" className="min-h-12">
                  Register Interest — ₹{formattedPrice} Offer
                </Button>
                <p className="text-center text-xs leading-5 text-muted-foreground">
                  This is an interest registration only. No payment is being collected now.
                </p>
                <button
                  type="button"
                  onClick={() => { setError(""); setStep("offer"); }}
                  className="mx-auto flex items-center gap-1 rounded px-3 py-1 text-xs font-semibold text-slate-blue-700 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <ArrowLeft className="size-3.5" aria-hidden="true" /> Back to offer
                </button>
              </form>
            </section>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
