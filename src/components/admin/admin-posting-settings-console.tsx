"use client";

import * as React from "react";
import { CheckCircle2, Loader2, Save, ShieldCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import type { PropertyPostingSettingsInput } from "@/validations/property-posting";
import { formatCodeWords } from "@/lib/property/listing-words";

const ALL_PURPOSES = ["BUY", "RENT", "LEASE"] as const;
const ALL_ROLES = [
  "OWNER",
  "BROKER",
  "AGENCY_ADMIN",
  "BUILDER",
  "BUILDER_STAFF",
] as const;

export function AdminPostingSettingsConsole({
  initialSettings,
}: {
  initialSettings: PropertyPostingSettingsInput;
}) {
  const [settings, setSettings] =
    React.useState<PropertyPostingSettingsInput>(initialSettings);
  const [saving, setSaving] = React.useState(false);
  const [feedback, setFeedback] = React.useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  async function handleSave(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/properties/settings", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(settings),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        setFeedback({
          type: "error",
          text: body.message ?? "Could not update property posting settings.",
        });
        return;
      }
      setSettings(body);
      setFeedback({
        type: "success",
        text: "Operational posting limits and moderation policies saved to the database.",
      });
    } catch {
      setFeedback({
        type: "error",
        text: "Network error while saving operational settings.",
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSave} className="space-y-6">
      {feedback ? (
        <div
          role="status"
          className={
            feedback.type === "success"
              ? "flex items-center gap-2 rounded-xl border border-success/40 bg-success/10 p-3.5 text-sm font-medium text-success"
              : "rounded-xl border border-destructive/40 bg-destructive/10 p-3.5 text-sm font-medium text-destructive"
          }
        >
          {feedback.type === "success" ? <CheckCircle2 className="h-4 w-4 shrink-0" /> : null}
          <span>{feedback.text}</span>
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="border-border bg-surface lg:col-span-6">
          <CardHeader>
            <CardTitle className="text-base font-semibold">
              Media Count &amp; File Size Bounds
            </CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="admin-posting-settings-console-max-photos-1-30" className="mb-1 block text-xs font-medium text-muted-foreground">
                Max Photos (1–30)
              </label>
              <Input id="admin-posting-settings-console-max-photos-1-30"
                type="number"
                min={1}
                max={30}
                value={settings.maxImages}
                onChange={(e) =>
                  setSettings((prev) => ({
                    ...prev,
                    maxImages: Number(e.target.value) || 1,
                  }))
                }
              />
            </div>

            <div>
              <label htmlFor="admin-posting-settings-console-max-floor-plans-0-10" className="mb-1 block text-xs font-medium text-muted-foreground">
                Max Floor Plans (0–10)
              </label>
              <Input id="admin-posting-settings-console-max-floor-plans-0-10"
                type="number"
                min={0}
                max={10}
                value={settings.maxFloorPlans}
                onChange={(e) =>
                  setSettings((prev) => ({
                    ...prev,
                    maxFloorPlans: Number(e.target.value) || 0,
                  }))
                }
              />
            </div>

            <div>
              <label htmlFor="admin-posting-settings-console-max-videos-0-5" className="mb-1 block text-xs font-medium text-muted-foreground">
                Max Videos (0–5)
              </label>
              <Input id="admin-posting-settings-console-max-videos-0-5"
                type="number"
                min={0}
                max={5}
                value={settings.maxVideos}
                onChange={(e) =>
                  setSettings((prev) => ({
                    ...prev,
                    maxVideos: Number(e.target.value) || 0,
                  }))
                }
              />
            </div>

            <div>
              <label htmlFor="admin-posting-settings-console-max-brochure-pdfs-0-5" className="mb-1 block text-xs font-medium text-muted-foreground">
                Max Brochure PDFs (0–5)
              </label>
              <Input id="admin-posting-settings-console-max-brochure-pdfs-0-5"
                type="number"
                min={0}
                max={5}
                value={settings.maxBrochures}
                onChange={(e) =>
                  setSettings((prev) => ({
                    ...prev,
                    maxBrochures: Number(e.target.value) || 0,
                  }))
                }
              />
            </div>

            <div>
              <label htmlFor="admin-posting-settings-console-max-image-size-mb-1-10" className="mb-1 block text-xs font-medium text-muted-foreground">
                Max Image Size MB (1–10)
              </label>
              <Input id="admin-posting-settings-console-max-image-size-mb-1-10"
                type="number"
                min={1}
                max={10}
                value={settings.maxImageSizeMb}
                onChange={(e) =>
                  setSettings((prev) => ({
                    ...prev,
                    maxImageSizeMb: Number(e.target.value) || 1,
                  }))
                }
              />
            </div>

            <div>
              <label htmlFor="admin-posting-settings-console-max-video-size-mb-5-50" className="mb-1 block text-xs font-medium text-muted-foreground">
                Max Video Size MB (5–50)
              </label>
              <Input id="admin-posting-settings-console-max-video-size-mb-5-50"
                type="number"
                min={5}
                max={50}
                value={settings.maxVideoSizeMb}
                onChange={(e) =>
                  setSettings((prev) => ({
                    ...prev,
                    maxVideoSizeMb: Number(e.target.value) || 5,
                  }))
                }
              />
            </div>

            <div>
              <label htmlFor="admin-posting-settings-console-max-document-pdf-size-mb-1-10" className="mb-1 block text-xs font-medium text-muted-foreground">
                Max Document / PDF Size MB (1–10)
              </label>
              <Input id="admin-posting-settings-console-max-document-pdf-size-mb-1-10"
                type="number"
                min={1}
                max={10}
                value={settings.maxDocumentSizeMb}
                onChange={(e) =>
                  setSettings((prev) => ({
                    ...prev,
                    maxDocumentSizeMb: Number(e.target.value) || 1,
                  }))
                }
              />
            </div>
          </CardContent>
        </Card>

        <Card className="border-border bg-surface lg:col-span-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base font-semibold">
              <ShieldCheck className="h-4 w-4 text-accent" />
              <span>Moderation, Role &amp; Workflow Controls</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2.5">
              <label className="flex cursor-pointer items-center gap-2.5 text-sm">
                <Checkbox
                  checked={settings.requireCoverImage}
                  onCheckedChange={(v) =>
                    setSettings((prev) => ({
                      ...prev,
                      requireCoverImage: Boolean(v),
                    }))
                  }
                />
                <span>Require at least 1 uploaded photo before submission</span>
              </label>

              <label className="flex cursor-pointer items-center gap-2.5 text-sm">
                <Checkbox
                  checked={settings.requireModeration}
                  onCheckedChange={(v) =>
                    setSettings((prev) => ({
                      ...prev,
                      requireModeration: Boolean(v),
                    }))
                  }
                />
                <span>Require admin moderation before public visibility</span>
              </label>

              <label className="flex cursor-pointer items-center gap-2.5 text-sm">
                <Checkbox
                  checked={settings.reReviewOnCriticalEdit}
                  onCheckedChange={(v) =>
                    setSettings((prev) => ({
                      ...prev,
                      reReviewOnCriticalEdit: Boolean(v),
                    }))
                  }
                />
                <span>Re-queue published listings on critical price/spec/media edits</span>
              </label>

              <label className="flex cursor-pointer items-center gap-2.5 text-sm">
                <Checkbox
                  checked={settings.allowPausePublished}
                  onCheckedChange={(v) =>
                    setSettings((prev) => ({
                      ...prev,
                      allowPausePublished: Boolean(v),
                    }))
                  }
                />
                <span>Allow owners &amp; brokers to pause/resume approved listings</span>
              </label>

              <label className="flex cursor-pointer items-center gap-2.5 text-sm">
                <Checkbox
                  checked={settings.showOwnerAnalytics ?? true}
                  onCheckedChange={(v) =>
                    setSettings((prev) => ({
                      ...prev,
                      showOwnerAnalytics: Boolean(v),
                    }))
                  }
                />
                <span>Show Owner Dashboard performance &amp; view analytics widgets</span>
              </label>

              <label className="flex cursor-pointer items-center gap-2.5 text-sm">
                <Checkbox
                  checked={settings.allowAgencyCreation ?? true}
                  onCheckedChange={(v) =>
                    setSettings((prev) => ({
                      ...prev,
                      allowAgencyCreation: Boolean(v),
                    }))
                  }
                />
                <span>Allow verified brokers to establish new Agencies</span>
              </label>

              <label className="flex cursor-pointer items-center gap-2.5 text-sm">
                <Checkbox
                  checked={settings.requireAgencyVerificationForPosting ?? true}
                  onCheckedChange={(v) =>
                    setSettings((prev) => ({
                      ...prev,
                      requireAgencyVerificationForPosting: Boolean(v),
                    }))
                  }
                />
                <span>Require Agency Verification before posting agency-branded inventory</span>
              </label>

              <label className="flex cursor-pointer items-center gap-2.5 text-sm">
                <Checkbox
                  checked={settings.showBrokerAnalytics ?? true}
                  onCheckedChange={(v) =>
                    setSettings((prev) => ({
                      ...prev,
                      showBrokerAnalytics: Boolean(v),
                    }))
                  }
                />
                <span>Show Broker &amp; Agency Dashboard portfolio analytics widgets</span>
              </label>
            </div>

            <div className="grid grid-cols-2 gap-3 border-t border-border pt-3 sm:grid-cols-4">
              <div>
                <label htmlFor="admin-posting-settings-console-max-active-owner-listings" className="mb-1 block text-xs font-medium text-muted-foreground">
                  Max Active Owner Listings
                </label>
                <Input id="admin-posting-settings-console-max-active-owner-listings"
                  type="number"
                  min={1}
                  max={500}
                  value={settings.ownerMaxActiveListings ?? 25}
                  onChange={(e) =>
                    setSettings((prev) => ({
                      ...prev,
                      ownerMaxActiveListings: Number(e.target.value) || 25,
                    }))
                  }
                />
              </div>
              <div>
                <label htmlFor="admin-posting-settings-console-max-draft-owner-listings" className="mb-1 block text-xs font-medium text-muted-foreground">
                  Max Draft Owner Listings
                </label>
                <Input id="admin-posting-settings-console-max-draft-owner-listings"
                  type="number"
                  min={1}
                  max={500}
                  value={settings.ownerMaxDraftListings ?? 25}
                  onChange={(e) =>
                    setSettings((prev) => ({
                      ...prev,
                      ownerMaxDraftListings: Number(e.target.value) || 25,
                    }))
                  }
                />
              </div>
              <div>
                <label htmlFor="admin-posting-settings-console-agency-invite-expiry-days" className="mb-1 block text-xs font-medium text-muted-foreground">
                  Agency Invite Expiry (Days)
                </label>
                <Input id="admin-posting-settings-console-agency-invite-expiry-days"
                  type="number"
                  min={1}
                  max={30}
                  value={settings.agencyInvitationExpiryDays ?? 7}
                  onChange={(e) =>
                    setSettings((prev) => ({
                      ...prev,
                      agencyInvitationExpiryDays: Number(e.target.value) || 7,
                    }))
                  }
                />
              </div>
              <div>
                <label htmlFor="admin-posting-settings-console-max-agency-team-members" className="mb-1 block text-xs font-medium text-muted-foreground">
                  Max Agency Team Members
                </label>
                <Input id="admin-posting-settings-console-max-agency-team-members"
                  type="number"
                  min={1}
                  max={500}
                  value={settings.maxAgencyMembers ?? 50}
                  onChange={(e) =>
                    setSettings((prev) => ({
                      ...prev,
                      maxAgencyMembers: Number(e.target.value) || 50,
                    }))
                  }
                />
              </div>
            </div>

            <div className="space-y-2 border-t border-border pt-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Enabled Listing Purposes
              </p>
              <div className="flex flex-wrap gap-2">
                {ALL_PURPOSES.map((p) => {
                  const checked = settings.allowedPurposes.includes(p);
                  return (
                    <Badge
                      key={p}
                      variant={checked ? "accent" : "outline"}
                      className="cursor-pointer select-none px-3 py-1"
                      onClick={() => {
                        if (checked && settings.allowedPurposes.length === 1) return;
                        setSettings((prev) => ({
                          ...prev,
                          allowedPurposes: checked
                            ? prev.allowedPurposes.filter((item) => item !== p)
                            : [...prev.allowedPurposes, p],
                        }));
                      }}
                    >
                      {p}
                    </Badge>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2 border-t border-border pt-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Eligible Posting Roles
              </p>
              <div className="flex flex-wrap gap-2">
                {ALL_ROLES.map((role) => {
                  const checked = settings.allowedRoles.includes(role);
                  return (
                    <Badge
                      key={role}
                      variant={checked ? "accent" : "outline"}
                      className="cursor-pointer select-none px-3 py-1"
                      onClick={() => {
                        if (checked && settings.allowedRoles.length === 1) return;
                        setSettings((prev) => ({
                          ...prev,
                          allowedRoles: checked
                            ? prev.allowedRoles.filter((item) => item !== role)
                            : [...prev.allowedRoles, role],
                        }));
                      }}
                    >
                      {formatCodeWords(role)}
                    </Badge>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-muted-foreground">
                Global Operational Submission Note
              </label>
              <textarea
                rows={2}
                value={settings.submissionGuidance ?? ""}
                onChange={(e) =>
                  setSettings((prev) => ({
                    ...prev,
                    submissionGuidance: e.target.value,
                  }))
                }
                className="w-full rounded-md border border-border bg-surface px-3 py-2 text-xs"
              />
            </div>

            <Button type="submit" variant="default" disabled={saving} className="gap-2">
              {saving ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              <span>Save Operational Settings</span>
            </Button>
          </CardContent>
        </Card>
      </div>
    </form>
  );
}
