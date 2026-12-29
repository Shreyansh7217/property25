import * as React from "react";
import type { Metadata } from "next";
import { requireBuyer } from "@/app/dashboard/buyer/access";
import {
  ActivitySection,
  OverviewCounts,
  SavedPreview,
  SuggestionsSection,
  UpcomingVisits,
  WelcomeSection,
} from "@/components/buyer/overview-sections";
import { ContinueSearch, QuickActions } from "@/components/buyer/overview-client";
import { CardRowSkeleton } from "@/components/buyer/buyer-ui";
import { RecentlyViewedProperties } from "@/components/property/recently-viewed-properties";
import { Skeleton } from "@/components/ui/skeleton";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "My account | Property25",
  robots: { index: false, follow: false },
};

/** Each section reads its own data and arrives on its own, so a slow one never holds back the rest. */
export default async function BuyerOverviewPage() {
  const actor = await requireBuyer("/dashboard/buyer");
  return (
    <div className="space-y-8 lg:space-y-10">
      <React.Suspense fallback={<Skeleton className="h-[188px] rounded-2xl" />}>
        <WelcomeSection actor={actor} />
      </React.Suspense>
      <React.Suspense
        fallback={
          <div role="status" className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
            <span className="sr-only">Loading your account summary</span>
            {[0, 1, 2, 3].map((item) => (
              <Skeleton key={item} className="h-[138px] rounded-xl" />
            ))}
          </div>
        }
      >
        <OverviewCounts actor={actor} />
      </React.Suspense>
      <ContinueSearch />
      <div className="grid grid-cols-1 gap-8 xl:grid-cols-[minmax(0,1fr)_340px] xl:items-start">
        <div className="min-w-0 space-y-8 lg:space-y-10">
          <React.Suspense fallback={<CardRowSkeleton label="Loading your saved properties" />}>
            <SavedPreview actor={actor} />
          </React.Suspense>
          <React.Suspense fallback={<CardRowSkeleton label="Loading suggestions" />}>
            <SuggestionsSection actor={actor} />
          </React.Suspense>
          <RecentlyViewedProperties limit={4} columns={2} />
        </div>
        <aside aria-label="Visits and activity" className="space-y-8">
          <React.Suspense fallback={null}>
            <UpcomingVisits actor={actor} />
          </React.Suspense>
          <QuickActions />
          <React.Suspense fallback={<Skeleton className="h-64 rounded-xl" />}>
            <ActivitySection actor={actor} />
          </React.Suspense>
        </aside>
      </div>
    </div>
  );
}
