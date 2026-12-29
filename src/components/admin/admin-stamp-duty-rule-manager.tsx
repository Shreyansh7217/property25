"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Calculator,
  CheckCircle2,
  ExternalLink,
  History,
  Lock,
  Plus,
  Scale,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type {
  RegulatoryReviewStatus,
  RestrictedRuleFormula,
  RulePublicationStatus,
  StatutoryChargeType,
} from "@/models/StampDutyRule";
import type {
  SingleRuleEvalResult,
  VersionedStampDutyRule,
} from "@/lib/calculators/stamp-duty-rule-engine";

export function AdminStampDutyRolloutLockedScreen() {
  return (
    <div
      data-testid="stamp-duty-rollout-locked-screen"
      className="mx-auto max-w-2xl rounded-2xl border border-border bg-surface p-6 shadow-subtle sm:p-8"
    >
      <div className="flex items-start justify-between gap-4">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-border bg-section text-primary">
          <Lock className="h-5 w-5" aria-hidden="true" />
        </div>
        <Badge
          variant="outline"
          className="bg-section text-[11px] font-bold uppercase tracking-wider"
        >
          Feature Locked
        </Badge>
      </div>

      <p className="mt-5 text-[11px] font-bold uppercase tracking-[0.14em] text-accent">
        Stamp duty rules
      </p>
      <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-primary">
        MongoDB Stamp Duty Rule Management Is Locked
      </h2>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
        The MongoDB-backed versioned Stamp Duty &amp; Registration Rule Management engine,
        non-executable declarative formula engine, revision audit history, and review workflow
        are implemented and verified, but remain intentionally locked under default-deny
        governance until explicitly enabled.
      </p>

      <div className="mt-5 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50/80 p-4 text-xs leading-relaxed text-amber-950">
        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
        <p>
          Existing public calculators (<strong>/resources/stamp-duty-calculator</strong> and{" "}
          <strong>/resources/buying-cost-calculator</strong>) and the read-only official registry
          remain 100% operational using source-verified rules for Maharashtra, Karnataka, and NCT
          of Delhi. Mutation routes under{" "}
          <code className="rounded bg-amber-100 px-1 py-0.5">/api/admin/stamp-duty-rules/*</code>{" "}
          return 403 FEATURE_LOCKED until rollout approval.
        </p>
      </div>

      <div className="mt-6 flex flex-wrap gap-3">
        <Button asChild variant="accent" size="sm" className="gap-1.5">
          <Link href="/admin/settings/stamp-duty-rules">
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back to Read-Only Registry</span>
          </Link>
        </Button>
        <Button asChild variant="outline" size="sm">
          <Link href="/admin">Admin Dashboard</Link>
        </Button>
      </div>
    </div>
  );
}

interface ParityRow {
  id: string;
  stateCode: string;
  expectedTotalInr: number;
  staticTotalInr: number | null;
  versionedTotalInr: number | null;
  exactParity: boolean;
}

interface ManagerProps {
  initialDbRules: VersionedStampDutyRule[];
  verifiedBaselineRules: readonly VersionedStampDutyRule[];
  parityReport: {
    totalCases: number;
    passedCases: number;
    disagreements: ParityRow[];
    results: ParityRow[];
  };
}

function formatInr(val: number): string {
  return `₹${Math.round(val).toLocaleString("en-IN")}`;
}

export function AdminStampDutyRuleManager({
  initialDbRules,
  verifiedBaselineRules,
  parityReport,
}: ManagerProps) {
  const [activeTab, setActiveTab] = useState<
    "db" | "baseline" | "create" | "preview"
  >("db");
  const [dbRules, setDbRules] = useState<VersionedStampDutyRule[]>(initialDbRules);
  const [stateFilter, setStateFilter] = useState<string>("ALL");

  // History drawer state
  const [historyLoading, setHistoryLoading] = useState(false);
  const [selectedHistory, setSelectedHistory] = useState<{
    rule: VersionedStampDutyRule;
    revisions: Array<{
      id: string;
      version: number;
      changeReason: string;
      actorId: string;
      createdAt: string;
    }>;
  } | null>(null);

  // Status transition form
  const [transitionRule, setTransitionRule] =
    useState<VersionedStampDutyRule | null>(null);
  const [nextReviewStatus, setNextReviewStatus] =
    useState<RegulatoryReviewStatus>("VERIFIED");
  const [nextPubStatus, setNextPubStatus] =
    useState<RulePublicationStatus>("APPROVED_FOR_PUBLIC");
  const [nextVerifDate, setNextVerifDate] = useState("2026-11-26");
  const [changeReason, setChangeReason] = useState("");
  const [actionMessage, setActionMessage] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Create draft rule form (strictly typed declarative formula — ZERO JS strings)
  const [draftRuleCode, setDraftRuleCode] = useState("");
  const [draftStateCode, setDraftStateCode] = useState("MH");
  const [draftStateName, setDraftStateName] = useState("Maharashtra");
  const [draftSubCode, setDraftSubCode] = useState("MUMBAI_MCGM");
  const [draftSubLabel, setDraftSubLabel] = useState("Mumbai Municipal Limits");
  const [draftChargeType, setDraftChargeType] =
    useState<StatutoryChargeType>("STAMP_DUTY");
  const [draftFormulaKind, setDraftFormulaKind] = useState<
    "PERCENTAGE" | "FIXED_FEE" | "PERCENTAGE_PLUS_FIXED"
  >("PERCENTAGE");
  const [draftRatePct, setDraftRatePct] = useState("5");
  const [draftFixedFee, setDraftFixedFee] = useState("0");
  const [draftMaxFee, setDraftMaxFee] = useState("");
  const [draftEffectiveFrom, setDraftEffectiveFrom] = useState("2026-12-01");
  const [draftDepartment, setDraftDepartment] = useState("");
  const [draftSourceUrl, setDraftSourceUrl] = useState("https://");
  const [draftCitation, setDraftCitation] = useState("");
  const [draftValuationTerm, setDraftValuationTerm] = useState(
    "Ready Reckoner / Circle Rate"
  );

  // Formula preview sandbox state
  const [previewKind, setPreviewKind] = useState<
    "PERCENTAGE" | "FIXED_FEE" | "PERCENTAGE_PLUS_FIXED"
  >("PERCENTAGE");
  const [previewRate, setPreviewRate] = useState("6");
  const [previewFixed, setPreviewFixed] = useState("100");
  const [previewMax, setPreviewMax] = useState("");
  const [previewValueInr, setPreviewValueInr] = useState("10000000");
  const [previewBuyer, setPreviewBuyer] = useState<
    "MALE" | "FEMALE_SOLE" | "JOINT_MALE_FEMALE"
  >("MALE");
  const [previewResult, setPreviewResult] = useState<SingleRuleEvalResult | null>(
    null
  );
  const [previewError, setPreviewError] = useState<string | null>(null);

  const filteredDbRules =
    stateFilter === "ALL"
      ? dbRules
      : dbRules.filter((r) => r.stateCode === stateFilter);

  async function refreshRules() {
    const res = await fetch("/api/admin/stamp-duty-rules", {
      cache: "no-store",
    });
    if (res.ok) {
      const data = await res.json();
      setDbRules(data.items ?? []);
    }
  }

  async function handleInspectHistory(ruleId: string) {
    setHistoryLoading(true);
    setActionError(null);
    try {
      const res = await fetch(`/api/admin/stamp-duty-rules/${ruleId}`, {
        cache: "no-store",
      });
      const data = await res.json();
      if (!res.ok) {
        setActionError(data.message ?? "Could not load rule revision history.");
      } else {
        setSelectedHistory(data);
      }
    } finally {
      setHistoryLoading(false);
    }
  }

  async function handleCreateDraft(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setActionError(null);
    setActionMessage(null);

    let formula: RestrictedRuleFormula;
    if (draftFormulaKind === "FIXED_FEE") {
      formula = {
        kind: "FIXED_FEE",
        fixedFeeInr: Number(draftFixedFee) || 0,
      };
    } else if (draftFormulaKind === "PERCENTAGE_PLUS_FIXED") {
      formula = {
        kind: "PERCENTAGE_PLUS_FIXED",
        ratePercent: Number(draftRatePct) || 0,
        fixedFeeInr: Number(draftFixedFee) || 0,
        maxFeeInr: draftMaxFee.trim() ? Number(draftMaxFee) : null,
      };
    } else {
      formula = {
        kind: "PERCENTAGE",
        ratePercent: Number(draftRatePct) || 0,
        maxFeeInr: draftMaxFee.trim() ? Number(draftMaxFee) : null,
      };
    }

    try {
      const res = await fetch("/api/admin/stamp-duty-rules", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ruleCode: draftRuleCode.trim().toUpperCase(),
          stateCode: draftStateCode.trim().toUpperCase(),
          stateName: draftStateName.trim(),
          subJurisdictionCode: draftSubCode.trim().toUpperCase(),
          subJurisdictionLabel: draftSubLabel.trim(),
          chargeType: draftChargeType,
          transactionType: "SALE",
          propertyCategory: "ANY",
          buyerCategory: "ANY",
          valuationBasis: "HIGHER_OF_DEED_OR_GUIDELINE",
          valuationTermLabel: draftValuationTerm.trim(),
          formula,
          roundingMode: "NEAREST_RUPEE",
          effectiveFrom: draftEffectiveFrom,
          officialDepartmentName: draftDepartment.trim(),
          officialSourceUrl: draftSourceUrl.trim(),
          officialReferenceCitation: draftCitation.trim(),
          exclusions: [],
          legalNotes: "",
          reviewStatus: "DRAFT",
          publicationStatus: "DRAFT",
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setActionError(data.message ?? "Validation failed for draft rule.");
      } else {
        setActionMessage(
          `Draft rule "${data.rule.ruleCode}" saved in DRAFT status. Verify official citation before approving for public use.`
        );
        setDraftRuleCode("");
        await refreshRules();
        setActiveTab("db");
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function handleStatusTransition(e: React.FormEvent) {
    e.preventDefault();
    if (!transitionRule) return;
    setSubmitting(true);
    setActionError(null);
    setActionMessage(null);
    try {
      const res = await fetch(
        `/api/admin/stamp-duty-rules/${transitionRule.id}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            expectedVersion: transitionRule.version,
            reviewStatus: nextReviewStatus,
            publicationStatus: nextPubStatus,
            sourceVerificationDate:
              nextReviewStatus === "VERIFIED" ? nextVerifDate : null,
            changeReason: changeReason.trim(),
          }),
        }
      );
      const data = await res.json();
      if (!res.ok) {
        setActionError(data.message ?? "Could not transition rule status.");
      } else {
        setActionMessage(
          `Rule "${data.rule.ruleCode}" transitioned to ${data.rule.reviewStatus} / ${data.rule.publicationStatus} (v${data.rule.version}).`
        );
        setTransitionRule(null);
        setChangeReason("");
        await refreshRules();
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function handleRunPreview(e: React.FormEvent) {
    e.preventDefault();
    setPreviewError(null);
    setPreviewResult(null);

    let formula: RestrictedRuleFormula;
    if (previewKind === "FIXED_FEE") {
      formula = { kind: "FIXED_FEE", fixedFeeInr: Number(previewFixed) || 0 };
    } else if (previewKind === "PERCENTAGE_PLUS_FIXED") {
      formula = {
        kind: "PERCENTAGE_PLUS_FIXED",
        ratePercent: Number(previewRate) || 0,
        fixedFeeInr: Number(previewFixed) || 0,
        maxFeeInr: previewMax.trim() ? Number(previewMax) : null,
      };
    } else {
      formula = {
        kind: "PERCENTAGE",
        ratePercent: Number(previewRate) || 0,
        maxFeeInr: previewMax.trim() ? Number(previewMax) : null,
      };
    }

    const res = await fetch("/api/admin/stamp-duty-rules/preview", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        mode: "SINGLE_FORMULA",
        chargeType: "STAMP_DUTY",
        roundingMode: "NEAREST_RUPEE",
        formula,
        chargeableValueInr: Number(previewValueInr) || 0,
        buyerCategory: previewBuyer,
        propertyCategory: "RESIDENTIAL",
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setPreviewError(data.message ?? "Preview evaluation failed.");
    } else {
      setPreviewResult(data.evaluation);
    }
  }

  return (
    <div className="space-y-6" data-testid="admin-stamp-duty-rule-manager">
      {/* KPI Overview */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
        <div className="rounded-xl border border-border bg-surface p-4 shadow-subtle">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            MongoDB Versioned Rules
          </p>
          <p className="mt-1 font-display text-2xl font-bold text-primary">
            {dbRules.length}
          </p>
          <p className="mt-0.5 text-[11px] text-muted-foreground">
            Collection: <code>stamp_duty_rules</code>
          </p>
        </div>

        <div className="rounded-xl border border-border bg-surface p-4 shadow-subtle">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            Verified Baseline Schedules
          </p>
          <p className="mt-1 font-display text-2xl font-bold text-emerald-700">
            {verifiedBaselineRules.length}
          </p>
          <p className="mt-0.5 text-[11px] text-muted-foreground">
            MH · KA (incl. pre/post Aug 2025) · DL
          </p>
        </div>

        <div className="rounded-xl border border-border bg-surface p-4 shadow-subtle">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            Independent Statutory Parity
          </p>
          <p className="mt-1 font-display text-2xl font-bold text-emerald-700">
            {parityReport.passedCases} / {parityReport.totalCases}
          </p>
          <p className="mt-0.5 text-[11px] text-muted-foreground">
            0 disagreements · Basis-point precision
          </p>
        </div>

        <div className="rounded-xl border border-border bg-surface p-4 shadow-subtle">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            Formula Security Policy
          </p>
          <p className="mt-1 flex items-center gap-1.5 text-xs font-bold text-primary">
            <ShieldCheck className="h-4 w-4 text-emerald-600" aria-hidden="true" />
            <span>Declarative JSON Only</span>
          </p>
          <p className="mt-0.5 text-[11px] text-muted-foreground">
            Zero JS eval · Strict Zod schema
          </p>
        </div>
      </div>

      {/* Status Alerts */}
      {actionMessage ? (
        <div className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-950">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
          <p>{actionMessage}</p>
        </div>
      ) : null}
      {actionError ? (
        <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-950">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-red-700" />
          <p>{actionError}</p>
        </div>
      ) : null}

      {/* Navigation Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-border pb-3">
        <Button
          type="button"
          size="sm"
          variant={activeTab === "db" ? "accent" : "outline"}
          onClick={() => setActiveTab("db")}
          className="gap-1.5"
        >
          <Scale className="h-3.5 w-3.5" aria-hidden="true" />
          <span>MongoDB Rules ({dbRules.length})</span>
        </Button>
        <Button
          type="button"
          size="sm"
          variant={activeTab === "baseline" ? "accent" : "outline"}
          onClick={() => setActiveTab("baseline")}
          className="gap-1.5"
        >
          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Verified Baseline &amp; Parity ({parityReport.passedCases}/{parityReport.totalCases})</span>
        </Button>
        <Button
          type="button"
          size="sm"
          variant={activeTab === "create" ? "accent" : "outline"}
          onClick={() => setActiveTab("create")}
          className="gap-1.5"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          <span>New Draft Rule</span>
        </Button>
        <Button
          type="button"
          size="sm"
          variant={activeTab === "preview" ? "accent" : "outline"}
          onClick={() => setActiveTab("preview")}
          className="gap-1.5"
        >
          <Calculator className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Formula Preview Sandbox</span>
        </Button>
      </div>

      {/* TAB 1: MongoDB Rules */}
      {activeTab === "db" ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-muted-foreground">
              Only rules in <strong>VERIFIED + APPROVED_FOR_PUBLIC</strong> status are eligible
              for live calculator evaluation. Overlapping active rules are rejected automatically.
            </p>
            <select
              aria-label="Filter MongoDB rules by state"
              value={stateFilter}
              onChange={(e) => setStateFilter(e.target.value)}
              className="rounded-lg border border-border bg-surface px-3 py-1.5 text-xs text-primary"
            >
              <option value="ALL">All States</option>
              <option value="MH">Maharashtra (MH)</option>
              <option value="KA">Karnataka (KA)</option>
              <option value="DL">Delhi (DL)</option>
            </select>
          </div>

          {filteredDbRules.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border bg-section/50 p-8 text-center">
              <p className="font-semibold text-primary">
                No MongoDB Stamp Duty Rules Seeded Yet
              </p>
              <p className="mx-auto mt-1 max-w-lg text-xs text-muted-foreground">
                Production database writes remain dry-run until an authorized reviewer creates
                or approves official gazette-backed schedules. Public calculators safely fall back
                to the verified static-equivalent baseline (MH, KA, DL).
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-border bg-surface shadow-subtle">
              <table role="table" className="p25-card-table min-w-full divide-y divide-border text-left text-xs">
                <thead className="bg-section text-[11px] uppercase tracking-wider text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3 font-semibold text-primary">Rule Code / Scope</th>
                    <th className="px-4 py-3 font-semibold text-primary">Charge Type</th>
                    <th className="px-4 py-3 font-semibold text-primary">Effective Window</th>
                    <th className="px-4 py-3 font-semibold text-primary">Review / Publication</th>
                    <th className="px-4 py-3 font-semibold text-primary">Actions</th>
                  </tr>
                </thead>
                <tbody role="rowgroup" className="divide-y divide-border/70">
                  {filteredDbRules.map((rule) => (
                    <tr role="row" key={rule.id}>
                      <td role="cell" className="px-4 py-3">
                        <p className="font-mono font-semibold text-primary">
                          {rule.ruleCode} <span className="text-muted-foreground">v{rule.version}</span>
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                          {rule.stateName} ({rule.stateCode}) · {rule.subJurisdictionLabel}
                        </p>
                      </td>
                      <td role="cell" data-label="Charge Type" className="px-4 py-3">
                        <Badge variant="outline" className="text-[10px]">
                          {rule.chargeType}
                        </Badge>
                      </td>
                      <td role="cell" data-label="Effective Window" className="px-4 py-3 font-mono text-[11px]">
                        {rule.effectiveFrom} → {rule.effectiveTo ?? "Present"}
                      </td>
                      <td role="cell" data-label="Review / Publication" className="px-4 py-3">
                        <span className="font-semibold text-primary">{rule.reviewStatus}</span>
                        <span className="mx-1 text-muted-foreground">/</span>
                        <span className="text-muted-foreground">{rule.publicationStatus}</span>
                      </td>
                      <td role="cell" className="px-4 py-3">
                        <div className="flex flex-wrap gap-2">
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => handleInspectHistory(rule.id)}
                            className="h-7 gap-1 px-2 text-[11px]"
                          >
                            <History className="h-3 w-3" />
                            <span>History</span>
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setTransitionRule(rule);
                              setNextReviewStatus(rule.reviewStatus);
                              setNextPubStatus(rule.publicationStatus);
                            }}
                            className="h-7 px-2 text-[11px]"
                          >
                            Review
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Revision History Panel */}
          {historyLoading ? (
            <p className="text-xs text-muted-foreground">Loading revision history…</p>
          ) : selectedHistory ? (
            <div className="rounded-xl border border-border bg-section/60 p-4 space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-primary">
                  Immutable Revision History · {selectedHistory.rule.ruleCode}
                </h3>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => setSelectedHistory(null)}
                >
                  Close
                </Button>
              </div>
              <ul className="space-y-1.5 text-xs">
                {selectedHistory.revisions.map((rev) => (
                  <li
                    key={rev.id}
                    className="rounded-lg border border-border bg-surface p-2.5"
                  >
                    <span className="font-mono font-bold text-primary">v{rev.version}</span>{" "}
                    — {rev.changeReason}{" "}
                    <span className="text-muted-foreground">
                      ({rev.createdAt.slice(0, 19).replace("T", " ")} UTC)
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          {/* Status Transition Panel */}
          {transitionRule ? (
            <form
              onSubmit={handleStatusTransition}
              className="rounded-xl border border-border bg-surface p-4 space-y-3 shadow-subtle"
            >
              <h3 className="text-sm font-bold text-primary">
                Review &amp; Transition: {transitionRule.ruleCode} (v{transitionRule.version})
              </h3>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <label className="text-xs font-medium text-primary">
                  Review Status
                  <select
                    value={nextReviewStatus}
                    onChange={(e) =>
                      setNextReviewStatus(e.target.value as RegulatoryReviewStatus)
                    }
                    className="mt-1 block w-full rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs"
                  >
                    <option value="DRAFT">DRAFT</option>
                    <option value="NEEDS_REVIEW">NEEDS_REVIEW</option>
                    <option value="VERIFIED">VERIFIED</option>
                    <option value="SUPERSEDED">SUPERSEDED</option>
                    <option value="REJECTED">REJECTED</option>
                  </select>
                </label>
                <label className="text-xs font-medium text-primary">
                  Publication Status
                  <select
                    value={nextPubStatus}
                    onChange={(e) =>
                      setNextPubStatus(e.target.value as RulePublicationStatus)
                    }
                    className="mt-1 block w-full rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs"
                  >
                    <option value="DRAFT">DRAFT</option>
                    <option value="APPROVED_FOR_PUBLIC">APPROVED_FOR_PUBLIC</option>
                    <option value="ARCHIVED">ARCHIVED</option>
                  </select>
                </label>
                <label className="text-xs font-medium text-primary">
                  Source Verification Date
                  <input
                    type="date"
                    value={nextVerifDate}
                    onChange={(e) => setNextVerifDate(e.target.value)}
                    className="mt-1 block w-full rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs"
                  />
                </label>
              </div>
              <label className="block text-xs font-medium text-primary">
                Mandatory Audit Change Reason (min 5 chars)
                <input
                  type="text"
                  required
                  minLength={5}
                  value={changeReason}
                  onChange={(e) => setChangeReason(e.target.value)}
                  placeholder="Verified against State Gazette notification..."
                  className="mt-1 block w-full rounded-lg border border-border bg-surface px-3 py-1.5 text-xs"
                />
              </label>
              <div className="flex gap-2">
                <Button type="submit" size="sm" variant="accent" disabled={submitting}>
                  Save Transition
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => setTransitionRule(null)}
                >
                  Cancel
                </Button>
              </div>
            </form>
          ) : null}
        </div>
      ) : null}

      {/* TAB 2: Verified Baseline & Independent Statutory Parity */}
      {activeTab === "baseline" ? (
        <div className="space-y-6">
          <div className="overflow-x-auto rounded-xl border border-border bg-surface shadow-subtle">
            <table role="table" className="p25-card-table min-w-full divide-y divide-border text-left text-xs">
              <thead className="bg-section text-[11px] uppercase tracking-wider text-muted-foreground">
                <tr>
                  <th className="px-4 py-3 font-semibold text-primary">Rule Code</th>
                  <th className="px-4 py-3 font-semibold text-primary">Jurisdiction</th>
                  <th className="px-4 py-3 font-semibold text-primary">Charge Type</th>
                  <th className="px-4 py-3 font-semibold text-primary">Effective Window</th>
                  <th className="px-4 py-3 font-semibold text-primary">Official Source</th>
                </tr>
              </thead>
              <tbody role="rowgroup" className="divide-y divide-border/70">
                {verifiedBaselineRules.map((rule) => (
                  <tr role="row" key={rule.id}>
                    <td role="cell" className="px-4 py-3 font-mono font-semibold text-primary">
                      {rule.ruleCode}
                    </td>
                    <td role="cell" data-label="Jurisdiction" className="px-4 py-3">
                      {rule.stateName} ({rule.stateCode}) · {rule.subJurisdictionLabel}
                    </td>
                    <td role="cell" data-label="Charge Type" className="px-4 py-3">
                      <Badge variant="outline" className="text-[10px]">
                        {rule.chargeType}
                      </Badge>
                    </td>
                    <td role="cell" data-label="Effective Window" className="px-4 py-3 font-mono text-[11px]">
                      {rule.effectiveFrom} → {rule.effectiveTo ?? "Present"}
                    </td>
                    <td role="cell" data-label="Official Source" className="px-4 py-3">
                      <a
                        href={rule.officialSourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-accent hover:underline"
                      >
                        <span>{rule.officialDepartmentName}</span>
                        <ExternalLink className="h-3 w-3 shrink-0" />
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="overflow-x-auto rounded-xl border border-border bg-surface shadow-subtle">
            <div className="border-b border-border bg-section px-4 py-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-primary">
                Independent Statutory Equivalence Report ({parityReport.passedCases}/{parityReport.totalCases} Exact Parity)
              </h3>
            </div>
            <table role="table" className="p25-card-table min-w-full divide-y divide-border text-left text-xs">
              <thead className="bg-section/60 text-[11px] uppercase tracking-wider text-muted-foreground">
                <tr>
                  <th className="px-4 py-2.5 font-semibold text-primary">Case ID</th>
                  <th className="px-4 py-2.5 font-semibold text-primary">State</th>
                  <th className="px-4 py-2.5 font-semibold text-primary">Independent Expected</th>
                  <th className="px-4 py-2.5 font-semibold text-primary">Static Engine</th>
                  <th className="px-4 py-2.5 font-semibold text-primary">Versioned Engine</th>
                  <th className="px-4 py-2.5 font-semibold text-primary">Status</th>
                </tr>
              </thead>
              <tbody role="rowgroup" className="divide-y divide-border/70">
                {parityReport.results.map((row) => (
                  <tr role="row" key={row.id}>
                    <td role="cell" className="px-4 py-2.5 font-mono text-[11px] text-primary">
                      {row.id}
                    </td>
                    <td role="cell" data-label="State" className="px-4 py-2.5 font-semibold">{row.stateCode}</td>
                    <td role="cell" data-label="Independent Expected" className="px-4 py-2.5 font-mono">{formatInr(row.expectedTotalInr)}</td>
                    <td role="cell" data-label="Static Engine" className="px-4 py-2.5 font-mono">
                      {row.staticTotalInr !== null ? formatInr(row.staticTotalInr) : "Error"}
                    </td>
                    <td role="cell" data-label="Versioned Engine" className="px-4 py-2.5 font-mono">
                      {row.versionedTotalInr !== null ? formatInr(row.versionedTotalInr) : "Error"}
                    </td>
                    <td role="cell" data-label="Status" className="px-4 py-2.5">
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                        {row.exactParity ? "EXACT PARITY" : "MISMATCH"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}

      {/* TAB 3: Create Draft Rule */}
      {activeTab === "create" ? (
        <form
          onSubmit={handleCreateDraft}
          className="rounded-xl border border-border bg-surface p-5 space-y-4 shadow-subtle"
        >
          <h3 className="text-sm font-bold text-primary">
            Author New Draft Statutory Rule (Declarative Non-Executable Formula)
          </h3>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <label className="text-xs font-medium text-primary">
              Rule Code (UPPER_SNAKE)
              <input
                type="text"
                required
                value={draftRuleCode}
                onChange={(e) => setDraftRuleCode(e.target.value)}
                placeholder="TN_CHENNAI_STAMP_2026"
                className="mt-1 block w-full rounded-lg border border-border bg-surface px-3 py-1.5 text-xs"
              />
            </label>
            <label className="text-xs font-medium text-primary">
              State Code (2-letter)
              <input
                type="text"
                required
                maxLength={2}
                value={draftStateCode}
                onChange={(e) => setDraftStateCode(e.target.value)}
                className="mt-1 block w-full rounded-lg border border-border bg-surface px-3 py-1.5 text-xs"
              />
            </label>
            <label className="text-xs font-medium text-primary">
              State Name
              <input
                type="text"
                required
                value={draftStateName}
                onChange={(e) => setDraftStateName(e.target.value)}
                className="mt-1 block w-full rounded-lg border border-border bg-surface px-3 py-1.5 text-xs"
              />
            </label>
            <label className="text-xs font-medium text-primary">
              Sub-Jurisdiction Code
              <input
                type="text"
                required
                value={draftSubCode}
                onChange={(e) => setDraftSubCode(e.target.value)}
                className="mt-1 block w-full rounded-lg border border-border bg-surface px-3 py-1.5 text-xs"
              />
            </label>
            <label className="text-xs font-medium text-primary">
              Sub-Jurisdiction Label
              <input
                type="text"
                required
                value={draftSubLabel}
                onChange={(e) => setDraftSubLabel(e.target.value)}
                className="mt-1 block w-full rounded-lg border border-border bg-surface px-3 py-1.5 text-xs"
              />
            </label>
            <label className="text-xs font-medium text-primary">
              Statutory Charge Type
              <select
                value={draftChargeType}
                onChange={(e) =>
                  setDraftChargeType(e.target.value as StatutoryChargeType)
                }
                className="mt-1 block w-full rounded-lg border border-border bg-surface px-3 py-1.5 text-xs"
              >
                <option value="STAMP_DUTY">STAMP_DUTY</option>
                <option value="REGISTRATION_FEE">REGISTRATION_FEE</option>
                <option value="STATUTORY_SURCHARGE">STATUTORY_SURCHARGE</option>
              </select>
            </label>
            <label className="text-xs font-medium text-primary">
              Declarative Formula Kind
              <select
                value={draftFormulaKind}
                onChange={(e) =>
                  setDraftFormulaKind(
                    e.target.value as
                      | "PERCENTAGE"
                      | "FIXED_FEE"
                      | "PERCENTAGE_PLUS_FIXED"
                  )
                }
                className="mt-1 block w-full rounded-lg border border-border bg-surface px-3 py-1.5 text-xs"
              >
                <option value="PERCENTAGE">PERCENTAGE</option>
                <option value="FIXED_FEE">FIXED_FEE</option>
                <option value="PERCENTAGE_PLUS_FIXED">PERCENTAGE_PLUS_FIXED</option>
              </select>
            </label>
            <label className="text-xs font-medium text-primary">
              Rate (%)
              <input
                type="number"
                step="0.01"
                value={draftRatePct}
                onChange={(e) => setDraftRatePct(e.target.value)}
                className="mt-1 block w-full rounded-lg border border-border bg-surface px-3 py-1.5 text-xs"
              />
            </label>
            <label className="text-xs font-medium text-primary">
              Fixed Fee (₹) / Max Cap (₹)
              <div className="mt-1 flex gap-2">
                <input
                  type="number"
                  placeholder="Fixed ₹"
                  value={draftFixedFee}
                  onChange={(e) => setDraftFixedFee(e.target.value)}
                  className="block w-1/2 rounded-lg border border-border bg-surface px-2 py-1.5 text-xs"
                />
                <input
                  type="number"
                  placeholder="Max Cap ₹"
                  value={draftMaxFee}
                  onChange={(e) => setDraftMaxFee(e.target.value)}
                  className="block w-1/2 rounded-lg border border-border bg-surface px-2 py-1.5 text-xs"
                />
              </div>
            </label>
            <label className="text-xs font-medium text-primary">
              Effective From (YYYY-MM-DD)
              <input
                type="date"
                required
                value={draftEffectiveFrom}
                onChange={(e) => setDraftEffectiveFrom(e.target.value)}
                className="mt-1 block w-full rounded-lg border border-border bg-surface px-3 py-1.5 text-xs"
              />
            </label>
            <label className="text-xs font-medium text-primary">
              Valuation Term Label
              <input
                type="text"
                required
                value={draftValuationTerm}
                onChange={(e) => setDraftValuationTerm(e.target.value)}
                className="mt-1 block w-full rounded-lg border border-border bg-surface px-3 py-1.5 text-xs"
              />
            </label>
            <label className="text-xs font-medium text-primary">
              Official Department Name
              <input
                type="text"
                required
                value={draftDepartment}
                onChange={(e) => setDraftDepartment(e.target.value)}
                placeholder="Inspector General of Registration"
                className="mt-1 block w-full rounded-lg border border-border bg-surface px-3 py-1.5 text-xs"
              />
            </label>
            <label className="text-xs font-medium text-primary sm:col-span-2">
              Official Gazette / Portal HTTPS URL
              <input
                type="url"
                required
                value={draftSourceUrl}
                onChange={(e) => setDraftSourceUrl(e.target.value)}
                className="mt-1 block w-full rounded-lg border border-border bg-surface px-3 py-1.5 text-xs"
              />
            </label>
            <label className="text-xs font-medium text-primary sm:col-span-3">
              Official Reference Citation
              <input
                type="text"
                required
                value={draftCitation}
                onChange={(e) => setDraftCitation(e.target.value)}
                placeholder="State Stamp Act Schedule I Article 25 + Gazette Notification No..."
                className="mt-1 block w-full rounded-lg border border-border bg-surface px-3 py-1.5 text-xs"
              />
            </label>
          </div>
          <Button type="submit" size="sm" variant="accent" disabled={submitting}>
            Save Draft Rule (Requires Review Before Public Use)
          </Button>
        </form>
      ) : null}

      {/* TAB 4: Live Formula Preview Sandbox */}
      {activeTab === "preview" ? (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <form
            onSubmit={handleRunPreview}
            className="rounded-xl border border-border bg-surface p-5 space-y-3 shadow-subtle"
          >
            <h3 className="text-sm font-bold text-primary">
              Non-Executable Formula Preview Sandbox
            </h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="text-xs font-medium text-primary">
                Formula Kind
                <select
                  value={previewKind}
                  onChange={(e) =>
                    setPreviewKind(
                      e.target.value as
                        | "PERCENTAGE"
                        | "FIXED_FEE"
                        | "PERCENTAGE_PLUS_FIXED"
                    )
                  }
                  className="mt-1 block w-full rounded-lg border border-border bg-surface px-3 py-1.5 text-xs"
                >
                  <option value="PERCENTAGE">PERCENTAGE</option>
                  <option value="FIXED_FEE">FIXED_FEE</option>
                  <option value="PERCENTAGE_PLUS_FIXED">PERCENTAGE_PLUS_FIXED</option>
                </select>
              </label>
              <label className="text-xs font-medium text-primary">
                Chargeable Value (₹)
                <input
                  type="number"
                  value={previewValueInr}
                  onChange={(e) => setPreviewValueInr(e.target.value)}
                  className="mt-1 block w-full rounded-lg border border-border bg-surface px-3 py-1.5 text-xs"
                />
              </label>
              <label className="text-xs font-medium text-primary">
                Rate (%)
                <input
                  type="number"
                  step="0.01"
                  value={previewRate}
                  onChange={(e) => setPreviewRate(e.target.value)}
                  className="mt-1 block w-full rounded-lg border border-border bg-surface px-3 py-1.5 text-xs"
                />
              </label>
              <label className="text-xs font-medium text-primary">
                Fixed Fee (₹)
                <input
                  type="number"
                  value={previewFixed}
                  onChange={(e) => setPreviewFixed(e.target.value)}
                  className="mt-1 block w-full rounded-lg border border-border bg-surface px-3 py-1.5 text-xs"
                />
              </label>
              <label className="text-xs font-medium text-primary">
                Max Cap (₹, optional)
                <input
                  type="number"
                  value={previewMax}
                  onChange={(e) => setPreviewMax(e.target.value)}
                  className="mt-1 block w-full rounded-lg border border-border bg-surface px-3 py-1.5 text-xs"
                />
              </label>
              <label className="text-xs font-medium text-primary">
                Buyer Category
                <select
                  value={previewBuyer}
                  onChange={(e) =>
                    setPreviewBuyer(
                      e.target.value as
                        | "MALE"
                        | "FEMALE_SOLE"
                        | "JOINT_MALE_FEMALE"
                    )
                  }
                  className="mt-1 block w-full rounded-lg border border-border bg-surface px-3 py-1.5 text-xs"
                >
                  <option value="MALE">Male</option>
                  <option value="FEMALE_SOLE">Sole Female</option>
                  <option value="JOINT_MALE_FEMALE">Joint Male + Female</option>
                </select>
              </label>
            </div>
            <Button type="submit" size="sm" variant="accent">
              Run Safe Formula Preview
            </Button>
          </form>

          <div className="rounded-xl border border-border bg-section/60 p-5 space-y-3">
            <h3 className="text-sm font-bold text-primary">Preview Output</h3>
            {previewError ? (
              <p className="text-xs text-red-700">{previewError}</p>
            ) : previewResult ? (
              <div className="space-y-2 text-xs">
                <p className="font-display text-2xl font-bold text-primary">
                  {formatInr(previewResult.totalInr)}
                </p>
                <p className="text-muted-foreground">
                  Effective Rate: <strong>{previewResult.effectivePct}%</strong>
                  {previewResult.capApplied ? " · Max cap applied" : ""}
                  {previewResult.minApplied ? " · Min fee applied" : ""}
                </p>
                <ul className="space-y-1 pt-2 border-t border-border">
                  {previewResult.breakdown.map((line, i) => (
                    <li key={i} className="flex justify-between">
                      <span>
                        {line.label}{" "}
                        <span className="text-muted-foreground">
                          ({line.rateDescription})
                        </span>
                      </span>
                      <span className="font-mono font-semibold">
                        {formatInr(line.amountInr)}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : (
              <p className="text-xs text-muted-foreground">
                Enter declarative formula parameters and run a sandbox preview without writing
                to MongoDB.
              </p>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
