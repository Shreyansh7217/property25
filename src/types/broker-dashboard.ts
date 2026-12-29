import type {
  getBrokerDashboardOverview,
  getBrokerPropertyDetail,
} from "@/modules/broker/service";

type RawBrokerDashboardOverview = Awaited<
  ReturnType<typeof getBrokerDashboardOverview>
>;

export type BrokerDashboardOverview = Omit<
  RawBrokerDashboardOverview,
  "summary" | "statusCounts"
> & {
  statusCounts?: Record<string, number>;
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

type RawBrokerPropertyDetail = Awaited<
  ReturnType<typeof getBrokerPropertyDetail>
>;

export type BrokerPropertyModerationEvent = {
  id: string;
  action: string;
  fromStatus: string | null;
  toStatus: string;
  reason: string | null;
  createdAt: string;
};

export type BrokerPropertyDetail = Omit<RawBrokerPropertyDetail, "moderationHistory"> & {
  moderationHistory: BrokerPropertyModerationEvent[];
};
