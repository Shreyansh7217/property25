import Image from "next/image";
import Link from "next/link";
import {
  Building2,
  CalendarCheck2,
  CalendarClock,
  Check,
  Circle,
  CreditCard,
  MessageSquareText,
  type LucideIcon,
} from "lucide-react";
import { getSiteVisitStatusMeta } from "@/components/owner/owner-enquiry-helpers";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  formatIstDate,
  formatIstDateTime,
  formatPaise,
  listingValidity,
  type ReadinessItem,
} from "@/lib/owner/listing-state";
import type { OwnerActivityItem, OwnerWorkspaceState } from "@/modules/owner/workspace-state";

const FOCUS = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

interface WelcomeContent {
  headline: string;
  body: string;
  primary: { label: string; href: string };
  secondary?: { label: string; href: string };
}

/** What matters most to this owner right now. Every line comes from the recorded state of their listing. */
export function ownerWelcomeContent(state: OwnerWorkspaceState, now = new Date()): WelcomeContent {
  const { current, fees, stage } = state;
  const manage = current ? `/dashboard/owner/properties/${encodeURIComponent(current.id)}` : "/dashboard/owner/properties";
  const renew = current ? `/dashboard/owner/listing-checkout?renew=${encodeURIComponent(current.id)}` : "/dashboard/owner/listing-checkout";
  const validity = listingValidity(current?.expiresAt ?? null, fees.days, now);

  switch (stage) {
    case "draft": {
      const done = current!.readiness.filter((item) => item.done).length;
      return {
        headline: "Your draft is waiting",
        body: `${current!.title}. ${done} of ${current!.readiness.length} required sections are ready. Last saved ${formatIstDate(current!.updatedAt)}.${current!.paidAndWaiting ? " Your listing payment is already recorded." : ""}`,
        primary: { label: "Continue listing", href: `${manage}/edit` },
        secondary: { label: "Preview draft", href: `${manage}/preview` },
      };
    }
    case "pending":
      return {
        headline: "Your listing is under review",
        body: `${current!.title}.${current!.submittedAt ? ` Submitted ${formatIstDate(current!.submittedAt)}.` : ""} It goes live once our team approves it, and we will notify you either way.`,
        primary: { label: "View status", href: manage },
        secondary: { label: "Preview listing", href: `${manage}/preview` },
      };
    case "changes":
      return {
        headline: current!.status === "REJECTED" ? "Your listing was not approved" : "Your listing needs changes",
        body: current!.moderationReason ? `${current!.title}. Reviewer's note: ${current!.moderationReason}` : `${current!.title}. Open it to see the review history, then edit and submit again.`,
        primary: { label: "Edit listing", href: `${manage}/edit` },
        secondary: { label: "Review history", href: manage },
      };
    case "paused":
      return {
        headline: "Your listing is paused",
        body: `Buyers cannot see ${current!.title}.${validity ? ` Its period still ends on ${formatIstDate(validity.endsAt)}.` : ""}`,
        primary: { label: "Manage listing", href: manage },
        secondary: { label: "View enquiries", href: "/dashboard/owner/enquiries" },
      };
    case "expired":
      return {
        headline: "Your listing period has ended",
        body: `${current!.title} is no longer visible to buyers. Its details, photos and enquiries are kept. Renew for ${formatPaise(fees.renewalPaise)} to show it for ${fees.days} more days.`,
        primary: { label: `Renew for ${formatPaise(fees.renewalPaise)}`, href: renew },
        secondary: { label: "Manage listing", href: manage },
      };
    case "active": {
      const ending = Boolean(validity && validity.daysLeft <= 7);
      return {
        headline: current!.status === "UNDER_OFFER" ? "Your listing is under offer" : "Your listing is live",
        body: `${current!.title}.${validity ? ` Visible until ${formatIstDate(validity.endsAt)}, ${validity.daysLeft === 1 ? "1 day" : `${validity.daysLeft} days`} left.` : ""}`,
        primary: ending ? { label: `Renew for ${formatPaise(fees.renewalPaise)}`, href: renew } : { label: "View enquiries", href: "/dashboard/owner/enquiries" },
        secondary: { label: "Manage listing", href: manage },
      };
    }
    case "closed":
      return {
        headline: "Ready for your next property?",
        body: `Your earlier listing is closed, so you can list another. Drafts are free, and publishing costs ${formatPaise(fees.initialPaise)} for ${fees.days} days.`,
        primary: { label: "Start a new listing", href: "/post-property" },
        secondary: { label: "My properties", href: "/dashboard/owner/properties" },
      };
    default:
      return {
        headline: "List your property",
        body: `Saving a draft is free. Publishing costs ${formatPaise(fees.initialPaise)} for ${fees.days} days, and every listing is reviewed before buyers see it.`,
        primary: { label: "Start your listing", href: "/post-property" },
        secondary: { label: "Complete your profile", href: "/dashboard/owner/profile" },
      };
  }
}

