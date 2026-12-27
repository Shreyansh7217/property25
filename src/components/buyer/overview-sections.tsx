import Image from "next/image";
import Link from "next/link";
import {
  BadgeCheck,
  Bookmark,
  CalendarCheck2,
  CalendarClock,
  CalendarX2,
  Heart,
  MessageSquareReply,
  MessageSquareText,
  Search,
  Send,
  type LucideIcon,
} from "lucide-react";
import { buyerFirstName } from "@/components/buyer/buyer-navigation";
import { BuyerSection, BuyerStatCard, SectionUnavailable } from "@/components/buyer/buyer-ui";
import { OnboardingSteps } from "@/components/buyer/overview-client";
import { formatCustomerIstDateTime } from "@/components/customer-account/customer-account-utils";
import { MapListingCard } from "@/components/search/map-listing-card";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import type { AuthorizationActor } from "@/lib/auth/session";
import {
  getBuyerOverviewCounts,
  getBuyerWelcome,
  listBuyerActivity,
  listBuyerVisits,
  type BuyerActivityKind,
} from "@/modules/buyer/overview-service";
import { getBuyerRecommendations, getCachedSavedList } from "@/modules/buyer/recommendations";

type SectionProps = { actor: AuthorizationActor };

export async function WelcomeSection({ actor }: SectionProps) {
  const [welcome, counts] = await Promise.all([getBuyerWelcome(actor), getBuyerOverviewCounts(actor)]);
  const known = Object.values(counts);
  // Only a complete set of real zeros means a new buyer; a failed read must not restart onboarding.
  const isNew = known.every((value) => value === 0);
  const name = buyerFirstName(welcome.fullName);
  const city = welcome.preferredCity;
  const citySearch = city ? `/properties?city=${encodeURIComponent(city.toLowerCase().replace(/\s+/g, "-"))}` : "/properties";

  return (
    <section aria-labelledby="buyer-welcome" className="relative overflow-hidden rounded-2xl border border-border bg-warm">
      <div className="absolute inset-y-0 right-0 hidden w-[38%] md:block">
        <Image
          src="/images/hero/luxury-living-interior.jpg"
          alt=""
          fill
          priority
          sizes="(min-width: 768px) 38vw, 1px"
          className="object-cover"
        />
      </div>
      <div className="relative p-5 sm:p-7 md:max-w-[62%]">
        <h1 id="buyer-welcome" className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          {isNew ? `Welcome${name ? `, ${name}` : ""}` : `Welcome back${name ? `, ${name}` : ""}`}
        </h1>
        <p className="mt-2 max-w-md text-sm leading-6 text-muted-foreground">
          {isNew
            ? "Save homes you like, keep your searches, and follow every enquiry and visit from here."
            : city
              ? `Pick up where you left off, or see what is new in ${city}.`
              : "Pick up where you left off. Add a preferred city to your profile to get local suggestions."}
        </p>
        <div className="mt-4 flex flex-wrap gap-2.5">
          <Button asChild variant="primary">
            <Link href={citySearch}>{city ? `Explore ${city}` : "Explore properties"}</Link>
          </Button>
          {isNew ? null : (
            <Button asChild variant="outline">
              <Link href={city ? "/dashboard/buyer/recommendations" : "/dashboard/profile"}>
                {city ? "See suggestions" : "Choose a city"}
              </Link>
            </Button>
          )}
        </div>
        {isNew ? (
          <OnboardingSteps
            steps={[
              { label: "Choose your city", href: "/dashboard/profile", done: Boolean(city) },
              { label: "Save a property", href: "/properties", done: false },
              { label: "Save a search", href: "/properties", done: false },
            ]}
          />
        ) : null}
      </div>
    </section>
  );
}

export async function OverviewCounts({ actor }: SectionProps) {
  const counts = await getBuyerOverviewCounts(actor);
  return (
    <ul aria-label="Account summary" className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
      <li>
        <BuyerStatCard icon={Heart} label="Saved" value={counts.saved} note="Properties still available" href="/dashboard/buyer/saved-properties" />
      </li>
      <li>
        <BuyerStatCard icon={MessageSquareText} label="Active enquiries" value={counts.activeEnquiries} note="Not yet closed" href="/dashboard/buyer/enquiries" />
      </li>
      <li>
        <BuyerStatCard icon={CalendarCheck2} label="Upcoming visits" value={counts.confirmedVisits} note="Confirmed by the advertiser" href="/dashboard/buyer/visits" />
      </li>
      <li>
        <BuyerStatCard icon={Bookmark} label="Saved searches" value={counts.savedSearches} note="Run or edit any time" href="/dashboard/buyer/saved-searches" />
      </li>
    </ul>
  );
}

