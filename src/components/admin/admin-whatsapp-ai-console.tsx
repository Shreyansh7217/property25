"use client";

import { useState } from "react";
import { Bot, CheckCircle2, Play, ShieldAlert, Workflow } from "lucide-react";
import { AdminShell } from "@/components/admin/admin-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { GroundedAiAssistantResult } from "@/modules/whatsapp-ai/ai-property-assistant";

export interface AdminWhatsappOverviewDto {
  generatedAtIso: string;
  environmentReadiness: {
    metaAccountStatus: string;
    aiProviderStatus: string;
    graphApiVersion: string;
  };
  metaAiPolicy: {
    policyReference: string;
    generalPurposeAiBotAllowed: boolean;
    narrowDomainBusinessSupportAiAllowed: boolean;
    enforcedGuardrails: string[];
  };
  safetyGates: {
    liveWhatsappDispatchEnabled: boolean;
    liveAiChatbotProductionEnabled: boolean;
    bulkBroadcastCampaignEnabled: boolean;
    historicOutboxAutoDispatchPrevented: boolean;
    existingHistoricOutboxEventsUntouched: number;
  };
  metrics: {
    configuredBusinessNumbers: number;
    totalConversations: number;
    openConversations: number;
    totalMessagesLogged: number;
    templatesCount: number;
    approvedMetaTemplatesCount: number;
    draftAutomationRulesCount: number;
    promptVersionsCount: number;
    outboundQueuePendingCount: number;
  };
  templates: Array<{
    templateId: string;
    providerTemplateName: string;
    category: string;
    approvalStatus: string;
    languageCode: string;
  }>;
  automations: Array<{
    ruleId: string;
    name: string;
    triggerEvent: string;
    publishStatus: string;
    version: number;
    isEnabled: boolean;
  }>;
}

