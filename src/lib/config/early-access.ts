import { isPublicWaitlistMode } from "@/lib/config/launch-mode";
import { isDatabaseConfigured } from "@/lib/db/client";
import { connectToMongoDB } from "@/lib/db/mongodb";
import { EarlyAccessCampaignSettings } from "@/modules/accounts/models";
import { EARLY_ACCESS_POPUP_INTERVAL_MS } from "@/lib/constants/launch-waitlist";

export interface EarlyAccessCampaignConfig {
  /** True when this campaign is currently allowed to show on the public site. */
  enabled: boolean;
  /** Admin-controlled switch, separate from waitlist mode and campaign dates. */
  campaignEnabled: boolean;
  displayDelayMs: number;
  repeatFrequencyDays: number;
  headline: string;
  offerPrice: number;
  ctaText: string;
  campaignId: string;
  startsAt: string | null;
  endsAt: string | null;
}

const DEFAULT_HEADLINE = "Hazaaron rupaye kharch kiye, phir bhi genuine property leads nahi mili?";
const SETTINGS_ID = "active";
const CACHE_MS = 5_000;
let cachedConfig: { config: EarlyAccessCampaignConfig; cachedAt: number } | null = null;

function readBoolean(value: string | undefined, fallback: boolean): boolean {
  if (value === undefined || value.trim() === "") return fallback;
  return !["false", "0", "no", "off"].includes(value.trim().toLowerCase());
}

function boundedNumber(value: string | undefined, fallback: number, min: number, max: number): number {
  if (!value?.trim()) return fallback;
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(max, Math.max(min, Math.round(parsed)));
}

function readCampaignDate(value: string | undefined, endOfDay = false): Date | null {
  if (!value?.trim()) return null;
  const clean = value.trim();
  const normalized = endOfDay && /^\d{4}-\d{2}-\d{2}$/.test(clean)
    ? `${clean}T23:59:59.999Z`
    : clean;
  const date = new Date(normalized);
  return Number.isNaN(date.getTime()) ? new Date(Number.NaN) : date;
}

function toIsoDate(value: Date | string | null | undefined): string | null {
  if (!value) return null;
  const parsed = value instanceof Date ? value : new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed.toISOString();
}

function fromEnvironment() {
  const starts = readCampaignDate(process.env.EARLY_ACCESS_CAMPAIGN_START_AT);
  const ends = readCampaignDate(process.env.EARLY_ACCESS_CAMPAIGN_END_AT, true);
  const startsValid = !starts || Number.isFinite(starts.getTime());
  const endsValid = !ends || Number.isFinite(ends.getTime());
  const offerPrice = boundedNumber(process.env.EARLY_ACCESS_OFFER_PRICE, 25, 1, 100_000);
  return {
    campaignEnabled: readBoolean(process.env.EARLY_ACCESS_POPUP_ENABLED, true) && startsValid && endsValid,
    displayDelayMs: EARLY_ACCESS_POPUP_INTERVAL_MS,
    repeatFrequencyDays: 0,
    headline: process.env.EARLY_ACCESS_CAMPAIGN_HEADLINE?.trim().slice(0, 180) || DEFAULT_HEADLINE,
    offerPrice,
    ctaText: process.env.EARLY_ACCESS_CTA_TEXT?.trim().slice(0, 48) || `Unlock ₹${offerPrice} Offer`,
    campaignId: process.env.EARLY_ACCESS_CAMPAIGN_ID?.trim().slice(0, 80) || "property25-early-access",
    startsAt: starts && Number.isFinite(starts.getTime()) ? starts.toISOString() : null,
    endsAt: ends && Number.isFinite(ends.getTime()) ? ends.toISOString() : null,
    startsValid,
    endsValid,
  };
}

export async function getEarlyAccessCampaignConfig(now = new Date(), forceRefresh = false): Promise<EarlyAccessCampaignConfig> {
  if (!forceRefresh && cachedConfig && Date.now() - cachedConfig.cachedAt < CACHE_MS) {
    const cached = cachedConfig.config;
    const active = isPublicWaitlistMode() && cached.campaignEnabled &&
      (!cached.startsAt || now >= new Date(cached.startsAt)) &&
      (!cached.endsAt || now <= new Date(cached.endsAt));
    return { ...cached, enabled: active };
  }

  const env = fromEnvironment();
  let settings = env;
  let datesValid = env.startsValid && env.endsValid;
  if (isDatabaseConfigured()) {
    try {
      await connectToMongoDB();
      const saved = await EarlyAccessCampaignSettings.findById(SETTINGS_ID).lean();
      if (saved) {
        datesValid = true;
        settings = {
          campaignEnabled: Boolean(saved.enabled),
          displayDelayMs: Number(saved.displayDelayMs),
          repeatFrequencyDays: Number(saved.repeatFrequencyDays),
          headline: String(saved.headline || DEFAULT_HEADLINE),
          offerPrice: Number(saved.offerPrice),
          ctaText: String(saved.ctaText || `Unlock ₹${saved.offerPrice} Offer`),
          campaignId: String(saved.campaignId),
          startsAt: toIsoDate(saved.startsAt),
          endsAt: toIsoDate(saved.endsAt),
          startsValid: true,
          endsValid: true,
        };
      }
    } catch {
      // Public browsing can use environment defaults while the campaign settings store is unavailable.
    }
  }

  const datesActive = datesValid &&
    (!settings.startsAt || now >= new Date(settings.startsAt)) &&
    (!settings.endsAt || now <= new Date(settings.endsAt));
  const config: EarlyAccessCampaignConfig = {
    enabled: isPublicWaitlistMode() && settings.campaignEnabled && datesActive,
    campaignEnabled: settings.campaignEnabled,
    displayDelayMs: EARLY_ACCESS_POPUP_INTERVAL_MS,
    repeatFrequencyDays: 0,
    headline: settings.headline,
    offerPrice: settings.offerPrice,
    ctaText: settings.ctaText,
    campaignId: settings.campaignId,
    startsAt: settings.startsAt,
    endsAt: settings.endsAt,
  };
  cachedConfig = { config, cachedAt: Date.now() };
  return config;
}

export function invalidateEarlyAccessCampaignConfigCache() {
  cachedConfig = null;
}
