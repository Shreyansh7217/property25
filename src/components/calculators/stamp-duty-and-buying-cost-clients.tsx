"use client";

import * as React from "react";
import {
  AlertTriangle,
  ExternalLink,
  FileSpreadsheet,
  ShieldCheck,
} from "lucide-react";
import {
  AssumptionDisclosure,
  CalculationErrorState,
  CalculatorActionBar,
  CalculatorResetButton,
  CalculatorShell,
  HowThisWorksSection,
  NumericFieldWithSlider,
  type PropertyPrefillContext,
} from "@/components/calculators/calculator-primitives";
import { HorizontalComparisonBars } from "@/components/calculators/financial-charts";
import {
  formatIndianCompactInr,
  formatInrExact,
  parseValidatedNumber,
} from "@/lib/calculators/financial-formatters";
import {
  calculatePropertyBuyingCost,
  calculateStampDutyAndRegistration,
  STAMP_DUTY_JURISDICTION_REGISTRY,
  type BuyerOwnershipCategory,
  type CostItemSourceTag,
  type StampDutyPropertyCategory,
} from "@/lib/calculators/stamp-duty-rules";

const VERIFIED_STATES = STAMP_DUTY_JURISDICTION_REGISTRY.filter(
  (j) => j.reviewStatus === "VERIFIED"
);
const PENDING_STATES = STAMP_DUTY_JURISDICTION_REGISTRY.filter(
  (j) => j.reviewStatus === "PENDING_OFFICIAL_VERIFICATION"
);

// ---------------------------------------------------------------------------
// PHASES 16–20 — VERIFIED STATE STAMP DUTY & REGISTRATION ESTIMATOR
// ---------------------------------------------------------------------------

