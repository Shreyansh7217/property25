"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowUpRight,
  BadgeCheck,
  Building2,
  Mail,
  Phone,
  ShieldCheck,
} from "lucide-react";
import {
  AccountProfileSummary,
  AccountSettingsLayout,
  SettingsRow,
  SettingsSaveBar,
  SettingsSection,
  VerificationStatusBadge,
  type AccountSettingsSectionKey,
} from "@/components/account/account-settings-primitives";
import {
  formatAccountDate,
  formatRoleLabel,
  getVerificationStatusMeta,
} from "@/components/account/account-settings-utils";
import { maskPhoneNumber } from "@/components/auth/auth-inputs";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field as FieldGroup, Label } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

export type AccountProfileData = {
  fullName: string;
  email: string;
  phone: string | null;
  status: string;
  avatarUrl?: string | null;
  emailVerifiedAt?: string | Date | null;
  phoneVerifiedAt?: string | Date | null;
  createdAt?: string | Date | null;
  lastLoginAt?: string | Date | null;
  roleAssignments?: Array<{ role: string; status: string }>;
  profile: { accountType: string; preferredCity: string | null } | null;
  ownerProfile: { ownershipType: string | null } | null;
  brokerProfile: {
    agencyName: string | null;
    businessEmail: string | null;
    businessPhone: string | null;
    city: string | null;
    reraRegistrationNo: string | null;
  } | null;
  builderProfile: {
    companyName: string | null;
    authorizedRepresentative: string | null;
    companyEmail: string | null;
    contactPhone: string | null;
    registeredBusinessName: string | null;
    operatingCities: unknown;
    reraRegistrationNo: string | null;
  } | null;
  businessVerification: Array<{
    type: string;
    status: string;
    submittedAt?: string | Date | null;
    reviewedAt?: string | Date | null;
    decisionReason?: string | null;
  }>;
};

function ProfileField({
  label,
  name,
  value,
  onChange,
  type = "text",
  placeholder,
  helperText,
  required = false,
  autoComplete,
}: {
  label: string;
  name: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  placeholder?: string;
  helperText?: string;
  required?: boolean;
  autoComplete?: string;
}) {
  const id = React.useId();

  return (
    <FieldGroup>
      <Label htmlFor={id} className="text-foreground">
        {label}
        {required ? (
          <span aria-hidden="true" className="text-destructive">
            {" "}
            *
          </span>
        ) : null}
      </Label>
      <Input
        id={id}
        name={name}
        type={type}
        required={required}
        autoComplete={autoComplete}
        value={value}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
        className="h-11 text-sm text-foreground"
      />
      {helperText ? (
        <p className="text-xs leading-5 text-muted-foreground">{helperText}</p>
      ) : null}
    </FieldGroup>
  );
}

function buildInitialValues(account: AccountProfileData) {
  return {
    fullName: account.fullName,
    preferredCity: account.profile?.preferredCity ?? "",
    ownershipType: account.ownerProfile?.ownershipType ?? "",
    agencyName: account.brokerProfile?.agencyName ?? "",
    businessEmail:
      account.brokerProfile?.businessEmail ??
      account.builderProfile?.companyEmail ??
      "",
    businessPhone:
      account.brokerProfile?.businessPhone ??
      account.builderProfile?.contactPhone ??
      "",
    brokerCity: account.brokerProfile?.city ?? "",
    reraRegistrationNo:
      account.brokerProfile?.reraRegistrationNo ??
      account.builderProfile?.reraRegistrationNo ??
      "",
    companyName: account.builderProfile?.companyName ?? "",
    authorizedRepresentative:
      account.builderProfile?.authorizedRepresentative ?? "",
    registeredBusinessName:
      account.builderProfile?.registeredBusinessName ?? "",
    operatingCities: Array.isArray(account.builderProfile?.operatingCities)
      ? (account.builderProfile?.operatingCities as string[]).join(", ")
      : "",
  };
}

