import Link from "next/link";
import { redirect } from "next/navigation";
import { BrandSymbol } from "@/components/brand/brand-logo";
import { AuthFlowForm } from "@/components/auth/auth-flow-form";
import {
  AuthBrandPanel,
  AuthPageLayout,
  resolveContextualAuthPrompt,
} from "@/components/auth/auth-layout";
import { getCurrentActor } from "@/lib/auth/session";
import { isPublicLaunchMode } from "@/lib/config/launch-mode";
import { BRAND_NAME } from "@/lib/constants/brand";
import { getAuthPageCopy } from "@/modules/auth/cms-copy";
import { getAccountDestination } from "@/modules/auth/destination";
import { isFeatureEnabledServer } from "@/modules/features/service";
import { accountTypeSchema, safeRedirectPath } from "@/validations/auth";

const copy = {
  login: {
    slug: "auth-login",
    title: "Welcome back",
    summary:
      "Choose Property Viewer to explore homes, or Property Lister to manage listings.",
  },
  register: {
    slug: "auth-register",
    title: "Create your account",
    summary:
      "One Property25 account for property discovery, ownership, or brokerage operations.",
  },
  "forgot-password": {
    slug: "auth-forgot-password",
    title: "Reset your password",
    summary:
      "We’ll send a one-time reset link if an eligible account exists and email delivery is available.",
  },
  "reset-password": {
    slug: "auth-reset-password",
    title: "Choose a new password",
    summary: "Reset links expire after one hour and can be used once.",
  },
  "verify-email": {
    slug: "auth-verify-email",
    title: "Verify your email",
    summary:
      "Confirm your email address to activate your account, or request a fresh link below.",
  },
} as const;

type Mode = keyof typeof copy;

export async function AuthScreen({
  mode,
  searchParams,
}: {
  mode: Mode;
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = searchParams ? await searchParams : {};
  const launchMode = isPublicLaunchMode();
  const publicRegistrationEnabled = await isFeatureEnabledServer(
    "public_account_registration"
  );

  if (mode === "login" || mode === "register") {
    const actor = await getCurrentActor();
    if (actor.isAuthenticated) {
      redirect(
        await getAccountDestination(
          actor,
          typeof params.redirectTo === "string"
            ? params.redirectTo
            : typeof params.next === "string"
              ? params.next
              : undefined
        )
      );
    }
  }

  const pageCopy = await getAuthPageCopy(copy[mode].slug, copy[mode]);
  const onboardingCopy =
    mode === "register"
      ? await getAuthPageCopy("auth-onboarding", {
          title: "Your account, your workspace",
          summary:
            "After email verification, your workspace brings saved homes, enquiries, listings, and security controls together.",
        })
      : null;

  const rawRedirect = params.redirectTo ?? params.next;
  const rawRedirectString = Array.isArray(rawRedirect)
    ? rawRedirect[0]
    : rawRedirect;
  const defaultRedirect = launchMode ? "/admin" : "/dashboard";
  const parsedRedirect = safeRedirectPath(rawRedirectString, defaultRedirect);
  const redirectTo =
    launchMode && parsedRedirect.startsWith("/dashboard")
      ? "/admin"
      : parsedRedirect;

  const rawAccountType = params.accountType;
  const parsedAccountType = accountTypeSchema.safeParse(
    Array.isArray(rawAccountType) ? rawAccountType[0] : rawAccountType
  );
  const initialAccountType = parsedAccountType.success
    ? parsedAccountType.data
    : undefined;

  const rawReason = params.reason ?? (params.expired === "1" ? "session_expired" : undefined);
  const reason = Array.isArray(rawReason) ? rawReason[0] : rawReason;
  const rawContext = Array.isArray(params.context) ? params.context[0] : params.context;
  const validContext =
    rawContext === "wishlist" ||
    rawContext === "enquiry" ||
    rawContext === "post-property" ||
    rawContext === "broker" ||
    rawContext === "offer-25"
      ? rawContext
      : undefined;

  const contextualPrompt =
    !launchMode && (mode === "login" || mode === "register")
      ? resolveContextualAuthPrompt({
          redirectTo: rawRedirectString ? parsedRedirect : undefined,
          reason,
          context: validContext,
        })
      : null;

  if (!publicRegistrationEnabled && mode === "register") {
    return (
      <AuthPageLayout variant="centered" backHref="/" backLabel="Back to Property25">
        <div className="space-y-4 text-center">
          <div className="mx-auto flex justify-center">
            <BrandSymbol framed className="h-12 w-12 shadow-subtle" />
          </div>
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-primary">
            {BRAND_NAME} Public Marketplace
          </p>
          <h1 className="font-display text-2xl font-bold text-foreground sm:text-3xl">
            No Account Required to Browse or Enquire
          </h1>
          <p className="mx-auto max-w-md text-sm leading-6 text-ink-slate">
            Public visitors can explore verified properties, contact advertisers, request callbacks, and submit property listing requests directly on {BRAND_NAME} without creating an account.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Link
              href="/properties"
              className="inline-flex h-11 items-center justify-center rounded-lg bg-primary px-5 text-sm font-semibold text-primary-foreground shadow-subtle transition hover:bg-primary-hover"
            >
              Browse Properties
            </Link>
            <Link
              href="/post-property"
              className="inline-flex h-11 items-center justify-center rounded-lg border border-border bg-surface px-5 text-sm font-semibold text-foreground transition hover:border-primary/40 hover:bg-warm/60"
            >
              List Your Property
            </Link>
            <Link
              href="/login"
              className="inline-flex h-11 items-center justify-center rounded-lg px-4 text-xs font-semibold text-slate-blue-700 transition hover:text-primary"
            >
              Super Admin Sign In
            </Link>
          </div>
        </div>
      </AuthPageLayout>
    );
  }

  return (
    <AuthPageLayout
      variant="split"
      brandPanel={
        <AuthBrandPanel
          eyebrow={
            launchMode && mode === "login"
              ? "Authorized Platform Governance"
              : "Property25 Marketplace"
          }
          headline={
            mode === "register"
              ? "Discover. Connect. Move forward."
              : "Your next property opportunity starts here."
          }
          description={`Structured Indian real estate discovery, verified property disclosures, direct enquiry routing, and role-scoped account controls powered by ${BRAND_NAME}.`}
          callout={onboardingCopy}
        />
      }
    >
      <AuthFlowForm
        mode={mode}
        title={
          launchMode && mode === "login" ? "Super Admin Sign In" : pageCopy.title
        }
        summary={
          launchMode && mode === "login"
            ? `Sign in to access the ${BRAND_NAME} Super Admin Console, Property Inventory, Enquiry Manager, and Website CMS.`
            : pageCopy.summary
        }
        redirectTo={redirectTo}
        initialAccountType={initialAccountType}
        initialIntent={
          params.intent === "viewer"
            ? "VIEWER"
            : params.intent === "lister"
              ? "LISTER"
              : undefined
        }
        publicLaunchMode={launchMode}
        contextualPrompt={contextualPrompt}
      />
    </AuthPageLayout>
  );
}
