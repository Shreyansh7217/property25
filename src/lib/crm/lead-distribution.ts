/**
 * BE-08 Lead Distribution Rule Engine (Phase 15).
 *
 * Pure deterministic assignment planning helpers supporting:
 * - MANUAL (default; no automatic redistribution)
 * - ROUND_ROBIN (fair cyclic distribution across eligible active agency agents)
 * - WORKLOAD_BALANCED (assigns to eligible agent with lowest open active lead load)
 * - CITY_SPECIALIST (prefers eligible agents operating in the lead's city, falling back cleanly)
 *
 * SAFETY POLICY: Automatic distribution remains DISABLED by default until
 * explicitly approved and enabled by Agency/Platform governance.
 */

export const LEAD_DISTRIBUTION_STRATEGIES = [
  "MANUAL",
  "ROUND_ROBIN",
  "WORKLOAD_BALANCED",
  "CITY_SPECIALIST",
] as const;

export type LeadDistributionStrategy =
  (typeof LEAD_DISTRIBUTION_STRATEGIES)[number];

export interface DistributionEligibleAgent {
  userId: string;
  fullName: string;
  organizationId: string;
  role: "OWNER" | "ADMIN" | "MANAGER" | "AGENT";
  isActive: boolean;
  activeLeadCount: number;
  operatingCities?: readonly string[];
}

export interface DistributionCandidateLead {
  leadId: string;
  organizationId: string;
  city?: string | null;
  currentAssignedAgentId?: string | null;
}

export interface DistributionPlanEntry {
  leadId: string;
  targetAgentUserId: string;
  targetAgentName: string;
  strategyUsed: LeadDistributionStrategy;
  reason: string;
}

export interface LeadDistributionPolicy {
  autoDistributionEnabled: boolean;
  strategy: LeadDistributionStrategy;
  preserveExistingManualAssignments: boolean;
}

export const DEFAULT_LEAD_DISTRIBUTION_POLICY: LeadDistributionPolicy = {
  autoDistributionEnabled: false,
  strategy: "MANUAL",
  preserveExistingManualAssignments: true,
};

export function planAgencyLeadDistribution(params: {
  organizationId: string;
  policy: LeadDistributionPolicy;
  leads: readonly DistributionCandidateLead[];
  agents: readonly DistributionEligibleAgent[];
  lastAssignedIndex?: number;
}): {
  assignments: DistributionPlanEntry[];
  skipped: Array<{ leadId: string; reason: string }>;
} {
  const { organizationId, policy, leads, agents } = params;
  const assignments: DistributionPlanEntry[] = [];
  const skipped: Array<{ leadId: string; reason: string }> = [];

  if (policy.strategy === "MANUAL") {
    for (const lead of leads) {
      skipped.push({
        leadId: lead.leadId,
        reason: "Strategy is MANUAL; no automatic assignment performed.",
      });
    }
    return { assignments, skipped };
  }

  // Strictly enforce agency boundary and active non-viewer eligibility
  const eligible = agents
    .filter((a) => a.organizationId === organizationId && a.isActive)
    .map((a) => ({
      ...a,
      simulatedLoad: Math.max(0, a.activeLeadCount),
      normalizedCities: (a.operatingCities ?? []).map((c) => c.trim().toLowerCase()),
    }));

  if (eligible.length === 0) {
    for (const lead of leads) {
      skipped.push({
        leadId: lead.leadId,
        reason: "No active eligible agents in this agency organization.",
      });
    }
    return { assignments, skipped };
  }

  let rrCursor = typeof params.lastAssignedIndex === "number" ? params.lastAssignedIndex : -1;

  for (const lead of leads) {
    if (lead.organizationId !== organizationId) {
      skipped.push({
        leadId: lead.leadId,
        reason: "Rejected: lead belongs to a different organization.",
      });
      continue;
    }

    if (policy.preserveExistingManualAssignments && lead.currentAssignedAgentId) {
      skipped.push({
        leadId: lead.leadId,
        reason: "Preserved existing manual assignment.",
      });
      continue;
    }

    if (policy.strategy === "ROUND_ROBIN") {
      rrCursor = (rrCursor + 1) % eligible.length;
      const chosen = eligible[rrCursor]!;
      chosen.simulatedLoad += 1;
      assignments.push({
        leadId: lead.leadId,
        targetAgentUserId: chosen.userId,
        targetAgentName: chosen.fullName,
        strategyUsed: "ROUND_ROBIN",
        reason: "Assigned via cyclic round-robin order.",
      });
    } else if (policy.strategy === "WORKLOAD_BALANCED") {
      eligible.sort(
        (a, b) =>
          a.simulatedLoad - b.simulatedLoad || a.userId.localeCompare(b.userId)
      );
      const chosen = eligible[0]!;
      chosen.simulatedLoad += 1;
      assignments.push({
        leadId: lead.leadId,
        targetAgentUserId: chosen.userId,
        targetAgentName: chosen.fullName,
        strategyUsed: "WORKLOAD_BALANCED",
        reason: `Selected lowest active workload (${chosen.simulatedLoad - 1} active leads).`,
      });
    } else if (policy.strategy === "CITY_SPECIALIST") {
      const leadCity = lead.city?.trim().toLowerCase() ?? "";
      const cityMatches = leadCity
        ? eligible.filter((a) => a.normalizedCities.includes(leadCity))
        : [];
      const pool = cityMatches.length > 0 ? cityMatches : eligible;
      pool.sort(
        (a, b) =>
          a.simulatedLoad - b.simulatedLoad || a.userId.localeCompare(b.userId)
      );
      const chosen = pool[0]!;
      chosen.simulatedLoad += 1;
      assignments.push({
        leadId: lead.leadId,
        targetAgentUserId: chosen.userId,
        targetAgentName: chosen.fullName,
        strategyUsed: "CITY_SPECIALIST",
        reason:
          cityMatches.length > 0
            ? `Matched city specialist for ${lead.city}.`
            : "No city specialist matched; selected lowest-workload eligible agency agent.",
      });
    }
  }

  return { assignments, skipped };
}