export function ProfileEditor({
  account,
  onSelectSection,
}: {
  account: AccountProfileData;
  onSelectSection?: (section: AccountSettingsSectionKey) => void;
}) {
  const initialSnapshot = React.useMemo(
    () => buildInitialValues(account),
    [account]
  );

  const [savedValues, setSavedValues] = React.useState(initialSnapshot);
  const [values, setValues] = React.useState(initialSnapshot);
  const [status, setStatus] = React.useState("");
  const [error, setError] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const [reviewBusy, setReviewBusy] = React.useState(false);
  const [localVerificationStatus, setLocalVerificationStatus] = React.useState<
    string | null
  >(null);

  const accountType = account.profile?.accountType ?? "BUYER";
  const verification = account.businessVerification.find(
    (item) => item.type === accountType
  );
  const effectiveVerificationStatus =
    localVerificationStatus ?? verification?.status ?? "NOT_SUBMITTED";

  const isDirty = React.useMemo(
    () => JSON.stringify(values) !== JSON.stringify(savedValues),
    [values, savedValues]
  );

  React.useEffect(() => {
    if (!isDirty) return;
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [isDirty]);

  const update = (key: keyof typeof initialSnapshot, value: string) => {
    setValues((current) => ({ ...current, [key]: value }));
    if (status) setStatus("");
    if (error) setError("");
  };

  function handleDiscard() {
    setValues(savedValues);
    setError("");
    setStatus("");
  }

  async function save(event: React.FormEvent) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    setStatus("");

    const trimmedName = values.fullName.trim();
    if (trimmedName.length < 2) {
      setError("Enter your full name (at least 2 characters).");
      setBusy(false);
      return;
    }

    const body = {
      ...values,
      fullName: trimmedName,
      operatingCities: values.operatingCities
        .split(",")
        .map((city) => city.trim())
        .filter(Boolean),
    };

    try {
      const response = await fetch("/api/account/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const result = (await response.json()) as { message?: string };
      if (!response.ok) {
        throw new Error(result.message ?? "Profile could not be saved.");
      }
      const nextSaved = { ...values, fullName: trimmedName };
      setSavedValues(nextSaved);
      setValues(nextSaved);
      setStatus("Your personal profile has been updated.");
    } catch (reason) {
      setError(
        reason instanceof Error
          ? reason.message
          : "Profile could not be saved."
      );
    } finally {
      setBusy(false);
    }
  }

  async function submitReview() {
    if (reviewBusy || busy) return;
    setReviewBusy(true);
    setError("");
    setStatus("");
    try {
      const response = await fetch("/api/account/business-verification", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: "{}",
      });
      const result = (await response.json()) as {
        message?: string;
        status?: string;
      };
      if (!response.ok) {
        throw new Error(
          result.message ?? "Could not submit the review request."
        );
      }
      setLocalVerificationStatus(
        result.status ?? (accountType === "BROKER" ? "VERIFIED" : "PENDING_REVIEW")
      );
      setStatus(
        accountType === "BROKER"
          ? "Your broker business verification details have been recorded."
          : "Your business profile has been submitted for review."
      );
    } catch (reason) {
      setError(
        reason instanceof Error
          ? reason.message
          : "Could not submit the review request."
      );
    } finally {
      setReviewBusy(false);
    }
  }

  const emailVerified = Boolean(account.emailVerifiedAt);
  const phoneVerified = Boolean(account.phoneVerifiedAt);
  const activeRoles =
    account.roleAssignments
      ?.filter((item) => item.status === "ACTIVE")
      .map((item) => item.role) ?? [accountType];
  const businessMeta = getVerificationStatusMeta(effectiveVerificationStatus);

  return (
    <AccountSettingsLayout
      activeSection="profile"
      title="Personal Profile"
      description="Manage your account identity, preferred city, contact verification status, and role profile details."
      accountType={accountType}
      onSelectSection={onSelectSection}
    >
      {/* Account Identity Summary */}
      <AccountProfileSummary
        fullName={values.fullName || account.fullName}
        email={account.email}
        phone={account.phone}
        avatarUrl={account.avatarUrl}
        accountType={accountType}
        accountStatus={account.status}
        emailVerified={emailVerified}
        phoneVerified={phoneVerified}
        createdAt={account.createdAt}
        lastLoginAt={account.lastLoginAt}
      />

      {/* Editable Personal & Role Details Form */}
      <form onSubmit={save} className="space-y-6">
        <SettingsSection
          eyebrow="Identity"
          title="Personal details"
          description="Your name and preferred city personalize property discovery, enquiry forms, and saved alerts."
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <ProfileField
              label="Full name"
              name="fullName"
              required
              autoComplete="name"
              placeholder="e.g., Aarav Sharma"
              value={values.fullName}
              onChange={(value) => update("fullName", value)}
              helperText="Displayed on your enquiries and account menu. Initials avatar updates automatically."
            />
            <ProfileField
              label="Preferred city"
              name="preferredCity"
              autoComplete="address-level2"
              placeholder="e.g., Bengaluru, Mumbai, Gurugram"
              value={values.preferredCity}
              onChange={(value) => update("preferredCity", value)}
              helperText="Helps prioritize relevant local property suggestions."
            />
            {accountType === "OWNER" ? (
              <div className="sm:col-span-2">
                <ProfileField
                  label="Ownership type (optional)"
                  name="ownershipType"
                  placeholder="e.g., Individual Owner, Co-owner, Family Trust"
                  value={values.ownershipType}
                  onChange={(value) => update("ownershipType", value)}
                />
              </div>
            ) : null}
          </div>

          {accountType === "BROKER" ? (
            <div className="mt-6 space-y-4 rounded-xl border border-border bg-warm/50 p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Building2
                    className="h-4 w-4 text-primary"
                    aria-hidden="true"
                  />
                  <h3 className="text-sm font-bold text-foreground">
                    Broker Business Information
                  </h3>
                </div>
                <VerificationStatusBadge status={effectiveVerificationStatus} />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <ProfileField
                  label="Agency name"
                  name="agencyName"
                  placeholder="Optional for independent brokers"
                  value={values.agencyName}
                  onChange={(value) => update("agencyName", value)}
                />
                <ProfileField
                  label="Work city"
                  name="brokerCity"
                  placeholder="e.g., Mumbai"
                  value={values.brokerCity}
                  onChange={(value) => update("brokerCity", value)}
                />
                <ProfileField
                  label="Business email"
                  name="businessEmail"
                  type="email"
                  placeholder="desk@agency.in"
                  value={values.businessEmail}
                  onChange={(value) => update("businessEmail", value)}
                />
                <ProfileField
                  label="Business phone"
                  name="businessPhone"
                  type="tel"
                  placeholder="+91 98765 43210"
                  value={values.businessPhone}
                  onChange={(value) => update("businessPhone", value)}
                />
                <div className="sm:col-span-2">
                  <ProfileField
                    label="RERA registration number"
                    name="reraRegistrationNo"
                    placeholder="e.g., A51900012345"
                    value={values.reraRegistrationNo}
                    onChange={(value) => update("reraRegistrationNo", value)}
                  />
                </div>
              </div>
            </div>
          ) : null}

          {accountType === "BUILDER" ? (
            <div className="mt-6 space-y-4 rounded-xl border border-border bg-warm/50 p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Building2
                    className="h-4 w-4 text-primary"
                    aria-hidden="true"
                  />
                  <h3 className="text-sm font-bold text-foreground">
                    Developer Organization Information
                  </h3>
                </div>
                <VerificationStatusBadge status={effectiveVerificationStatus} />
              </div>

              <Alert tone="warning" title="Verification impact">
                Updating registered developer business fields resets builder
                verification status and requires a fresh review before builder
                publishing privileges resume.
              </Alert>

              <div className="grid gap-4 sm:grid-cols-2">
                <ProfileField
                  label="Company name"
                  name="companyName"
                  value={values.companyName}
                  onChange={(value) => update("companyName", value)}
                />
                <ProfileField
                  label="Authorized representative"
                  name="authorizedRepresentative"
                  value={values.authorizedRepresentative}
                  onChange={(value) => update("authorizedRepresentative", value)}
                />
                <ProfileField
                  label="Company email"
                  name="businessEmail"
                  type="email"
                  value={values.businessEmail}
                  onChange={(value) => update("businessEmail", value)}
                />
                <ProfileField
                  label="Business phone"
                  name="businessPhone"
                  type="tel"
                  value={values.businessPhone}
                  onChange={(value) => update("businessPhone", value)}
                />
                <ProfileField
                  label="Registered business name"
                  name="registeredBusinessName"
                  value={values.registeredBusinessName}
                  onChange={(value) => update("registeredBusinessName", value)}
                />
                <ProfileField
                  label="Operating cities (comma separated)"
                  name="operatingCities"
                  placeholder="Bengaluru, Hyderabad, Pune"
                  value={values.operatingCities}
                  onChange={(value) => update("operatingCities", value)}
                />
                <div className="sm:col-span-2">
                  <ProfileField
                    label="RERA registration number"
                    name="reraRegistrationNo"
                    value={values.reraRegistrationNo}
                    onChange={(value) => update("reraRegistrationNo", value)}
                  />
                </div>
              </div>
            </div>
          ) : null}

          {error ? (
            <Alert tone="error" className="mt-5">
              {error}
            </Alert>
          ) : null}
          {status ? (
            <Alert tone="success" className="mt-5">
              {status}
            </Alert>
          ) : null}

          <div className="mt-6">
            <SettingsSaveBar
              isDirty={isDirty}
              busy={busy}
              onDiscard={handleDiscard}
              submitLabel="Save changes"
              loadingLabel="Saving…"
            />
          </div>
        </SettingsSection>
      </form>

      {/* Contact Information & Verification Overview */}
      <SettingsSection
        eyebrow="Contact & Verification"
        title="Verified contact methods & account status"
        description="Contact details require dedicated verification flows to protect account recovery and prevent unauthorized changes."
      >
        <div className="divide-y divide-border">
          <SettingsRow
            label="Primary email address"
            description={
              emailVerified
                ? "Used for sign-in, security alerts, and password recovery."
                : "Verify your email address to enable full account recovery and alerts."
            }
            badge={
              <VerificationStatusBadge
                status={emailVerified ? "VERIFIED" : "UNVERIFIED"}
                compact
              />
            }
            value={
              <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
                <Mail
                  className="h-4 w-4 text-slate-blue-700"
                  aria-hidden="true"
                />
                <span>{account.email}</span>
              </span>
            }
            action={
              <div className="flex flex-wrap items-center gap-2">
                {!emailVerified ? (
                  <Button asChild variant="primary" size="sm">
                    <Link href="/verify-email">Verify email</Link>
                  </Button>
                ) : null}
                <Button asChild variant="outline" size="sm">
                  <Link href="/dashboard/settings#change-email">
                    Change email
                  </Link>
                </Button>
              </div>
            }
          />

          <SettingsRow
            label="Mobile number"
            description="Used for account contact verification and supported SMS or WhatsApp property alerts."
            badge={
              account.phone ? (
                <VerificationStatusBadge
                  status={phoneVerified ? "VERIFIED" : "UNVERIFIED"}
                  compact
                />
              ) : (
                <Badge variant="secondary" className="text-[11px]">
                  Not added
                </Badge>
              )
            }
            value={
              <span className="inline-flex items-center gap-1.5 font-medium tabular-nums text-foreground">
                <Phone
                  className="h-4 w-4 text-slate-blue-700"
                  aria-hidden="true"
                />
                <span>
                  {account.phone ? maskPhoneNumber(account.phone) : "Not added"}
                </span>
              </span>
            }
            action={
              <Button asChild variant="outline" size="sm">
                <Link href="/complete-profile">
                  {account.phone ? "Update mobile" : "Add mobile"}
                </Link>
              </Button>
            }
          />

          <SettingsRow
            label="Account roles"
            description="Roles are granted by your account registration type and server-side verification state."
            value={
              <div className="flex flex-wrap gap-1.5">
                {activeRoles.map((role) => (
                  <Badge key={role} variant="secondary">
                    <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                    <span>{formatRoleLabel(role)}</span>
                  </Badge>
                ))}
              </div>
            }
          />

          {(accountType === "BROKER" || accountType === "BUILDER") && (
            <SettingsRow
              label="Business verification"
              description={
                verification?.decisionReason
                  ? `Reviewer note: ${verification.decisionReason}`
                  : businessMeta.description
              }
              badge={
                <VerificationStatusBadge status={effectiveVerificationStatus} />
              }
              value={
                verification?.reviewedAt ? (
                  <span className="text-xs text-muted-foreground tabular-nums">
                    Reviewed {formatAccountDate(verification.reviewedAt)}
                  </span>
                ) : verification?.submittedAt ? (
                  <span className="text-xs text-muted-foreground tabular-nums">
                    Submitted {formatAccountDate(verification.submittedAt)}
                  </span>
                ) : null
              }
              action={
                <Button
                  type="button"
                  variant={
                    effectiveVerificationStatus === "VERIFIED"
                      ? "outline"
                      : "primary"
                  }
                  size="sm"
                  isLoading={reviewBusy}
                  loadingText="Submitting…"
                  disabled={
                    reviewBusy ||
                    busy ||
                    effectiveVerificationStatus === "PENDING_REVIEW" ||
                    effectiveVerificationStatus === "VERIFIED"
                  }
                  onClick={() => void submitReview()}
                >
                  {effectiveVerificationStatus === "PENDING_REVIEW" ? (
                    "Under review"
                  ) : effectiveVerificationStatus === "VERIFIED" ? (
                    <span className="inline-flex items-center gap-1.5">
                      <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Business verified</span>
                    </span>
                  ) : (
                    "Submit for business review"
                  )}
                </Button>
              }
            />
          )}
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-warm/50 px-4 py-3 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-2">
            <AlertCircle
              className="h-4 w-4 shrink-0 text-slate-blue-700"
              aria-hidden="true"
            />
            <span>
              Need to change password, manage sessions, or inspect your data footprint?
            </span>
          </span>
          <Link
            href="/dashboard/settings"
            className="inline-flex items-center gap-1 font-semibold text-primary underline-offset-4 hover:underline"
          >
            <span>Open Security &amp; Privacy</span>
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      </SettingsSection>
    </AccountSettingsLayout>
  );
}