export function AdminWhatsappAiConsole({
  overview,
  initialTab = "overview",
}: {
  overview: AdminWhatsappOverviewDto;
  initialTab?: "overview" | "simulator" | "automations";
}) {
  const [tab, setTab] = useState<"overview" | "simulator" | "automations">(initialTab);

  // AI Simulator state
  const [simMessage, setSimMessage] = useState(
    "मुझे बेंगलुरु में 5 करोड़ के अंदर 4 BHK विला चाहिए"
  );
  const [simLoading, setSimLoading] = useState(false);
  const [simResult, setSimResult] = useState<GroundedAiAssistantResult | null>(null);
  const [simError, setSimError] = useState<string | null>(null);

  // Draft Automation Rule state
  const [ruleName, setRuleName] = useState("Property Enquiry Follow-up Draft");
  const [ruleTrigger, setRuleTrigger] = useState("NEW_INBOUND_MESSAGE");
  const [automations, setAutomations] = useState(overview.automations);
  const [ruleStatus, setRuleStatus] = useState<string | null>(null);
  const [ruleBusy, setRuleBusy] = useState(false);

  async function handleRunSimulator(e: React.FormEvent) {
    e.preventDefault();
    setSimLoading(true);
    setSimError(null);
    try {
      const r = await fetch("/api/whatsapp/ai/simulate", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ customerMessage: simMessage }),
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j.message || "Simulation failed.");
      setSimResult(j);
    } catch (err) {
      setSimError(err instanceof Error ? err.message : "Simulation error.");
    } finally {
      setSimLoading(false);
    }
  }

  async function handleSaveDraftAutomation(e: React.FormEvent) {
    e.preventDefault();
    setRuleBusy(true);
    setRuleStatus(null);
    try {
      const r = await fetch("/api/whatsapp/automations", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          name: ruleName,
          triggerEvent: ruleTrigger,
          conditions: { onlyWithinServiceWindow: true, matchKeywords: ["visit"] },
          actions: [
            {
              actionType: "REQUEST_HUMAN_REVIEW",
              note: "Draft review action — live customer sends remain locked.",
            },
          ],
        }),
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j.message || "Failed to save draft automation.");
      setAutomations([j.rule, ...automations]);
      setRuleStatus(
        `Saved draft automation '${j.rule.name}' (v${j.rule.version} · ${j.rule.publishStatus} · Live dispatch blocked).`
      );
    } catch (err) {
      setRuleStatus(err instanceof Error ? err.message : "Error saving draft.");
    } finally {
      setRuleBusy(false);
    }
  }

  return (
    <AdminShell
      title="WhatsApp CRM & AI Property Assistant"
      eyebrow="Communications & AI Desk"
      description="Meta Cloud API readiness, October 2026 cost controls, grounded multilingual AI simulator, and versioned draft automation studio."
    >
      <div className="space-y-6" data-testid="admin-whatsapp-ai-console">
        <div className="flex flex-wrap gap-2 border-b border-border pb-3">
          <Button
            type="button"
            size="sm"
            variant={tab === "overview" ? "default" : "outline"}
            onClick={() => setTab("overview")}
          >
            Readiness &amp; Cost Controls
          </Button>
          <Button
            type="button"
            size="sm"
            variant={tab === "simulator" ? "default" : "outline"}
            onClick={() => setTab("simulator")}
          >
            <Bot className="mr-1.5 h-3.5 w-3.5" />
            AI Property Simulator
          </Button>
          <Button
            type="button"
            size="sm"
            variant={tab === "automations" ? "default" : "outline"}
            onClick={() => setTab("automations")}
          >
            <Workflow className="mr-1.5 h-3.5 w-3.5" />
            Draft Automation Studio
          </Button>
        </div>

        {tab === "overview" && (
          <div className="space-y-5">
            <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-950">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              <p>
                Live WhatsApp sending and live AI chatbot execution remain strictly disabled.{" "}
                <strong>{overview.safetyGates.existingHistoricOutboxEventsUntouched}</strong>{" "}
                historic notification outbox events are preserved untouched without auto-dispatch.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <div className="rounded-2xl border border-border bg-surface p-4">
                <p className="text-xs text-muted-foreground">Meta Cloud API Status</p>
                <p className="mt-1.5 break-words text-sm font-bold text-foreground">
                  {overview.environmentReadiness.metaAccountStatus.replaceAll("_", " ")}
                </p>
                <p className="mt-1 text-[11px] text-muted-foreground">
                  Graph {overview.environmentReadiness.graphApiVersion}
                </p>
              </div>
              <div className="rounded-2xl border border-border bg-surface p-4">
                <p className="text-xs text-muted-foreground">AI Model Provider</p>
                <p className="mt-1.5 break-words text-sm font-bold text-foreground">
                  {overview.environmentReadiness.aiProviderStatus.replaceAll("_", " ")}
                </p>
                <p className="mt-1 text-[11px] text-muted-foreground">
                  Meta Sec 4.7 narrow-domain policy active
                </p>
              </div>
              <div className="rounded-2xl border border-border bg-surface p-4">
                <p className="text-xs text-muted-foreground">Conversations / Messages</p>
                <p className="mt-1.5 text-xl font-bold text-foreground">
                  {overview.metrics.totalConversations} / {overview.metrics.totalMessagesLogged}
                </p>
                <p className="mt-1 text-[11px] text-muted-foreground">
                  {overview.metrics.openConversations} open
                </p>
              </div>
              <div className="rounded-2xl border border-border bg-surface p-4">
                <p className="text-xs text-muted-foreground">Templates &amp; Draft Rules</p>
                <p className="mt-1.5 text-xl font-bold text-foreground">
                  {overview.metrics.templatesCount} / {automations.length}
                </p>
                <p className="mt-1 text-[11px] text-muted-foreground">
                  {overview.metrics.approvedMetaTemplatesCount} Meta-approved
                </p>
              </div>
            </div>
          </div>
        )}

        {tab === "simulator" && (
          <div className="space-y-5">
            <form
              onSubmit={handleRunSimulator}
              className="rounded-2xl border border-border bg-surface p-5 shadow-subtle"
            >
              <h2 className="font-display text-base font-bold text-foreground">
                Test-Only Multilingual AI Property Assistant Simulator (Hindi / English / Hinglish)
              </h2>
              <p className="mt-1 text-xs text-muted-foreground">
                Strictly grounded in active published MongoDB listings. Never sends real WhatsApp
                messages or fabricates prices/availability.
              </p>
              <label htmlFor="ai-sim-msg" className="mt-3 block text-xs font-semibold">
                Simulated Customer Message
              </label>
              <textarea
                id="ai-sim-msg"
                rows={3}
                value={simMessage}
                onChange={(e) => setSimMessage(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-border bg-background p-3 text-sm"
                required
              />
              <div className="mt-3">
                <Button type="submit" size="sm" disabled={simLoading}>
                  <Play className="mr-1.5 h-3.5 w-3.5" />
                  {simLoading ? "Simulating..." : "Run Grounded Simulation"}
                </Button>
              </div>
            </form>

            {simError && (
              <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-950">
                {simError}
              </div>
            )}

            {simResult && (
              <div
                data-testid="ai-simulator-result"
                className="space-y-4 rounded-2xl border border-border bg-surface p-5 shadow-subtle text-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Badge variant="secondary">{simResult.policyStatus}</Badge>
                  <Badge variant="outline">
                    Language: {simResult.extractedRequirements.detectedLanguage.toUpperCase()} ·
                    Mode: {simResult.recommendedAutomationMode}
                  </Badge>
                </div>
                <div className="rounded-xl border border-border/70 bg-surface-muted/40 p-3">
                  <p className="font-semibold text-foreground">Proposed Grounded Reply (Simulation Only)</p>
                  <p className="mt-1.5 whitespace-pre-wrap text-foreground">
                    {simResult.proposedReplyText}
                  </p>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="rounded-xl border border-border/70 p-3">
                    <p className="font-semibold text-foreground">Extracted Requirements</p>
                    <p className="mt-1 text-muted-foreground">
                      City: {simResult.extractedRequirements.preferredCity || "Any"} · BHK:{" "}
                      {simResult.extractedRequirements.bedrooms ?? "Any"} · Max Budget:{" "}
                      {simResult.extractedRequirements.budgetMaxInr
                        ? `₹${simResult.extractedRequirements.budgetMaxInr.toLocaleString("en-IN")}`
                        : "Unspecified"}
                    </p>
                  </div>
                  <div className="rounded-xl border border-border/70 p-3">
                    <p className="font-semibold text-foreground">
                      Grounded Active Matches ({simResult.matchedProperties.length})
                    </p>
                    {simResult.matchedProperties.length === 0 ? (
                      <p className="mt-1 text-muted-foreground">No published matches found.</p>
                    ) : (
                      <ul className="mt-1 space-y-1">
                        {simResult.matchedProperties.map((m) => (
                          <li key={m.propertyId} className="text-foreground">
                            {m.title} — ₹{m.observedAskingPriceInr.toLocaleString("en-IN")} (
                            {m.canonicalUrl})
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {tab === "automations" && (
          <div className="space-y-5">
            <form
              onSubmit={handleSaveDraftAutomation}
              className="rounded-2xl border border-border bg-surface p-5 shadow-subtle"
            >
              <h2 className="font-display text-base font-bold text-foreground">
                Create Draft Automation Rule (Live Activation Blocked)
              </h2>
              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="rule-name" className="block text-xs font-semibold">
                    Workflow Name
                  </label>
                  <input
                    id="rule-name"
                    value={ruleName}
                    onChange={(e) => setRuleName(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
                    required
                  />
                </div>
                <div>
                  <label htmlFor="rule-trigger" className="block text-xs font-semibold">
                    Trigger Event
                  </label>
                  <select
                    id="rule-trigger"
                    value={ruleTrigger}
                    onChange={(e) => setRuleTrigger(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
                  >
                    <option value="NEW_INBOUND_MESSAGE">New Inbound Message</option>
                    <option value="SITE_VISIT_REQUESTED">Site Visit Requested</option>
                    <option value="HUMAN_HANDOFF_REQUESTED">Human Handoff Requested</option>
                    <option value="CUSTOMER_OPTED_OUT">Customer Opted Out</option>
                  </select>
                </div>
              </div>
              <div className="mt-4">
                <Button type="submit" size="sm" disabled={ruleBusy}>
                  Save Draft Automation
                </Button>
              </div>
              {ruleStatus && (
                <div
                  role="status"
                  className="mt-3 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-950"
                >
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                  <p>{ruleStatus}</p>
                </div>
              )}
            </form>

            <div className="space-y-2 text-xs">
              {automations.map((r) => (
                <div
                  key={r.ruleId}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-surface p-4"
                >
                  <div>
                    <p className="font-bold text-foreground">{r.name}</p>
                    <p className="text-muted-foreground">
                      Trigger: {r.triggerEvent} · v{r.version}
                    </p>
                  </div>
                  <Badge variant="outline">
                    {r.publishStatus} · {r.isEnabled ? "ACTIVE" : "DISABLED"}
                  </Badge>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </AdminShell>
  );
}
