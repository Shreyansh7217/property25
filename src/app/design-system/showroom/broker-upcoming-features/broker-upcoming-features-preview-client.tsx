"use client";

import * as React from "react";
import { DashboardPageHeader } from "@/components/broker/broker-dashboard-primitives";
import { BrokerDashboardShell } from "@/components/broker/broker-shell";
import { BrokerUpcomingFeaturesDirectory } from "@/components/broker/broker-upcoming-features-directory";
import { Badge } from "@/components/ui/badge";

export type UpcomingQaMode =
  | "workspace"
  | "expanded-all"
  | "collapsed"
  | "directory";

export function BrokerUpcomingFeaturesPreviewClient({
  initialMode,
}: {
  initialMode: UpcomingQaMode;
}) {
  const [draftNote, setDraftNote] = React.useState(
    "Buyer interested in 4 BHK DLF Phase 5 — verify parking slots"
  );

  const expandAllGroups = initialMode === "expanded-all";
  const isCollapsed = initialMode === "collapsed";
  const isDirectory = initialMode === "directory";

  return (
    <BrokerDashboardShell
      fullName="Meera Kapoor"
      email="meera@apexrealty.in"
      emailVerified={true}
      roles={["BROKER", "AGENCY_ADMIN"]}
      activeRole="AGENCY_ADMIN"
      canPost={true}
      brokerAgency={{
        id: "ag-1",
        name: "Apex Realty Partners",
        status: "VERIFIED",
        role: "OWNER",
      }}
      isAdmin={false}
      unreadNotifications={4}
      verificationStatus="VERIFIED"
      initialPathname={
        isDirectory ? "/dashboard/broker/upcoming-features" : "/dashboard/broker"
      }
      initialCollapsed={isCollapsed}
      initialExpandedGroups={
        expandAllGroups
          ? {
              workspace: true,
              "property-management": true,
              business: true,
              "property-marketing": true,
              "lead-quality": true,
              communication: true,
              "ai-automation": true,
              network: true,
              account: true,
            }
          : undefined
      }
    >
      {isDirectory ? (
        <BrokerUpcomingFeaturesDirectory />
      ) : (
        <div className="space-y-5">
          <DashboardPageHeader
            eyebrow="Broker Workspace · Operating System Foundation"
            title="Broker Overview"
            description="Your operational CRM, inventory, billing, agency, and analytics modules remain active today alongside upcoming Broker OS capabilities."
            badges={
              <Badge
                variant="outline"
                className="border-success/35 bg-success/10 text-[11px] font-semibold text-success"
              >
                Verified Brokerage
              </Badge>
            }
          />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {[
              { label: "Active Listings", val: "18", sub: "142 enquiries · 318 saves" },
              { label: "Pipeline Leads (30D)", val: "64", sub: "14 new · 11 closed won" },
              { label: "Portfolio Views (30D)", val: "1,983", sub: "1,407 unique daily visitors" },
              { label: "Upcoming OS Modules", val: "18", sub: "6 existing tools expanding soon" },
            ].map((card) => (
              <div
                key={card.label}
                className="rounded-2xl border border-border bg-surface p-4 shadow-subtle"
              >
                <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
                  {card.label}
                </p>
                <p className="mt-2 font-display text-2xl font-extrabold tabular-nums text-foreground">
                  {card.val}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">{card.sub}</p>
              </div>
            ))}
          </div>

          <section className="rounded-2xl border border-border bg-surface p-5 shadow-subtle">
            <h2 className="font-display text-base font-bold text-foreground">
              State Preservation Verification Input
            </h2>
            <p className="mt-1 text-xs text-muted-foreground">
              Opening and dismissing any locked feature preview must preserve this
              unsaved note and keep the active URL unchanged.
            </p>
            <input
              aria-label="Workspace draft note"
              value={draftNote}
              onChange={(e) => setDraftNote(e.target.value)}
              className="mt-3 h-10 w-full rounded-lg border border-border bg-background px-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </section>
        </div>
      )}
    </BrokerDashboardShell>
  );
}
