"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Briefcase,
  CheckCircle2,
  Eye,
  EyeOff,
  Home,
  KeyRound,
  ShieldCheck,
} from "lucide-react";
import { cn } from "@/lib/utils/cn";
import {
  isFirebaseGoogleConfigured,
  signInWithFirebaseGooglePopup,
} from "@/lib/auth/firebase-client";

type AuthMode =
  "login" | "register" | "forgot-password" | "reset-password" | "verify-email";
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
  return (
    <label className="block space-y-1.5 text-sm font-medium text-foreground">
      <span>
        {label}
        {required ? (
          <span aria-hidden="true" className="text-destructive">
            {" "}
            *
          </span>
        ) : null}
      </span>
      <input
        className="h-11 w-full rounded-lg border border-input bg-surface px-3.5 text-sm text-foreground outline-none transition placeholder:text-muted-foreground focus:border-accent focus:ring-4 focus:ring-accent/15"
        name={name}
        type={type}
        required={required}
        autoComplete={autoComplete}
        value={value}
        onChange={
          onChange ? (event) => onChange(event.target.value) : undefined
        }
        placeholder={placeholder}
      />
    </label>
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
}: {
  mode: AuthMode;
  title: string;
  summary: string;
  redirectTo?: string;
  initialAccountType?: AccountType;
  publicLaunchMode?: boolean;
  audience?: "general" | "broker";
  initialIntent?: "VIEWER" | "LISTER";
}) {
  const router = useRouter();
  const [working, setWorking] = React.useState(false);
  const [message, setMessage] = React.useState("");
  const [error, setError] = React.useState("");
  const [deliveryNote, setDeliveryNote] = React.useState("");
  const [passwordVisible, setPasswordVisible] = React.useState(false);
  const [googleWorking, setGoogleWorking] = React.useState(false);
  const [accountIntent, setAccountIntent] = React.useState<"VIEWER" | "LISTER" | "">(initialIntent ?? (audience === "broker" || initialAccountType === "BROKER" || initialAccountType === "OWNER" ? "LISTER" : initialAccountType === "BUYER" ? "VIEWER" : ""));
  const effectiveRedirect = accountIntent === "VIEWER" && redirectTo.startsWith("/dashboard") ? "/properties" : audience === "broker" && accountIntent !== "LISTER" ? "/dashboard" : redirectTo;
  const [accountType, setAccountType] = React.useState<AccountType | "">(
    accountIntent === "VIEWER" ? "BUYER" : initialAccountType === "BROKER" || initialAccountType === "OWNER"
      ? initialAccountType
      : "",
  );
  const authLinkQuery = new URLSearchParams({...(accountIntent ? {intent:accountIntent.toLowerCase()} : {}),...(accountType ? {accountType} : {}),redirectTo:effectiveRedirect}).toString();
  const [viewerPhone, setViewerPhone] = React.useState("");
  const [token, setToken] = React.useState("");
  const [termsAccepted, setTermsAccepted] = React.useState(false);
  const googleEnabled = isFirebaseGoogleConfigured();

  async function handleGoogleSignIn() {
    setError("");
    setMessage("");
    setDeliveryNote("");
    setGoogleWorking(true);
    try {
      if (!publicLaunchMode && !accountIntent) throw new Error("Choose Property Viewer or Property Lister first.");
      if (mode === "register" && !accountType)
        throw new Error("Choose Broker or Self Owner under Property Lister first.");
      if (mode === "register" && !termsAccepted)
        throw new Error("Accept the account terms to continue with Google.");
      if (accountIntent === "VIEWER" && !viewerPhone.trim()) throw new Error("Add your mobile number before continuing with Google.");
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
            result.error ?? "",
          )
        ) {
          router.push(
            `/register?${authLinkQuery}`,
          );
          return;
        }
        throw new Error(
          result.message || "Google sign-in could not be completed.",
        );
      }
      window.location.assign(
        typeof result.redirectTo === "string"
          ? result.redirectTo
          : "/dashboard",
      );
    } catch (reason) {
      setError(
        reason instanceof Error
          ? reason.message
          : "Google sign-in could not be completed.",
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
    if (window.location.hash)
      window.history.replaceState(
        null,
        "",
        `${window.location.pathname}${window.location.search}`,
      );
  }, [mode]);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");
    setDeliveryNote("");
    setWorking(true);
    const form = new FormData(event.currentTarget);
    const value = (key: string) => String(form.get(key) ?? "").trim();
    let endpoint = "";
    let body: Record<string, unknown> = {};
    if (!publicLaunchMode && (mode === "login" || mode === "register") && !accountIntent) {
      setError("Choose Property Viewer or Property Lister to continue.");setWorking(false);return;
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
      if (!response.ok)
        throw new Error(
          result.message || "We could not complete this request.",
        );
      if (mode === "login") {
        window.location.assign(
          typeof result.redirectTo === "string"
            ? result.redirectTo
            : "/dashboard",
        );
        return;
      }
      if (mode === "register") {
        setMessage(
          "Your account has been created and is waiting for email verification.",
        );
        setDeliveryNote(
          result.deliveryStatus === "sent"
            ? "Check your inbox for a one-time verification link."
            : result.deliveryStatus === "dev_capture"
              ? "Development email captured locally. Open the local mail inbox to verify the address."
              : result.deliveryAvailable
                ? "The verification message could not be delivered. Request a new link after checking the email settings."
                : "Email delivery is not configured. The account exists, but it cannot be verified until email delivery is enabled.",
        );
      } else if (mode === "forgot-password") {
        setMessage(
          result.message ??
            "If an eligible account exists, reset instructions will be sent.",
        );
        setDeliveryNote(
          result.deliveryAvailable
            ? "Check your inbox if the account is eligible."
            : "Email delivery is not configured, so no reset email was sent.",
        );
      } else if (mode === "reset-password") {
        setMessage(
          "Your password has been changed. Sign in with the new password.",
        );
        window.setTimeout(() => router.push("/login"), 1000);
      } else if (token) {
        setMessage(
          result.requiresLogin
            ? "Email confirmed. Sign in again to continue."
            : "Your email is verified. You can now sign in.",
        );
        window.location.assign(
          `/login?redirectTo=${encodeURIComponent(result.redirectTo ?? redirectTo)}`,
        );
      } else {
        setMessage(
          result.message ??
            "If the account needs verification, a new link will be sent when delivery is available.",
        );
        setDeliveryNote(
          result.deliveryAvailable
            ? "Check your inbox if the account needs verification."
            : "Email delivery is not configured, so no verification email was sent.",
        );
      }
    } catch (reason) {
      setError(
        reason instanceof Error
          ? reason.message
          : "We could not complete this request.",
      );
    } finally {
      setWorking(false);
    }
  }

  const register = mode === "register";
  const hasPassword =
    mode === "login" || mode === "register" || mode === "reset-password";

  return (
    <div className="mx-auto w-full max-w-xl">
      <div className="mb-6 flex items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-subtle">
          <ShieldCheck className="h-5 w-5" aria-hidden="true" />
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent">
            {publicLaunchMode
              ? "property25 Super Admin Console"
              : "property25 account"}
          </p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {publicLaunchMode
              ? "Authorized platform governance & CMS operations"
              : "Secure access for your property journey"}
          </p>
        </div>
      </div>
      <h1 className="font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
        {title}
      </h1>
      <p className="mt-2.5 max-w-lg text-sm leading-6 text-muted-foreground">
        {summary}
      </p>

      <form onSubmit={submit} className="mt-7 space-y-4">
        {!publicLaunchMode && (mode === "login" || register) && <div className="space-y-3">
          <p className="text-sm font-medium">Are you here to view or list properties?</p>
          <div className="grid grid-cols-2 gap-3" role="group" aria-label="Choose Property Viewer or Property Lister">
            {([
              {value:"VIEWER",label:"Property Viewer",description:"Browse properties, photos and locations",icon:Eye},
              {value:"LISTER",label:"Property Lister",description:"Post properties as a Broker or Self Owner",icon:Home},
            ] as const).map(choice => <button key={choice.value} type="button" aria-pressed={accountIntent === choice.value}
              onClick={() => {setAccountIntent(choice.value);setAccountType(choice.value === "VIEWER" ? "BUYER" : accountType === "BROKER" || accountType === "OWNER" ? accountType : "");setError("");setMessage("");}}
              className={cn("min-w-0 rounded-xl border p-3 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",accountIntent === choice.value ? "border-accent bg-accent-subtle/70 shadow-subtle" : "border-border hover:bg-surface-muted")}>
              <choice.icon aria-hidden="true" className="mb-2 h-5 w-5 text-accent"/>
              <span className="block text-sm font-semibold">{choice.label}</span>
              <span className="mt-1 block text-xs leading-5 text-muted-foreground">{choice.description}</span>
            </button>)}
          </div>
          {accountIntent && <p className="text-xs leading-5 text-muted-foreground">{accountIntent === "VIEWER" ? "Sign in to view properties directly. No dashboard or listing details—just your account and mobile number." : register ? "Choose Broker to list client properties, or Self Owner to list your own property." : "Sign in with your existing Broker or Self Owner account to open your listing dashboard."}</p>}
        </div>}
        {register && accountIntent === "LISTER" && (<>            <div className="space-y-2">
              <span className="block text-sm font-medium text-foreground">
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
                        "flex items-start gap-3 rounded-xl border p-3 text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                        selected
                          ? "border-accent bg-accent-subtle/70 shadow-subtle"
                          : "border-border bg-surface hover:border-slate-300 hover:bg-surface-muted/50",
                      )}
                    >
                      <div
                        className={cn(
                          "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border",
                          selected
                            ? "border-accent/30 bg-accent text-accent-foreground"
                            : "border-border bg-surface-muted text-muted-foreground",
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
                              className="h-4 w-4 shrink-0 text-accent"
                              aria-hidden="true"
                            />
                          ) : null}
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
</>)}

        {register && (
          <>
            <Field
              label="Full name"
              name="fullName"
              required
              autoComplete="name"
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <Field
                label="Email address"
                name="email"
                type="email"
                required
                autoComplete="email"
              />
              <Field
                label="Mobile number"
                name="phone"
                type="tel"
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
              />
            )}
            {accountType === "BROKER" && (
              <div className="grid gap-4 rounded-xl border border-border bg-surface-muted/40 p-4 sm:grid-cols-2">
                <Field label="Agency name" name="agencyName" />
                <Field label="Work city" name="brokerCity" required />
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
                <Field
                  label="RERA registration number (optional)"
                  name="reraRegistrationNo"
                />
              </div>
            )}
            {accountType === "BUILDER" && (
              <div className="grid gap-4 rounded-xl border border-border bg-surface-muted/40 p-4 sm:grid-cols-2">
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
                <Field
                  label="RERA registration number (optional)"
                  name="reraRegistrationNo"
                />
              </div>
            )}
          </>
        )}
        {mode === "login" && accountIntent === "VIEWER" && <div className="space-y-2"><Field label="Mobile number" name="phone" type="tel" required autoComplete="tel" value={viewerPhone} onChange={setViewerPhone} placeholder="+91 98765 43210"/><p className="text-xs text-muted-foreground">Required for email and Google sign-in. No mobile OTP is required for Property Viewers.</p></div>}
        {(mode === "login" || mode === "forgot-password") && (
          <Field
            label="Email address"
            name="email"
            type="email"
            required
            autoComplete="email"
          />
        )}
        {mode === "reset-password" && !token && (
          <p className="rounded-xl border border-warning/30 bg-warning/10 p-4 text-sm text-foreground">
            The reset link is missing or invalid. Open the full link from your
            email again.
          </p>
        )}
        {mode === "verify-email" && !token && (
          <>
            <p className="rounded-xl border border-warning/30 bg-warning/10 p-4 text-sm text-foreground">
              Paste the email address you registered with and we’ll request a
              fresh verification link.
            </p>
            <Field
              label="Email address"
              name="email"
              type="email"
              required
              autoComplete="email"
            />
          </>
        )}
        {hasPassword && (
          <div className="space-y-3">
            <div className="relative">
              <Field
                label="Password"
                name="password"
                type={passwordVisible ? "text" : "password"}
                required
                autoComplete={
                  mode === "login" ? "current-password" : "new-password"
                }
              />
              <button
                type="button"
                aria-label={passwordVisible ? "Hide password" : "Show password"}
                onClick={() => setPasswordVisible(!passwordVisible)}
                className="absolute right-3 top-[35px] rounded-md p-1.5 text-muted-foreground hover:text-foreground"
              >
                {passwordVisible ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
            {(register || mode === "reset-password") && (
              <>
                <p className="-mt-1 text-xs text-muted-foreground">
                  Use at least 12 characters. A longer passphrase is easier to
                  remember.
                </p>
                <Field
                  label="Confirm password"
                  name="confirmPassword"
                  type={passwordVisible ? "text" : "password"}
                  required
                  autoComplete="new-password"
                />
              </>
            )}
          </div>
        )}
        {mode === "login" && (
          <label className="flex items-center gap-2 text-sm text-muted-foreground">
            <input
              name="rememberMe"
              type="checkbox"
              className="h-4 w-4 rounded border-input accent-accent"
            />{" "}
            Keep me signed in on this device
          </label>
        )}
        {register && (
          <label className="flex items-start gap-2 text-sm leading-5 text-muted-foreground">
            <input
              name="termsAccepted"
              type="checkbox"
              checked={termsAccepted}
              onChange={(e) => setTermsAccepted(e.target.checked)}
              required
              className="mt-0.5 h-4 w-4 rounded border-input accent-accent"
            />
            <span>
              I agree to the Terms of Use and acknowledge the Privacy Policy.
            </span>
          </label>
        )}
        {error && (
          <p
            role="alert"
            className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
          >
            {error}
          </p>
        )}
        {message && (
          <p
            role="status"
            className="rounded-xl border border-success/30 bg-success/10 px-4 py-3 text-sm text-success"
          >
            {message}
          </p>
        )}
        {register && (
          <p className="text-xs leading-5 text-muted-foreground">
            We use your account and property activity to help you discover
            properties and respond to enquiries. A mobile number is required
            for Viewers to access photos and exact locations; no mobile OTP is required. It does not grant marketing consent
            or share your contact details with advertisers.{" "}
            <Link href="/privacy-policy" className="underline">
              Privacy policy
            </Link>
          </p>
        )}
        {deliveryNote && (
          <p className="rounded-xl border border-border bg-surface-muted/60 px-4 py-3 text-sm text-muted-foreground">
            {deliveryNote}
            {deliveryNote.startsWith("Development email captured") ? (
              <span className="mt-2 block">
                <Link
                  href="/dev-mail"
                  className="font-semibold text-accent underline"
                >
                  Open local email inbox
                </Link>
              </span>
            ) : mode === "register" &&
              !deliveryNote.startsWith("Check your inbox") ? (
              <span className="mt-2 block">
                <Link
                  href="/verify-email"
                  className="font-semibold text-accent underline"
                >
                  Request a new verification link
                </Link>
              </span>
            ) : null}
          </p>
        )}
        <button
          type="submit"
          disabled={
            working || googleWorking || (mode === "reset-password" && !token)
          }
          className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-accent px-5 text-sm font-semibold text-accent-foreground shadow-subtle transition hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-50"
        >
          {working
            ? "Please wait…"
            : mode === "login"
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
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
        {(mode === "login" || mode === "register") && (
          <div className="space-y-3 pt-1">
            <div className="relative flex items-center py-1">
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
              className="inline-flex h-11 w-full items-center justify-center gap-2.5 rounded-xl border border-border bg-surface px-5 text-sm font-semibold text-foreground shadow-subtle transition hover:bg-section disabled:cursor-not-allowed disabled:opacity-60"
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
          <div className="flex flex-wrap justify-between gap-2 text-sm">
            <Link
              href="/forgot-password"
              className="font-medium text-accent hover:underline"
            >
              Forgot password?
            </Link>
            <Link
              href="/verify-email"
              className="font-medium text-muted-foreground hover:text-foreground"
            >
              Need a new verification link?
            </Link>
          </div>
        )}
      </form>
      <div className="mt-7 border-t border-border pt-5 text-sm text-muted-foreground">
        {publicLaunchMode ? (
          <p className="text-xs text-muted-foreground">
            Looking to browse properties or submit a listing enquiry?{" "}
            <Link
              href="/"
              className="font-semibold text-accent hover:underline"
            >
              Return to Public Marketplace
            </Link>
          </p>
        ) : mode === "login" && audience === "broker" ? null : mode ===
          "login" ? (
          <p>
            New to property25?{" "}
            <Link
              href={`/register?${authLinkQuery}`}
              className="font-semibold text-accent hover:underline"
            >
              Create an account
            </Link>
          </p>
        ) : mode === "register" ? (
          <p>
            Already have an account?{" "}
            <Link
              href={`/login?${authLinkQuery}`}
              className="font-semibold text-accent hover:underline"
            >
              Sign in
            </Link>
          </p>
        ) : (
          <p>
            <Link
              href={`/login?${authLinkQuery}`}
              className="font-semibold text-accent hover:underline"
            >
              Return to sign in
            </Link>
          </p>
        )}
        <p className="mt-4 flex items-start gap-2 text-xs leading-5 text-muted-foreground">
          <KeyRound
            className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent"
            aria-hidden="true"
          />
          Passwords are protected with a salted, adaptive server-side hash. This
          page never stores credentials in your browser.
        </p>
      </div>
    </div>
  );
}
