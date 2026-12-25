"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  Briefcase,
  CheckCircle2,
  Eye,
  Home,
  KeyRound,
  MailCheck,
  ShieldCheck,
} from "lucide-react";
import { PasswordRequirementsChecklist } from "@/components/account/account-settings-primitives";
import {
  ContextualAuthPrompt,
  type ContextualPromptInfo,
} from "@/components/auth/auth-layout";
import {
  PasswordInputField,
  PhoneNumberInput,
} from "@/components/auth/auth-inputs";
import { startNavigationProgress } from "@/components/loading/navigation-progress";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field as FieldGroup, Label } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils/cn";
import {
  isFirebaseGoogleConfigured,
  signInWithFirebaseGooglePopup,
} from "@/lib/auth/firebase-client";

type AuthMode =
  | "login"
  | "register"
  | "forgot-password"
  | "reset-password"
  | "verify-email";
type AccountType = "BUYER" | "TENANT" | "OWNER" | "BROKER" | "BUILDER";

const accountChoices: Array<{
  value: AccountType;
  label: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    value: "BROKER",
    label: "Broker",
    description: "₹25 each · minimum 5 · 30 days",
    icon: Briefcase,
  },
  {
    value: "OWNER",
    label: "Self Owner",
    description: "Your property · ₹99 for 30 days",
    icon: Home,
  },
];

function Field({
  label,
  name,
  type = "text",
  required = false,
  autoComplete,
  value,
  onChange,
  placeholder,
}: {
  label: string;
  name: string;
  type?: string;
  required?: boolean;
  autoComplete?: string;
  value?: string;
  onChange?: (value: string) => void;
  placeholder?: string;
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
        onChange={onChange ? (event) => onChange(event.target.value) : undefined}
        placeholder={placeholder}
        className="h-12 text-[15px] text-foreground"
      />
    </FieldGroup>
  );
}

