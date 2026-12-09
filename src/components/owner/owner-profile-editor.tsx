"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckCircle2, ExternalLink, Loader2, ShieldAlert, UserRound } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import type { PublicContactPreferenceValue } from "@/validations/owner-dashboard";

export interface OwnerProfileEditorProps {
  initialProfile: {
    id: string;
    fullName: string;
    email: string;
    emailVerifiedAt: string | null;
    phone: string | null;
    phoneVerifiedAt: string | null;
    preferredCity: string | null;
    ownershipType: string | null;
    displayName: string | null;
    bio: string | null;
    publicIdentifier: string | null;
    publicContactPreference: PublicContactPreferenceValue;
    showPublicProfile: boolean;
  };
}

export function OwnerProfileEditor({ initialProfile }: OwnerProfileEditorProps) {
  const router = useRouter();
  const [fullName, setFullName] = React.useState(initialProfile.fullName);
  const [displayName, setDisplayName] = React.useState(
    initialProfile.displayName ?? initialProfile.fullName
  );
  const [phone, setPhone] = React.useState(initialProfile.phone ?? "");
  const [preferredCity, setPreferredCity] = React.useState(
    initialProfile.preferredCity ?? ""
  );
  const [ownershipType, setOwnershipType] = React.useState(
    initialProfile.ownershipType ?? "Individual Owner"
  );
  const [bio, setBio] = React.useState(initialProfile.bio ?? "");
  const [publicIdentifier, setPublicIdentifier] = React.useState(
    initialProfile.publicIdentifier ?? ""
  );
  const [publicContactPreference, setPublicContactPreference] =
    React.useState<PublicContactPreferenceValue>(
      initialProfile.publicContactPreference
    );
  const [showPublicProfile, setShowPublicProfile] = React.useState(
    initialProfile.showPublicProfile
  );
  const [saving, setSaving] = React.useState(false);
  const [feedback, setFeedback] = React.useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/owner/profile", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          fullName,
          displayName: displayName || null,
          phone: phone || null,
          city: preferredCity || null,
          preferredCity: preferredCity || null,
          ownershipType: ownershipType || null,
          bio: bio || null,
          publicIdentifier: publicIdentifier || null,
          publicContactPreference,
          showPublicProfile,
        }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        setFeedback({
          type: "error",
          text: body.message ?? "Owner profile could not be saved.",
        });
        return;
      }
      setFeedback({
        type: "success",
        text: body.phoneReVerificationRequired
          ? "Owner profile saved. Because you changed your phone number, phone verification was reset."
          : "Owner profile and public display preferences saved.",
      });
      router.refresh();
    } catch {
      setFeedback({
        type: "error",
        text: "Network error while saving profile changes.",
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-border bg-surface p-5 shadow-subtle sm:flex-row sm:items-center sm:p-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent">
            Owner Identity &amp; Public Advertiser Profile
          </p>
          <h1 className="mt-1 font-display text-2xl font-bold text-foreground">
            Owner Profile &amp; Contact Preferences
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage how your owner name and preferred city appear on property25 while keeping private phone and email details protected.
          </p>
        </div>

        {showPublicProfile && publicIdentifier ? (
          <Button asChild variant="outline" size="sm" className="shrink-0 gap-1.5">
            <Link href={`/owner/${encodeURIComponent(publicIdentifier)}`} target="_blank">
              <span>Preview Public Owner Page</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>
          </Button>
        ) : null}
      </div>

      <form onSubmit={(e) => void handleSubmit(e)} className="space-y-6">
        <Card className="border-border bg-surface shadow-subtle">
          <CardHeader className="border-b border-border pb-4">
            <CardTitle className="flex items-center gap-2 font-display text-lg">
              <UserRound className="h-4 w-4 text-accent" />
              <span>Account &amp; Portfolio Details</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 p-6 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-foreground">
                Legal Full Name *
              </label>
              <Input
                required
                minLength={2}
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-foreground">
                Public Advertiser Display Name
              </label>
              <Input
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Name shown to buyers on listings"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-foreground">
                Primary Email (Read-Only Here)
              </label>
              <div className="flex h-10 items-center justify-between rounded-lg border border-border bg-surface-muted/50 px-3 text-xs text-muted-foreground">
                <span className="truncate">{initialProfile.email}</span>
                <Badge variant={initialProfile.emailVerifiedAt ? "success" : "warning"} className="text-[10px]">
                  {initialProfile.emailVerifiedAt ? "Verified" : "Unverified"}
                </Badge>
              </div>
              <p className="mt-1 text-[11px] text-muted-foreground">
                Email changes require verification inside{" "}
                <Link href="/dashboard/owner/settings" className="text-accent hover:underline">
                  Account Settings
                </Link>
                .
              </p>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-foreground">
                Phone Number (Optional)
              </label>
              <div className="flex gap-2">
                <Input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+9198XXXXXXXX"
                />
                {initialProfile.phone ? (
                  <Badge variant={initialProfile.phoneVerifiedAt ? "success" : "outline"} className="shrink-0 self-center text-[10px]">
                    {initialProfile.phoneVerifiedAt ? "Verified" : "Unverified"}
                  </Badge>
                ) : null}
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-foreground">
                Preferred City
              </label>
              <Input
                value={preferredCity}
                onChange={(e) => setPreferredCity(e.target.value)}
                placeholder="e.g. Bengaluru, Mumbai, Pune"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-foreground">
                Ownership Type
              </label>
              <select
                value={ownershipType}
                onChange={(e) => setOwnershipType(e.target.value)}
                className="h-10 w-full rounded-lg border border-input bg-surface px-3 text-sm text-foreground outline-none focus:border-accent"
              >
                <option value="Individual Owner">Individual Owner</option>
                <option value="Joint / Family Owner">Joint / Family Owner</option>
                <option value="NRI Property Owner">NRI Property Owner</option>
                <option value="Authorized Caretaker / Landlord">Authorized Caretaker / Landlord</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs font-semibold text-foreground">
                About Owner / Portfolio Bio (Public Only If Enabled)
              </label>
              <textarea
                rows={3}
                maxLength={600}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Share helpful non-sensitive context about your properties or preferred viewing hours..."
                className="w-full rounded-lg border border-input bg-surface px-3 py-2 text-sm text-foreground outline-none focus:border-accent"
              />
            </div>
          </CardContent>
        </Card>

        <Card className="border-border bg-surface shadow-subtle">
          <CardHeader className="border-b border-border pb-4">
            <CardTitle className="font-display text-lg">
              Public Profile &amp; Contact Privacy Controls
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 p-6">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-foreground">
                  Public Handle (`/owner/handle`)
                </label>
                <Input
                  value={publicIdentifier}
                  onChange={(e) => setPublicIdentifier(e.target.value.toLowerCase())}
                  placeholder="e.g. aarav-mehta-bengaluru"
                />
                <p className="mt-1 text-[11px] text-muted-foreground">
                  Lowercase letters, numbers, and hyphens only (4–50 characters).
                </p>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-foreground">
                  Default Contact Preference
                </label>
                <select
                  value={publicContactPreference}
                  onChange={(e) =>
                    setPublicContactPreference(e.target.value as PublicContactPreferenceValue)
                  }
                  className="h-10 w-full rounded-lg border border-input bg-surface px-3 text-sm text-foreground outline-none focus:border-accent"
                >
                  <option value="ENQUIRY_AND_PHONE">Platform Enquiry &amp; Callback Request</option>
                  <option value="ENQUIRY_ONLY">Platform Enquiry Form Only (Safest)</option>
                  <option value="PHONE_ONLY">Verified Callback Preference</option>
                </select>
              </div>
            </div>

            <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-border bg-background/50 p-4 text-sm">
              <Checkbox
                checked={showPublicProfile}
                onCheckedChange={(v) => setShowPublicProfile(Boolean(v))}
                className="mt-0.5"
              />
              <div>
                <p className="font-semibold text-foreground">
                  Enable Public Owner Advertiser Page
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Shows your display name, city, bio, and ACTIVE listings at `/owner/{publicIdentifier || "your-handle"}`. Personal mobile numbers, email addresses, and street addresses are NEVER exposed publicly.
                </p>
              </div>
            </label>

            {feedback ? (
              <div
                role="status"
                className={
                  feedback.type === "success"
                    ? "flex items-center gap-2 rounded-xl border border-success/40 bg-success/10 p-3.5 text-sm text-success"
                    : "flex items-center gap-2 rounded-xl border border-destructive/40 bg-destructive/10 p-3.5 text-sm text-destructive"
                }
              >
                {feedback.type === "success" ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                ) : (
                  <ShieldAlert className="h-4 w-4 shrink-0" />
                )}
                <span>{feedback.text}</span>
              </div>
            ) : null}

            <div className="flex justify-end">
              <Button type="submit" variant="accent" disabled={saving} className="gap-2">
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                <span>Save Owner Profile</span>
              </Button>
            </div>
          </CardContent>
        </Card>
      </form>
    </div>
  );
}
