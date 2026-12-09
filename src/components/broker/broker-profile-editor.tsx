"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckCircle2, ExternalLink, Loader2, ShieldAlert, ShieldCheck, UserRound } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import type { PublicContactPreferenceValue } from "@/validations/owner-dashboard";

export function BrokerProfileEditor({
  initialProfile,
  profileGuidance,
}: {
  initialProfile: {
    fullName: string;
    email: string;
    displayName: string | null;
    agencyName: string | null;
    businessEmail: string | null;
    businessPhone: string | null;
    city: string | null;
    reraRegistrationNo: string | null;
    bio: string | null;
    operatingAreas: string[];
    publicIdentifier: string | null;
    publicContactPreference: PublicContactPreferenceValue;
    showPublicProfile: boolean;
    verification: { status: string; decisionReason: string | null } | null;
  };
  profileGuidance: string;
}) {
  const router = useRouter();
  const [fullName, setFullName] = React.useState(initialProfile.fullName);
  const [displayName, setDisplayName] = React.useState(initialProfile.displayName ?? initialProfile.fullName);
  const [agencyName, setAgencyName] = React.useState(initialProfile.agencyName ?? "");
  const [businessEmail, setBusinessEmail] = React.useState(initialProfile.businessEmail ?? "");
  const [businessPhone, setBusinessPhone] = React.useState(initialProfile.businessPhone ?? "");
  const [city, setCity] = React.useState(initialProfile.city ?? "");
  const [reraRegistrationNo, setReraRegistrationNo] = React.useState(initialProfile.reraRegistrationNo ?? "");
  const [operatingAreasText, setOperatingAreasText] = React.useState(initialProfile.operatingAreas.join(", "));
  const [bio, setBio] = React.useState(initialProfile.bio ?? "");
  const [publicIdentifier, setPublicIdentifier] = React.useState(initialProfile.publicIdentifier ?? "");
  const [publicContactPreference, setPublicContactPreference] = React.useState(initialProfile.publicContactPreference);
  const [showPublicProfile, setShowPublicProfile] = React.useState(initialProfile.showPublicProfile);
  const [saving, setSaving] = React.useState(false);
  const [submittingVerification, setSubmittingVerification] = React.useState(false);
  const [feedback, setFeedback] = React.useState<{ type: "success" | "error"; text: string } | null>(null);

  async function save(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    setFeedback(null);
    try {
      const operatingAreas = operatingAreasText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      const res = await fetch("/api/broker/profile", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          fullName,
          displayName: displayName || null,
          agencyName: agencyName || null,
          businessEmail: businessEmail || null,
          businessPhone: businessPhone || null,
          city: city || null,
          reraRegistrationNo: reraRegistrationNo || null,
          bio: bio || null,
          operatingAreas,
          publicIdentifier: publicIdentifier || null,
          publicContactPreference,
          showPublicProfile,
        }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        setFeedback({ type: "error", text: body.message ?? "Could not save broker profile." });
        return;
      }
      setFeedback({
        type: "success",
        text: body.complianceReReviewTriggered
          ? "Broker profile saved. Because business registration credentials changed, verification review is required again."
          : "Broker profile saved.",
      });
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  async function submitVerification() {
    setSubmittingVerification(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/account/business-verification", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({}),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        setFeedback({
          type: "error",
          text: body.message ?? "Save city and business phone before requesting verification.",
        });
        return;
      }
      setFeedback({ type: "success", text: "Broker access is approved automatically." });
      router.refresh();
    } finally {
      setSubmittingVerification(false);
    }
  }

  const verificationStatus = initialProfile.verification?.status ?? "NOT_SUBMITTED";

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-border bg-surface p-6 shadow-subtle sm:flex-row sm:items-center">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent">
              Channel Partner Identity &amp; Compliance
            </p>
            <Badge variant={verificationStatus === "VERIFIED" ? "success" : "warning"}>
              {verificationStatus === "VERIFIED" ? "Access approved" : verificationStatus.replaceAll("_", " ")}
            </Badge>
          </div>
          <h1 className="mt-1 font-display text-2xl font-bold text-foreground">
            Broker Profile &amp; Verification
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">{profileGuidance}</p>
        </div>

        <div className="flex flex-wrap gap-2">
          {verificationStatus !== "VERIFIED" && verificationStatus !== "PENDING_REVIEW" ? (
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={submittingVerification}
              onClick={() => void submitVerification()}
              className="gap-1.5"
            >
              <ShieldCheck className="h-4 w-4 text-accent" />
              <span>Activate Broker Access</span>
            </Button>
          ) : null}
          {showPublicProfile && publicIdentifier ? (
            <Button asChild size="sm" variant="accent" className="gap-1.5">
              <Link href={`/broker/${encodeURIComponent(publicIdentifier)}`} target="_blank">
                <span>Public Profile</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </Link>
            </Button>
          ) : null}
        </div>
      </div>

      <form onSubmit={(e) => void save(e)}>
        <Card className="border-border bg-surface shadow-subtle">
          <CardHeader className="border-b border-border pb-4">
            <CardTitle className="flex items-center gap-2 font-display text-lg">
              <UserRound className="h-4 w-4 text-accent" />
              <span>Broker Credentials &amp; Public Handle</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 p-6 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-foreground">Legal Full Name *</label>
              <Input required value={fullName} onChange={(e) => setFullName(e.target.value)} />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-foreground">Public Display Name</label>
              <Input value={displayName} onChange={(e) => setDisplayName(e.target.value)} />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-foreground">Brokerage / Firm Name</label>
              <Input value={agencyName} onChange={(e) => setAgencyName(e.target.value)} />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-foreground">Operating City</label>
              <Input value={city} onChange={(e) => setCity(e.target.value)} placeholder="Bengaluru" />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-foreground">Business Contact Phone</label>
              <Input value={businessPhone} onChange={(e) => setBusinessPhone(e.target.value)} placeholder="+9198XXXXXXXX" />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-foreground">Business Email</label>
              <Input type="email" value={businessEmail} onChange={(e) => setBusinessEmail(e.target.value)} />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-foreground">RERA Registration No.</label>
              <Input value={reraRegistrationNo} onChange={(e) => setReraRegistrationNo(e.target.value)} />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-foreground">Public Profile Handle (`/broker/handle`)</label>
              <Input value={publicIdentifier} onChange={(e) => setPublicIdentifier(e.target.value.toLowerCase())} />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs font-semibold text-foreground">Operating Micro-Markets (Comma-separated)</label>
              <Input value={operatingAreasText} onChange={(e) => setOperatingAreasText(e.target.value)} placeholder="Indiranagar, Whitefield, Sarjapur Road" />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs font-semibold text-foreground">Brokerage Bio</label>
              <textarea
                rows={3}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                className="w-full rounded-lg border border-input bg-surface px-3 py-2 text-sm"
              />
            </div>

            <div className="sm:col-span-2 grid gap-4 border-t border-border pt-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-foreground">Default Contact Preference</label>
                <select
                  value={publicContactPreference}
                  onChange={(e) => setPublicContactPreference(e.target.value as PublicContactPreferenceValue)}
                  className="h-10 w-full rounded-lg border border-input bg-surface px-3 text-sm"
                >
                  <option value="ENQUIRY_AND_PHONE">Enquiry &amp; Callback Request</option>
                  <option value="ENQUIRY_ONLY">Enquiry Form Only</option>
                  <option value="PHONE_ONLY">Verified Callback Preference</option>
                </select>
              </div>
              <label className="flex cursor-pointer items-center gap-3 self-end rounded-xl border border-border bg-background/50 px-4 py-2.5 text-xs">
                <Checkbox checked={showPublicProfile} onCheckedChange={(v) => setShowPublicProfile(Boolean(v))} />
                <span className="font-medium text-foreground">Enable public `/broker/{publicIdentifier || "handle"}` page</span>
              </label>
            </div>

            {feedback ? (
              <div
                role="status"
                className={
                  feedback.type === "success"
                    ? "sm:col-span-2 flex items-center gap-2 rounded-xl border border-success/40 bg-success/10 p-3.5 text-sm text-success"
                    : "sm:col-span-2 flex items-center gap-2 rounded-xl border border-destructive/40 bg-destructive/10 p-3.5 text-sm text-destructive"
                }
              >
                {feedback.type === "success" ? <CheckCircle2 className="h-4 w-4 shrink-0" /> : <ShieldAlert className="h-4 w-4 shrink-0" />}
                <span>{feedback.text}</span>
              </div>
            ) : null}

            <div className="sm:col-span-2 flex justify-end">
              <Button type="submit" variant="accent" disabled={saving}>
                {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                Save Broker Profile
              </Button>
            </div>
          </CardContent>
        </Card>
      </form>
    </div>
  );
}