export function OwnerWelcome({ state, eyebrow, heading }: { state: OwnerWorkspaceState; eyebrow: string; heading: string }) {
  const content = ownerWelcomeContent(state);
  return (
    <header className="overflow-hidden rounded-2xl border border-border bg-surface shadow-subtle lg:grid lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
      <div className="space-y-4 p-5 sm:p-7 lg:p-8">
        <div className="space-y-1.5">
          <p className="text-xs font-semibold text-primary">{eyebrow}</p>
          <h1 className="font-display text-[26px] font-bold leading-tight tracking-tight text-foreground sm:text-[32px]">{heading}</h1>
        </div>
        <div className="space-y-1">
          <p className="font-display text-lg font-semibold text-foreground">{content.headline}</p>
          <p className="max-w-xl break-words text-sm leading-6 text-muted-foreground">{content.body}</p>
        </div>
        <div className="flex flex-col gap-2.5 sm:flex-row">
          <Button asChild size="lg" className="h-12 rounded-xl px-5 text-sm font-semibold sm:h-11">
            <Link href={content.primary.href}>{content.primary.label}</Link>
          </Button>
          {content.secondary ? (
            <Button asChild size="lg" variant="outline" className="h-12 rounded-xl px-5 text-sm font-medium sm:h-11">
              <Link href={content.secondary.href}>{content.secondary.label}</Link>
            </Button>
          ) : null}
        </div>
      </div>
      <div className="relative hidden min-h-[220px] lg:block">
        <Image src="/images/auth/auth-architecture.jpg" alt="" fill sizes="(max-width: 1024px) 1px, 440px" className="object-cover" />
      </div>
    </header>
  );
}

export function OwnerStatCard({ icon: Icon, label, value, note, href }: { icon: LucideIcon; label: string; value: number | null; note: string; href: string }) {
  return (
    <Link href={href} className={`group flex h-full flex-col rounded-2xl border border-border bg-surface p-4 shadow-subtle transition-[border-color,box-shadow] duration-fast hover:border-primary/35 hover:shadow-card motion-reduce:transition-none sm:p-5 ${FOCUS}`}>
      <span className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-muted-foreground sm:text-sm">{label}</span>
        <Icon className="h-[18px] w-[18px] shrink-0 text-slate-blue-700 group-hover:text-primary" aria-hidden="true" />
      </span>
      {value === null ? (
        <span className="mt-2 text-sm font-semibold text-foreground">Could not load</span>
      ) : (
        <span className="mt-1.5 font-display text-3xl font-bold tabular-nums text-foreground">{value.toLocaleString("en-IN")}</span>
      )}
      <span className="mt-1 text-xs leading-5 text-muted-foreground">{value === null ? "Reload the page to try again." : note}</span>
    </Link>
  );
}

export function OwnerReadinessList({ items }: { items: ReadinessItem[] }) {
  return (
    <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
      {items.map((item) => (
        <li key={item.id} className="flex items-start gap-2 text-sm">
          {item.done ? (
            <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
          ) : (
            <Circle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
          )}
          <span className="min-w-0">
            <span className="font-medium text-foreground">{item.label}</span>
            <span className="sr-only">{item.done ? ": ready" : ": to do"}</span>
            {item.done ? null : <span className="block text-xs leading-5 text-muted-foreground">{item.todo}</span>}
          </span>
        </li>
      ))}
    </ul>
  );
}

function SectionShell({ title, href, linkLabel, children }: { title: string; href: string; linkLabel: string; children: React.ReactNode }) {
  return (
    <section aria-label={title} className="flex flex-col rounded-2xl border border-border bg-surface p-5 shadow-subtle sm:p-6">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-display text-lg font-bold text-foreground">{title}</h2>
        <Link href={href} className={`inline-flex min-h-11 items-center rounded-sm text-xs font-semibold text-primary underline-offset-4 hover:underline ${FOCUS}`}>{linkLabel}</Link>
      </div>
      {children}
    </section>
  );
}

