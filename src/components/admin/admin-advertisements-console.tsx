"use client";

import * as React from "react";
import { CheckCircle2, PauseCircle, Plus, ShieldCheck } from "lucide-react";
import { AdminShell } from "@/components/admin/admin-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { AdCampaignDoc, AdSlotDoc } from "@/models/Advertisement";

export function AdminAdvertisementsConsole({
  initialSlots,
  initialCampaigns,
}: {
  initialSlots: AdSlotDoc[];
  initialCampaigns: AdCampaignDoc[];
}) {
  const [slots, setSlots] = React.useState(initialSlots);
  const [campaigns, setCampaigns] = React.useState(initialCampaigns);
  const [loading, setLoading] = React.useState(false);
  const [notice, setNotice] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  // Slot form
  const [slotCode, setSlotCode] = React.useState("");
  const [slotName, setSlotName] = React.useState("");

  // Campaign form
  const [campaignName, setCampaignName] = React.useState("");
  const [selectedSlotCode, setSelectedSlotCode] = React.useState(
    initialSlots[0]?.slotCode ?? ""
  );
  const [headline, setHeadline] = React.useState("");
  const [imageUrl, setImageUrl] = React.useState("/images/sample-banner.jpg");
  const [altText, setAltText] = React.useState("Sponsored real estate showcase");
  const [destinationUrl, setDestinationUrl] = React.useState("/projects");
  const [targetCity, setTargetCity] = React.useState("");

  const refresh = async () => {
    const [sRes, cRes] = await Promise.all([
      fetch("/api/admin/advertisements/slots", { cache: "no-store" }),
      fetch("/api/admin/advertisements/campaigns", { cache: "no-store" }),
    ]);
    if (sRes.ok) {
      const sJson = await sRes.json();
      setSlots(sJson.slots ?? []);
      if (!selectedSlotCode && sJson.slots?.[0]?.slotCode) {
        setSelectedSlotCode(sJson.slots[0].slotCode);
      }
    }
    if (cRes.ok) {
      const cJson = await cRes.json();
      setCampaigns(cJson.campaigns ?? []);
    }
  };

  const handleCreateSlot = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch("/api/admin/advertisements/slots", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slotCode: slotCode.trim().toUpperCase(),
          name: slotName.trim(),
          pageType: "SEARCH_RESULTS",
          placement: "IN_FEED_CARD",
          adType: "SPONSORED_PROJECT_PLACEMENT",
          widthPx: 728,
          heightPx: 250,
          allowedMediaTypes: ["IMAGE_WEBP", "IMAGE_JPEG", "IMAGE_PNG"],
          priority: 10,
          maxConcurrentCampaigns: 2,
          sponsoredLabelText: "Sponsored",
          publicationEligible: false,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Unable to create ad slot.");
      setNotice(`Created ad slot "${data.slot.slotCode}".`);
      setSlotCode("");
      setSlotName("");
      setSelectedSlotCode(data.slot.slotCode);
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Slot creation failed.");
    } finally {
      setLoading(false);
    }
  };

  const handleCreateCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setNotice(null);
    try {
      const startsAt = new Date().toISOString();
      const endsAt = new Date(Date.now() + 14 * 86_400_000).toISOString();
      const res = await fetch("/api/admin/advertisements/campaigns", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          campaignName: campaignName.trim(),
          slotCode: selectedSlotCode,
          creativeImageUrl: imageUrl.trim(),
          creativeHeadline: headline.trim(),
          creativeAltText: altText.trim(),
          destinationUrl: destinationUrl.trim(),
          startsAt,
          endsAt,
          pricingModel: "FIXED_DURATION",
          sponsoredLabel: "Sponsored",
          targeting: {
            cities: targetCity.trim() ? [targetCity.trim()] : [],
            propertyCategories: [],
            listingPurposes: [],
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Unable to create draft campaign.");
      setNotice(
        `Draft campaign "${data.campaign.campaignName}" created. Submit and review before activation.`
      );
      setCampaignName("");
      setHeadline("");
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Campaign creation failed.");
    } finally {
      setLoading(false);
    }
  };

  const handleReviewAction = async (
    campaignId: string,
    action: "SUBMIT_FOR_REVIEW" | "APPROVE_FOR_FUTURE_ACTIVATION" | "PAUSE" | "ARCHIVE"
  ) => {
    setLoading(true);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch(`/api/admin/advertisements/campaigns/${campaignId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          reason: `Super Admin advertisement workflow action: ${action}`,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Review update failed.");
      setNotice(`Campaign transitioned cleanly (${action}).`);
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Workflow update failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AdminShell
      title="Advertisement Management"
      eyebrow="Commercial Sponsorships"
      description="Manage contextual-only ad slots, validated non-script creatives, review gates, and deduplicated reporting. Never serves ads on locked public pages."
    >
      <div className="space-y-6">
        {notice ? (
          <div role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
            {notice}
          </div>
        ) : null}
        {error ? (
          <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900">
            {error}
          </div>
        ) : null}

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Ad Slot Creation */}
          <form
            onSubmit={handleCreateSlot}
            className="rounded-2xl border border-border bg-surface p-5 space-y-4"
          >
            <h2 className="font-display text-base font-bold text-foreground">
              1. Define Ad Slot ({slots.length})
            </h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="ad-slot-code" className="block text-xs font-semibold">
                  Slot Code
                </label>
                <input
                  id="ad-slot-code"
                  required
                  placeholder="e.g. SEARCH_INFEED_1"
                  value={slotCode}
                  onChange={(e) => setSlotCode(e.target.value)}
                  className="mt-1 h-9 w-full rounded-lg border border-border bg-background px-3 text-sm"
                />
              </div>
              <div>
                <label htmlFor="ad-slot-name" className="block text-xs font-semibold">
                  Slot Label
                </label>
                <input
                  id="ad-slot-name"
                  required
                  placeholder="Search Feed Spotlight"
                  value={slotName}
                  onChange={(e) => setSlotName(e.target.value)}
                  className="mt-1 h-9 w-full rounded-lg border border-border bg-background px-3 text-sm"
                />
              </div>
            </div>
            <Button type="submit" size="sm" disabled={loading}>
              <Plus className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
              Create Ad Slot
            </Button>

            {slots.length > 0 ? (
              <div className="space-y-1.5 pt-2">
                {slots.map((s) => (
                  <div
                    key={s.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-background px-3 py-2 text-xs"
                  >
                    <span>
                      <strong>{s.slotCode}</strong> — {s.name} ({s.widthPx}×{s.heightPx})
                    </span>
                    <Badge variant="outline">{s.sponsoredLabelText}</Badge>
                  </div>
                ))}
              </div>
            ) : null}
          </form>

          {/* Draft Campaign Creator */}
          <form
            onSubmit={handleCreateCampaign}
            className="rounded-2xl border border-border bg-surface p-5 space-y-3"
          >
            <h2 className="font-display text-base font-bold text-foreground">
              2. Create Draft Campaign
            </h2>
            <p className="text-xs text-muted-foreground">
              Contextual targeting only (city/category/purpose). Scripts, SVGs, and unsafe URLs
              are automatically rejected.
            </p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="camp-name" className="block text-xs font-semibold">
                  Campaign Name
                </label>
                <input
                  id="camp-name"
                  required
                  value={campaignName}
                  onChange={(e) => setCampaignName(e.target.value)}
                  placeholder="Test Project Spotlight"
                  className="mt-1 h-9 w-full rounded-lg border border-border bg-background px-3 text-sm"
                />
              </div>
              <div>
                <label htmlFor="camp-slot" className="block text-xs font-semibold">
                  Target Slot
                </label>
                <select
                  id="camp-slot"
                  required
                  value={selectedSlotCode}
                  onChange={(e) => setSelectedSlotCode(e.target.value)}
                  className="mt-1 h-9 w-full rounded-lg border border-border bg-background px-3 text-sm"
                >
                  <option value="">Select slot...</option>
                  {slots.map((s) => (
                    <option key={s.id} value={s.slotCode}>
                      {s.slotCode} ({s.name})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="camp-headline" className="block text-xs font-semibold">
                  Creative Headline
                </label>
                <input
                  id="camp-headline"
                  required
                  value={headline}
                  onChange={(e) => setHeadline(e.target.value)}
                  placeholder="Explore RERA Verified Homes"
                  className="mt-1 h-9 w-full rounded-lg border border-border bg-background px-3 text-sm"
                />
              </div>
              <div>
                <label htmlFor="camp-dest" className="block text-xs font-semibold">
                  Destination URL (HTTPS or /)
                </label>
                <input
                  id="camp-dest"
                  required
                  value={destinationUrl}
                  onChange={(e) => setDestinationUrl(e.target.value)}
                  className="mt-1 h-9 w-full rounded-lg border border-border bg-background px-3 text-sm"
                />
              </div>
              <div>
                <label htmlFor="camp-img" className="block text-xs font-semibold">
                  Creative Image URL (JPG/PNG/WebP)
                </label>
                <input
                  id="camp-img"
                  required
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  className="mt-1 h-9 w-full rounded-lg border border-border bg-background px-3 text-sm"
                />
              </div>
              <div>
                <label htmlFor="camp-city" className="block text-xs font-semibold">
                  Contextual City (Optional)
                </label>
                <input
                  id="camp-city"
                  value={targetCity}
                  onChange={(e) => setTargetCity(e.target.value)}
                  placeholder="e.g. bengaluru"
                  className="mt-1 h-9 w-full rounded-lg border border-border bg-background px-3 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="camp-alt" className="block text-xs font-semibold">
                  Creative Alt Text (Accessibility)
                </label>
                <input
                  id="camp-alt"
                  required
                  value={altText}
                  onChange={(e) => setAltText(e.target.value)}
                  className="mt-1 h-9 w-full rounded-lg border border-border bg-background px-3 text-sm"
                />
              </div>
            </div>
            <Button type="submit" size="sm" disabled={loading || !selectedSlotCode}>
              Save Draft Campaign
            </Button>
          </form>
        </div>

        {/* Review Queue & Reporting */}
        <div className="rounded-2xl border border-border bg-surface p-5 space-y-3">
          <h2 className="font-display text-base font-bold text-foreground">
            Campaign Review Queue & Factual Delivery Metrics ({campaigns.length})
          </h2>
          {campaigns.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">
              No advertisement campaigns created yet.
            </p>
          ) : (
            <div className="space-y-3">
              {campaigns.map((c) => {
                const ctr =
                  c.metrics.recordedImpressions > 0
                    ? ((c.metrics.clicks / c.metrics.recordedImpressions) * 100).toFixed(2)
                    : "0.00";
                return (
                  <div
                    key={c.id}
                    className="rounded-xl border border-border bg-background p-4 space-y-2"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-foreground">
                          {c.campaignName}
                        </span>
                        <Badge variant="outline">{c.sponsoredLabel}</Badge>
                        <Badge variant="secondary">{c.approvalStatus}</Badge>
                        <Badge variant={c.campaignStatus === "ACTIVE" ? "default" : "outline"}>
                          {c.campaignStatus}
                        </Badge>
                      </div>
                      <span className="text-xs text-muted-foreground">
                        Slot: <code>{c.slotCode}</code>
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Headline: {c.creativeHeadline} · Destination: <code>{c.destinationUrl}</code>
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Eligible Impressions: {c.metrics.eligibleImpressions} · Viewable
                      Impressions: {c.metrics.recordedImpressions} · Clicks: {c.metrics.clicks} ·
                      CTR: {ctr}%
                    </p>
                    <div className="flex flex-wrap gap-2 pt-2">
                      {c.approvalStatus === "DRAFT" ? (
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={loading}
                          onClick={() => handleReviewAction(c.id, "SUBMIT_FOR_REVIEW")}
                        >
                          <ShieldCheck className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
                          Submit for Review
                        </Button>
                      ) : null}
                      {c.approvalStatus !== "APPROVED_FOR_FUTURE_ACTIVATION" ? (
                        <Button
                          type="button"
                          size="sm"
                          disabled={loading}
                          onClick={() =>
                            handleReviewAction(c.id, "APPROVE_FOR_FUTURE_ACTIVATION")
                          }
                        >
                          <CheckCircle2 className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
                          Approve for Activation
                        </Button>
                      ) : null}
                      {c.campaignStatus === "ACTIVE" || c.campaignStatus === "SCHEDULED" ? (
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={loading}
                          onClick={() => handleReviewAction(c.id, "PAUSE")}
                        >
                          <PauseCircle className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
                          Pause
                        </Button>
                      ) : null}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </AdminShell>
  );
}
