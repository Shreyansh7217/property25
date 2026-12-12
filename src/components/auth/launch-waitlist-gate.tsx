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
import {
  EARLY_ACCESS_PROFESSIONS,
  EARLY_ACCESS_POPUP_INTERVAL_MS,
  EARLY_ACCESS_PROPERTY_COUNT_OPTIONS,
  getEarlyAccessConsentText,
  LAUNCH_WAITLIST_OPEN_EVENT,
} from "@/lib/constants/launch-waitlist";
import type { EarlyAccessCampaignConfig } from "@/lib/config/early-access";

const SESSION_ID_KEY = "property25-early-access-analytics-session";

type PopupStep = "offer" | "form";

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

export function LaunchWaitlistGate({
  enabled,
  config,
  cityOptions = [],
}: {
  enabled: boolean;
  config: EarlyAccessCampaignConfig;
  cityOptions?: readonly string[];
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
  const registerRequestHandledRef = React.useRef(false);

  const openCampaign = React.useCallback((nextStep: PopupStep = "offer") => {
    registeredRef.current = false;
    setSubmitted(false);
    setError("");
    setFormStarted(false);
    setStep(nextStep);
    setOpen(true);
    trackEarlyAccessEvent("welcome_popup_viewed", config);
    if (nextStep === "form") trackEarlyAccessEvent("registration_form_viewed", config);
  }, [config]);

  React.useEffect(() => {
    if (!enabled || registeredRef.current) return;

    const openRegistration = () => openCampaign("offer");
    window.addEventListener(LAUNCH_WAITLIST_OPEN_EVENT, openRegistration);

    if (!registerRequested) registerRequestHandledRef.current = false;
    if (registerRequested && !registerRequestHandledRef.current) {
      registerRequestHandledRef.current = true;
      openCampaign("form");
      return () => window.removeEventListener(LAUNCH_WAITLIST_OPEN_EVENT, openRegistration);
    }

    if (open) {
      return () => window.removeEventListener(LAUNCH_WAITLIST_OPEN_EVENT, openRegistration);
    }

    const timeout = window.setTimeout(() => openCampaign("form"), EARLY_ACCESS_POPUP_INTERVAL_MS);
    return () => {
      window.clearTimeout(timeout);
      window.removeEventListener(LAUNCH_WAITLIST_OPEN_EVENT, openRegistration);
    };
  }, [enabled, open, openCampaign, registerRequested]);

  function changeOpen(nextOpen: boolean) {
    setOpen(nextOpen);
    if (nextOpen) return;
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
        className="max-h-[92dvh] w-[calc(100vw-1.25rem)] max-w-[660px] gap-0 overflow-y-auto rounded-[22px] border border-[#E8DED4] bg-white p-0 shadow-[0_30px_90px_rgba(17,13,16,0.28)] duration-300 ease-out data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95 motion-reduce:animate-none sm:w-full"
      >
        <div key={submitted ? "success" : step} className="animate-in fade-in-0 zoom-in-[0.99] duration-200 motion-reduce:animate-none">
          <div className="flex items-center justify-between border-b border-[#EEE6DE] px-5 py-4 sm:px-8">
            <BrandLogo variant="header" className="scale-[0.92] origin-left" />
            <p className="mr-8 inline-flex items-center gap-1.5 rounded-full border border-[#E8D8C3] bg-[#FAF6F0] px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-[#6B1D2F] sm:text-[11px]">
              <Sparkles className="size-3.5" aria-hidden="true" />
              Exclusive Early Access
            </p>
          </div>

          {submitted ? (
            <section className="px-5 py-9 text-center sm:px-10 sm:py-12" role="status" aria-live="polite">
              <div className="mx-auto mb-5 flex size-16 items-center justify-center rounded-full bg-[#F1E7DD] text-[#6B1D2F] ring-8 ring-[#FAF6F0]">
                <Check className="size-8 animate-in zoom-in-50 duration-300 motion-reduce:animate-none" strokeWidth={2.4} aria-hidden="true" />
              </div>
              <p className="mb-2 text-xs font-bold uppercase tracking-[0.18em] text-[#6B1D2F]">Registration confirmed</p>
              <h2 className="font-display text-3xl font-bold tracking-tight text-[#110D10] sm:text-4xl">You’re on the List!</h2>
              <p className="mx-auto mt-4 max-w-md text-sm leading-6 text-[#685D59]">
                Thank you for registering with Property25. Our team will contact you shortly regarding your ₹{formattedPrice} offer and property listing requirements.
              </p>
              <Button type="button" size="lg" className="mt-7" onClick={() => changeOpen(false)}>
                Continue Exploring Properties
                <ArrowRight className="ml-2 size-4" aria-hidden="true" />
              </Button>
            </section>
          ) : step === "offer" ? (
            <section className="px-5 pb-6 pt-6 sm:px-9 sm:pb-8 sm:pt-7">
              <DialogHeader className="space-y-3 text-left">
                <p className="text-xs font-semibold uppercase tracking-[0.17em] text-[#806957]">A better way to reach serious property seekers</p>
                <DialogTitle className="max-w-[570px] font-display text-[25px] font-bold leading-[1.2] tracking-[-0.035em] text-[#211A1A] sm:text-[32px]">
                  {config.headline}
                </DialogTitle>
                <DialogDescription className="text-sm leading-6 text-[#6F625E]">
                  Property25 is preparing a new way for real estate professionals to reach people looking for property.
                </DialogDescription>
              </DialogHeader>

              <div className="relative mt-6 overflow-hidden rounded-[18px] border border-[#E9DACA] bg-[#FAF6F0] p-5 sm:mt-7 sm:px-7 sm:py-6">
                <div aria-hidden="true" className="pointer-events-none absolute -right-10 -top-14 size-44 rounded-full border border-[#E7D8CA] opacity-70" />
                <div aria-hidden="true" className="pointer-events-none absolute -right-1 -top-5 size-28 rounded-full border border-[#E7D8CA] opacity-70" />
                <p className="relative text-[11px] font-bold uppercase tracking-[0.16em] text-[#806957]">Early access offer</p>
                <div className="relative mt-1 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                  <span className="font-display text-6xl font-extrabold leading-none tracking-[-0.07em] text-[#6B1D2F] sm:text-[76px]">₹{formattedPrice}</span>
                  <span className="text-sm font-semibold text-[#4D3F3D]">to get started</span>
                </div>
                <p className="relative mt-3 max-w-md text-sm font-semibold leading-6 text-[#3E3534]">
                  Ab hazaaron nahi, sirf ₹{formattedPrice} mein genuine leads paane ka mauka!
                </p>
                <p className="relative mt-1 max-w-lg text-sm leading-6 text-[#6F625E]">
                  Chhoti si investment, naye clients tak pahunchne ka bada mauka. Aaj hi register karein aur genuine property leads sabse pehle paane ka mauka paayein.
                </p>
              </div>

              <Button type="button" size="lg" fullWidth className="mt-6 min-h-12 bg-[#6B1D2F] text-white hover:bg-[#541524]" onClick={startForm}>
                {config.ctaText}
                <ArrowRight className="ml-2 size-4" aria-hidden="true" />
              </Button>
              <p className="mt-3 text-center text-xs font-medium text-[#685D59]">
                For Real Estate Brokers, Property Dealers &amp; Builders
              </p>
              <div className="mt-3 text-center">
                <button type="button" onClick={() => changeOpen(false)} className="rounded px-3 py-1 text-sm font-semibold text-[#766965] underline decoration-[#B9AAA2] underline-offset-4 hover:text-[#6B1D2F] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6B1D2F]">
                  Maybe Later
                </button>
              </div>
            </section>
          ) : (
            <section className="px-5 pb-6 pt-6 sm:px-9 sm:pb-8 sm:pt-7">
              <DialogHeader className="space-y-2 text-left">
                <DialogTitle className="font-display text-2xl font-bold tracking-tight text-[#211A1A] sm:text-[30px]">
                  Claim Your ₹{formattedPrice} Offer
                </DialogTitle>
                <DialogDescription className="text-sm leading-6 text-[#6F625E]">
                  Share your details and our team will connect with you regarding early access to Property25.
                </DialogDescription>
              </DialogHeader>

              <form className="mt-5 space-y-4" onSubmit={submit} onFocusCapture={handleFormStart}>
                <div className="space-y-1.5">
                  <label htmlFor="early-access-name" className="text-sm font-semibold text-[#2A2222]">
                    Full Name <span className="text-[#6B1D2F]">*</span>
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
                  <label htmlFor="early-access-phone" className="text-sm font-semibold text-[#2A2222]">
                    Mobile / WhatsApp Number <span className="text-[#6B1D2F]">*</span>
                  </label>
                  <div className="flex h-11 overflow-hidden rounded-md border border-input bg-background focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2">
                    <span className="inline-flex items-center border-r border-[#E7DCD3] bg-[#FAF6F0] px-3 text-sm font-semibold text-[#4E4240]" aria-label="Country code +91">+91</span>
                    <Input
                      id="early-access-phone"
                      name="phone"
                      type="tel"
                      autoComplete="tel-national"
                      inputMode="numeric"
                      pattern="[6-9][0-9]{9}"
                      minLength={10}
                      maxLength={10}
                      placeholder="9876543210"
                      required
                      aria-describedby="early-access-phone-help"
                      className="h-full rounded-none border-0 shadow-none focus-visible:ring-0 focus-visible:ring-offset-0"
                      onInput={(event) => { event.currentTarget.value = event.currentTarget.value.replace(/\D/g, "").slice(0, 10); }}
                    />
                  </div>
                  <p id="early-access-phone-help" className="text-xs leading-5 text-[#766965]">Enter your 10-digit Indian mobile number.</p>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <label htmlFor="early-access-properties" className="text-sm font-semibold text-[#2A2222]">
                      Number of Properties You Want to List <span className="text-[#6B1D2F]">*</span>
                    </label>
                    <select id="early-access-properties" name="propertiesCount" required defaultValue="" className="h-11 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring">
                      <option value="" disabled>Select a range</option>
                      {EARLY_ACCESS_PROPERTY_COUNT_OPTIONS.map((option) => <option key={option} value={option}>{option}</option>)}
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <label htmlFor="early-access-profession" className="text-sm font-semibold text-[#2A2222]">Your Profession <span className="font-normal text-[#766965]">(optional)</span></label>
                    <select id="early-access-profession" name="profession" defaultValue="" className="h-11 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring">
                      <option value="">Select your role</option>
                      {EARLY_ACCESS_PROFESSIONS.map((profession) => <option key={profession} value={profession}>{profession}</option>)}
                    </select>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="early-access-city" className="text-sm font-semibold text-[#2A2222]">City / Operating Location <span className="font-normal text-[#766965]">(optional)</span></label>
                  <Input id="early-access-city" name="city" autoComplete="address-level2" maxLength={100} placeholder="Enter your city" list="early-access-city-options" />
                  <datalist id="early-access-city-options">
                    {cityOptions.map((city) => <option key={city} value={city} />)}
                  </datalist>
                </div>

                <div className="flex items-start gap-3 rounded-xl border border-[#E8DED4] bg-[#FAF6F0]/70 p-3.5">
                  <input id="early-access-consent" name="contactConsent" type="checkbox" required className="mt-0.5 size-4 shrink-0 accent-[#6B1D2F]" />
                  <label htmlFor="early-access-consent" className="text-xs leading-5 text-[#625653]">
                    {getEarlyAccessConsentText(config.offerPrice)}{" "}
                    <Link href="/privacy-policy" target="_blank" rel="noreferrer" className="font-semibold text-[#6B1D2F] underline underline-offset-2">Privacy Policy</Link>
                  </label>
                </div>

                <input name="website" type="text" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />
                {error ? <p role="alert" className="text-sm font-medium text-destructive">{error}</p> : null}
                <Button type="submit" size="lg" fullWidth disabled={busy} className="min-h-12 bg-[#6B1D2F] text-white hover:bg-[#541524]">
                  {busy ? "Saving your registration…" : `Claim My ₹${formattedPrice} Offer`}
                </Button>
                <p className="text-center text-xs leading-5 text-[#766965]">
                  This is an interest registration only. No payment is being collected now.
                </p>
                <button type="button" onClick={() => { setError(""); setStep("offer"); }} className="mx-auto flex items-center gap-1 rounded px-3 py-1 text-xs font-semibold text-[#766965] hover:text-[#6B1D2F] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6B1D2F]">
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