export function AuthFlowForm({
  mode,
  title,
  summary,
  redirectTo = "/dashboard",
  initialAccountType,
  publicLaunchMode = false,
  audience = "general",
  initialIntent,
  contextualPrompt = null,
  compact = false,
  onSwitchMode,
}: {
  mode: AuthMode;
  title: string;
  summary: string;
  redirectTo?: string;
  initialAccountType?: AccountType;
  publicLaunchMode?: boolean;
  audience?: "general" | "broker";
  initialIntent?: "VIEWER" | "LISTER";
  contextualPrompt?: ContextualPromptInfo | null;
  compact?: boolean;
  onSwitchMode?: (nextMode: "login" | "register") => void;
}) {
  const router = useRouter();
  const [working, setWorking] = React.useState(false);
  const [message, setMessage] = React.useState("");
  const [error, setError] = React.useState("");
  const [deliveryNote, setDeliveryNote] = React.useState("");
  const [passwordVisible, setPasswordVisible] = React.useState(false);
  const [googleWorking, setGoogleWorking] = React.useState(false);
  const [emailInput, setEmailInput] = React.useState("");
  const [accountIntent, setAccountIntent] = React.useState<
    "VIEWER" | "LISTER" | ""
  >(
    initialIntent ??
      (audience === "broker" ||
      initialAccountType === "BROKER" ||
      initialAccountType === "OWNER"
        ? "LISTER"
        : initialAccountType === "BUYER"
          ? "VIEWER"
          : "")
  );

  const effectiveRedirect =
    accountIntent === "VIEWER" && redirectTo.startsWith("/dashboard")
      ? "/properties"
      : audience === "broker" && accountIntent !== "LISTER"
        ? "/dashboard"
        : redirectTo;

  const [accountType, setAccountType] = React.useState<AccountType | "">(
    accountIntent === "VIEWER"
      ? "BUYER"
      : initialAccountType === "BROKER" || initialAccountType === "OWNER"
        ? initialAccountType
        : ""
  );

  const authLinkQuery = new URLSearchParams({
    ...(accountIntent ? { intent: accountIntent.toLowerCase() } : {}),
    ...(accountType ? { accountType } : {}),
    redirectTo: effectiveRedirect,
  }).toString();

  const [viewerPhone, setViewerPhone] = React.useState("");
  const [token, setToken] = React.useState("");
  const [passwordDraft, setPasswordDraft] = React.useState("");
  const [confirmPasswordDraft, setConfirmPasswordDraft] = React.useState("");
  const [recoverySubmitted, setRecoverySubmitted] = React.useState(false);
  const [resetCompleted, setResetCompleted] = React.useState(false);
  const [tokenExpiredError, setTokenExpiredError] = React.useState(false);
  const [termsAccepted, setTermsAccepted] = React.useState(false);
  const googleEnabled = isFirebaseGoogleConfigured();

  async function handleGoogleSignIn() {
    if (working || googleWorking) return;
    setError("");
    setMessage("");
    setDeliveryNote("");
    setGoogleWorking(true);
    try {
      if (!publicLaunchMode && !accountIntent) {
        throw new Error("Choose Property Viewer or Property Lister first.");
      }
      if (mode === "register" && !accountType) {
        throw new Error(
          "Choose Broker or Self Owner under Property Lister first."
        );
      }
      if (mode === "register" && !termsAccepted) {
        throw new Error("Accept the account terms to continue with Google.");
      }
      if (accountIntent === "VIEWER" && !viewerPhone.trim()) {
        throw new Error(
          "Add your mobile number before continuing with Google."
        );
      }
      const { idToken } = await signInWithFirebaseGooglePopup();
      const response = await fetch("/api/auth/firebase-google", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          idToken,
          accountType: accountType || undefined,
          accountIntent: accountIntent || undefined,
          phone: accountIntent === "VIEWER" ? viewerPhone : undefined,
          termsAccepted,
          rememberMe: true,
          redirectTo: effectiveRedirect,
        }),
      });
      const result = (await response.json()) as {
        error?: string;
        success?: boolean;
        message?: string;
        redirectTo?: string;
      };
      if (!response.ok) {
        if (
          ["ACCOUNT_TYPE_REQUIRED", "TERMS_REQUIRED"].includes(
            result.error ?? ""
          )
        ) {
          if (onSwitchMode) {
            onSwitchMode("register");
          } else {
            router.push(`/register?${authLinkQuery}`);
          }
          return;
        }
        throw new Error(
          result.message || "Google sign-in could not be completed."
        );
      }
      const target =
        typeof result.redirectTo === "string"
          ? result.redirectTo
          : "/dashboard";
      startNavigationProgress(target);
      window.location.assign(target);
    } catch (reason) {
      setError(
        reason instanceof Error
          ? reason.message
          : "Google sign-in could not be completed."
      );
    } finally {
      setGoogleWorking(false);
    }
  }

  React.useEffect(() => {
    if (mode !== "reset-password" && mode !== "verify-email") return;
    const fragment = new URLSearchParams(window.location.hash.slice(1));
    const value = fragment.get("token") ?? "";
    if (value) setToken(value);
    if (window.location.hash) {
      window.history.replaceState(
        null,
        "",
        `${window.location.pathname}${window.location.search}`
      );
    }
  }, [mode]);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (working || googleWorking) return;
    setError("");
    setMessage("");
    setDeliveryNote("");
    setTokenExpiredError(false);
    setWorking(true);
    const form = new FormData(event.currentTarget);
    const value = (key: string) => String(form.get(key) ?? "").trim();
    let endpoint = "";
    let body: Record<string, unknown> = {};

    if (
      !publicLaunchMode &&
      (mode === "login" || mode === "register") &&
      !accountIntent
    ) {
      setError("Choose Property Viewer or Property Lister to continue.");
      setWorking(false);
      return;
    }
    if (mode === "register" && !accountType) {
      setError("Choose Broker or Self Owner to continue.");
      setWorking(false);
      return;
    }

    if (mode === "login") {
      endpoint = "/api/auth/login";
      body = {
        email: value("email"),
        password: String(form.get("password") ?? ""),
        rememberMe: form.get("rememberMe") === "on",
        redirectTo: effectiveRedirect,
        accountIntent: accountIntent || undefined,
        phone: accountIntent === "VIEWER" ? viewerPhone : undefined,
      };
    } else if (mode === "register") {
      endpoint = "/api/auth/register";
      body = {
        fullName: value("fullName"),
        email: value("email"),
        phone: value("phone"),
        password: String(form.get("password") ?? ""),
        confirmPassword: String(form.get("confirmPassword") ?? ""),
        redirectTo: effectiveRedirect,
        accountIntent,
        accountType,
        preferredCity: value("preferredCity"),
        agencyName: value("agencyName"),
        brokerCity: value("brokerCity"),
        businessEmail: value("businessEmail"),
        businessPhone: value("businessPhone") || undefined,
        reraRegistrationNo: value("reraRegistrationNo"),
        companyName: value("companyName"),
        authorizedRepresentative: value("authorizedRepresentative"),
        registeredBusinessName: value("registeredBusinessName"),
        operatingCities: value("operatingCities")
          .split(",")
          .map((city) => city.trim())
          .filter(Boolean),
        termsAccepted: form.get("termsAccepted") === "on",
      };
    } else if (mode === "forgot-password") {
      endpoint = "/api/auth/forgot-password";
      body = { email: value("email") };
    } else if (mode === "reset-password") {
      endpoint = "/api/auth/reset-password";
      body = {
        token,
        password: String(form.get("password") ?? ""),
        confirmPassword: String(form.get("confirmPassword") ?? ""),
      };
    } else if (token) {
      endpoint = "/api/auth/verify-email";
      body = { token };
    } else {
      endpoint = "/api/auth/resend-verification";
      body = { email: value("email") };
    }

    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const result = (await response.json()) as {
        success?: boolean;
        message?: string;
        error?: string;
        deliveryStatus?: string;
        deliveryAvailable?: boolean;
        requiresLogin?: boolean;
        redirectTo?: string;
      };
      if (!response.ok) {
        if (
          mode === "reset-password" &&
          /expired|invalid|token|used/i.test(
            `${result.error ?? ""} ${result.message ?? ""}`
          )
        ) {
          setTokenExpiredError(true);
        }
        throw new Error(
          result.message || "We could not complete this request."
        );
      }
      if (mode === "login") {
        const target =
          typeof result.redirectTo === "string"
            ? result.redirectTo
            : "/dashboard";
        startNavigationProgress(target);
        window.location.assign(target);
        return;
      }
      if (mode === "register") {
        setMessage(
          "Your account has been created and is waiting for email verification."
        );
        setDeliveryNote(
          result.deliveryStatus === "sent"
            ? "Check your inbox for a one-time verification link."
            : result.deliveryStatus === "dev_capture"
              ? "Development email captured locally. Open the local mail inbox to verify the address."
              : result.deliveryAvailable
                ? "The verification message could not be delivered. Request a new link after checking the email settings."
                : "Email delivery is not configured. The account exists, but it cannot be verified until email delivery is enabled."
        );
      } else if (mode === "forgot-password") {
        setRecoverySubmitted(true);
        setMessage(
          result.message ??
            "If an eligible account exists, reset instructions will be sent."
        );
        setDeliveryNote(
          result.deliveryAvailable
            ? "Check your inbox (and spam folder) if an eligible account exists."
            : "Email delivery is not configured, so no reset email was sent."
        );
      } else if (mode === "reset-password") {
        setResetCompleted(true);
        setMessage(
          "Your password has been updated and previous sessions have been signed out. Sign in with your new password."
        );
        window.setTimeout(() => router.push("/login"), 1400);
      } else if (token) {
        setMessage(
          result.requiresLogin
            ? "Email confirmed. Sign in again to continue."
            : "Your email is verified. You can now sign in."
        );
        const loginTarget = `/login?redirectTo=${encodeURIComponent(result.redirectTo ?? redirectTo)}`;
        startNavigationProgress(loginTarget);
        window.location.assign(loginTarget);
      } else {
        setRecoverySubmitted(true);
        setMessage(
          result.message ??
            "If the account needs verification, a new link will be sent when delivery is available."
        );
        setDeliveryNote(
          result.deliveryAvailable
            ? "Check your inbox (and spam folder) if the account needs verification."
            : "Email delivery is not configured, so no verification email was sent."
        );
      }
    } catch (reason) {
      setError(
        reason instanceof Error
          ? reason.message
          : "We could not complete this request."
      );
    } finally {
      setWorking(false);
    }
  }

  const register = mode === "register";
  const hasPassword =
    mode === "login" || mode === "register" || mode === "reset-password";
  const HeadingTag = compact ? "h2" : "h1";

  return (
    <div className="w-full">
      <ContextualAuthPrompt prompt={contextualPrompt} />

      <div className="space-y-1.5">
        <span className="inline-flex items-center gap-1.5 rounded-md border border-primary/20 bg-primary-subtle px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-[0.14em] text-primary">
          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
          <span>
            {publicLaunchMode
              ? "Super Admin Console"
              : audience === "broker"
                ? "Broker Partner Access"
                : mode === "forgot-password" || mode === "reset-password"
                  ? "Account Recovery"
                  : mode === "verify-email"
                    ? "Email Verification"
                    : "Property25 Account"}
          </span>
        </span>
        <HeadingTag className="font-display text-[26px] font-bold leading-tight tracking-tight text-foreground sm:text-[32px]">
          {title}
        </HeadingTag>
        <p className="text-sm leading-6 text-ink-slate">{summary}</p>
      </div>

      {recoverySubmitted &&
      (mode === "forgot-password" || (mode === "verify-email" && !token)) ? (
        <div
          role="status"
          className="mt-6 space-y-4 rounded-2xl border border-border bg-warm/60 p-5"
        >
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-primary/20 bg-primary-subtle text-primary">
              <MailCheck className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="min-w-0 space-y-1">
              <h2 className="font-display text-base font-bold text-foreground">
                {mode === "forgot-password"
                  ? "Check your email for reset instructions"
                  : "Verification request received"}
              </h2>
              <p className="text-sm leading-6 text-foreground">{message}</p>
              {deliveryNote ? (
                <p className="text-xs leading-5 text-muted-foreground">
                  {deliveryNote}
                </p>
              ) : null}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <Button asChild variant="primary" size="default">
              <Link href="/login">Return to sign in</Link>
            </Button>
            <Button
              type="button"
              variant="outline"
              size="default"
              onClick={() => {
                setRecoverySubmitted(false);
                setMessage("");
                setDeliveryNote("");
              }}
            >
              Try another email
            </Button>
            {deliveryNote.startsWith("Development email captured") ? (
              <Link
                href="/dev-mail"
                className="text-xs font-semibold text-primary underline underline-offset-4"
              >
                Open local email inbox
              </Link>
            ) : null}
          </div>
        </div>
      ) : resetCompleted && mode === "reset-password" ? (
        <div
          role="status"
          className="mt-6 space-y-4 rounded-2xl border border-success/30 bg-success/10 p-5"
        >
          <div className="flex items-start gap-3">
            <CheckCircle2
              className="mt-0.5 h-5 w-5 shrink-0 text-success"
              aria-hidden="true"
            />
            <div className="space-y-1">
              <h2 className="font-display text-base font-bold text-foreground">
                Password updated
              </h2>
              <p className="text-sm leading-6 text-foreground">{message}</p>
            </div>
          </div>
          <Button asChild variant="primary" size="default">
            <Link href="/login">Sign in with new password</Link>
          </Button>
        </div>
      ) : mode === "reset-password" && (!token || tokenExpiredError) ? (
        <div
          role="alert"
          className="mt-6 space-y-4 rounded-2xl border border-warning/35 bg-warm/70 p-5"
        >
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-warning/30 bg-warning/10 text-warning">
              <AlertTriangle className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="min-w-0 space-y-1">
              <h2 className="font-display text-base font-bold text-foreground">
                {tokenExpiredError
                  ? "This reset link is no longer valid"
                  : "Reset link is missing or incomplete"}
              </h2>
              <p className="text-sm leading-6 text-muted-foreground">
                {error ||
                  "Open the full password reset link from your email, or request a fresh one-time link below."}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <Button asChild variant="primary" size="default">
              <Link href="/forgot-password">Request a new reset link</Link>
            </Button>
            <Button asChild variant="outline" size="default">
              <Link href="/login">Return to sign in</Link>
            </Button>
            <Link
              href="/contact"
              className="text-xs font-semibold text-slate-blue-700 underline-offset-4 hover:text-primary hover:underline"
            >
              Contact support
            </Link>
          </div>
        </div>
      ) : (
      <form onSubmit={submit} className="mt-5 space-y-4">
        {!publicLaunchMode && (mode === "login" || register) && (
          <div className="space-y-2.5">
            <p className="text-sm font-semibold text-foreground">
              Are you here to view or list properties?
            </p>
            <div
              className="grid grid-cols-1 gap-2.5 min-[380px]:grid-cols-2"
              role="group"
              aria-label="Choose Property Viewer or Property Lister"
            >
              {(
                [
                  {
                    value: "VIEWER",
                    label: "Property Viewer",
                    description: "Browse properties, photos and locations",
                    icon: Eye,
                  },
                  {
                    value: "LISTER",
                    label: "Property Lister",
                    description: "Post properties as a Broker or Self Owner",
                    icon: Home,
                  },
                ] as const
              ).map((choice) => {
                const selected = accountIntent === choice.value;
                return (
                  <button
                    key={choice.value}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => {
                      setAccountIntent(choice.value);
                      setAccountType(
                        choice.value === "VIEWER"
                          ? "BUYER"
                          : accountType === "BROKER" || accountType === "OWNER"
                            ? accountType
                            : ""
                      );
                      setError("");
                      setMessage("");
                    }}
                    className={cn(
                      "group relative min-w-0 rounded-xl border p-3.5 text-left transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1",
                      selected
                        ? "border-primary bg-primary-subtle/75 shadow-subtle ring-1 ring-primary/20"
                        : "border-border bg-surface hover:border-border-strong hover:bg-warm/50"
                    )}
                  >
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <span
                        className={cn(
                          "flex h-8 w-8 items-center justify-center rounded-lg border transition-colors",
                          selected
                            ? "border-primary bg-primary text-primary-foreground"
                            : "border-border bg-warm/80 text-slate-blue-700 group-hover:text-primary"
                        )}
                      >
                        <choice.icon aria-hidden="true" className="h-4 w-4" />
                      </span>
                      {selected ? (
                        <CheckCircle2
                          className="h-4 w-4 shrink-0 text-primary"
                          aria-hidden="true"
                        />
                      ) : (
                        <span
                          aria-hidden="true"
                          className="h-4 w-4 shrink-0 rounded-full border border-border-strong bg-surface"
                        />
                      )}
                    </div>
                    <span className="block text-sm font-semibold text-foreground">
                      {choice.label}
                    </span>
                    <span className="mt-0.5 block text-xs leading-5 text-muted-foreground">
                      {choice.description}
                    </span>
                  </button>
                );
              })}
            </div>
            {accountIntent ? (
              <p className="rounded-lg border border-border/80 bg-warm/60 px-3 py-2 text-xs leading-5 text-ink-slate">
                {accountIntent === "VIEWER"
                  ? "Sign in to view properties directly. No dashboard or listing details—just your account and mobile number."
                  : register
                    ? "Choose Broker to list client properties, or Self Owner to list your own property."
                    : "Sign in with your existing Broker or Self Owner account to open your listing dashboard."}
              </p>
            ) : null}
          </div>
        )}

        {register && accountIntent === "LISTER" && (
          <div className="space-y-2">
            <span className="block text-sm font-semibold text-foreground">
              What type of property lister are you?
            </span>
            <div
              role="radiogroup"
              aria-label="Account type"
              className="grid grid-cols-1 gap-2.5 sm:grid-cols-2"
            >
              {accountChoices.map((choice) => {
                const Icon = choice.icon;
                const selected = accountType === choice.value;
                return (
                  <button
                    key={choice.value}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => setAccountType(choice.value)}
                    className={cn(
                      "flex items-start gap-3 rounded-xl border p-3.5 text-left transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1",
                      selected
                        ? "border-primary bg-primary-subtle/75 shadow-subtle ring-1 ring-primary/20"
                        : "border-border bg-surface hover:border-border-strong hover:bg-warm/50"
                    )}
                  >
                    <div
                      className={cn(
                        "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border transition-colors",
                        selected
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border bg-warm/80 text-slate-blue-700"
                      )}
                    >
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-sm font-semibold text-foreground">
                          {choice.label}
                        </span>
                        {selected ? (
                          <CheckCircle2
                            className="h-4 w-4 shrink-0 text-primary"
                            aria-hidden="true"
                          />
                        ) : (
                          <span
                            aria-hidden="true"
                            className="h-4 w-4 shrink-0 rounded-full border border-border-strong bg-surface"
                          />
                        )}
                      </div>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {choice.description}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {register && (
          <>
            <Field
              label="Full name"
              name="fullName"
              required
              autoComplete="name"
              placeholder="Aarav Sharma"
            />
            <div className="grid gap-3.5 sm:grid-cols-2">
              <Field
                label="Email address"
                name="email"
                type="email"
                required
                autoComplete="email"
                placeholder="you@example.com"
                value={emailInput}
                onChange={setEmailInput}
              />
              <PhoneNumberInput
                label="Mobile number"
                name="phone"
                required
                autoComplete="tel"
                placeholder="+91 98765 43210"
                value={viewerPhone}
                onChange={setViewerPhone}
              />
            </div>

            {(accountType === "OWNER" ||
              accountType === "BUYER" ||
              accountType === "TENANT") && (
              <Field
                label="Preferred city (optional)"
                name="preferredCity"
                autoComplete="address-level2"
                placeholder="e.g., Bengaluru, Gurugram, Pune"
              />
            )}

            {accountType === "BROKER" && (
              <div className="space-y-3 rounded-xl border border-border bg-warm/50 p-4">
                <p className="text-xs font-bold uppercase tracking-[0.12em] text-slate-blue-700">
                  Broker Business Details
                </p>
                <div className="grid gap-3.5 sm:grid-cols-2">
                  <Field label="Agency name" name="agencyName" placeholder="Optional for independent brokers" />
                  <Field label="Work city" name="brokerCity" required placeholder="e.g., Mumbai" />
                  <Field
                    label="Business email (optional)"
                    name="businessEmail"
                    type="email"
                  />
                  <Field
                    label="Business phone (optional)"
                    name="businessPhone"
                    type="tel"
                  />
                  <div className="sm:col-span-2">
                    <Field
                      label="RERA registration number (optional)"
                      name="reraRegistrationNo"
                      placeholder="e.g., A51900012345"
                    />
                  </div>
                </div>
              </div>
            )}

            {accountType === "BUILDER" && (
              <div className="space-y-3 rounded-xl border border-border bg-warm/50 p-4">
                <p className="text-xs font-bold uppercase tracking-[0.12em] text-slate-blue-700">
                  Developer Organization Details
                </p>
                <div className="grid gap-3.5 sm:grid-cols-2">
                  <Field label="Company name" name="companyName" required />
                  <Field
                    label="Authorized representative"
                    name="authorizedRepresentative"
                    required
                  />
                  <Field
                    label="Company email"
                    name="businessEmail"
                    type="email"
                    required
                  />
                  <Field
                    label="Business phone"
                    name="businessPhone"
                    type="tel"
                    required
                  />
                  <Field
                    label="Registered business name"
                    name="registeredBusinessName"
                    required
                  />
                  <Field
                    label="Operating cities (comma separated)"
                    name="operatingCities"
                    required
                  />
                  <div className="sm:col-span-2">
                    <Field
                      label="RERA registration number (optional)"
                      name="reraRegistrationNo"
                    />
                  </div>
                </div>
              </div>
            )}
          </>
        )}

        {mode === "login" && accountIntent === "VIEWER" && (
          <PhoneNumberInput
            label="Mobile number"
            name="phone"
            required
            autoComplete="tel"
            placeholder="+91 98765 43210"
            value={viewerPhone}
            onChange={setViewerPhone}
            helperText="Required for email and Google sign-in. No mobile OTP is required for Property Viewers."
          />
        )}

        {(mode === "login" || mode === "forgot-password") && (
          <Field
            label="Email address"
            name="email"
            type="email"
            required
            autoComplete="email"
            placeholder="you@example.com"
            value={emailInput}
            onChange={setEmailInput}
          />
        )}

        {mode === "reset-password" && !token && (
          <Alert tone="warning">
            The reset link is missing or invalid. Open the full link from your
            email again.
          </Alert>
        )}

        {mode === "verify-email" && !token && (
          <>
            <Alert tone="warning">
              Enter the email address you registered with and we’ll request a
              fresh verification link.
            </Alert>
            <Field
              label="Email address"
              name="email"
              type="email"
              required
              autoComplete="email"
              placeholder="you@example.com"
              value={emailInput}
              onChange={setEmailInput}
            />
          </>
        )}

        {hasPassword && (
          <div className="space-y-3.5">
            <PasswordInputField
              label={mode === "reset-password" ? "New password" : "Password"}
              name="password"
              required
              autoComplete={mode === "login" ? "current-password" : "new-password"}
              visible={passwordVisible}
              onToggleVisible={() => setPasswordVisible((prev) => !prev)}
              showMinLengthCue={register || mode === "reset-password"}
              value={passwordDraft}
              onChange={setPasswordDraft}
              placeholder={
                mode === "login" ? "Enter your password" : "At least 12 characters"
              }
            />
            {(register || mode === "reset-password") && (
              <>
                <PasswordInputField
                  label="Confirm password"
                  name="confirmPassword"
                  required
                  autoComplete="new-password"
                  visible={passwordVisible}
                  onToggleVisible={() => setPasswordVisible((prev) => !prev)}
                  value={confirmPasswordDraft}
                  onChange={setConfirmPasswordDraft}
                  placeholder="Re-enter your password"
                />
                <PasswordRequirementsChecklist
                  password={passwordDraft}
                  confirmPassword={confirmPasswordDraft}
                />
              </>
            )}
          </div>
        )}

        {mode === "login" && (
          <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
            <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-ink-slate">
              <input
                name="rememberMe"
                type="checkbox"
                className="h-4 w-4 rounded border-input accent-primary"
              />
              <span>Keep me signed in on this device</span>
            </label>
            {!publicLaunchMode ? (
              <Link
                href="/forgot-password"
                className="text-xs font-semibold text-primary underline-offset-4 hover:underline"
              >
                Forgot password?
              </Link>
            ) : null}
          </div>
        )}

        {register && (
          <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-border bg-warm/50 p-3 text-xs leading-5 text-ink-slate">
            <input
              name="termsAccepted"
              type="checkbox"
              checked={termsAccepted}
              onChange={(e) => setTermsAccepted(e.target.checked)}
              required
              className="mt-0.5 h-4 w-4 rounded border-input accent-primary"
            />
            <span>
              I agree to the{" "}
              <Link
                href="/terms-and-conditions"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-primary underline-offset-4 hover:underline"
              >
                Terms of Use
              </Link>{" "}
              and acknowledge the{" "}
              <Link
                href="/privacy-policy"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-primary underline-offset-4 hover:underline"
              >
                Privacy Policy
              </Link>
              .
            </span>
          </label>
        )}

        {error && <Alert tone="error">{error}</Alert>}
        {message && <Alert tone="success">{message}</Alert>}

        {register && (
          <p className="text-xs leading-5 text-muted-foreground">
            We use your account and property activity to help you discover
            properties and respond to enquiries. A mobile number is required for
            Viewers to access photos and exact locations; no mobile OTP is
            required. It does not grant marketing consent or share your contact
            details with advertisers.{" "}
            <Link
              href="/privacy-policy"
              className="font-medium text-slate-blue-700 underline underline-offset-2 hover:text-primary"
            >
              Privacy policy
            </Link>
          </p>
        )}

        {deliveryNote && (
          <div
            role="status"
            className="rounded-xl border border-border bg-warm/70 px-4 py-3 text-sm text-ink-slate"
          >
            <p>{deliveryNote}</p>
            {deliveryNote.startsWith("Development email captured") ? (
              <span className="mt-2 block">
                <Link
                  href="/dev-mail"
                  className="font-semibold text-primary underline underline-offset-4"
                >
                  Open local email inbox
                </Link>
              </span>
            ) : mode === "register" &&
              !deliveryNote.startsWith("Check your inbox") ? (
              <span className="mt-2 block">
                <Link
                  href="/verify-email"
                  className="font-semibold text-primary underline underline-offset-4"
                >
                  Request a new verification link
                </Link>
              </span>
            ) : null}
          </div>
        )}

        <Button
          type="submit"
          variant="primary"
          size="lg"
          fullWidth
          isLoading={working}
          loadingText="Please wait…"
          disabled={googleWorking || (mode === "reset-password" && !token)}
          trailingIcon={!working && <ArrowRight />}
          className="h-12 text-[15px]"
        >
          {mode === "login"
            ? "Sign in securely"
            : mode === "register"
              ? "Create account"
              : mode === "forgot-password"
                ? "Send reset instructions"
                : mode === "reset-password"
                  ? "Set new password"
                  : token
                    ? "Verify email address"
                    : "Send a new verification link"}
        </Button>

        {(mode === "login" || mode === "register") && (
          <div className="space-y-3 pt-0.5">
            <div className="relative flex items-center py-0.5">
              <div className="flex-grow border-t border-border" />
              <span className="mx-3 shrink-0 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Or continue with
              </span>
              <div className="flex-grow border-t border-border" />
            </div>
            <button
              type="button"
              disabled={working || googleWorking || !googleEnabled}
              onClick={handleGoogleSignIn}
              title={
                googleEnabled
                  ? "Sign in with Google via Firebase"
                  : "Add NEXT_PUBLIC_FIREBASE_* keys in .env to enable Google Sign-In"
              }
              className="inline-flex h-12 w-full items-center justify-center gap-2.5 rounded-lg border border-border bg-surface px-5 text-sm font-semibold text-foreground shadow-subtle transition-colors hover:border-border-strong hover:bg-warm/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <svg
                className="h-4 w-4 shrink-0"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path
                  fill="#4285F4"
                  d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                />
              </svg>
              <span>
                {googleWorking
                  ? "Connecting to Google…"
                  : googleEnabled
                    ? "Continue with Google"
                    : "Continue with Google (Configure Firebase in .env)"}
              </span>
            </button>
          </div>
        )}

        {mode === "login" && !publicLaunchMode && (
          <div className="flex flex-wrap items-center justify-end gap-2 text-xs">
            <Link
              href="/verify-email"
              className="font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
            >
              Need a new verification link?
            </Link>
          </div>
        )}
      </form>
      )}

      <div className="mt-6 border-t border-border pt-4 text-sm text-muted-foreground">
        {publicLaunchMode ? (
          <p className="text-xs text-muted-foreground">
            Looking to browse properties or submit a listing enquiry?{" "}
            <Link
              href="/"
              className="font-semibold text-primary underline-offset-4 hover:underline"
            >
              Return to Public Marketplace
            </Link>
          </p>
        ) : mode === "login" && audience === "broker" ? null : mode ===
          "login" ? (
          <p>
            New to property25?{" "}
            {onSwitchMode ? (
              <button
                type="button"
                onClick={() => onSwitchMode("register")}
                className="font-semibold text-primary underline-offset-4 hover:underline"
              >
                Create an account
              </button>
            ) : (
              <Link
                href={`/register?${authLinkQuery}`}
                className="font-semibold text-primary underline-offset-4 hover:underline"
              >
                Create an account
              </Link>
            )}
          </p>
        ) : mode === "register" ? (
          <p>
            Already have an account?{" "}
            {onSwitchMode ? (
              <button
                type="button"
                onClick={() => onSwitchMode("login")}
                className="font-semibold text-primary underline-offset-4 hover:underline"
              >
                Sign in
              </button>
            ) : (
              <Link
                href={`/login?${authLinkQuery}`}
                className="font-semibold text-primary underline-offset-4 hover:underline"
              >
                Sign in
              </Link>
            )}
          </p>
        ) : recoverySubmitted ||
          resetCompleted ||
          (mode === "reset-password" && (!token || tokenExpiredError)) ? null : (
          <p>
            <Link
              href={`/login?${authLinkQuery}`}
              className="font-semibold text-primary underline-offset-4 hover:underline"
            >
              Return to sign in
            </Link>
          </p>
        )}

        <p className="mt-3.5 flex items-start gap-2 text-xs leading-5 text-muted-foreground">
          <KeyRound
            className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-blue-700"
            aria-hidden="true"
          />
          <span>
            Passwords are protected with a salted, adaptive server-side hash.
            This page never stores credentials in your browser.
          </span>
        </p>
      </div>
    </div>
  );
}