export function StampDutyCalculatorClient({
  initialPrefill,
}: {
  initialPrefill?: PropertyPrefillContext | null;
}) {
  const initialStateCode =
    initialPrefill?.stateCode &&
    STAMP_DUTY_JURISDICTION_REGISTRY.some((j) => j.stateCode === initialPrefill.stateCode)
      ? initialPrefill.stateCode
      : "KA";

  const [stateCode, setStateCode] = React.useState(initialStateCode);
  const [subCode, setSubCode] = React.useState<string>("URBAN_CORPORATION");
  const [buyerCategory, setBuyerCategory] =
    React.useState<BuyerOwnershipCategory>("MALE");
  const [propertyCategory, setPropertyCategory] =
    React.useState<StampDutyPropertyCategory>("RESIDENTIAL");
  const [txValueRaw, setTxValueRaw] = React.useState(
    initialPrefill?.priceInr && initialPrefill.priceInr > 0
      ? String(Math.round(initialPrefill.priceInr))
      : "10000000"
  );
  const [guidelineRaw, setGuidelineRaw] = React.useState("");

  // Optional user manual mode when jurisdiction is pending verification
  const [manualModeEnabled, setManualModeEnabled] = React.useState(false);
  const [manualStampPctRaw, setManualStampPctRaw] = React.useState("");
  const [manualRegPctRaw, setManualRegPctRaw] = React.useState("");

  const activeJurisdiction = React.useMemo(
    () =>
      STAMP_DUTY_JURISDICTION_REGISTRY.find((j) => j.stateCode === stateCode) ??
      VERIFIED_STATES[0]!,
    [stateCode]
  );

  React.useEffect(() => {
    const firstSub = activeJurisdiction.subJurisdictions[0]?.code ?? "";
    setSubCode(firstSub);
    if (activeJurisdiction.reviewStatus === "VERIFIED") {
      setManualModeEnabled(false);
    }
  }, [activeJurisdiction]);

  const pTxVal = React.useMemo(
    () =>
      parseValidatedNumber(txValueRaw, {
        label: "Transaction / Agreement Value",
        min: 50_000,
        max: 10_000_000_000,
        allowZero: false,
      }),
    [txValueRaw]
  );

  const pGuideVal = React.useMemo(
    () =>
      guidelineRaw.trim() === ""
        ? { valid: true, value: null, error: null }
        : parseValidatedNumber(guidelineRaw, {
            label: activeJurisdiction.valuationTermLabel,
            min: 0,
            max: 10_000_000_000,
          }),
    [guidelineRaw, activeJurisdiction.valuationTermLabel]
  );

  const pManualStamp = React.useMemo(
    () =>
      manualStampPctRaw.trim() === ""
        ? { valid: true, value: null, error: null }
        : parseValidatedNumber(manualStampPctRaw, {
            label: "Manual Stamp Duty %",
            min: 0,
            max: 25,
            maxDecimals: 2,
          }),
    [manualStampPctRaw]
  );

  const pManualReg = React.useMemo(
    () =>
      manualRegPctRaw.trim() === ""
        ? { valid: true, value: null, error: null }
        : parseValidatedNumber(manualRegPctRaw, {
            label: "Manual Registration Fee %",
            min: 0,
            max: 10,
            maxDecimals: 2,
          }),
    [manualRegPctRaw]
  );

  const errors = [pTxVal.error, pGuideVal.error, pManualStamp.error, pManualReg.error].filter(
    (e): e is string => Boolean(e)
  );

  const result = React.useMemo(() => {
    if (!pTxVal.valid || !pGuideVal.valid || !pTxVal.value) return null;
    try {
      return calculateStampDutyAndRegistration({
        stateCode,
        subJurisdictionCode: subCode,
        transactionValueInr: pTxVal.value,
        guidelineValueInr: pGuideVal.value,
        buyerCategory,
        propertyCategory,
      });
    } catch {
      return null;
    }
  }, [stateCode, subCode, pTxVal, pGuideVal, buyerCategory, propertyCategory]);

  const manualComputed = React.useMemo(() => {
    if (!manualModeEnabled || !result || pManualStamp.value === null) return null;
    const base = result.chargeableValueInr;
    const stamp = Math.round((base * pManualStamp.value) / 100);
    const reg =
      pManualReg.value !== null ? Math.round((base * pManualReg.value) / 100) : null;
    return {
      stamp,
      reg,
      total: stamp + (reg ?? 0),
    };
  }, [manualModeEnabled, result, pManualStamp.value, pManualReg.value]);

  const handleReset = () => {
    setStateCode("KA");
    setSubCode("URBAN_CORPORATION");
    setBuyerCategory("MALE");
    setPropertyCategory("RESIDENTIAL");
    setTxValueRaw("10000000");
    setGuidelineRaw("");
    setManualModeEnabled(false);
    setManualStampPctRaw("");
    setManualRegPctRaw("");
  };

  const summaryText =
    result && result.status === "OFFICIAL_RULE_ESTIMATE"
      ? `property25 — Stamp Duty & Registration Estimate (${result.jurisdiction.stateName})\nChargeable Value: ${formatInrExact(result.chargeableValueInr)}\nEstimated Stamp Duty (${result.stampDutyEffectivePct}%): ${formatInrExact(result.stampDutyTotalInr ?? 0)}\nEstimated Registration Fee: ${formatInrExact(result.registrationFeeInr ?? 0)}\nTotal Statutory Estimate: ${formatInrExact(result.totalStatutoryEstimateInr ?? 0)}\nSource: ${result.jurisdiction.officialSourceUrl}\nLast Verified: ${result.jurisdiction.lastVerifiedDate}`
      : "";

  return (
    <CalculatorShell
      activeHref="/resources/stamp-duty-calculator"
      badge="Verified Statutory Rules"
      badgeIcon={<ShieldCheck className="h-3.5 w-3.5 text-accent" aria-hidden="true" />}
      breadcrumbLabel="Stamp Duty Estimator"
      title="State-Wise Stamp Duty & Registration Fee Estimator"
      description="Estimate Indian property stamp duty and registration fees strictly for jurisdictions with verified official government rules, source citations, and valuation disclosures."
      prefill={initialPrefill}
      onClearPrefill={handleReset}
      inputsSlot={
        <div className="space-y-5 rounded-2xl border border-border bg-surface p-5 shadow-subtle sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
            <div>
              <h2 className="font-display text-lg font-bold text-foreground">
                Jurisdiction &amp; Deed Details
              </h2>
              <p className="text-xs text-muted-foreground">
                Only verified state rules calculate official estimates
              </p>
            </div>
            <CalculatorResetButton onReset={handleReset} />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="sd-state"
              className="block text-xs font-semibold uppercase tracking-wider text-primary"
            >
              State / Union Territory
            </label>
            <select
              id="sd-state"
              value={stateCode}
              onChange={(e) => setStateCode(e.target.value)}
              className="h-11 w-full rounded-xl border border-border bg-surface px-3 text-sm font-semibold text-primary focus:border-accent focus:outline-none focus:ring-2 focus:ring-ring/20"
            >
              <optgroup label="Verified Official Rules Enabled (3)">
                {VERIFIED_STATES.map((s) => (
                  <option key={s.stateCode} value={s.stateCode}>
                    {s.stateName} — Verified Official Rule
                  </option>
                ))}
              </optgroup>
              <optgroup label="Pending Official Verification (Manual Entry Only)">
                {PENDING_STATES.map((s) => (
                  <option key={s.stateCode} value={s.stateCode}>
                    {s.stateName} — Official Rule Pending
                  </option>
                ))}
              </optgroup>
            </select>
          </div>

          {activeJurisdiction.subJurisdictions.length > 0 ? (
            <div className="space-y-1.5">
              <label
                htmlFor="sd-sub-jurisdiction"
                className="block text-xs font-semibold uppercase tracking-wider text-primary"
              >
                Municipal / Area Jurisdiction
              </label>
              <select
                id="sd-sub-jurisdiction"
                value={subCode}
                onChange={(e) => setSubCode(e.target.value)}
                className="h-11 w-full rounded-xl border border-border bg-surface px-3 text-sm font-medium text-primary focus:border-accent focus:outline-none focus:ring-2 focus:ring-ring/20"
              >
                {activeJurisdiction.subJurisdictions.map((sub) => (
                  <option key={sub.code} value={sub.code}>
                    {sub.label}
                  </option>
                ))}
              </select>
            </div>
          ) : null}

          {activeJurisdiction.supportsPropertyCategory ? (
            <div className="space-y-1.5">
              <span className="block text-xs font-semibold uppercase tracking-wider text-primary">
                Property Category
              </span>
              <div className="grid grid-cols-2 gap-2">
                {(["RESIDENTIAL", "COMMERCIAL"] as const).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    aria-pressed={propertyCategory === cat}
                    onClick={() => setPropertyCategory(cat)}
                    className={`h-10 rounded-xl border text-xs font-semibold transition ${
                      propertyCategory === cat
                        ? "border-primary bg-primary text-white"
                        : "border-border bg-section text-muted-foreground hover:text-primary"
                    }`}
                  >
                    {cat === "RESIDENTIAL" ? "Residential" : "Commercial"}
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          {activeJurisdiction.supportsBuyerGender ? (
            <div className="space-y-1.5">
              <span className="block text-xs font-semibold uppercase tracking-wider text-primary">
                Buyer / Ownership Category
              </span>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                {(
                  [
                    { value: "MALE", label: "Male / Standard" },
                    { value: "FEMALE_SOLE", label: "Sole Female" },
                    { value: "JOINT_MALE_FEMALE", label: "Joint (M + F)" },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    aria-pressed={buyerCategory === opt.value}
                    onClick={() => setBuyerCategory(opt.value)}
                    className={`h-10 rounded-xl border px-2 text-xs font-semibold transition ${
                      buyerCategory === opt.value
                        ? "border-primary bg-primary text-white"
                        : "border-border bg-section text-muted-foreground hover:text-primary"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          <NumericFieldWithSlider
            id="sd-tx-value"
            label="Transaction / Agreement Value"
            rawValue={txValueRaw}
            onRawChange={setTxValueRaw}
            numericValue={pTxVal.value}
            prefix="₹"
            sliderMin={500_000}
            sliderMax={100_000_000}
            sliderStep={100_000}
            sliderMinLabel="₹5 Lakh"
            sliderMaxLabel="₹10 Cr"
            compactDisplayMode="INR_COMPACT"
            error={pTxVal.error}
          />

          <NumericFieldWithSlider
            id="sd-guideline-value"
            label={`Optional: ${activeJurisdiction.valuationTermLabel}`}
            rawValue={guidelineRaw}
            onRawChange={setGuidelineRaw}
            numericValue={pGuideVal.value}
            prefix="₹"
            sliderMin={0}
            sliderMax={100_000_000}
            sliderStep={100_000}
            sliderMinLabel="₹0"
            sliderMaxLabel="₹10 Cr"
            compactDisplayMode="INR_COMPACT"
            showSlider={false}
            error={pGuideVal.error}
            helperText="We never invent government circle rates. If you know the notified value from your state portal, enter it here—statutory duty applies on the higher of deed value or notified value."
          />
        </div>
      }
      resultsSlot={
        errors.length > 0 ? (
          <CalculationErrorState messages={errors} onReset={handleReset} />
        ) : result && result.status === "OFFICIAL_RULE_ESTIMATE" ? (
          <div className="space-y-6 rounded-2xl border border-border bg-surface p-5 shadow-subtle sm:p-7">
            <div className="rounded-2xl bg-inverse p-5 text-inverse-foreground shadow-subtle sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-inverse-foreground/90">
                  Estimated Statutory Government Charges ({result.jurisdiction.stateName})
                </p>
                <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-200">
                  Verified Official Rule
                </span>
              </div>
              <p
                data-testid="stamp-duty-total"
                className="mt-2 font-display text-3xl font-bold text-white sm:text-4xl"
              >
                {formatInrExact(result.totalStatutoryEstimateInr ?? 0)}
              </p>
              <p className="mt-1 text-xs text-slate-300">
                Computed on chargeable value of {formatInrExact(result.chargeableValueInr)} (
                {formatIndianCompactInr(result.chargeableValueInr)})
              </p>
            </div>

            {result.valuationWarning ? (
              <AssumptionDisclosure title="Chargeable Valuation Notice" tone="amber">
                <p>{result.valuationWarning}</p>
              </AssumptionDisclosure>
            ) : null}

            {/* Separate Stamp Duty & Registration Cards */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-border bg-section p-4">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Stamp Duty Estimate
                </p>
                <p
                  data-testid="stamp-duty-amount"
                  className="mt-1 font-display text-2xl font-bold text-primary"
                >
                  {formatInrExact(result.stampDutyTotalInr ?? 0)}
                </p>
                <p className="mt-0.5 text-xs font-medium text-accent">
                  Effective {result.stampDutyEffectivePct}% of chargeable value
                </p>
                <ul className="mt-3 space-y-1.5 border-t border-border pt-2.5 text-xs">
                  {result.stampDutyBreakdown.map((line) => (
                    <li
                      key={line.label}
                      className="flex items-start justify-between gap-2"
                    >
                      <span className="text-muted-foreground">
                        {line.label}{" "}
                        <span className="text-[11px]">({line.rateDescription})</span>
                      </span>
                      <span className="shrink-0 font-semibold text-primary">
                        {formatInrExact(line.amountInr)}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-xl border border-border bg-section p-4">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Registration Fee Estimate (Separate)
                </p>
                <p
                  data-testid="registration-fee-amount"
                  className="mt-1 font-display text-2xl font-bold text-primary"
                >
                  {formatInrExact(result.registrationFeeInr ?? 0)}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                  {result.registrationFeeBasis}
                </p>
                {result.registrationCapApplied ? (
                  <p className="mt-2 inline-flex rounded-md bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-900">
                    Statutory ₹30,000 Maximum Cap Applied
                  </p>
                ) : null}
              </div>
            </div>

            {/* Source, Effective Date, Conditions & Exclusions */}
            <div className="space-y-3 rounded-xl border border-border bg-section/60 p-4 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-semibold text-primary">Official Rule Citation &amp; Conditions</p>
                {result.jurisdiction.officialSourceUrl ? (
                  <a
                    href={result.jurisdiction.officialSourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-semibold text-accent hover:underline"
                  >
                    <span>Verify on Official Portal</span>
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </a>
                ) : null}
              </div>

              <dl className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <div>
                  <dt className="text-[11px] text-muted-foreground">Authority</dt>
                  <dd className="font-medium text-primary">
                    {result.jurisdiction.officialDepartmentName}
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] text-muted-foreground">Last Verified Date</dt>
                  <dd className="font-medium text-primary">
                    {result.jurisdiction.lastVerifiedDate}
                  </dd>
                </div>
                <div className="sm:col-span-2">
                  <dt className="text-[11px] text-muted-foreground">Rule Effective Dates</dt>
                  <dd className="font-medium text-primary">
                    {result.jurisdiction.effectiveDateNote}
                  </dd>
                </div>
              </dl>

              <div className="border-t border-border pt-2.5">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Conditions Applied
                </p>
                <ul className="mt-1 list-disc space-y-0.5 pl-4 text-primary">
                  {result.conditionsUsed.map((c) => (
                    <li key={c}>{c}</li>
                  ))}
                </ul>
              </div>

              <div className="border-t border-border pt-2.5">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Not Included in This Estimate
                </p>
                <ul className="mt-1 list-disc space-y-0.5 pl-4 text-muted-foreground">
                  {result.jurisdiction.notIncludedItems.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            </div>

            <AssumptionDisclosure title="Statutory Estimate Disclaimer">
              <p>{result.disclaimer}</p>
            </AssumptionDisclosure>

            <CalculatorActionBar summaryText={summaryText} allowShareLink={false} />
          </div>
        ) : result ? (
          /* HONEST UNAVAILABLE STATE FOR UNVERIFIED JURISDICTIONS */
          <div
            data-testid="stamp-duty-unavailable-state"
            className="space-y-5 rounded-2xl border border-amber-200 bg-surface p-5 shadow-subtle sm:p-7"
          >
            <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50/80 p-4">
              <AlertTriangle
                className="mt-0.5 h-5 w-5 shrink-0 text-amber-700"
                aria-hidden="true"
              />
              <div className="space-y-1.5 text-xs leading-relaxed text-amber-950">
                <p className="font-display text-base font-bold">
                  Official Rule Pending Verification for {result.jurisdiction.stateName}
                </p>
                <p>{result.jurisdiction.legalSummary}</p>
                <p className="font-semibold">
                  Statutory charges are NOT assumed to be ₹0. Please confirm current rates directly with the {result.jurisdiction.stateName} Stamp &amp; Registration Department.
                </p>
              </div>
            </div>

            {/* Optional User Manual Rate Entry Mode */}
            <div className="rounded-xl border border-border bg-section/60 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-bold text-primary">
                    Optional Manual Rate Entry (User-Entered Only)
                  </p>
                  <p className="text-xs text-muted-foreground">
                    If you already checked your Sub-Registrar schedule, enter percentages below for quick arithmetic.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setManualModeEnabled((v) => !v)}
                  className="rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-semibold text-primary hover:border-accent hover:text-accent"
                >
                  {manualModeEnabled ? "Hide Manual Mode" : "Enter Rates Manually"}
                </button>
              </div>

              {manualModeEnabled ? (
                <div className="mt-4 space-y-4 border-t border-border pt-4">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <NumericFieldWithSlider
                      id="sd-manual-stamp"
                      label="Your Entered Stamp Duty (%)"
                      rawValue={manualStampPctRaw}
                      onRawChange={setManualStampPctRaw}
                      numericValue={pManualStamp.value}
                      suffix="%"
                      sliderMin={0}
                      sliderMax={15}
                      sliderStep={0.5}
                      sliderMinLabel="0%"
                      sliderMaxLabel="15%"
                      showSlider={false}
                      error={pManualStamp.error}
                    />
                    <NumericFieldWithSlider
                      id="sd-manual-reg"
                      label="Your Entered Registration Fee (%)"
                      rawValue={manualRegPctRaw}
                      onRawChange={setManualRegPctRaw}
                      numericValue={pManualReg.value}
                      suffix="%"
                      sliderMin={0}
                      sliderMax={5}
                      sliderStep={0.25}
                      sliderMinLabel="0%"
                      sliderMaxLabel="5%"
                      showSlider={false}
                      error={pManualReg.error}
                    />
                  </div>
                  {manualComputed ? (
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                      <div className="rounded-xl border border-border bg-surface p-3">
                        <p className="text-[11px] text-muted-foreground">
                          Manual Stamp Duty
                        </p>
                        <p className="mt-0.5 font-display text-base font-bold text-primary">
                          {formatInrExact(manualComputed.stamp)}
                        </p>
                      </div>
                      <div className="rounded-xl border border-border bg-surface p-3">
                        <p className="text-[11px] text-muted-foreground">
                          Manual Registration
                        </p>
                        <p className="mt-0.5 font-display text-base font-bold text-primary">
                          {manualComputed.reg !== null
                            ? formatInrExact(manualComputed.reg)
                            : "Not entered"}
                        </p>
                      </div>
                      <div className="rounded-xl border border-border bg-surface p-3">
                        <p className="text-[11px] text-muted-foreground">
                          Manual Combined Estimate
                        </p>
                        <p className="mt-0.5 font-display text-base font-bold text-accent">
                          {formatInrExact(manualComputed.total)}
                        </p>
                      </div>
                    </div>
                  ) : null}
                </div>
              ) : null}
            </div>
          </div>
        ) : null
      }
    >
      <HowThisWorksSection
        heading="How Indian Stamp Duty & Registration Charges Work"
        items={[
          {
            title: "Higher of Deed or Guideline Value",
            body: "Indian states compute statutory duty on whichever is higher: your declared agreement price or the government-notified Ready Reckoner / Guidance Value / Circle Rate.",
          },
          {
            title: "Separate Registration Fee Rules",
            body: "Registration fees are governed by separate state fee tables and may carry ceilings (e.g., Maharashtra's ₹30,000 cap) or flat percentages (e.g., Karnataka's 2% revised effective Aug 31, 2025).",
          },
          {
            title: "Zero Fabricated State Rates",
            body: "Jurisdictions pending official verification are never backfilled with guessed percentages. We enable official calculation only after checking state department schedules.",
          },
        ]}
        limitationNote="Statutory levies change by state gazette notifications and municipal boundaries. Always verify payable amounts on the official State Registration Portal or with a property advocate before executing a sale deed."
      />
    </CalculatorShell>
  );
}

// ---------------------------------------------------------------------------
// PHASE 15 — COMPLETE PROPERTY BUYING COST BREAKDOWN
// ---------------------------------------------------------------------------

function SourceTagBadge({ tag }: { tag: CostItemSourceTag }) {
  const styles: Record<CostItemSourceTag, { label: string; cls: string }> = {
    PROPERTY_VALUE: {
      label: "Base Value",
      cls: "bg-slate-100 text-slate-700 border-slate-200",
    },
    OFFICIAL_RULE_ESTIMATE: {
      label: "Official Rule",
      cls: "bg-emerald-50 text-emerald-800 border-emerald-200",
    },
    USER_ENTERED: {
      label: "User-Entered",
      cls: "bg-blue-50 text-blue-800 border-blue-200",
    },
    UNAVAILABLE: {
      label: "Pending Rule",
      cls: "bg-amber-50 text-amber-800 border-amber-200",
    },
  };
  const meta = styles[tag];
  return (
    <span
      className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] font-semibold ${meta.cls}`}
    >
      {meta.label}
    </span>
  );
}

export function BuyingCostCalculatorClient({
  initialPrefill,
}: {
  initialPrefill?: PropertyPrefillContext | null;
}) {
  const prefillPrice =
    initialPrefill?.priceInr && initialPrefill.priceInr > 0
      ? Math.round(initialPrefill.priceInr)
      : 10_000_000;

  const initialState =
    initialPrefill?.stateCode &&
    STAMP_DUTY_JURISDICTION_REGISTRY.some((j) => j.stateCode === initialPrefill.stateCode)
      ? initialPrefill.stateCode
      : "KA";

  const [priceRaw, setPriceRaw] = React.useState(String(prefillPrice));
  const [stateCode, setStateCode] = React.useState(initialState);
  const [subCode, setSubCode] = React.useState("URBAN_CORPORATION");
  const [buyerCategory, setBuyerCategory] =
    React.useState<BuyerOwnershipCategory>("MALE");
  const [loanRaw, setLoanRaw] = React.useState(String(Math.round(prefillPrice * 0.8)));
  const [brokerageRaw, setBrokerageRaw] = React.useState("0");
  const [gstRaw, setGstRaw] = React.useState("0");
  const [procFeeRaw, setProcFeeRaw] = React.useState("0.5");
  const [legalMiscRaw, setLegalMiscRaw] = React.useState("50000");

  const [useManualStatutory, setUseManualStatutory] = React.useState(false);
  const [manualStampRaw, setManualStampRaw] = React.useState("6");
  const [manualRegRaw, setManualRegRaw] = React.useState("1");

  const activeJurisdiction = React.useMemo(
    () =>
      STAMP_DUTY_JURISDICTION_REGISTRY.find((j) => j.stateCode === stateCode) ??
      VERIFIED_STATES[0]!,
    [stateCode]
  );

  React.useEffect(() => {
    setSubCode(activeJurisdiction.subJurisdictions[0]?.code ?? "");
    if (activeJurisdiction.reviewStatus === "VERIFIED") {
      setUseManualStatutory(false);
    }
  }, [activeJurisdiction]);

  const pPrice = React.useMemo(
    () =>
      parseValidatedNumber(priceRaw, {
        label: "Property Price",
        min: 100_000,
        max: 10_000_000_000,
        allowZero: false,
      }),
    [priceRaw]
  );
  const pLoan = React.useMemo(
    () =>
      parseValidatedNumber(loanRaw, {
        label: "Planned Home Loan Amount",
        min: 0,
        max: pPrice.value ?? 10_000_000_000,
        required: false,
      }),
    [loanRaw, pPrice.value]
  );
  const pBrokerage = React.useMemo(
    () =>
      parseValidatedNumber(brokerageRaw, {
        label: "Brokerage (%)",
        min: 0,
        max: 10,
        maxDecimals: 2,
        required: false,
      }),
    [brokerageRaw]
  );
  const pGst = React.useMemo(
    () =>
      parseValidatedNumber(gstRaw, {
        label: "GST (%)",
        min: 0,
        max: 18,
        maxDecimals: 2,
        required: false,
      }),
    [gstRaw]
  );
  const pProcFee = React.useMemo(
    () =>
      parseValidatedNumber(procFeeRaw, {
        label: "Loan Processing Fee (%)",
        min: 0,
        max: 5,
        maxDecimals: 2,
        required: false,
      }),
    [procFeeRaw]
  );
  const pLegal = React.useMemo(
    () =>
      parseValidatedNumber(legalMiscRaw, {
        label: "Legal & Other Documented Fees",
        min: 0,
        max: 100_000_000,
        required: false,
      }),
    [legalMiscRaw]
  );
  const pManualStamp = React.useMemo(
    () =>
      parseValidatedNumber(manualStampRaw, {
        label: "Manual Stamp Duty (%)",
        min: 0,
        max: 25,
        maxDecimals: 2,
        required: false,
      }),
    [manualStampRaw]
  );
  const pManualReg = React.useMemo(
    () =>
      parseValidatedNumber(manualRegRaw, {
        label: "Manual Registration (%)",
        min: 0,
        max: 10,
        maxDecimals: 2,
        required: false,
      }),
    [manualRegRaw]
  );

  const errors = [
    pPrice.error,
    pLoan.error,
    pBrokerage.error,
    pGst.error,
    pProcFee.error,
    pLegal.error,
  ].filter((e): e is string => Boolean(e));

  const result = React.useMemo(() => {
    if (errors.length > 0 || !pPrice.value) return null;
    try {
      return calculatePropertyBuyingCost({
        propertyPriceInr: pPrice.value,
        stateCode,
        subJurisdictionCode: subCode,
        buyerCategory,
        propertyCategory: "RESIDENTIAL",
        useManualStatutoryRates: useManualStatutory,
        manualStampDutyPct: pManualStamp.value,
        manualRegistrationPct: pManualReg.value,
        brokeragePct: pBrokerage.value ?? 0,
        loanAmountInr: pLoan.value ?? 0,
        loanProcessingFeePct: pProcFee.value ?? 0,
        legalAndMiscChargesInr: pLegal.value ?? 0,
        gstPct: pGst.value ?? 0,
      });
    } catch {
      return null;
    }
  }, [
    errors.length,
    pPrice.value,
    stateCode,
    subCode,
    buyerCategory,
    useManualStatutory,
    pManualStamp.value,
    pManualReg.value,
    pBrokerage.value,
    pLoan.value,
    pProcFee.value,
    pLegal.value,
    pGst.value,
  ]);

  const handleReset = () => {
    setPriceRaw("10000000");
    setStateCode("KA");
    setSubCode("URBAN_CORPORATION");
    setBuyerCategory("MALE");
    setLoanRaw("8000000");
    setBrokerageRaw("0");
    setGstRaw("0");
    setProcFeeRaw("0.5");
    setLegalMiscRaw("50000");
    setUseManualStatutory(false);
  };

  const summaryText = result
    ? `property25 — Property Buying Cost Breakdown (${result.stampDutyResult.jurisdiction.stateName})\nProperty Price: ${formatInrExact(result.propertyPriceInr)}\nEstimated Statutory Charges: ${result.statutoryTotalInr !== null ? formatInrExact(result.statutoryTotalInr) : "Pending official rule (not ₹0)"}\nOther Entered Fees: ${formatInrExact(result.userEnteredExtraChargesInr)}\nTotal Estimated Acquisition Cost: ${formatInrExact(result.totalEstimatedAcquisitionCostInr)}\nEstimated Upfront Cash Needed: ${formatInrExact(result.estimatedUpfrontCashRequiredInr)}`
    : "";

  return (
    <CalculatorShell
      activeHref="/resources/buying-cost-calculator"
      badge="Total Acquisition Cost"
      badgeIcon={<FileSpreadsheet className="h-3.5 w-3.5 text-accent" aria-hidden="true" />}
      breadcrumbLabel="Buying Cost Breakdown"
      title="Complete Property Buying Cost Breakdown"
      description="Look beyond the advertised price. Plan total property acquisition cost and required upfront cash across verified statutory duties, brokerage, GST, and closing charges."
      prefill={initialPrefill}
      onClearPrefill={handleReset}
      inputsSlot={
        <div className="space-y-5 rounded-2xl border border-border bg-surface p-5 shadow-subtle sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
            <div>
              <h2 className="font-display text-lg font-bold text-foreground">
                Purchase &amp; Fee Inputs
              </h2>
              <p className="text-xs text-muted-foreground">
                Verified rules vs user-entered charges are tagged separately
              </p>
            </div>
            <CalculatorResetButton onReset={handleReset} />
          </div>

          <NumericFieldWithSlider
            id="bc-price"
            label="Property Price"
            rawValue={priceRaw}
            onRawChange={setPriceRaw}
            numericValue={pPrice.value}
            prefix="₹"
            sliderMin={1_000_000}
            sliderMax={100_000_000}
            sliderStep={100_000}
            sliderMinLabel="₹10 Lakh"
            sliderMaxLabel="₹10 Cr"
            compactDisplayMode="INR_COMPACT"
            error={pPrice.error}
          />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label
                htmlFor="bc-state"
                className="block text-xs font-semibold uppercase tracking-wider text-primary"
              >
                State / UT
              </label>
              <select
                id="bc-state"
                value={stateCode}
                onChange={(e) => setStateCode(e.target.value)}
                className="h-11 w-full rounded-xl border border-border bg-surface px-3 text-sm font-semibold text-primary focus:border-accent focus:outline-none"
              >
                <optgroup label="Verified Official Rules">
                  {VERIFIED_STATES.map((s) => (
                    <option key={s.stateCode} value={s.stateCode}>
                      {s.stateName} (Verified)
                    </option>
                  ))}
                </optgroup>
                <optgroup label="Pending Official Verification">
                  {PENDING_STATES.map((s) => (
                    <option key={s.stateCode} value={s.stateCode}>
                      {s.stateName} (Pending)
                    </option>
                  ))}
                </optgroup>
              </select>
            </div>

            {activeJurisdiction.subJurisdictions.length > 0 ? (
              <div className="space-y-1.5">
                <label
                  htmlFor="bc-sub"
                  className="block text-xs font-semibold uppercase tracking-wider text-primary"
                >
                  Jurisdiction Zone
                </label>
                <select
                  id="bc-sub"
                  value={subCode}
                  onChange={(e) => setSubCode(e.target.value)}
                  className="h-11 w-full rounded-xl border border-border bg-surface px-3 text-sm font-medium text-primary focus:border-accent focus:outline-none"
                >
                  {activeJurisdiction.subJurisdictions.map((sub) => (
                    <option key={sub.code} value={sub.code}>
                      {sub.label}
                    </option>
                  ))}
                </select>
              </div>
            ) : null}
          </div>

          {activeJurisdiction.supportsBuyerGender ? (
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { value: "MALE", label: "Male" },
                  { value: "FEMALE_SOLE", label: "Sole Female" },
                  { value: "JOINT_MALE_FEMALE", label: "Joint M+F" },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  aria-pressed={buyerCategory === opt.value}
                  onClick={() => setBuyerCategory(opt.value)}
                  className={`h-9 rounded-xl border text-xs font-semibold transition ${
                    buyerCategory === opt.value
                      ? "border-primary bg-primary text-white"
                      : "border-border bg-section text-muted-foreground"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          ) : null}

          {activeJurisdiction.reviewStatus !== "VERIFIED" ? (
            <div className="rounded-xl border border-amber-200 bg-amber-50/80 p-3.5 text-xs text-amber-950">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold">
                  {activeJurisdiction.stateName} official rates pending
                </span>
                <button
                  type="button"
                  onClick={() => setUseManualStatutory((v) => !v)}
                  className="rounded-lg border border-amber-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-amber-900"
                >
                  {useManualStatutory ? "Clear Manual Rates" : "Enter Manual %"}
                </button>
              </div>
              {useManualStatutory ? (
                <div className="mt-3 grid grid-cols-2 gap-3">
                  <NumericFieldWithSlider
                    id="bc-man-sd"
                    label="Manual Stamp %"
                    rawValue={manualStampRaw}
                    onRawChange={setManualStampRaw}
                    numericValue={pManualStamp.value}
                    suffix="%"
                    sliderMin={0}
                    sliderMax={15}
                    sliderStep={0.5}
                    sliderMinLabel="0%"
                    sliderMaxLabel="15%"
                    showSlider={false}
                  />
                  <NumericFieldWithSlider
                    id="bc-man-reg"
                    label="Manual Reg %"
                    rawValue={manualRegRaw}
                    onRawChange={setManualRegRaw}
                    numericValue={pManualReg.value}
                    suffix="%"
                    sliderMin={0}
                    sliderMax={5}
                    sliderStep={0.25}
                    sliderMinLabel="0%"
                    sliderMaxLabel="5%"
                    showSlider={false}
                  />
                </div>
              ) : null}
            </div>
          ) : null}

          <NumericFieldWithSlider
            id="bc-loan"
            label="Planned Home Loan Financing"
            rawValue={loanRaw}
            onRawChange={setLoanRaw}
            numericValue={pLoan.value}
            prefix="₹"
            sliderMin={0}
            sliderMax={pPrice.value ?? 10_000_000}
            sliderStep={100_000}
            sliderMinLabel="₹0 (All Cash)"
            sliderMaxLabel={formatIndianCompactInr(pPrice.value ?? 10_000_000)}
            compactDisplayMode="INR_COMPACT"
            error={pLoan.error}
          />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <NumericFieldWithSlider
              id="bc-brokerage"
              label="Brokerage (%)"
              rawValue={brokerageRaw}
              onRawChange={setBrokerageRaw}
              numericValue={pBrokerage.value}
              suffix="%"
              sliderMin={0}
              sliderMax={3}
              sliderStep={0.25}
              sliderMinLabel="0%"
              sliderMaxLabel="3%"
              showSlider={false}
              error={pBrokerage.error}
              helperText="0% for direct owner/builder"
            />
            <NumericFieldWithSlider
              id="bc-gst"
              label="GST (If Applicable %)"
              rawValue={gstRaw}
              onRawChange={setGstRaw}
              numericValue={pGst.value}
              suffix="%"
              sliderMin={0}
              sliderMax={12}
              sliderStep={1}
              sliderMinLabel="0%"
              sliderMaxLabel="12%"
              showSlider={false}
              error={pGst.error}
              helperText="0% for ready-to-move with OC"
            />
            <NumericFieldWithSlider
              id="bc-proc"
              label="Loan Processing Fee (%)"
              rawValue={procFeeRaw}
              onRawChange={setProcFeeRaw}
              numericValue={pProcFee.value}
              suffix="%"
              sliderMin={0}
              sliderMax={2}
              sliderStep={0.1}
              sliderMinLabel="0%"
              sliderMaxLabel="2%"
              showSlider={false}
              error={pProcFee.error}
            />
            <NumericFieldWithSlider
              id="bc-legal"
              label="Legal, Society & Misc (₹)"
              rawValue={legalMiscRaw}
              onRawChange={setLegalMiscRaw}
              numericValue={pLegal.value}
              prefix="₹"
              sliderMin={0}
              sliderMax={1_000_000}
              sliderStep={5_000}
              sliderMinLabel="₹0"
              sliderMaxLabel="₹10L"
              showSlider={false}
              error={pLegal.error}
            />
          </div>
        </div>
      }
      resultsSlot={
        result ? (
          <div className="space-y-6 rounded-2xl border border-border bg-surface p-5 shadow-subtle sm:p-7">
            <div className="grid grid-cols-1 gap-4 rounded-2xl bg-inverse p-5 text-inverse-foreground shadow-subtle sm:grid-cols-2 sm:p-6">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-inverse-foreground/90">
                  Illustrative Total Acquisition Cost
                </p>
                <p
                  data-testid="buying-cost-total"
                  className="mt-1.5 font-display text-3xl font-bold text-white"
                >
                  {formatInrExact(result.totalEstimatedAcquisitionCostInr)}
                </p>
                <p className="mt-1 text-xs text-slate-300">
                  {result.hasExcludedUnavailableStatutory
                    ? "Excludes unverified state statutory duties (not ₹0)"
                    : formatIndianCompactInr(result.totalEstimatedAcquisitionCostInr)}
                </p>
              </div>
              <div className="border-t border-white/15 pt-4 sm:border-l sm:border-t-0 sm:pl-5 sm:pt-0">
                <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-inverse-foreground/90">
                  Estimated Upfront Cash Required
                </p>
                <p className="mt-1.5 font-display text-3xl font-bold text-white">
                  {formatInrExact(result.estimatedUpfrontCashRequiredInr)}
                </p>
                <p className="mt-1 text-xs text-slate-300">
                  Down payment ({formatIndianCompactInr(result.downPaymentOnPropertyInr)}) + closing charges
                </p>
              </div>
            </div>

            {/* Detailed Line-by-Line Table with Source Badges */}
            <div className="overflow-x-auto rounded-xl border border-border">
              <table className="min-w-full divide-y divide-border text-left text-xs sm:text-sm">
                <thead className="bg-section text-[11px] uppercase tracking-wider text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3 font-semibold text-primary">Cost Component</th>
                    <th className="px-4 py-3 font-semibold text-primary">Source Basis</th>
                    <th className="px-4 py-3 text-right font-semibold text-primary">
                      Estimated Amount
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/70">
                  {result.lineItems.map((item) => (
                    <tr key={item.id}>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-primary">{item.label}</p>
                        <p className="mt-0.5 text-[11px] text-muted-foreground">{item.note}</p>
                      </td>
                      <td className="px-4 py-3">
                        <SourceTagBadge tag={item.sourceTag} />
                      </td>
                      <td className="px-4 py-3 text-right font-display font-bold text-primary">
                        {item.amountInr !== null ? (
                          formatInrExact(item.amountInr)
                        ) : (
                          <span className="text-xs font-semibold text-amber-700">
                            Unavailable
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <HorizontalComparisonBars
              title="Cash Contribution vs Home Loan Financing"
              items={[
                {
                  id: "cash",
                  label: "Estimated Upfront Cash (Down Payment + Known Closing Charges)",
                  value: result.estimatedUpfrontCashRequiredInr,
                  displayValue: formatInrExact(result.estimatedUpfrontCashRequiredInr),
                  colorClass: "bg-primary",
                },
                {
                  id: "loan",
                  label: "Planned Home Loan Principal",
                  value: result.loanAmountInr,
                  displayValue: formatInrExact(result.loanAmountInr),
                  colorClass: "bg-accent",
                },
              ]}
            />

            <AssumptionDisclosure
              title="Transparency & Exclusions"
              tone={result.hasExcludedUnavailableStatutory ? "amber" : "neutral"}
            >
              <p>{result.disclosure}</p>
            </AssumptionDisclosure>

            <CalculatorActionBar
              summaryText={summaryText}
              shareUrl={
                pPrice.value
                  ? `/resources/buying-cost-calculator?price=${Math.round(pPrice.value)}&state=${stateCode}`
                  : null
              }
            />
          </div>
        ) : (
          <CalculationErrorState messages={errors} onReset={handleReset} />
        )
      }
    >
      <HowThisWorksSection
        heading="Why Total Buying Cost Exceeds Advertised Price"
        items={[
          {
            title: "Statutory Levies Paid Upfront",
            body: "Banks typically exclude stamp duty and registration fees from home loan disbursement—requiring buyers to fund 6% to 8%+ extra cash in addition to down payment.",
          },
          {
            title: "Distinguishing Official vs User Inputs",
            body: "Each row is explicitly tagged as an Official Rule Estimate, User-Entered assumption, or Pending Rule so missing regulatory data is never confused with ₹0.",
          },
          {
            title: "Ready-to-Move vs Under-Construction",
            body: "Ready-to-move properties with an Occupancy Certificate (OC) typically attract 0% GST, whereas under-construction homes may attract applicable GST slabs—enter GST only if relevant.",
          },
        ]}
        limitationNote="Acquisition cost breakdowns are for personal financial planning only. Confirm exact statutory levies, GST applicability, and society/builder handover charges before signing an agreement for sale."
      />
    </CalculatorShell>
  );
}
