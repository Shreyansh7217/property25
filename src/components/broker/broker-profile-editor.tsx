"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Building2,
  CheckCircle2,
  ExternalLink,
  Globe2,
  Loader2,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import {
  BrokerStatusBadge,
  DashboardPageHeader,
} from "@/components/broker/broker-dashboard-primitives";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils/cn";
import type { PublicContactPreferenceValue } from "@/validations/owner-dashboard";

export interface BrokerProfileInitialData {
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
}

export function BrokerProfileEditor({
  initialProfile,
  profileGuidance,
}: {
  initialProfile: BrokerProfileInitialData;
  profileGuidance: string;
}) {
  const router = useRouter();
  const [fullName, setFullName] = React.useState(initialProfile.fullName);
  const [displayName, setDisplayName] = React.useState(
    initialProfile.displayName ?? initialProfile.fullName
  );
  const [agencyName, setAgencyName] = React.useState(initialProfile.agencyName ?? "");
  const [businessEmail, setBusinessEmail] = React.useState(
    initialProfile.businessEmail ?? ""
  );
  const [businessPhone, setBusinessPhone] = React.useState(
    initialProfile.businessPhone ?? ""
  );
  const [city, setCity] = React.useState(initialProfile.city ?? "");
  const [reraRegistrationNo, setReraRegistrationNo] = React.useState(
    initialProfile.reraRegistrationNo ?? ""
  );
  const [operatingAreasText, setOperatingAreasText] = React.useState(
    initialProfile.operatingAreas.join(", ")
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
  const [submittingVerification, setSubmittingVerification] = React.useState(false);
  const [feedback, setFeedback] = React.useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const initialSnapshotRef = React.useRef({
    fullName: initialProfile.fullName,
    displayName: initialProfile.displayName ?? initialProfile.fullName,
    agencyName: initialProfile.agencyName ?? "",
    businessEmail: initialProfile.businessEmail ?? "",
    businessPhone: initialProfile.businessPhone ?? "",
    city: initialProfile.city ?? "",
    reraRegistrationNo: initialProfile.reraRegistrationNo ?? "",
    operatingAreasText: initialProfile.operatingAreas.join(", "),
    bio: initialProfile.bio ?? "",
    publicIdentifier: initialProfile.publicIdentifier ?? "",
    publicContactPreference: initialProfile.publicContactPreference,
    showPublicProfile: initialProfile.showPublicProfile,
  });

  const isDirty =
    fullName !== initialSnapshotRef.current.fullName ||
    displayName !== initialSnapshotRef.current.displayName ||
    agencyName !== initialSnapshotRef.current.agencyName ||
    businessEmail !== initialSnapshotRef.current.businessEmail ||
    businessPhone !== initialSnapshotRef.current.businessPhone ||
    city !== initialSnapshotRef.current.city ||
    reraRegistrationNo !== initialSnapshotRef.current.reraRegistrationNo ||
    operatingAreasText !== initialSnapshotRef.current.operatingAreasText ||
    bio !== initialSnapshotRef.current.bio ||
    publicIdentifier !== initialSnapshotRef.current.publicIdentifier ||
    publicContactPreference !== initialSnapshotRef.current.publicContactPreference ||
    showPublicProfile !== initialSnapshotRef.current.showPublicProfile;

  function resetForm() {
    const snap = initialSnapshotRef.current;
    setFullName(snap.fullName);
    setDisplayName(snap.displayName);
    setAgencyName(snap.agencyName);
    setBusinessEmail(snap.businessEmail);
    setBusinessPhone(snap.businessPhone);
    setCity(snap.city);
    setReraRegistrationNo(snap.reraRegistrationNo);
    setOperatingAreasText(snap.operatingAreasText);
    setBio(snap.bio);
    setPublicIdentifier(snap.publicIdentifier);
    setPublicContactPreference(snap.publicContactPreference);
    setShowPublicProfile(snap.showPublicProfile);
    setFeedback(null);
  }

  async function save(event: React.FormEvent) {
    event.preventDefault();
    if (saving) return;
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
        setFeedback({
          type: "error",
          text: body.message ?? "Could not save broker profile.",
        });
        return;
      }
      initialSnapshotRef.current = {
        fullName,
        displayName,
        agencyName,
        businessEmail,
        businessPhone,
        city,
        reraRegistrationNo,
        operatingAreasText,
        bio,
        publicIdentifier,
        publicContactPreference,
        showPublicProfile,
      };
      setFeedback({
        type: "success",
        text: body.complianceReReviewTriggered
          ? "Broker profile saved. Because business registration credentials changed, verification review is required again."
          : "Broker profile saved.",
      });
      router.refresh();
    } catch {
      setFeedback({
        type: "error",
        text: "Network error while saving profile. Your edits are still on screen.",
      });
    } finally {
      setSaving(false);
    }
  }

  async function submitVerification() {
    if (submittingVerification) return;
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
          text:
            body.message ??
            "Save city and business phone before requesting verification.",
        });
        return;
      }
      setFeedback({
        type: "success",
        text: "Broker access is approved automatically.",
      });
      router.refresh();
    } catch {
      setFeedback({
        type: "error",
        text: "Could not reach verification service. Please retry.",
      });
    } finally {
      setSubmittingVerification(false);
    }
  }

  const verificationStatus = initialProfile.verification?.status ?? "NOT_SUBMITTED";

  return (
    <div className="space-y-6" data-testid="broker-profile-editor">
      <DashboardPageHeader
        eyebrow="Channel Partner Identity & Compliance"
        title="Broker Profile & Verification"
        description={profileGuidance}
        badges={
          <div className="flex flex-wrap items-center gap-1.5">
            <BrokerStatusBadge
              status={verificationStatus === "VERIFIED" ? "ACTIVE" : verificationStatus}
              customLabel={
                verificationStatus === "VERIFIED"
                  ? "Access approved"
                  : verificationStatus.replaceAll("_", " ")
              }
            />
            {isDirty ? (
              <Badge
                variant="outline"
                className="border-warning/40 bg-warning/10 text-[11px] font-semibold text-warning"
              >
                Unsaved edits
              </Badge>
            ) : null}
          </div>
        }
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {verificationStatus !== "VERIFIED" &&
            verificationStatus !== "PENDING_REVIEW" ? (
              <Button
                type="button"
                size="compact"
                variant="outline"
                disabled={submittingVerification}
                onClick={() => void submitVerification()}
                className="h-10 gap-1.5 text-xs"
              >
                {submittingVerification ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <ShieldCheck className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                )}
                <span>Activate Broker Access</span>
              </Button>
            ) : null}
            {showPublicProfile && publicIdentifier ? (
              <Button asChild size="compact" className="h-10 gap-1.5 text-xs">
                <Link
                  href={`/broker/${encodeURIComponent(publicIdentifier)}`}
                  target="_blank"
                >
                  <span>Public Profile</span>
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </Button>
            ) : null}
          </div>
        }
      />

      {initialProfile.verification?.decisionReason ? (
        <div
          role="note"
          className="flex items-start gap-2.5 rounded-2xl border border-warning/35 bg-warning/10 px-4 py-3 text-xs text-foreground"
        >
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-warning" aria-hidden="true" />
          <div>
            <p className="font-semibold text-foreground">Verification Note</p>
            <p className="mt-0.5 text-muted-foreground">
              {initialProfile.verification.decisionReason}
            </p>
          </div>
        </div>
      ) : null}

      <form onSubmit={(e) => void save(e)} className="space-y-5">
        {/* Section 1: Personal & Brokerage Identity */}
        <section className="rounded-2xl border border-border bg-surface p-5 shadow-subtle sm:p-6">
          <div className="border-b border-border pb-4">
            <h2 className="flex items-center gap-2 font-display text-base font-bold text-foreground">
              <UserRound className="h-4 w-4 text-primary" aria-hidden="true" />
              <span>Personal &amp; Brokerage Identity</span>
            </h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Account email ({initialProfile.email}) is managed under account
              security; business contact details below appear on brokerage records.
            </p>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="broker-full-name"
                className="mb-1.5 block text-xs font-semibold text-foreground"
              >
                Legal Full Name <span className="text-primary">*</span>
              </label>
              <Input
                id="broker-full-name"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="h-11"
              />
            </div>

            <div>
              <label
                htmlFor="broker-display-name"
                className="mb-1.5 block text-xs font-semibold text-foreground"
              >
                Public Display Name
              </label>
              <Input
                id="broker-display-name"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="h-11"
              />
            </div>

            <div>
              <label
                htmlFor="broker-agency-name"
                className="mb-1.5 block text-xs font-semibold text-foreground"
              >
                Brokerage / Firm Name
              </label>
              <Input
                id="broker-agency-name"
                value={agencyName}
                onChange={(e) => setAgencyName(e.target.value)}
                className="h-11"
              />
            </div>

            <div>
              <label
                htmlFor="broker-city"
                className="mb-1.5 block text-xs font-semibold text-foreground"
              >
                Operating City
              </label>
              <Input
                id="broker-city"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="Bengaluru"
                className="h-11"
              />
            </div>

            <div>
              <label
                htmlFor="broker-phone"
                className="mb-1.5 block text-xs font-semibold text-foreground"
              >
                Business Contact Phone
              </label>
              <Input
                id="broker-phone"
                type="tel"
                value={businessPhone}
                onChange={(e) => setBusinessPhone(e.target.value)}
                placeholder="+9198XXXXXXXX"
                className="h-11"
              />
            </div>

            <div>
              <label
                htmlFor="broker-business-email"
                className="mb-1.5 block text-xs font-semibold text-foreground"
              >
                Business Email
              </label>
              <Input
                id="broker-business-email"
                type="email"
                value={businessEmail}
                onChange={(e) => setBusinessEmail(e.target.value)}
                className="h-11"
              />
            </div>
          </div>
        </section>

        {/* Section 2: Markets, Bio & RERA Registration */}
        <section className="rounded-2xl border border-border bg-surface p-5 shadow-subtle sm:p-6">
          <div className="border-b border-border pb-4">
            <h2 className="flex items-center gap-2 font-display text-base font-bold text-foreground">
              <Building2 className="h-4 w-4 text-primary" aria-hidden="true" />
              <span>Markets &amp; RERA Registration</span>
            </h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Broker-supplied registration numbers are reviewed separately from
              your platform approval badge.
            </p>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="broker-rera-no"
                className="mb-1.5 block text-xs font-semibold text-foreground"
              >
                RERA Registration No. (Supplied)
              </label>
              <Input
                id="broker-rera-no"
                value={reraRegistrationNo}
                onChange={(e) => setReraRegistrationNo(e.target.value)}
                placeholder="PRM/KA/RERA/..."
                className="h-11 font-mono text-xs"
              />
              <p className="mt-1 text-[11px] text-muted-foreground">
                Modifying RERA credentials may trigger compliance re-verification.
              </p>
            </div>

            <div>
              <label
                htmlFor="broker-operating-areas"
                className="mb-1.5 block text-xs font-semibold text-foreground"
              >
                Operating Micro-Markets (Comma-separated)
              </label>
              <Input
                id="broker-operating-areas"
                value={operatingAreasText}
                onChange={(e) => setOperatingAreasText(e.target.value)}
                placeholder="Indiranagar, Whitefield, Sarjapur Road"
                className="h-11"
              />
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="broker-bio"
                className="mb-1.5 block text-xs font-semibold text-foreground"
              >
                Brokerage Bio
              </label>
              <textarea
                id="broker-bio"
                rows={3}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Summarize your specialization, residential/commercial focus, and primary localities."
                className="w-full rounded-lg border border-input bg-surface px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>
          </div>
        </section>

        {/* Section 3: Public Handle & Contact Preference */}
        <section className="rounded-2xl border border-border bg-surface p-5 shadow-subtle sm:p-6">
          <div className="border-b border-border pb-4">
            <h2 className="flex items-center gap-2 font-display text-base font-bold text-foreground">
              <Globe2 className="h-4 w-4 text-primary" aria-hidden="true" />
              <span>Public Broker Page &amp; Contact Preference</span>
            </h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Configure your shareable{" "}
              <span className="font-mono text-primary">/broker/handle</span> URL
              and default buyer contact flow.
            </p>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="broker-public-handle"
                className="mb-1.5 block text-xs font-semibold text-foreground"
              >
                Public Profile Handle
              </label>
              <div className="flex items-center overflow-hidden rounded-lg border border-input bg-surface focus-within:ring-2 focus-within:ring-ring">
                <span className="shrink-0 border-r border-border bg-warm/60 px-3 py-2.5 font-mono text-xs text-muted-foreground">
                  /broker/
                </span>
                <input
                  id="broker-public-handle"
                  value={publicIdentifier}
                  onChange={(e) => setPublicIdentifier(e.target.value.toLowerCase())}
                  placeholder="your-brokerage"
                  className="h-11 w-full bg-transparent px-3 font-mono text-xs text-foreground focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="broker-profile-contact-pref"
                className="mb-1.5 block text-xs font-semibold text-foreground"
              >
                Default Contact Preference
              </label>
              <select
                id="broker-profile-contact-pref"
                value={publicContactPreference}
                onChange={(e) =>
                  setPublicContactPreference(
                    e.target.value as PublicContactPreferenceValue
                  )
                }
                className="h-11 w-full rounded-lg border border-input bg-surface px-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              >
                <option value="ENQUIRY_AND_PHONE">
                  Enquiry &amp; Callback Request
                </option>
                <option value="ENQUIRY_ONLY">Enquiry Form Only</option>
                <option value="PHONE_ONLY">Verified Callback Preference</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-border bg-warm/35 px-4 py-3 text-xs transition-colors hover:border-primary/25">
                <Checkbox
                  checked={showPublicProfile}
                  onCheckedChange={(v) => setShowPublicProfile(Boolean(v))}
                />
                <span className="font-medium text-foreground">
                  Enable public{" "}
                  <span className="font-mono text-primary">
                    /broker/{publicIdentifier || "handle"}
                  </span>{" "}
                  page
                </span>
              </label>
            </div>
          </div>

          {feedback ? (
            <div
              role={feedback.type === "error" ? "alert" : "status"}
              className={cn(
                "mt-5 flex items-center gap-2.5 rounded-xl border px-3.5 py-3 text-xs font-medium",
                feedback.type === "success"
                  ? "border-success/35 bg-success/10 text-success"
                  : "border-destructive/35 bg-destructive/10 text-destructive"
              )}
            >
              {feedback.type === "success" ? (
                <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              ) : (
                <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
              )}
              <span>{feedback.text}</span>
            </div>
          ) : null}

          <div className="mt-6 flex flex-wrap items-center justify-end gap-2.5 border-t border-border pt-4">
            {isDirty ? (
              <Button
                type="button"
                variant="outline"
                disabled={saving}
                onClick={resetForm}
                className="h-10 gap-1.5 text-xs"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Discard</span>
              </Button>
            ) : null}
            <Button
              type="submit"
              disabled={saving}
              className="h-11 w-full min-w-[164px] gap-1.5 px-5 text-xs sm:h-10 sm:w-auto"
            >
              {saving ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : null}
              <span>Save Broker Profile</span>
            </Button>
          </div>
        </section>
      </form>
    </div>
  );
}
