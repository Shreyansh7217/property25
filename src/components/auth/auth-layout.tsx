import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  Bookmark,
  Briefcase,
  Building2,
  CheckCircle2,
  Clock,
  Home,
  LifeBuoy,
  Lock,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  type LucideIcon,
} from "lucide-react";
import { BrandLogo } from "@/components/brand/brand-logo";
import { BRAND_NAME } from "@/lib/constants/brand";
import { cn } from "@/lib/utils/cn";

export interface AuthBrandPoint {
  text: string;
}

const DEFAULT_BRAND_POINTS: readonly AuthBrandPoint[] = [
  { text: "Salted scrypt credentials & active session revocation anytime" },
  { text: "Role-scoped workspaces for Viewers, Owners, Brokers & Builders" },
  { text: "Privacy-first contact controls — phone numbers stay protected" },
];

export function AuthBrandPanel({
  eyebrow = "Property25 Marketplace",
  headline = "Your next property opportunity starts here.",
  description = `Discover verified residential, commercial, and plotted properties across India or manage listings and enquiries from one ${BRAND_NAME} workspace.`,
  callout,
  points = DEFAULT_BRAND_POINTS,
  footnote = "Choose Property Viewer to browse photos and exact locations, or Property Lister to publish and manage listings.",
}: {
  eyebrow?: string;
  headline?: string;
  description?: string;
  callout?: { title: string; summary: string } | null;
  points?: readonly AuthBrandPoint[];
  footnote?: string;
}) {
  return (
    <aside className="p25-inverse relative hidden flex-col justify-between overflow-hidden bg-inverse p-9 text-inverse-foreground lg:flex xl:p-11">
      <Image
        src="/images/auth/auth-architecture.jpg"
        alt="Contemporary Indian residential architecture at dusk"
        fill
        sizes="(max-width: 1280px) 42vw, 480px"
        priority
        className="object-cover"
      />
      {/* Explicit multi-stop Deep Slate to Burgundy scrim ensuring >12:1 white text contrast over lit lobby highlights */}
      <div
        aria-hidden="true"
        className="absolute inset-0"
        style={{
          background:
            "linear-gradient(180deg, rgba(20, 30, 42, 0.9) 0%, rgba(24, 34, 46, 0.78) 40%, rgba(20, 26, 36, 0.93) 72%, rgba(48, 10, 23, 0.96) 100%)",
        }}
      />

      <div className="relative space-y-6">
        <div className="inline-flex items-center rounded-xl border border-white/15 bg-white/10 px-3.5 py-2 backdrop-blur-sm">
          <BrandLogo variant="dark" subtitle="Real Estate Marketplace" />
        </div>

        <div className="space-y-3 pt-4">
          <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-warm">
            <span className="h-1.5 w-1.5 rounded-full bg-warm" aria-hidden="true" />
            <span>{eyebrow}</span>
          </p>
          <h2 className="font-display text-[28px] font-bold leading-[1.18] tracking-tight text-white xl:text-[32px]">
            {headline}
          </h2>
          <p className="max-w-sm text-sm leading-relaxed text-inverse-foreground/90">
            {description}
          </p>
        </div>

        {callout ? (
          <div className="max-w-sm rounded-xl border border-white/15 bg-white/10 p-4 backdrop-blur-sm">
            <p className="font-display text-sm font-semibold text-white">{callout.title}</p>
            <p className="mt-1 text-xs leading-5 text-inverse-foreground/90">
              {callout.summary}
            </p>
          </div>
        ) : null}
      </div>

      <div className="relative mt-8 space-y-3 rounded-xl border border-white/15 bg-[#141D28]/75 p-4 backdrop-blur-sm">
        {points.map((item) => (
          <div key={item.text} className="flex items-start gap-2.5 text-[13px] leading-5 text-white">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-warm" aria-hidden="true" />
            <span>{item.text}</span>
          </div>
        ))}
        <p className="border-t border-white/15 pt-3 text-xs leading-5 text-inverse-foreground/90">
          {footnote}
        </p>
      </div>
    </aside>
  );
}

