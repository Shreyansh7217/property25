import type {
  getBrokerDashboardOverview,
  getBrokerPropertyDetail,
} from "@/modules/broker/service";

type RawBrokerDashboardOverview = Awaited<
  ReturnType<typeof getBrokerDashboardOverview>
>;

export type BrokerDashboardOverview = Omit<RawBrokerDashboardOverview, "summary"> & {
  summary: Omit<
    RawBrokerDashboardOverview["summary"],
    "openFollowUps" | "scheduledSiteVisits" | "activePipelineLeads" | "rejectedListings"
  > & {
    rejectedListings?: number;
    openFollowUps?: number;
    scheduledSiteVisits?: number;
    activePipelineLeads?: number;
  };
};

export type BrokerPropertyDetail = Awaited<
  ReturnType<typeof getBrokerPropertyDetail>
>;