export function OwnerVisitsCard({ visits }: { visits: OwnerWorkspaceState["visits"] }) {
  return (
    <SectionShell title="Site visits" href="/dashboard/owner/visits" linkLabel="Open calendar">
      {visits === null ? (
        <p role="status" className="py-4 text-sm text-muted-foreground">Site visits could not be loaded. Reload the page to try again.</p>
      ) : visits.next.length === 0 ? (
        <p className="py-4 text-sm leading-6 text-muted-foreground">No visits ahead. When a buyer asks to see your property, the request appears here for you to confirm.</p>
      ) : (
        <>
          <p className="mt-1 text-sm text-muted-foreground">
            {visits.confirmed} confirmed · {visits.pending} waiting for your answer
          </p>
          <ul className="mt-3 divide-y divide-border">
            {visits.next.map((visit) => {
              const meta = getSiteVisitStatusMeta(visit.status);
              return (
                <li key={visit.id}>
                  <Link href={visit.enquiryId ? `/dashboard/owner/enquiries?enquiryId=${encodeURIComponent(visit.enquiryId)}` : "/dashboard/owner/visits"} className={`flex min-h-11 items-start justify-between gap-3 rounded-sm py-3 ${FOCUS}`}>
                    <span className="min-w-0">
                      <span className="block text-sm font-semibold text-foreground">{formatIstDateTime(visit.scheduledAt)}</span>
                      <span className="block truncate text-xs leading-5 text-muted-foreground">{visit.visitorName} · {visit.propertyTitle}</span>
                    </span>
                    <Badge variant={meta.isConfirmed ? "success" : "warning"} className="shrink-0 text-[11px]">{meta.label}</Badge>
                  </Link>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </SectionShell>
  );
}

const ACTIVITY_ICON: Record<OwnerActivityItem["kind"], LucideIcon> = {
  listing: Building2,
  enquiry: MessageSquareText,
  visit: CalendarClock,
  payment: CreditCard,
};

export function OwnerActivityCard({ activity }: { activity: OwnerWorkspaceState["activity"] }) {
  return (
    <SectionShell title="Recent activity" href="/dashboard/owner/notifications" linkLabel="Notifications">
      {activity === null ? (
        <p role="status" className="py-4 text-sm text-muted-foreground">Recent activity could not be loaded. Reload the page to try again.</p>
      ) : activity.length === 0 ? (
        <p className="py-4 text-sm text-muted-foreground">Listing reviews, enquiries, visits and payments will appear here.</p>
      ) : (
        <ul className="mt-2 space-y-1">
          {activity.map((item) => {
            const Icon = ACTIVITY_ICON[item.kind];
            return (
              <li key={item.id}>
                <Link href={item.href} className={`flex min-h-11 items-start gap-3 rounded-lg py-2 hover:bg-background ${FOCUS}`}>
                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-background text-slate-blue-700">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-medium text-foreground">{item.title}</span>
                    <span className="block truncate text-xs leading-5 text-muted-foreground">{item.detail}</span>
                  </span>
                  <time dateTime={item.at} className="shrink-0 pt-0.5 text-xs text-muted-foreground">{formatIstDate(item.at)}</time>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </SectionShell>
  );
}

/** Says why another property cannot go live yet, using the rule the server applies on submission. */
export function OwnerSlotNotice({ slot }: { slot: NonNullable<OwnerWorkspaceState["slot"]> }) {
  return (
    <div role="note" className="flex items-start gap-3 rounded-xl border border-slate-blue-200 bg-slate-blue-50/60 px-4 py-3 text-sm leading-6 text-slate-blue-700">
      <CalendarCheck2 className="mt-1 h-4 w-4 shrink-0" aria-hidden="true" />
      <p>
        You can have one live or under-review property at a time, and that is{" "}
        <Link href={`/dashboard/owner/properties/${encodeURIComponent(slot.id)}`} className="font-semibold underline underline-offset-4">{slot.title}</Link>. You can still save
        another as a draft. It can go live once the current one is sold, rented, archived or expired.
      </p>
    </div>
  );
}
