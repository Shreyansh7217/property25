"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowUpRight,
  CheckCircle2,
  ChevronDown,
  ExternalLink,
  Globe,
  Loader2,
  Mail,
  MapPin,
  Phone,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import { getOwnerInitials } from "@/components/owner/owner-navigation-config";
import {
  OwnerPageHeader,
  OwnerPrivacyAssuranceBanner,
  OwnerSectionCard,
  OwnerStatusBadge,
  resolveOwnerVerificationBadge,
} from "@/components/owner/owner-workspace-primitives";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils/cn";
import type { PublicContactPreferenceValue } from "@/validations/owner-dashboard";

export interface OwnerVerificationSnapshot {
  type?: string | null;
  status?: string | null;
  submittedAt?: string | Date | null;
  reviewedAt?: string | Date | null;
  decisionReason?: string | null;
}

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
    status?: string | null;
    accountType?: string | null;
    verification?: OwnerVerificationSnapshot | null;
  };
}

interface ProfileFormState {
  fullName: string;
  displayName: string;
  phone: string;
  preferredCity: string;
  ownershipType: string;
  bio: string;
  publicIdentifier: string;
  publicContactPreference: PublicContactPreferenceValue;
  showPublicProfile: boolean;
}

function toFormState(p: OwnerProfileEditorProps["initialProfile"]): ProfileFormState {
  return {
    fullName: p.fullName,
    displayName: p.displayName ?? p.fullName,
    phone: p.phone ?? "",
    preferredCity: p.preferredCity ?? "",
    ownershipType: p.ownershipType ?? "Individual Owner",
    bio: p.bio ?? "",
    publicIdentifier: p.publicIdentifier ?? "",
    publicContactPreference: p.publicContactPreference,
    showPublicProfile: p.showPublicProfile,
  };
}