export function AuthPageLayout({
  children,
  brandPanel,
  variant = "split",
  backHref = "/",
  backLabel = "Back to Property25",
  className,
}: {
  children: React.ReactNode;
  brandPanel?: React.ReactNode;
  variant?: "split" | "centered";
  backHref?: string;
  backLabel?: string;
  className?: string;
}) {
  if (variant === "centered") {
    return (
      <div className={cn("bg-section px-4 py-8 sm:px-6 sm:py-12 lg:py-14", className)}>
        <div className="mx-auto w-full max-w-[480px] space-y-4">
          <Link
            href={backHref}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-blue-700 transition-colors hover:text-primary"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{backLabel}</span>
          </Link>
          <div className="rounded-2xl border border-border bg-surface p-6 shadow-card sm:p-9">
            {children}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={cn("bg-section px-4 py-5 sm:px-6 sm:py-9 lg:py-10", className)}>
      <div className="mx-auto max-w-[1140px]">
        <div className="grid overflow-hidden rounded-2xl border border-border bg-surface shadow-card lg:grid-cols-[0.82fr_1.18fr]">
          {brandPanel ?? <AuthBrandPanel />}
          <section className="flex flex-col justify-center bg-surface px-5 py-6 sm:px-10 sm:py-9 lg:px-12 lg:py-10">
            <div className="mx-auto w-full max-w-[440px]">{children}</div>
          </section>
        </div>
      </div>
    </div>
  );
}

export type ContextualPromptIconName =
  | "clock"
  | "bookmark"
  | "building"
  | "home"
  | "briefcase"
  | "sparkles"
  | "lifebuoy"
  | "shield";

export interface ContextualPromptInfo {
  tone: "context" | "warning";
  title: string;
  description: string;
  iconName: ContextualPromptIconName;
}

const CONTEXTUAL_PROMPT_ICONS: Record<ContextualPromptIconName, LucideIcon> = {
  clock: Clock,
  bookmark: Bookmark,
  building: Building2,
  home: Home,
  briefcase: Briefcase,
  sparkles: Sparkles,
  lifebuoy: LifeBuoy,
  shield: ShieldCheck,
};

/**
 * Derives an honest, serializable context-aware prompt from validated internal `redirectTo`
 * paths or session-expiration query signals without implying automatic form
 * submission, listing publication, or payment execution.
 */
export function resolveContextualAuthPrompt({
  redirectTo,
  reason,
  context,
}: {
  redirectTo?: string;
  reason?: string;
  context?: "wishlist" | "enquiry" | "post-property" | "broker" | "offer-25" | "general";
}): ContextualPromptInfo | null {
  if (reason === "session_expired" || reason === "expired") {
    return {
      tone: "warning",
      title: "Your session has expired",
      description:
        "Please sign in again to continue securely. Your previous destination will be restored after sign-in.",
      iconName: "clock",
    };
  }

  if (context === "wishlist") {
    return {
      tone: "context",
      title: "Sign in to save this property",
      description:
        "Keep shortlisted homes and compare specifications across visits from your Property25 account.",
      iconName: "bookmark",
    };
  }
  if (context === "enquiry") {
    return {
      tone: "context",
      title: "Sign in to continue your property enquiry",
      description:
        "You will return directly to this listing to review and submit your enquiry explicitly.",
      iconName: "building",
    };
  }
  if (context === "post-property") {
    return {
      tone: "context",
      title: "Sign in to list and manage your property",
      description:
        "Create drafts, upload photos, and preview your listing before any submission or checkout.",
      iconName: "home",
    };
  }
  if (context === "broker") {
    return {
      tone: "context",
      title: "Sign in to your Broker workspace",
      description:
        "Access client inventory, agency team assignments, enquiries, and listing packages.",
      iconName: "briefcase",
    };
  }
  if (context === "offer-25") {
    return {
      tone: "context",
      title: "Continue to the ₹25 Broker onboarding flow",
      description:
        "Signing in does not charge your account or auto-enroll you; you confirm all terms explicitly.",
      iconName: "sparkles",
    };
  }

  if (!redirectTo) return null;

  if (redirectTo.startsWith("/property/")) {
    return {
      tone: "context",
      title: "Continue to this property listing",
      description:
        "Sign in to unlock full photography, exact location details, or resume your shortlist and enquiry.",
      iconName: "building",
    };
  }
  if (redirectTo.startsWith("/post-property")) {
    return {
      tone: "context",
      title: "Continue to Post Property",
      description:
        "Sign in to access the guided 9-step listing wizard. Signing in does not publish or charge automatically.",
      iconName: "home",
    };
  }
  if (redirectTo.startsWith("/broker/") || redirectTo.startsWith("/dashboard/broker")) {
    return {
      tone: "context",
      title: "Continue to Broker Workspace",
      description:
        "Sign in with your broker account to manage listings, agency invitations, and incoming enquiries.",
      iconName: "briefcase",
    };
  }
  if (redirectTo.startsWith("/dashboard/owner")) {
    return {
      tone: "context",
      title: "Continue to Property Owner Dashboard",
      description:
        "Sign in to manage your property listing, site visit requests, and buyer enquiries.",
      iconName: "home",
    };
  }
  if (redirectTo.startsWith("/dashboard/support")) {
    return {
      tone: "context",
      title: "Track your support tickets",
      description:
        "Sign in to inspect ticket updates and reply directly to the Property25 support desk.",
      iconName: "lifebuoy",
    };
  }
  if (redirectTo.startsWith("/search") || redirectTo.startsWith("/properties")) {
    return {
      tone: "context",
      title: "Resume property discovery",
      description:
        "Sign in to save properties to your shortlist and unlock full listing photographs.",
      iconName: "bookmark",
    };
  }
  if (redirectTo.startsWith("/home-loans")) {
    return {
      tone: "context",
      title: "Continue to Home Loan Assistance",
      description: "Sign in to review or track your home loan application status.",
      iconName: "shield",
    };
  }

  return null;
}

export function ContextualAuthPrompt({
  prompt,
  className,
}: {
  prompt: ContextualPromptInfo | null;
  className?: string;
}) {
  if (!prompt) return null;
  const Icon = CONTEXTUAL_PROMPT_ICONS[prompt.iconName] ?? ShieldCheck;
  const isWarning = prompt.tone === "warning";

  return (
    <div
      role={isWarning ? "alert" : "status"}
      className={cn(
        "mb-5 flex items-start gap-3 rounded-xl border px-3.5 py-3 text-left",
        isWarning
          ? "border-warning/40 bg-warning/10 text-foreground"
          : "border-primary/20 bg-warm/80 text-foreground",
        className
      )}
    >
      <span
        className={cn(
          "mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg",
          isWarning
            ? "bg-warning/20 text-warning-foreground"
            : "bg-primary/10 text-primary"
        )}
      >
        <Icon className="h-4 w-4" aria-hidden="true" />
      </span>
      <div className="min-w-0">
        <p className="text-xs font-bold text-foreground">{prompt.title}</p>
        <p className="mt-0.5 text-xs leading-relaxed text-ink-slate">
          {prompt.description}
        </p>
      </div>
    </div>
  );
}

export function AccountStatusNotice({
  tone = "warning",
  badge,
  title,
  description,
  detail,
  primaryAction,
  secondaryAction,
  footnote,
  children,
}: {
  tone?: "warning" | "error" | "success" | "info";
  badge: string;
  title: string;
  description: string;
  detail?: string | null;
  primaryAction?: { label: string; href: string };
  secondaryAction?: { label: string; href: string };
  footnote?: string;
  children?: React.ReactNode;
}) {
  const toneConfig = {
    warning: {
      icon: AlertTriangle,
      iconBg: "bg-warning/15 text-warning-foreground border-warning/30",
      badgeCls: "border-warning/30 bg-warning/10 text-foreground",
    },
    error: {
      icon: ShieldAlert,
      iconBg: "bg-destructive/10 text-destructive border-destructive/25",
      badgeCls: "border-destructive/25 bg-destructive/5 text-destructive",
    },
    success: {
      icon: CheckCircle2,
      iconBg: "bg-success/10 text-success border-success/25",
      badgeCls: "border-success/25 bg-success/10 text-success",
    },
    info: {
      icon: Lock,
      iconBg: "bg-primary-subtle text-primary border-primary/20",
      badgeCls: "border-primary/20 bg-primary-subtle text-primary",
    },
  }[tone];

  const Icon = toneConfig.icon;

  return (
    <div className="space-y-5">
      <div className="flex items-start gap-3.5">
        <span
          className={cn(
            "flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border",
            toneConfig.iconBg
          )}
        >
          <Icon className="h-5 w-5" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <span
            className={cn(
              "inline-flex items-center rounded-md border px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-[0.12em]",
              toneConfig.badgeCls
            )}
          >
            {badge}
          </span>
          <h1 className="mt-2 font-display text-2xl font-bold tracking-tight text-foreground sm:text-[26px]">
            {title}
          </h1>
        </div>
      </div>

      <p className="text-sm leading-relaxed text-ink-slate">{description}</p>

      {detail ? (
        <div className="rounded-xl border border-border bg-warm/65 p-3.5 text-sm leading-relaxed text-foreground">
          {detail}
        </div>
      ) : null}

      {children}

      {primaryAction || secondaryAction ? (
        <div className="flex flex-wrap items-center gap-3 pt-1">
          {primaryAction ? (
            <Link
              href={primaryAction.href}
              className="inline-flex min-h-11 items-center justify-center rounded-lg bg-primary px-5 text-sm font-semibold text-primary-foreground shadow-subtle transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            >
              {primaryAction.label}
            </Link>
          ) : null}
          {secondaryAction ? (
            <Link
              href={secondaryAction.href}
              className="inline-flex min-h-11 items-center justify-center rounded-lg border border-border bg-surface px-4 text-sm font-semibold text-foreground transition-colors hover:border-primary/40 hover:bg-warm/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            >
              {secondaryAction.label}
            </Link>
          ) : null}
        </div>
      ) : null}

      {footnote ? (
        <p className="border-t border-border pt-4 text-xs leading-relaxed text-muted-foreground">
          {footnote}
        </p>
      ) : null}
    </div>
  );
}
