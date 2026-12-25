"use client";

import * as React from "react";
import { Plus, Scale, Trash2 } from "lucide-react";
import {
  AssumptionDisclosure,
  CalculatorActionBar,
  CalculatorResetButton,
  CalculatorShell,
  HowThisWorksSection,
} from "@/components/calculators/calculator-primitives";
import {
  HorizontalComparisonBars,
  P25_CHART_COLORS,
} from "@/components/calculators/financial-charts";
import {
  compareHomeLoanOffers,
  type LoanRateType,
  type ManualLoanOfferInput,
} from "@/lib/calculators/emi-and-loan-engine";
import {
  formatIndianCompactInr,
  formatInrExact,
  parseValidatedNumber,
} from "@/lib/calculators/financial-formatters";

interface EditableOfferDraft {
  id: string;
  label: string;
  principalRaw: string;
  rateRaw: string;
  rateType: LoanRateType;
  tenureRaw: string;
  processingFeeType: "PERCENT" | "FLAT";
  processingFeeRaw: string;
  otherChargesRaw: string;
  notes: string;
}

const DEFAULT_OFFERS: EditableOfferDraft[] = [
  {
    id: "offer-1",
    label: "Offer A (Shorter Tenure)",
    principalRaw: "7500000",
    rateRaw: "8.5",
    rateType: "FLOATING",
    tenureRaw: "20",
    processingFeeType: "PERCENT",
    processingFeeRaw: "0.5",
    otherChargesRaw: "10000",
    notes: "Repo-linked floating rate quote (user-entered)",
  },
  {
    id: "offer-2",
    label: "Offer B (Lower EMI, Longer Tenure)",
    principalRaw: "7500000",
    rateRaw: "8.65",
    rateType: "FLOATING",
    tenureRaw: "25",
    processingFeeType: "FLAT",
    processingFeeRaw: "15000",
    otherChargesRaw: "10000",
    notes: "Lower monthly EMI with flat processing fee (user-entered)",
  },
];