export async function SavedPreview({ actor }: SectionProps) {
  const saved = await getCachedSavedList(actor).catch(() => null);
  if (!saved || saved.dbStatus === "unreachable") return <SectionUnavailable what="Your saved properties" />;
  if (saved.items.length === 0) {
    return (
      <EmptyState
        icon={Heart}
        title="No saved properties yet"
        description="Tap the heart on any listing and it is kept here, on every device you sign in to."
        actions={
          <Button asChild variant="primary" size="sm">
            <Link href="/properties">Explore properties</Link>
          </Button>
        }
      />
    );
  }
  return (
    <BuyerSection id="saved-preview" title="Saved properties" href="/dashboard/buyer/saved-properties" linkLabel={`View all (${saved.items.length})`}>
      <ul className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {saved.items.slice(0, 4).map((property) => (
          <li key={property.id}>
            <MapListingCard property={property} />
          </li>
        ))}
      </ul>
    </BuyerSection>
  );
}

export async function SuggestionsSection({ actor }: SectionProps) {
  const result = await getBuyerRecommendations(actor).catch(() => null);
  if (!result) return <SectionUnavailable what="Suggestions" />;
  const group = result.groups[0];
  if (!group) return null;
  return (
    <BuyerSection
      id="suggestions"
      title={group.title}
      description={group.reason}
      href={result.personalised ? "/dashboard/buyer/recommendations" : group.href}
      linkLabel={result.personalised ? "All suggestions" : "See all"}
    >
      <ul className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {group.items.slice(0, 4).map((property) => (
          <li key={property.id}>
            <MapListingCard property={property} />
          </li>
        ))}
      </ul>
    </BuyerSection>
  );
}

/** Confirmed visits only. A request nobody has answered is counted separately and never shown as booked. */
export async function UpcomingVisits({ actor }: SectionProps) {
  const visits = await listBuyerVisits(actor).catch(() => null);
  if (!visits) return <SectionUnavailable what="Your site visits" />;
  const upcoming = visits.filter((visit) => visit.group === "upcoming").reverse();
  const pending = visits.filter((visit) => visit.group === "pending").length;
  if (upcoming.length === 0 && pending === 0) return null;
  return (
    <BuyerSection id="upcoming-visits" title="Site visits" href="/dashboard/buyer/visits">
      <div className="overflow-hidden rounded-xl border border-border bg-surface shadow-subtle">
        {upcoming.length > 0 ? (
          <ul className="divide-y divide-border">
            {upcoming.slice(0, 2).map((visit) => (
              <li key={visit.id}>
                <Link href={`/dashboard/buyer/visits?visit=${visit.id}`} className="block p-4 transition-colors hover:bg-warm/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-success">
                    <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" />
                    Confirmed
                  </span>
                  <span className="mt-1 block text-sm font-semibold text-foreground">{formatCustomerIstDateTime(visit.scheduledAt)} IST</span>
                  <span className="mt-0.5 block truncate text-sm text-muted-foreground">{visit.title}</span>
                </Link>
              </li>
            ))}
          </ul>
        ) : null}
        {pending > 0 ? (
          <p className="flex items-start gap-2 border-t border-border bg-warm/50 px-4 py-3 text-sm text-muted-foreground first:border-t-0">
            <CalendarClock className="mt-0.5 h-4 w-4 shrink-0 text-warning" aria-hidden="true" />
            {pending === 1 ? "1 visit request is" : `${pending} visit requests are`} waiting for the advertiser to confirm.
          </p>
        ) : null}
      </div>
    </BuyerSection>
  );
}

const ACTIVITY_ICONS: Record<BuyerActivityKind, LucideIcon> = {
  saved: Heart,
  search_saved: Search,
  enquiry_sent: Send,
  enquiry_answered: MessageSquareReply,
  visit_requested: CalendarClock,
  visit_confirmed: CalendarCheck2,
  visit_cancelled: CalendarX2,
  visit_completed: BadgeCheck,
};

export async function ActivitySection({ actor }: SectionProps) {
  const items = await listBuyerActivity(actor);
  if (!items) return <SectionUnavailable what="Recent activity" />;
  if (items.length === 0) return null;
  return (
    <BuyerSection id="activity" title="Recent activity">
      <ol className="rounded-xl border border-border bg-surface px-4 shadow-subtle">
        {items.map((item) => {
          const Icon = ACTIVITY_ICONS[item.kind];
          return (
            <li key={item.key} className="flex gap-3 border-b border-border py-3.5 last:border-b-0">
              <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-warm text-slate-blue-700">
                <Icon className="h-4 w-4" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-foreground">{item.title}</p>
                <Link href={item.href} className="block truncate rounded-sm text-sm text-muted-foreground underline-offset-4 hover:text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                  {item.subject}
                </Link>
                <time dateTime={item.at} className="text-xs text-muted-foreground">{formatCustomerIstDateTime(item.at)} IST</time>
              </div>
            </li>
          );
        })}
      </ol>
    </BuyerSection>
  );
}