export function OwnerProfileEditor({ initialProfile }: OwnerProfileEditorProps) {
  const router = useRouter();
  const [savedSnapshot, setSavedSnapshot] = React.useState<ProfileFormState>(() =>
    toFormState(initialProfile)
  );
  const [form, setForm] = React.useState<ProfileFormState>(() =>
    toFormState(initialProfile)
  );
  const [saving, setSaving] = React.useState(false);
  const [feedback, setFeedback] = React.useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const isDirty = React.useMemo(
    () =>
      form.fullName !== savedSnapshot.fullName ||
      form.displayName !== savedSnapshot.displayName ||
      form.phone !== savedSnapshot.phone ||
      form.preferredCity !== savedSnapshot.preferredCity ||
      form.ownershipType !== savedSnapshot.ownershipType ||
      form.bio !== savedSnapshot.bio ||
      form.publicIdentifier !== savedSnapshot.publicIdentifier ||
      form.publicContactPreference !== savedSnapshot.publicContactPreference ||
      form.showPublicProfile !== savedSnapshot.showPublicProfile,
    [form, savedSnapshot]
  );

  const phoneWillResetVerification =
    Boolean(initialProfile.phoneVerifiedAt) &&
    form.phone.trim() !== (initialProfile.phone ?? "").trim();

  const completionItems = React.useMemo(
    () => [
      { label: "Full name", done: form.fullName.trim().length >= 2 },
      { label: "Preferred city", done: form.preferredCity.trim().length >= 2 },
      { label: "Mobile number", done: form.phone.trim().length >= 10 },
      { label: "Owner bio", done: form.bio.trim().length >= 10 },
    ],
    [form.bio, form.fullName, form.phone, form.preferredCity]
  );
  const completedCount = completionItems.filter((item) => item.done).length;
  const initials = React.useMemo(
    () => getOwnerInitials(form.displayName || form.fullName || "Owner"),
    [form.displayName, form.fullName]
  );
  const verificationMeta = resolveOwnerVerificationBadge(
    initialProfile.verification?.status
  );

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (saving) return;
    setSaving(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/owner/profile", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          fullName: form.fullName,
          displayName: form.displayName || null,
          phone: form.phone || null,
          city: form.preferredCity || null,
          preferredCity: form.preferredCity || null,
          ownershipType: form.ownershipType || null,
          bio: form.bio || null,
          publicIdentifier: form.publicIdentifier || null,
          publicContactPreference: form.publicContactPreference,
          showPublicProfile: form.showPublicProfile,
        }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        setFeedback({
          type: "error",
          text: body.message ?? "Owner profile could not be saved. Your edits remain intact.",
        });
        return;
      }
      setSavedSnapshot(form);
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
        text: "Network error while saving profile changes. Your edits remain intact.",
      });
    } finally {
      setSaving(false);
    }
  }

  function handleDiscard() {
    setForm(savedSnapshot);
    setFeedback(null);
  }

  return (
    <div className="mx-auto max-w-[960px] space-y-6" data-testid="owner-profile-editor">
      <OwnerPageHeader
        eyebrow="Owner Identity & Public Profile"
        title="Owner profile"
        description="Manage how your display name, city, and ownership context appear to home seekers while keeping private contact details protected."
        badges={
          isDirty ? (
            <OwnerStatusBadge label="Unsaved changes" tone="warning" icon="pending" />
          ) : (
            <OwnerStatusBadge label="Saved" tone="success" icon="verified" />
          )
        }
        actions={
          <>
            {form.showPublicProfile && form.publicIdentifier.trim() ? (
              <Button
                asChild
                variant="outline"
                size="sm"
                className="h-10 gap-1.5 rounded-xl border-border bg-surface text-xs font-semibold"
              >
                <Link
                  href={`/owner/${encodeURIComponent(form.publicIdentifier.trim())}`}
                  target="_blank"
                >
                  <span>Preview Public Page</span>
                  <ExternalLink className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
                </Link>
              </Button>
            ) : null}
            <Button
              asChild
              variant="outline"
              size="sm"
              className="h-10 gap-1.5 rounded-xl border-border bg-surface text-xs font-semibold"
            >
              <Link href="/dashboard/owner/settings">
                <span>Account Settings</span>
                <ArrowUpRight className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
              </Link>
            </Button>
          </>
        }
      />

      {/* Identity & Verification Overview Card (Initials Avatar — Truthful No Fake Photo Upload) */}
      <section
        aria-label="Owner identity summary"
        className="rounded-2xl border border-border bg-surface p-5 shadow-subtle sm:p-6"
      >
        <div className="flex flex-col justify-between gap-5 md:flex-row md:items-center">
          <div className="flex items-start gap-4">
            <div
              aria-hidden="true"
              className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border border-primary/20 bg-primary/10 font-display text-xl font-bold text-primary"
            >
              {initials}
            </div>
            <div className="min-w-0 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="truncate font-display text-lg font-bold text-foreground">
                  {form.displayName || form.fullName}
                </h2>
                <OwnerStatusBadge
                  label={verificationMeta.label}
                  tone={verificationMeta.tone}
                  icon={verificationMeta.icon}
                />
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1.5">
                  <Mail className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
                  <span>{initialProfile.email}</span>
                </span>
                {form.preferredCity ? (
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
                    <span>{form.preferredCity}</span>
                  </span>
                ) : null}
                <span className="font-medium text-slate-blue-700">{form.ownershipType}</span>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <OwnerStatusBadge
                  label={initialProfile.emailVerifiedAt ? "Email Verified" : "Email Unverified"}
                  tone={initialProfile.emailVerifiedAt ? "success" : "warning"}
                  icon={initialProfile.emailVerifiedAt ? "verified" : "pending"}
                />
                <OwnerStatusBadge
                  label={
                    initialProfile.phone
                      ? initialProfile.phoneVerifiedAt
                        ? "Mobile Verified"
                        : "Mobile Unverified"
                      : "Mobile Not Added"
                  }
                  tone={
                    initialProfile.phoneVerifiedAt
                      ? "success"
                      : initialProfile.phone
                        ? "warning"
                        : "neutral"
                  }
                  icon={
                    initialProfile.phoneVerifiedAt
                      ? "verified"
                      : initialProfile.phone
                        ? "pending"
                        : "info"
                  }
                />
              </div>
            </div>
          </div>

          {/* Optional Profile Completeness Guide (Non-Mandatory) */}
          <div className="w-full rounded-xl border border-border/80 bg-background/60 p-3.5 md:w-64 md:shrink-0">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-foreground">Profile details</span>
              <span className="font-semibold text-primary tabular-nums">
                {completedCount}/{completionItems.length} filled
              </span>
            </div>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-border/70">
              <div
                className="h-full rounded-full bg-primary transition-[width] duration-200"
                style={{ width: `${(completedCount / completionItems.length) * 100}%` }}
              />
            </div>
            <p className="mt-2 text-[11px] leading-relaxed text-muted-foreground">
              Initials avatar is used across your owner workspace. All fields except full name are optional.
            </p>
          </div>
        </div>
      </section>

      <form onSubmit={(e) => void handleSubmit(e)} className="space-y-6">
        <OwnerSectionCard
          title="Personal & Portfolio Information"
          description="Your legal full name is kept for account records; your public advertiser display name appears on live listings."
          icon={<UserRound className="h-4 w-4" aria-hidden="true" />}
        >
          <div className="grid gap-5 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label
                htmlFor="owner-full-name"
                className="block text-[13px] font-semibold text-foreground"
              >
                Legal Full Name <span className="text-destructive">*</span>
              </label>
              <Input
                id="owner-full-name"
                name="fullName"
                autoComplete="name"
                required
                minLength={2}
                value={form.fullName}
                onChange={(e) => setForm((prev) => ({ ...prev, fullName: e.target.value }))}
                className="h-11 rounded-xl bg-surface text-sm"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="owner-display-name"
                className="block text-[13px] font-semibold text-foreground"
              >
                Public Advertiser Display Name{" "}
                <span className="font-normal text-muted-foreground">(Optional)</span>
              </label>
              <Input
                id="owner-display-name"
                name="displayName"
                value={form.displayName}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, displayName: e.target.value }))
                }
                placeholder="Name shown to buyers on listings"
                className="h-11 rounded-xl bg-surface text-sm"
              />
            </div>

            <div className="space-y-1.5">
              <span className="block text-[13px] font-semibold text-foreground">
                Primary Email Address
              </span>
              <div className="flex h-11 items-center justify-between gap-2 rounded-xl border border-border bg-background/70 px-3.5 text-sm text-muted-foreground">
                <span className="truncate">{initialProfile.email}</span>
                <OwnerStatusBadge
                  label={initialProfile.emailVerifiedAt ? "Verified" : "Unverified"}
                  tone={initialProfile.emailVerifiedAt ? "success" : "warning"}
                  icon={initialProfile.emailVerifiedAt ? "verified" : "pending"}
                />
              </div>
              <p className="text-xs text-muted-foreground">
                Email changes require security confirmation in{" "}
                <Link
                  href="/dashboard/settings"
                  className="font-semibold text-primary underline-offset-4 hover:underline"
                >
                  Account Security
                </Link>
                .
              </p>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="owner-phone"
                className="block text-[13px] font-semibold text-foreground"
              >
                Mobile Number{" "}
                <span className="font-normal text-muted-foreground">(Optional)</span>
              </label>
              <div className="relative">
                <Phone
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <Input
                  id="owner-phone"
                  name="phone"
                  type="tel"
                  autoComplete="tel"
                  value={form.phone}
                  onChange={(e) => setForm((prev) => ({ ...prev, phone: e.target.value }))}
                  placeholder="+9198XXXXXXXX"
                  className="h-11 rounded-xl bg-surface pl-10 text-sm"
                />
              </div>
              {phoneWillResetVerification ? (
                <p className="text-xs font-medium text-amber-800">
                  Saving a new phone number will reset your verified mobile status until re-verified.
                </p>
              ) : (
                <p className="text-xs text-muted-foreground">
                  Used strictly for verified callback coordination; never published publicly.
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="owner-city"
                className="block text-[13px] font-semibold text-foreground"
              >
                Preferred City{" "}
                <span className="font-normal text-muted-foreground">(Optional)</span>
              </label>
              <Input
                id="owner-city"
                name="preferredCity"
                autoComplete="address-level2"
                value={form.preferredCity}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, preferredCity: e.target.value }))
                }
                placeholder="e.g. Bengaluru, Mumbai, Pune"
                className="h-11 rounded-xl bg-surface text-sm"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="owner-type"
                className="block text-[13px] font-semibold text-foreground"
              >
                Ownership Category
              </label>
              <div className="relative">
                <select
                  id="owner-type"
                  value={form.ownershipType}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, ownershipType: e.target.value }))
                  }
                  className="h-11 w-full appearance-none rounded-xl border border-input bg-surface pl-3.5 pr-10 text-sm text-foreground outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/15"
                >
                  <option value="Individual Owner">Individual Owner</option>
                  <option value="Joint / Family Owner">Joint / Family Owner</option>
                  <option value="NRI Property Owner">NRI Property Owner</option>
                  <option value="Authorized Caretaker / Landlord">
                    Authorized Caretaker / Landlord
                  </option>
                </select>
                <ChevronDown
                  className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
              </div>
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="owner-bio"
                  className="block text-[13px] font-semibold text-foreground"
                >
                  Portfolio Bio{" "}
                  <span className="font-normal text-muted-foreground">
                    (Optional · Public only if enabled)
                  </span>
                </label>
                <span className="text-[11px] text-muted-foreground tabular-nums">
                  {form.bio.length} / 600
                </span>
              </div>
              <textarea
                id="owner-bio"
                rows={3}
                maxLength={600}
                value={form.bio}
                onChange={(e) => setForm((prev) => ({ ...prev, bio: e.target.value }))}
                placeholder="Share helpful non-sensitive context about your properties or preferred viewing hours..."
                className="w-full rounded-xl border border-input bg-surface px-3.5 py-2.5 text-sm leading-relaxed text-foreground outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/15"
              />
            </div>
          </div>
        </OwnerSectionCard>

        <OwnerSectionCard
          title="Public Owner Page & Contact Privacy"
          description="Control whether home seekers can view a consolidated page of your active Property25 listings."
          icon={<Globe className="h-4 w-4" aria-hidden="true" />}
        >
          <div className="space-y-5">
            <div className="grid gap-5 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label
                  htmlFor="owner-public-handle"
                  className="block text-[13px] font-semibold text-foreground"
                >
                  Public Profile Handle{" "}
                  <span className="font-normal text-muted-foreground">(Optional)</span>
                </label>
                <div className="flex h-11 overflow-hidden rounded-xl border border-input bg-surface focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/15">
                  <span className="inline-flex items-center border-r border-border bg-background/80 px-3 text-xs font-medium text-muted-foreground">
                    /owner/
                  </span>
                  <input
                    id="owner-public-handle"
                    type="text"
                    value={form.publicIdentifier}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        publicIdentifier: e.target.value.toLowerCase(),
                      }))
                    }
                    placeholder="aarav-mehta-bengaluru"
                    className="h-full min-w-0 flex-1 bg-transparent px-3 text-sm text-foreground outline-none placeholder:text-muted-foreground"
                  />
                </div>
                <p className="text-xs text-muted-foreground">
                  Lowercase letters, numbers, and hyphens only (4–50 characters).
                </p>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="owner-contact-preference"
                  className="block text-[13px] font-semibold text-foreground"
                >
                  Default Buyer Contact Mode
                </label>
                <div className="relative">
                  <select
                    id="owner-contact-preference"
                    value={form.publicContactPreference}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        publicContactPreference: e.target
                          .value as PublicContactPreferenceValue,
                      }))
                    }
                    className="h-11 w-full appearance-none rounded-xl border border-input bg-surface pl-3.5 pr-10 text-sm text-foreground outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/15"
                  >
                    <option value="ENQUIRY_AND_PHONE">
                      Platform Enquiry &amp; Callback Request
                    </option>
                    <option value="ENQUIRY_ONLY">
                      Platform Enquiry Form Only (Most Private)
                    </option>
                    <option value="PHONE_ONLY">Verified Callback Preference</option>
                  </select>
                  <ChevronDown
                    className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                    aria-hidden="true"
                  />
                </div>
              </div>
            </div>

            <div className="flex items-start justify-between gap-4 rounded-xl border border-border bg-background/60 p-4">
              <div className="space-y-1">
                <label
                  htmlFor="owner-show-public-profile"
                  className="block cursor-pointer text-sm font-semibold text-foreground"
                >
                  Enable Public Owner Advertiser Page
                </label>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  Displays only your display name, preferred city, optional bio, and ACTIVE listings at{" "}
                  <span className="font-mono text-foreground">
                    /owner/{form.publicIdentifier || "your-handle"}
                  </span>
                  .
                </p>
              </div>
              <Switch
                id="owner-show-public-profile"
                checked={form.showPublicProfile}
                onCheckedChange={(checked) =>
                  setForm((prev) => ({ ...prev, showPublicProfile: checked }))
                }
                aria-label="Enable Public Owner Advertiser Page"
              />
            </div>

            <OwnerPrivacyAssuranceBanner />

            {feedback ? (
              <div
                role="status"
                aria-live="polite"
                className={cn(
                  "flex items-start gap-2.5 rounded-xl border p-3.5 text-sm",
                  feedback.type === "success"
                    ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                    : "border-destructive/30 bg-destructive/10 text-destructive"
                )}
              >
                {feedback.type === "success" ? (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
                ) : (
                  <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                )}
                <span>{feedback.text}</span>
              </div>
            ) : null}

            <div className="flex flex-col-reverse gap-2.5 border-t border-border/80 pt-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="inline-flex items-center gap-2 text-xs text-muted-foreground">
                <ShieldCheck className="h-4 w-4 text-slate-blue-700" aria-hidden="true" />
                <span>Changes are audit-logged and applied immediately after save.</span>
              </div>

              <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center">
                {isDirty ? (
                  <Button
                    type="button"
                    variant="outline"
                    disabled={saving}
                    onClick={handleDiscard}
                    className="h-11 gap-1.5 rounded-xl border-border bg-surface text-xs font-semibold"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Discard</span>
                  </Button>
                ) : null}
                <Button
                  type="submit"
                  disabled={saving}
                  className="h-11 gap-2 rounded-xl bg-primary px-6 text-sm font-semibold text-primary-foreground shadow-subtle hover:bg-primary-hover"
                >
                  {saving ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
                  <span>Save Owner Profile</span>
                </Button>
              </div>
            </div>
          </div>
        </OwnerSectionCard>
      </form>
    </div>
  );
}