export function HomeLoanComparisonClient() {
  const [drafts, setDrafts] = React.useState<EditableOfferDraft[]>(DEFAULT_OFFERS);
  const [showFloatingSensitivity, setShowFloatingSensitivity] = React.useState(true);
  const [mobilePairIdx, setMobilePairIdx] = React.useState<[number, number]>([0, 1]);

  const updateDraft = (id: string, patch: Partial<EditableOfferDraft>) => {
    setDrafts((prev) => prev.map((d) => (d.id === id ? { ...d, ...patch } : d)));
  };

  const addOffer = () => {
    if (drafts.length >= 4) return;
    const nextNum = drafts.length + 1;
    const letter = String.fromCharCode(64 + nextNum);
    setDrafts((prev) => [
      ...prev,
      {
        id: `offer-${Date.now()}`,
        label: `Offer ${letter} (Manual)`,
        principalRaw: prev[0]?.principalRaw ?? "7500000",
        rateRaw: "8.85",
        rateType: "FIXED",
        tenureRaw: "20",
        processingFeeType: "FLAT",
        processingFeeRaw: "25000",
        otherChargesRaw: "5000",
        notes: "Fixed-rate quote entered manually",
      },
    ]);
  };

  const removeOffer = (id: string) => {
    if (drafts.length <= 2) return;
    setDrafts((prev) => {
      const next = prev.filter((d) => d.id !== id);
      setMobilePairIdx([0, Math.min(1, next.length - 1)]);
      return next;
    });
  };

  const handleReset = () => {
    setDrafts(DEFAULT_OFFERS);
    setMobilePairIdx([0, 1]);
  };

  const validationState = React.useMemo(() => {
    const errors: string[] = [];
    const parsedInputs: ManualLoanOfferInput[] = [];

    for (const d of drafts) {
      const p = parseValidatedNumber(d.principalRaw, {
        label: `${d.label} Principal`,
        min: 100_000,
        max: 10_000_000_000,
        allowZero: false,
      });
      const r = parseValidatedNumber(d.rateRaw, {
        label: `${d.label} Interest Rate`,
        min: 0,
        max: 40,
        maxDecimals: 3,
      });
      const t = parseValidatedNumber(d.tenureRaw, {
        label: `${d.label} Tenure (Years)`,
        min: 1,
        max: 40,
        integerOnly: true,
        allowZero: false,
      });
      const pf = parseValidatedNumber(d.processingFeeRaw, {
        label: `${d.label} Processing Fee`,
        min: 0,
        max: d.processingFeeType === "PERCENT" ? 10 : 5_000_000,
        required: false,
      });
      const oc = parseValidatedNumber(d.otherChargesRaw, {
        label: `${d.label} Other Upfront Charges`,
        min: 0,
        max: 5_000_000,
        required: false,
      });

      [p.error, r.error, t.error, pf.error, oc.error].forEach((err) => {
        if (err) errors.push(err);
      });

      if (p.valid && r.valid && t.valid && p.value && r.value !== null && t.value) {
        parsedInputs.push({
          id: d.id,
          label: d.label,
          principalInr: p.value,
          annualInterestRatePct: r.value,
          rateType: d.rateType,
          tenureYears: t.value,
          processingFeeType: d.processingFeeType,
          processingFeeValue: pf.value ?? 0,
          otherUpfrontChargesInr: oc.value ?? 0,
          notes: d.notes,
        });
      }
    }

    if (errors.length > 0 || parsedInputs.length < 2) {
      return { errors, result: null };
    }

    try {
      return { errors: [], result: compareHomeLoanOffers(parsedInputs) };
    } catch (e) {
      return {
        errors: [e instanceof Error ? e.message : "Unable to compare loan offers."],
        result: null,
      };
    }
  }, [drafts]);

  const result = validationState.result;

  const summaryText = result
    ? [
        "property25 — Manual Home Loan Offer Comparison",
        ...result.offers.map(
          (o) =>
            `• ${o.label} (${o.rateType}, ${o.annualInterestRatePct}%, ${o.tenureYears} yrs): EMI ${formatInrExact(o.monthlyEmiInr)} | Total Interest ${formatInrExact(o.totalInterestInr)} | Upfront Fees ${formatInrExact(o.totalUpfrontChargesInr)} | Total Cost ${formatInrExact(o.comparableTotalCostInr)}`
        ),
        result.tradeOffHighlight ? `Trade-off Note: ${result.tradeOffHighlight}` : "",
      ]
        .filter(Boolean)
        .join("\n")
    : "";

  const mobileOfferA = result?.offers[mobilePairIdx[0]] ?? result?.offers[0] ?? null;
  const mobileOfferB = result?.offers[mobilePairIdx[1]] ?? result?.offers[1] ?? null;

  return (
    <CalculatorShell
      activeHref="/resources/home-loan-comparison"
      badge="Manual Offer Comparison"
      badgeIcon={<Scale className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />}
      breadcrumbLabel="Home Loan Comparison"
      title="Home Loan Offer Comparison Workspace"
      description="Compare 2 to 4 manually entered home loan quotes side by side across monthly EMI, total interest, upfront processing fees, and floating-rate sensitivity."
      workspaceLayout="balanced"
      inputsSlot={
        <div className="space-y-4 rounded-2xl border border-border bg-surface p-5 shadow-subtle sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-4">
            <div>
              <h2 className="font-display text-lg font-bold text-foreground">
                Your Entered Offers ({drafts.length}/4)
              </h2>
              <p className="text-xs text-muted-foreground">
                Manually enter quotes received from banks or HFCs
              </p>
            </div>
            <div className="flex items-center gap-2">
              {drafts.length < 4 ? (
                <button
                  type="button"
                  onClick={addOffer}
                  className="inline-flex h-9 items-center gap-1 rounded-[10px] bg-primary px-3 text-xs font-semibold text-white shadow-subtle transition hover:bg-primary/90"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Add Offer</span>
                </button>
              ) : null}
              <CalculatorResetButton onReset={handleReset} label="Reset" />
            </div>
          </div>

          <div className="space-y-4">
            {drafts.map((draft, idx) => (
              <div
                key={draft.id}
                className="space-y-3 rounded-xl border border-border bg-warm/35 p-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <input
                    aria-label={`Offer ${idx + 1} Label`}
                    type="text"
                    value={draft.label}
                    onChange={(e) => updateDraft(draft.id, { label: e.target.value })}
                    className="h-9 flex-1 rounded-[10px] border border-border bg-surface px-2.5 text-sm font-bold text-foreground focus:border-primary focus:outline-none"
                  />
                  {drafts.length > 2 ? (
                    <button
                      type="button"
                      aria-label={`Remove ${draft.label}`}
                      onClick={() => removeOffer(draft.id)}
                      className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border bg-surface text-muted-foreground hover:border-red-300 hover:text-red-600"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  ) : null}
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label
                      htmlFor={`${draft.id}-principal`}
                      className="text-[11px] font-semibold text-muted-foreground"
                    >
                      Principal (₹)
                    </label>
                    <input
                      id={`${draft.id}-principal`}
                      type="text"
                      inputMode="decimal"
                      value={draft.principalRaw}
                      onChange={(e) =>
                        updateDraft(draft.id, { principalRaw: e.target.value })
                      }
                      className="mt-1 h-9 w-full rounded-lg border border-border bg-surface px-2.5 text-xs font-semibold text-primary"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor={`${draft.id}-rate`}
                      className="text-[11px] font-semibold text-muted-foreground"
                    >
                      Interest Rate (% p.a.)
                    </label>
                    <input
                      id={`${draft.id}-rate`}
                      type="text"
                      inputMode="decimal"
                      value={draft.rateRaw}
                      onChange={(e) => updateDraft(draft.id, { rateRaw: e.target.value })}
                      className="mt-1 h-9 w-full rounded-lg border border-border bg-surface px-2.5 text-xs font-semibold text-primary"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor={`${draft.id}-tenure`}
                      className="text-[11px] font-semibold text-muted-foreground"
                    >
                      Tenure (Years)
                    </label>
                    <input
                      id={`${draft.id}-tenure`}
                      type="text"
                      inputMode="numeric"
                      value={draft.tenureRaw}
                      onChange={(e) => updateDraft(draft.id, { tenureRaw: e.target.value })}
                      className="mt-1 h-9 w-full rounded-lg border border-border bg-surface px-2.5 text-xs font-semibold text-primary"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor={`${draft.id}-type`}
                      className="text-[11px] font-semibold text-muted-foreground"
                    >
                      Rate Type
                    </label>
                    <select
                      id={`${draft.id}-type`}
                      value={draft.rateType}
                      onChange={(e) =>
                        updateDraft(draft.id, {
                          rateType: e.target.value as LoanRateType,
                        })
                      }
                      className="mt-1 h-9 w-full rounded-lg border border-border bg-surface px-2 text-xs font-semibold text-primary"
                    >
                      <option value="FLOATING">Floating</option>
                      <option value="FIXED">Fixed</option>
                    </select>
                  </div>
                  <div>
                    <label
                      htmlFor={`${draft.id}-fee`}
                      className="text-[11px] font-semibold text-muted-foreground"
                    >
                      Processing Fee ({draft.processingFeeType === "PERCENT" ? "%" : "₹"})
                    </label>
                    <div className="mt-1 flex gap-1">
                      <input
                        id={`${draft.id}-fee`}
                        type="text"
                        inputMode="decimal"
                        value={draft.processingFeeRaw}
                        onChange={(e) =>
                          updateDraft(draft.id, { processingFeeRaw: e.target.value })
                        }
                        className="h-9 min-w-0 flex-1 rounded-lg border border-border bg-surface px-2 text-xs font-semibold text-primary"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          updateDraft(draft.id, {
                            processingFeeType:
                              draft.processingFeeType === "PERCENT" ? "FLAT" : "PERCENT",
                          })
                        }
                        className="h-9 rounded-lg border border-border bg-surface px-2 text-[11px] font-bold text-accent"
                      >
                        {draft.processingFeeType === "PERCENT" ? "%" : "₹"}
                      </button>
                    </div>
                  </div>
                  <div>
                    <label
                      htmlFor={`${draft.id}-other`}
                      className="text-[11px] font-semibold text-muted-foreground"
                    >
                      Other Upfront Fees (₹)
                    </label>
                    <input
                      id={`${draft.id}-other`}
                      type="text"
                      inputMode="decimal"
                      value={draft.otherChargesRaw}
                      onChange={(e) =>
                        updateDraft(draft.id, { otherChargesRaw: e.target.value })
                      }
                      className="mt-1 h-9 w-full rounded-lg border border-border bg-surface px-2.5 text-xs font-semibold text-primary"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      }
      resultsSlot={
        result ? (
          <div className="space-y-6 rounded-2xl border border-border bg-surface p-5 shadow-subtle sm:p-7">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="inline-flex rounded-full border border-border bg-secondary-subtle px-2.5 py-0.5 text-[11px] font-semibold text-supporting">
                  User-Entered Manual Comparison (Not Live Bank Quotes)
                </span>
                <h2 className="mt-2 font-display text-xl font-bold text-foreground">
                  Side-by-Side Offer Breakdown
                </h2>
              </div>
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-primary">
                <input
                  type="checkbox"
                  checked={showFloatingSensitivity}
                  onChange={(e) => setShowFloatingSensitivity(e.target.checked)}
                  className="h-4 w-4 accent-accent"
                />
                <span>Show Hypothetical ±0.5% / +1% Floating Sensitivity</span>
              </label>
            </div>

            {/* Trade-Off Highlight (Never claims lowest EMI is best!) */}
            {result.tradeOffHighlight ? (
              <AssumptionDisclosure title="EMI vs Total Cost Trade-Off" tone="amber">
                <p>{result.tradeOffHighlight}</p>
              </AssumptionDisclosure>
            ) : null}

            {/* Desktop Side-by-Side Comparison Table */}
            <div className="hidden overflow-x-auto rounded-xl border border-border md:block">
              <table className="min-w-full divide-y divide-border text-left text-xs sm:text-sm">
                <thead className="bg-section text-[11px] uppercase tracking-wider text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3 font-semibold text-primary">Metric</th>
                    {result.offers.map((offer) => (
                      <th key={offer.id} className="px-4 py-3 font-semibold text-primary">
                        <div>{offer.label}</div>
                        <span className="mt-0.5 inline-block text-[10px] font-medium text-muted-foreground">
                          {offer.rateType} · {offer.annualInterestRatePct}% · {offer.tenureYears}y
                        </span>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/70">
                  <tr>
                    <td className="px-4 py-2.5 font-semibold text-primary">Monthly EMI</td>
                    {result.offers.map((o) => (
                      <td
                        key={o.id}
                        data-testid={`compare-emi-${o.id}`}
                        className="px-4 py-2.5 font-display text-base font-bold text-primary"
                      >
                        {formatInrExact(o.monthlyEmiInr)}
                        {o.id === result.lowestEmiOfferId ? (
                          <span className="ml-1.5 inline-block rounded bg-secondary-subtle px-1.5 py-0.5 text-[10px] font-semibold text-supporting">
                            Lowest EMI
                          </span>
                        ) : null}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="px-4 py-2.5 font-medium text-foreground">Loan Principal</td>
                    {result.offers.map((o) => (
                      <td key={o.id} className="px-4 py-2.5 tabular-nums">
                        {formatIndianCompactInr(o.principalInr)}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="px-4 py-2.5 font-medium text-foreground">Total Interest</td>
                    {result.offers.map((o) => (
                      <td key={o.id} className="px-4 py-2.5 font-semibold text-slate-blue-700 tabular-nums">
                        {formatInrExact(o.totalInterestInr)}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="px-4 py-2.5 font-medium text-foreground">Upfront Fees</td>
                    {result.offers.map((o) => (
                      <td key={o.id} className="px-4 py-2.5 tabular-nums">
                        {formatInrExact(o.totalUpfrontChargesInr)}
                      </td>
                    ))}
                  </tr>
                  <tr className="bg-warm/45">
                    <td className="px-4 py-3 font-bold text-foreground">
                      Comparable Total Cost
                    </td>
                    {result.offers.map((o) => (
                      <td key={o.id} className="px-4 py-3 font-display font-bold text-foreground tabular-nums">
                        {formatInrExact(o.comparableTotalCostInr)}
                        {o.id === result.lowestTotalCostOfferId ? (
                          <span className="ml-1.5 inline-block rounded border border-primary/25 bg-primary/10 px-1.5 py-0.5 text-[10px] font-semibold text-primary">
                            Lowest Total
                          </span>
                        ) : null}
                      </td>
                    ))}
                  </tr>
                  {showFloatingSensitivity ? (
                    <tr>
                      <td className="px-4 py-2.5 font-medium text-foreground">
                        Hypothetical +1% EMI
                      </td>
                      {result.offers.map((o) => (
                        <td key={o.id} className="px-4 py-2.5 text-xs text-muted-foreground tabular-nums">
                          {o.floatingSensitivity
                            ? `${formatInrExact(o.floatingSensitivity.plusOnePctEmiInr)} /mo`
                            : "Fixed rate entered"}
                        </td>
                      ))}
                    </tr>
                  ) : null}
                </tbody>
              </table>
            </div>

            {/* Mobile-First Controlled 2-Offer Comparison View */}
            {mobileOfferA && mobileOfferB ? (
              <div className="space-y-3 md:hidden">
                {result.offers.length > 2 ? (
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      aria-label="Mobile Offer A"
                      value={mobilePairIdx[0]}
                      onChange={(e) =>
                        setMobilePairIdx([Number(e.target.value), mobilePairIdx[1]])
                      }
                      className="h-9 rounded-lg border border-border bg-section px-2 text-xs font-semibold text-primary"
                    >
                      {result.offers.map((o, i) => (
                        <option key={o.id} value={i}>
                          {o.label}
                        </option>
                      ))}
                    </select>
                    <select
                      aria-label="Mobile Offer B"
                      value={mobilePairIdx[1]}
                      onChange={(e) =>
                        setMobilePairIdx([mobilePairIdx[0], Number(e.target.value)])
                      }
                      className="h-9 rounded-lg border border-border bg-section px-2 text-xs font-semibold text-primary"
                    >
                      {result.offers.map((o, i) => (
                        <option key={o.id} value={i}>
                          {o.label}
                        </option>
                      ))}
                    </select>
                  </div>
                ) : null}

                <div className="grid grid-cols-2 gap-3">
                  {[mobileOfferA, mobileOfferB].map((o) => (
                    <div
                      key={o.id}
                      className="space-y-2 rounded-xl border border-border bg-section/60 p-3 text-xs"
                    >
                      <p className="font-display text-sm font-bold text-primary">{o.label}</p>
                      <p className="text-[11px] text-muted-foreground">
                        {o.rateType} · {o.annualInterestRatePct}% · {o.tenureYears} yrs
                      </p>
                      <div className="border-t border-border pt-2">
                        <p className="text-[10px] uppercase text-muted-foreground">Monthly EMI</p>
                        <p className="font-display text-base font-bold text-primary">
                          {formatInrExact(o.monthlyEmiInr)}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] uppercase text-muted-foreground">
                          Total Interest
                        </p>
                        <p className="font-semibold text-amber-700">
                          {formatInrExact(o.totalInterestInr)}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] uppercase text-muted-foreground">
                          Upfront Fees
                        </p>
                        <p className="font-semibold text-primary">
                          {formatInrExact(o.totalUpfrontChargesInr)}
                        </p>
                      </div>
                      <div className="border-t border-border pt-2">
                        <p className="text-[10px] uppercase text-muted-foreground">
                          Total Cost
                        </p>
                        <p className="font-display font-bold text-primary">
                          {formatInrExact(o.comparableTotalCostInr)}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}

            {/* Visual Comparison Bars */}
            <HorizontalComparisonBars
              title="Comparable Total Cost Across Entered Offers"
              items={result.offers.map((o) => ({
                id: o.id,
                label: `${o.label} (${o.annualInterestRatePct}% · ${o.tenureYears} yrs)`,
                value: o.comparableTotalCostInr,
                displayValue: formatInrExact(o.comparableTotalCostInr),
                sublabel: `EMI: ${formatInrExact(o.monthlyEmiInr)}/mo · Interest: ${formatIndianCompactInr(o.totalInterestInr)} · Fees: ${formatInrExact(o.totalUpfrontChargesInr)}`,
                colorHex:
                  o.id === result.lowestTotalCostOfferId
                    ? P25_CHART_COLORS.primary
                    : P25_CHART_COLORS.secondary,
              }))}
            />

            <AssumptionDisclosure title="Manual Offers & Floating-Rate Disclosure">
              <p>{result.disclaimer}</p>
            </AssumptionDisclosure>

            <CalculatorActionBar summaryText={summaryText} allowShareLink={false} />
          </div>
        ) : (
          <div className="rounded-2xl border border-red-200 bg-red-50/70 p-6 text-xs text-red-900">
            <p className="font-bold">Please fix offer inputs to compare:</p>
            <ul className="mt-2 list-disc pl-4">
              {validationState.errors.map((err, i) => (
                <li key={i}>{err}</li>
              ))}
            </ul>
          </div>
        )
      }
    >
      <HowThisWorksSection
        heading="Fixed vs Floating Home Loans & Trade-Offs"
        items={[
          {
            title: "Fixed Interest Rate",
            body: "Maintains a constant nominal rate for the fixed period, offering predictable monthly EMIs—often priced slightly higher initially and may carry prepayment charges.",
          },
          {
            title: "Floating (Repo-Linked) Rate",
            body: "Resets periodically with RBI repo/external benchmarks. Calculations assume your entered rate stays unchanged; use the hypothetical +1% sensitivity row to stress-test cash flow.",
          },
          {
            title: "Why Lowest EMI Isn't Always Cheapest",
            body: "Stretching tenure from 20 to 25 years lowers monthly EMI but can add tens of lakhs in extra interest—always evaluate total cost alongside monthly comfort.",
          },
        ]}
        limitationNote="property25 does not originate home loans or publish unverified bank rates. Verify sanction letters, Key Fact Statements (KFS), and exact APR directly with regulated lenders."
      />
    </CalculatorShell>
  );
}
