export const EARLY_ACCESS_CONSENT_TEXT =
  "I agree to be contacted by Property25 via phone or WhatsApp regarding the ₹25 offer, property listings and registration.";

export const EARLY_ACCESS_CONSENT_VERSION = "property25-early-access-v1";
export const EARLY_ACCESS_POPUP_INTERVAL_MS = 5_000;

export function getEarlyAccessConsentText(offerPrice: number): string {
  return EARLY_ACCESS_CONSENT_TEXT.replaceAll("₹25", `₹${offerPrice.toLocaleString("en-IN")}`);
}

export function getEarlyAccessConsentVersion(offerPrice: number): string {
  return offerPrice === 25
    ? EARLY_ACCESS_CONSENT_VERSION
    : `property25-early-access-price-${offerPrice}-v1`;
}

export const LAUNCH_WAITLIST_CONSENT_TEXT = EARLY_ACCESS_CONSENT_TEXT;

export const EARLY_ACCESS_LEAD_SOURCE = "homepage_welcome_popup" as const;

export const EARLY_ACCESS_PROPERTY_COUNT_OPTIONS = [
  "1–5 Properties",
  "6–10 Properties",
  "11–25 Properties",
  "26–50 Properties",
  "51–100 Properties",
  "100+ Properties",
] as const;

export const EARLY_ACCESS_PROFESSIONS = [
  "Real Estate Broker",
  "Property Dealer",
  "Builder / Developer",
  "Property Owner",
  "Real Estate Agency",
  "Other",
] as const;

export const EARLY_ACCESS_LEAD_STATUSES = [
  "NEW",
  "CONTACTED",
  "INTERESTED",
  "CONVERTED",
] as const;

export const EARLY_ACCESS_ANALYTICS_EVENTS = [
  "welcome_popup_viewed",
  "welcome_popup_dismissed",
  "offer_cta_clicked",
  "registration_form_viewed",
  "registration_form_started",
  "registration_form_submitted",
  "registration_success",
  "registration_failed",
] as const;

export type EarlyAccessAnalyticsEvent = (typeof EARLY_ACCESS_ANALYTICS_EVENTS)[number];

export const LAUNCH_WAITLIST_OPEN_EVENT = "property25:open-launch-waitlist";
