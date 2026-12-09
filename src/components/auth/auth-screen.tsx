import { getAccountDestination } from "@/modules/auth/destination";
import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { CheckCircle2 } from "lucide-react";
import { BrandLogo, BrandSymbol } from "@/components/brand/brand-logo";
import { AuthFlowForm } from "@/components/auth/auth-flow-form";
import { getCurrentActor } from "@/lib/auth/session";
import { isPublicLaunchMode } from "@/lib/config/launch-mode";
import { BRAND_NAME } from "@/lib/constants/brand";
import { getAuthPageCopy } from "@/modules/auth/cms-copy";
import { isFeatureEnabledServer } from "@/modules/features/service";
import { safeRedirectPath, accountTypeSchema } from "@/validations/auth";

const copy = {
  login: {
    slug: "auth-login",
    title: "Welcome back",
    summary: "Choose Property Viewer to find a home, or Property Lister to manage your listings.",
  },
  register: {
    slug: "auth-register",
    title: "Create your account",
    summary: "One account for your property search, ownership journey or real estate business.",
  },
  "forgot-password": {
    slug: "auth-forgot-password",
    title: "Reset your password",
    summary: "We’ll send a one-time reset link if an eligible account exists and email delivery is available.",
  },
  "reset-password": {
    slug: "auth-reset-password",
    title: "Choose a new password",
    summary: "Reset links expire after one hour and can be used once.",
  },
  "verify-email": {
    slug: "auth-verify-email",
    title: "Verify your email",
    summary: "Confirm your email address to activate your account. You can also request a fresh link below.",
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
  const publicRegistrationEnabled = await isFeatureEnabledServer("public_account_registration");
  if (mode === "login" || mode === "register") {
    const actor = await getCurrentActor();
    if (actor.isAuthenticated) {
      redirect(await getAccountDestination(actor, typeof params.redirectTo === "string" ? params.redirectTo : undefined));
    }
  }
  const pageCopy = await getAuthPageCopy(copy[mode].slug, copy[mode]);
  const onboardingCopy =
    mode === "register"
      ? await getAuthPageCopy("auth-onboarding", {
          title: "Your account, your workspace",
          summary:
            "After email verification, your dashboard brings account activity, preferences and security together.",
        })
      : null;
  const rawRedirect = params.redirectTo ?? params.next;
  const defaultRedirect = launchMode ? "/admin" : "/dashboard";
  const parsedRedirect = safeRedirectPath(
    Array.isArray(rawRedirect) ? rawRedirect[0] : rawRedirect,
    defaultRedirect
  );
  const redirectTo =
    launchMode && parsedRedirect.startsWith("/dashboard")
      ? "/admin"
      : parsedRedirect;
  const rawAccountType = params.accountType;
  const parsedAccountType = accountTypeSchema.safeParse(
    Array.isArray(rawAccountType) ? rawAccountType[0] : rawAccountType
  );
  const initialAccountType = parsedAccountType.success ? parsedAccountType.data : undefined;

  if (!publicRegistrationEnabled && mode === "register") {
    return (
      <div className="bg-background px-4 py-12 sm:px-6 lg:py-16">
        <div className="mx-auto max-w-2xl rounded-2xl border border-border bg-surface p-8 text-center shadow-elevated sm:p-10">
          <div className="mx-auto flex justify-center">
            <BrandSymbol framed className="h-12 w-12" />
          </div>
          <p className="mt-4 text-xs font-semibold uppercase tracking-[0.2em] text-accent">
            {BRAND_NAME} Public Marketplace
          </p>
          <h1 className="mt-2 font-display text-2xl font-bold text-foreground sm:text-3xl">
            No Account Required to Browse or Enquire
          </h1>
          <p className="mx-auto mt-3 max-w-lg text-sm leading-6 text-muted-foreground">
            Public visitors can explore verified properties, contact advertisers, request callbacks, and submit property listing requests directly on {BRAND_NAME} without creating an account.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/properties"
              className="inline-flex h-10 items-center justify-center rounded-xl bg-accent px-5 text-sm font-semibold text-accent-foreground shadow-subtle transition hover:bg-brand-primary-hover"
            >
              Browse Properties
            </Link>
            <Link
              href="/post-property"
              className="inline-flex h-10 items-center justify-center rounded-xl border border-border bg-surface px-5 text-sm font-semibold text-foreground transition hover:bg-surface-muted"
            >
              List Your Property
            </Link>
            <Link
              href="/login"
              className="inline-flex h-10 items-center justify-center rounded-xl px-4 text-xs font-semibold text-muted-foreground transition hover:text-foreground"
            >
              Super Admin Sign In
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-background px-4 py-8 sm:px-6 sm:py-12 lg:py-14">
      <div className="mx-auto grid max-w-6xl overflow-hidden rounded-2xl border border-border bg-surface shadow-elevated lg:grid-cols-[0.88fr_1.12fr]">
        {/* Desktop Split Architectural Panel */}
        <aside className="relative hidden flex-col justify-between overflow-hidden bg-primary p-10 text-white lg:flex xl:p-12">
          <Image
            src="/images/auth/auth-architecture.jpg"
            alt="Contemporary residential architecture at twilight"
            fill
            sizes="(max-width: 1280px) 40vw, 480px"
            priority
            className="object-cover"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-br from-[#110D10]/94 via-[#3B121D]/84 to-[#6B1D2F]/90"
          />

          <div className="relative space-y-6">
            <div className="inline-flex items-center rounded-xl border border-white/15 bg-white/10 px-4 py-2.5 backdrop-blur-sm">
              <BrandLogo variant="dark" subtitle="Real Estate Platform" />
            </div>

            <div className="space-y-4 pt-6">
              <h2 className="font-display text-3xl font-bold leading-tight text-white xl:text-4xl">
                A clearer way to discover spaces and manage property operations.
              </h2>
              <p className="max-w-sm text-sm leading-7 text-slate-200">
                Centralized publishing, verified property inventory, enquiry workflows, and brand controls powered by {BRAND_NAME}.
              </p>
            </div>

            {onboardingCopy ? (
              <div className="max-w-sm rounded-xl border border-white/15 bg-white/10 p-4 backdrop-blur-sm">
                <p className="text-sm font-semibold text-white">{onboardingCopy.title}</p>
                <p className="mt-1.5 text-xs leading-6 text-slate-200">{onboardingCopy.summary}</p>
              </div>
            ) : null}
          </div>

          <div className="relative space-y-3.5 pt-8">
            {[
              "Protected session authentication with role-based access control",
              "Real-time property inventory, enquiries, and CMS publishing",
              "Active sessions can be inspected and revoked at any time",
            ].map((item) => (
              <div key={item} className="flex items-start gap-2.5 text-sm text-slate-100">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-blue-300" aria-hidden="true" />
                <span>{item}</span>
              </div>
            ))}
            <p className="border-t border-white/15 pt-4 text-xs leading-5 text-slate-300">
              Choose a Viewer account to find properties, or a Lister account to sell or rent property. Your existing account permissions protect access to each workspace.
            </p>
          </div>
        </aside>

        {/* Form Column */}
        <section className="flex flex-col justify-center bg-surface p-6 sm:p-10 lg:p-12 xl:p-14">
          <div className="mb-6 flex items-center justify-between gap-3 border-b border-border pb-5">
            <BrandLogo
              variant="admin-login"
              subtitle={launchMode && mode === "login" ? "Super Admin Console" : "Account Access"}
            />
          </div>

          <AuthFlowForm
            mode={mode}
            title={launchMode && mode === "login" ? "Super Admin Sign In" : pageCopy.title}
            summary={
              launchMode && mode === "login"
                ? `Sign in to access the ${BRAND_NAME} Super Admin Console, Property Inventory, Enquiry Manager, and Website CMS.`
                : pageCopy.summary
            }
            redirectTo={redirectTo}
            initialAccountType={initialAccountType}
            initialIntent={params.intent === "viewer" ? "VIEWER" : params.intent === "lister" ? "LISTER" : undefined}
            publicLaunchMode={launchMode}
          />
        </section>
      </div>
    </div>
  );
}
