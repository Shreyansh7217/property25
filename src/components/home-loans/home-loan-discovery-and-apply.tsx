"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  Calculator,
  CheckCircle2,
  ExternalLink,
  FileText,
  Landmark,
  Lock,
  LockKeyhole,
  ShieldCheck,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type {
  EmploymentType,
  LoanApplicationDoc,
  LoanProductCategory,
} from "@/models/HomeLoan";
import type {
  PreliminaryEligibilityResult,
  VerifiedLoanComparisonOutput,
} from "@/modules/home-loans/eligibility-and-comparison";
import { openLaunchRegistration, usePublicReadOnly } from "@/components/shared/public-read-only-context";

function formatInr(val: number): string {
  return `₹${Math.round(val).toLocaleString("en-IN")}`;
}

export function HomeLoanDiscoveryWorkspace({
  initialComparison,
}: {
  initialComparison: VerifiedLoanComparisonOutput;
}) {
  const [comparison, setComparison] = React.useState(initialComparison);
  const [income, setIncome] = React.useState("150000");
  const [obligations, setObligations] = React.useState("15000");
  const [propertyPrice, setPropertyPrice] = React.useState("7500000");
  const [downPayment, setDownPayment] = React.useState("1500000");
  const [tenure, setTenure] = React.useState("20");
  const [rate, setRate] = React.useState("8.75");
  const [estimate, setEstimate] = React.useState<PreliminaryEligibilityResult | null>(null);
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const handleEstimate = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const priceNum = Number(propertyPrice) || 7_500_000;
      const dpNum = Math.min(priceNum, Number(downPayment) || 0);
      const loanAmt = Math.max(100_000, priceNum - dpNum);
      const tenureNum = Math.max(1, Math.min(30, Number(tenure) || 20));

      const [estRes, compRes] = await Promise.all([
        fetch("/api/home-loans/eligibility", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            monthlyIncomeInr: Number(income) || 100_000,
            incomeBasis: "TAKE_HOME",
            existingMonthlyObligationsInr: Number(obligations) || 0,
            propertyPriceInr: priceNum,
            proposedDownPaymentInr: dpNum,
            requestedLoanAmountInr: loanAmt,
            tenureYears: tenureNum,
            indicativeAnnualRatePct: Number(rate) || 8.75,
            comfortableObligationRatioPct: 45,
          }),
        }),
        fetch(
          `/api/home-loans/products?amount=${loanAmt}&tenure=${tenureNum}`,
          { cache: "no-store" }
        ),
      ]);

      const estJson = await estRes.json();
      if (!estRes.ok) throw new Error(estJson.message || "Eligibility calculation failed.");
      setEstimate(estJson);

      if (compRes.ok) {
        setComparison(await compRes.json());
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Estimation error.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="max-w-3xl space-y-2">
          <Badge variant="secondary">Educational Discovery & Partner Comparison</Badge>
          <h1 className="font-display text-3xl font-bold text-foreground sm:text-4xl">
            Home Loan Discovery & Eligibility Estimator
          </h1>
          <p className="text-sm leading-6 text-muted-foreground">
            property25 is a real estate discovery platform — not a bank, NBFC, or
            licensed lender. Explore source-verified lender product information, estimate
            illustrative EMI/affordability without saving personal financial data, and request
            consent-based partner assistance.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/resources/emi-calculator"
            className="inline-flex h-10 items-center gap-2 rounded-xl border border-border bg-surface px-4 text-xs font-semibold text-foreground hover:bg-surface-muted"
          >
            <Calculator className="h-4 w-4" aria-hidden="true" />
            Full EMI Calculator
          </Link>
          <Link
            href="/home-loans/apply"
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-accent px-4 text-xs font-semibold text-accent-foreground hover:bg-brand-primary-hover"
          >
            Request Loan Assistance
          </Link>
        </div>
      </div>

      {/* Preliminary Eligibility Estimator (Stateless — Zero PII persistence) */}
      <form
        onSubmit={handleEstimate}
        className="rounded-2xl border border-border bg-surface p-5 shadow-subtle space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-lg font-bold text-foreground">
            Preliminary Affordability & Eligibility Estimator
          </h2>
          <Badge variant="outline">Stateless · Not Saved</Badge>
        </div>

        {error ? (
          <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-2 text-xs text-red-900">
            {error}
          </div>
        ) : null}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label htmlFor="hl-income" className="block text-xs font-semibold">Monthly Take-Home Income (INR)</label>
            <input id="hl-income" type="number" min="10000" required value={income} onChange={(e) => setIncome(e.target.value)} className="mt-1 h-10 w-full rounded-lg border border-border bg-background px-3 text-sm" />
          </div>
          <div>
            <label htmlFor="hl-oblig" className="block text-xs font-semibold">Existing Monthly EMIs (INR)</label>
            <input id="hl-oblig" type="number" min="0" required value={obligations} onChange={(e) => setObligations(e.target.value)} className="mt-1 h-10 w-full rounded-lg border border-border bg-background px-3 text-sm" />
          </div>
          <div>
            <label htmlFor="hl-price" className="block text-xs font-semibold">Target Property Price (INR)</label>
            <input id="hl-price" type="number" min="100000" required value={propertyPrice} onChange={(e) => setPropertyPrice(e.target.value)} className="mt-1 h-10 w-full rounded-lg border border-border bg-background px-3 text-sm" />
          </div>
          <div>
            <label htmlFor="hl-dp" className="block text-xs font-semibold">Proposed Down Payment (INR)</label>
            <input id="hl-dp" type="number" min="0" required value={downPayment} onChange={(e) => setDownPayment(e.target.value)} className="mt-1 h-10 w-full rounded-lg border border-border bg-background px-3 text-sm" />
          </div>
          <div>
            <label htmlFor="hl-tenure" className="block text-xs font-semibold">Loan Tenure (Years)</label>
            <input id="hl-tenure" type="number" min="1" max="30" required value={tenure} onChange={(e) => setTenure(e.target.value)} className="mt-1 h-10 w-full rounded-lg border border-border bg-background px-3 text-sm" />
          </div>
          <div>
            <label htmlFor="hl-rate" className="block text-xs font-semibold">Indicative Annual Rate (%)</label>
            <input id="hl-rate" type="number" step="0.05" min="0" max="30" required value={rate} onChange={(e) => setRate(e.target.value)} className="mt-1 h-10 w-full rounded-lg border border-border bg-background px-3 text-sm" />
          </div>
        </div>

        <Button type="submit" disabled={busy}>
          {busy ? "Calculating..." : "Calculate Illustrative Estimate"}
        </Button>

        {estimate ? (
          <div className="mt-4 rounded-xl border border-border bg-background p-4 space-y-3" data-testid="eligibility-estimate-card">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <p className="text-xs text-muted-foreground">Illustrative Loan Range</p>
                <p className="font-display text-lg font-bold text-foreground">
                  {formatInr(estimate.affordability.conservativeLoanCapacityInr)} –{" "}
                  {formatInr(estimate.affordability.selectedRatioLoanCapacityInr)}
                </p>
              </div>
              {estimate.requestedLoanEstimate ? (
                <div>
                  <p className="text-xs text-muted-foreground">Estimated Monthly EMI</p>
                  <p className="font-display text-lg font-bold text-foreground">
                    {formatInr(estimate.requestedLoanEstimate.monthlyEmiInr)} / mo
                  </p>
                </div>
              ) : null}
              {estimate.downPaymentAndLtv ? (
                <div>
                  <p className="text-xs text-muted-foreground">Estimated LTV Ratio</p>
                  <p className="font-display text-lg font-bold text-foreground">
                    {estimate.downPaymentAndLtv.estimatedLtvPct}%
                  </p>
                </div>
              ) : null}
            </div>
            <p className="text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-lg p-3">
              {estimate.disclaimer}
            </p>
          </div>
        ) : null}
      </form>

      {/* Verified Lender Product Comparison */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-xl font-bold text-foreground">
            Verified Home Loan Product Catalog ({comparison.organicMatches.length})
          </h2>
          <span className="text-xs text-muted-foreground">
            Loan: {formatInr(comparison.requestedLoanAmountInr)} · {comparison.requestedTenureYears} yrs
          </span>
        </div>

        <p className="text-xs text-muted-foreground">{comparison.transparencyNote}</p>

        {comparison.organicMatches.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border bg-surface p-8 text-center text-sm text-muted-foreground">
            No verified home loan products are currently published for this filter. Use the{" "}
            <Link href="/resources/home-loan-comparison" className="text-accent underline">
              Manual Offer Comparison Tool
            </Link>{" "}
            to compare custom bank quotes.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {comparison.organicMatches.map((item) => (
              <article
                key={item.productId}
                className="flex flex-col justify-between rounded-2xl border border-border bg-surface p-5 shadow-subtle space-y-4"
              >
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Landmark className="h-4 w-4 text-accent" aria-hidden="true" />
                      <span className="font-bold text-foreground">{item.partnerPublicName}</span>
                    </div>
                    <Badge variant="outline">{item.partnershipStatus.replaceAll("_", " ")}</Badge>
                  </div>
                  <h3 className="font-display text-lg font-bold text-foreground">
                    {item.productName}
                  </h3>
                  <div className="rounded-xl border border-border bg-background p-3 space-y-1 text-xs">
                    {item.rateStatus === "VERIFIED_CURRENT" && item.advertisedRateMinPct !== null ? (
                      <>
                        <p className="text-sm font-bold text-foreground">
                          {item.advertisedRateMinPct}%
                          {item.advertisedRateMaxPct ? ` – ${item.advertisedRateMaxPct}%` : ""} p.a. ({item.interestType})
                        </p>
                        {item.illustrativeMinEmiInr ? (
                          <p className="text-muted-foreground">
                            Illustrative Min EMI: <strong>{formatInr(item.illustrativeMinEmiInr)}/mo</strong>
                          </p>
                        ) : null}
                      </>
                    ) : (
                      <div className="flex items-start gap-2 text-amber-900">
                        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>
                          <strong>{item.rateStatus.replaceAll("_", " ")}:</strong> {item.rateStatusNote}
                        </span>
                      </div>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Tenure: {item.minTenureYears}–{item.maxTenureYears} yrs · Fees: {item.processingFeeSummary}
                  </p>
                  <p className="text-[11px] text-muted-foreground">{item.commercialDisclosureText}</p>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3 text-xs">
                  <a
                    href={item.officialSourceUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 font-semibold text-accent hover:underline"
                  >
                    Official Rate Source
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                  <Link
                    href={`/home-loans/apply?partnerId=${encodeURIComponent(item.partnerId)}&productId=${encodeURIComponent(item.productId)}`}
                    className="inline-flex h-8 items-center rounded-lg bg-accent px-3 font-semibold text-accent-foreground hover:bg-brand-primary-hover"
                  >
                    Request Assistance
                  </Link>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

export function HomeLoanApplicationForm({
  defaultName,
  defaultEmail,
  defaultPartnerId,
  defaultProductId,
}: {
  defaultName: string;
  defaultEmail: string;
  defaultPartnerId?: string | null;
  defaultProductId?: string | null;
}) {
  const publicReadOnly = usePublicReadOnly();
  const router = useRouter();
  const [fullName, setFullName] = React.useState(defaultName);
  const [email, setEmail] = React.useState(defaultEmail);
  const [phone, setPhone] = React.useState("+919876543210");
  const [loanAmount, setLoanAmount] = React.useState("5000000");
  const [tenureYears, setTenureYears] = React.useState("20");
  const [loanPurpose, setLoanPurpose] = React.useState<LoanProductCategory>("HOME_PURCHASE");
  const [employmentType, setEmploymentType] = React.useState<EmploymentType>("SALARIED");
  const [monthlyIncome, setMonthlyIncome] = React.useState("150000");
  const [monthlyObligations, setMonthlyObligations] = React.useState("10000");
  const [city, setCity] = React.useState("Bengaluru");
  const [processingConsent, setProcessingConsent] = React.useState(false);
  const [partnerConsent, setPartnerConsent] = React.useState(false);
  const [updatesConsent, setUpdatesConsent] = React.useState(false);
  const [idempotencyKey] = React.useState(
    () => `hlapp_ui_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`
  );
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  if (publicReadOnly) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <section className="rounded-2xl border border-border bg-surface p-6 shadow-subtle sm:p-9">
          <div className="flex size-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <LockKeyhole className="size-6" aria-hidden="true" />
          </div>
          <h1 className="mt-5 font-display text-2xl font-bold text-foreground">Applications locked for launch</h1>
          <p className="mt-3 text-sm leading-6 text-muted-foreground">
            Property and calculator information remains available to browse. Register for launch updates to hear when applications open.
          </p>
          <Button type="button" onClick={openLaunchRegistration} className="mt-6 gap-2">
            <LockKeyhole className="size-4" aria-hidden="true" /> Register Now
          </Button>
        </section>
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/home-loans/applications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          idempotencyKey,
          requestedLoanAmountInr: Math.round(Number(loanAmount) || 0),
          preferredTenureYears: Math.round(Number(tenureYears) || 20),
          loanPurpose,
          selectedPartnerId: defaultPartnerId || null,
          selectedProductId: defaultProductId || null,
          contactInfo: {
            fullName: fullName.trim(),
            email: email.trim(),
            phone: phone.trim(),
          },
          minimalFinancialProfile: {
            employmentType,
            approxMonthlyIncomeInr: Math.round(Number(monthlyIncome) || 0),
            approxMonthlyObligationsInr: Math.round(Number(monthlyObligations) || 0),
            city: city.trim(),
            coApplicantPresent: false,
          },
          consents: {
            loanProcessingConsent: processingConsent,
            partnerSharingConsent: partnerConsent,
            communicationUpdatesConsent: updatesConsent,
            consentVersion: "2026-11-v1",
          },
          sourceContext: "HOME_LOANS_APPLY_UI",
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Unable to submit application.");
      router.push(`/home-loans/applications/${data.application.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Submission failed.");
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 space-y-6">
      <div className="space-y-2">
        <Badge variant="secondary">Consent-Based Loan Assistance</Badge>
        <h1 className="font-display text-2xl font-bold text-foreground sm:text-3xl">
          Home Loan Assistance Request
        </h1>
        <p className="text-sm text-muted-foreground">
          Submit minimal preliminary details for authorized partner assistance. We NEVER ask for
          Aadhaar, PAN, internet banking credentials, OTPs, or payment card details on this form.
        </p>
      </div>

      {error ? (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900">
          {error}
        </div>
      ) : null}

      <form onSubmit={handleSubmit} className="rounded-2xl border border-border bg-surface p-6 shadow-subtle space-y-5">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="hla-name" className="block text-xs font-semibold">Full Name *</label>
            <input id="hla-name" required value={fullName} onChange={(e) => setFullName(e.target.value)} className="mt-1 h-10 w-full rounded-lg border border-border bg-background px-3 text-sm" />
          </div>
          <div>
            <label htmlFor="hla-email" className="block text-xs font-semibold">Email *</label>
            <input id="hla-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="mt-1 h-10 w-full rounded-lg border border-border bg-background px-3 text-sm" />
          </div>
          <div>
            <label htmlFor="hla-phone" className="block text-xs font-semibold">Mobile Phone *</label>
            <input id="hla-phone" required value={phone} onChange={(e) => setPhone(e.target.value)} className="mt-1 h-10 w-full rounded-lg border border-border bg-background px-3 text-sm" />
          </div>
          <div>
            <label htmlFor="hla-city" className="block text-xs font-semibold">Property / Residence City *</label>
            <input id="hla-city" required value={city} onChange={(e) => setCity(e.target.value)} className="mt-1 h-10 w-full rounded-lg border border-border bg-background px-3 text-sm" />
          </div>
          <div>
            <label htmlFor="hla-amt" className="block text-xs font-semibold">Requested Loan Amount (INR) *</label>
            <input id="hla-amt" type="number" min="100000" required value={loanAmount} onChange={(e) => setLoanAmount(e.target.value)} className="mt-1 h-10 w-full rounded-lg border border-border bg-background px-3 text-sm" />
          </div>
          <div>
            <label htmlFor="hla-tenure" className="block text-xs font-semibold">Preferred Tenure (Years) *</label>
            <input id="hla-tenure" type="number" min="1" max="30" required value={tenureYears} onChange={(e) => setTenureYears(e.target.value)} className="mt-1 h-10 w-full rounded-lg border border-border bg-background px-3 text-sm" />
          </div>
          <div>
            <label htmlFor="hla-purpose" className="block text-xs font-semibold">Loan Purpose *</label>
            <select id="hla-purpose" value={loanPurpose} onChange={(e) => setLoanPurpose(e.target.value as LoanProductCategory)} className="mt-1 h-10 w-full rounded-lg border border-border bg-background px-3 text-sm">
              <option value="HOME_PURCHASE">Home Purchase</option>
              <option value="HOME_CONSTRUCTION">Home Construction</option>
              <option value="BALANCE_TRANSFER">Balance Transfer</option>
              <option value="PLOT_AND_CONSTRUCTION">Plot & Construction</option>
              <option value="HOME_EXTENSION">Home Extension</option>
            </select>
          </div>
          <div>
            <label htmlFor="hla-emp" className="block text-xs font-semibold">Employment Type *</label>
            <select id="hla-emp" value={employmentType} onChange={(e) => setEmploymentType(e.target.value as EmploymentType)} className="mt-1 h-10 w-full rounded-lg border border-border bg-background px-3 text-sm">
              <option value="SALARIED">Salaried</option>
              <option value="SELF_EMPLOYED_PROFESSIONAL">Self-Employed Professional</option>
              <option value="SELF_EMPLOYED_BUSINESS">Self-Employed Business</option>
              <option value="NRI">NRI</option>
              <option value="OTHER">Other</option>
            </select>
          </div>
          <div>
            <label htmlFor="hla-inc" className="block text-xs font-semibold">Approx. Monthly Income (INR) *</label>
            <input id="hla-inc" type="number" min="10000" required value={monthlyIncome} onChange={(e) => setMonthlyIncome(e.target.value)} className="mt-1 h-10 w-full rounded-lg border border-border bg-background px-3 text-sm" />
          </div>
          <div>
            <label htmlFor="hla-ob" className="block text-xs font-semibold">Approx. Existing Monthly EMIs (INR)</label>
            <input id="hla-ob" type="number" min="0" required value={monthlyObligations} onChange={(e) => setMonthlyObligations(e.target.value)} className="mt-1 h-10 w-full rounded-lg border border-border bg-background px-3 text-sm" />
          </div>
        </div>

        {/* Granular Unbundled Consents (Phase 21 / DPDP Act / RBI 2025) */}
        <fieldset className="space-y-3 rounded-xl border border-border bg-surface-muted/40 p-4">
          <legend className="px-1 text-xs font-bold uppercase tracking-wider text-foreground">
            Specific, Unbundled Borrower Consents
          </legend>

          <label className="flex items-start gap-2.5 text-xs leading-5 text-foreground cursor-pointer">
            <input
              id="consent-processing"
              type="checkbox"
              checked={processingConsent}
              onChange={(e) => setProcessingConsent(e.target.checked)}
              className="mt-1 h-4 w-4 shrink-0"
            />
            <span>
              <strong>Required — Home Loan Assistance Processing:</strong> I consent to Land
              Space Finder processing these preliminary details to prepare my assistance request
              and document checklist. I understand this is NOT a loan approval or credit check.
            </span>
          </label>

          <label className="flex items-start gap-2.5 text-xs leading-5 text-foreground cursor-pointer">
            <input
              id="consent-partner"
              type="checkbox"
              checked={partnerConsent}
              onChange={(e) => setPartnerConsent(e.target.checked)}
              className="mt-1 h-4 w-4 shrink-0"
            />
            <span>
              <strong>Optional — Single Authorized Partner Sharing:</strong> I separately consent
              to sharing my minimal loan request with one eligible, authorized lending partner
              after review (never broadcast to multiple lenders without specific authorization).
            </span>
          </label>

          <label className="flex items-start gap-2.5 text-xs leading-5 text-foreground cursor-pointer">
            <input
              id="consent-updates"
              type="checkbox"
              checked={updatesConsent}
              onChange={(e) => setUpdatesConsent(e.target.checked)}
              className="mt-1 h-4 w-4 shrink-0"
            />
            <span>
              <strong>Optional — Application Status Updates:</strong> Send transactional updates
              about this request (excludes marketing or automated WhatsApp promotions).
            </span>
          </label>
        </fieldset>

        <Button type="submit" disabled={busy} className="w-full sm:w-auto">
          <ShieldCheck className="mr-1.5 h-4 w-4" aria-hidden="true" />
          {busy ? "Submitting..." : "Submit Consent-Based Loan Request"}
        </Button>
      </form>
    </div>
  );
}

export function HomeLoanApplicationTracker({
  initialDetail,
}: {
  initialDetail: {
    application: LoanApplicationDoc;
    events: Array<{
      id: string;
      eventType: string;
      newStatus: string | null;
      applicantMessage: string;
      createdAt: string | Date;
    }>;
    referrals: Array<{
      id: string;
      partnerCode: string;
      referralStatus: string;
      partnerReferenceId: string | null;
    }>;
  };
}) {
  const [detail, setDetail] = React.useState(initialDetail);
  const [busy, setBusy] = React.useState(false);
  const [notice, setNotice] = React.useState<string | null>(null);

  const handleWithdrawPartnerConsent = async () => {
    setBusy(true);
    setNotice(null);
    try {
      const res = await fetch(
        `/api/home-loans/applications/${detail.application.id}/consent-withdraw`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            consentType: "PARTNER_SHARING",
            reason: "Applicant withdrew partner sharing consent via tracking page",
          }),
        }
      );
      if (res.ok) {
        const refreshed = await fetch(
          `/api/home-loans/applications/${detail.application.id}`,
          { cache: "no-store" }
        );
        if (refreshed.ok) setDetail(await refreshed.json());
        setNotice("Partner sharing consent withdrawn cleanly.");
      }
    } finally {
      setBusy(false);
    }
  };

  const app = detail.application;
  const partnerSharingActive = app.consents.some(
    (c) => c.consentType === "PARTNER_SHARING" && c.granted && !c.withdrawnAt
  );

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-mono text-xs font-bold uppercase text-accent">
            Reference: {app.applicationRef}
          </p>
          <h1 className="mt-1 font-display text-2xl font-bold text-foreground">
            Home Loan Application Tracking
          </h1>
        </div>
        <Badge data-testid="applicant-loan-status">{app.status}</Badge>
      </div>

      {notice ? (
        <div role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
          {notice}
        </div>
      ) : null}

      <div className="rounded-2xl border border-border bg-surface p-5 space-y-2 text-sm">
        <p><strong>Requested Loan:</strong> {formatInr(app.requestedLoanAmountInr)} · {app.preferredTenureYears} yrs · {app.loanPurpose}</p>
        <p><strong>Assigned Partner:</strong> {app.assignedPartnerCode ?? "Awaiting review / partner assignment"}</p>
        <p className="text-xs text-muted-foreground">
          Status reflects confirmed internal review or verified lender partner callbacks only. Land
          Space Finder never fabricates approval probabilities or disbursement dates.
        </p>
        {partnerSharingActive ? (
          <div className="pt-2">
            <Button type="button" size="sm" variant="outline" disabled={busy} onClick={handleWithdrawPartnerConsent}>
              Withdraw Partner Sharing Consent
            </Button>
          </div>
        ) : null}
      </div>

      {/* Qualified Document Checklist (Uploads Disabled Until Private Vault Provisioned) */}
      <section className="rounded-2xl border border-border bg-surface p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-base font-bold text-foreground">
            Indicative Document Checklist ({app.minimalFinancialProfile.employmentType})
          </h2>
          <Badge variant="outline">
            <Lock className="mr-1 h-3 w-3" aria-hidden="true" />
            Uploads Disabled (Private Vault Pending)
          </Badge>
        </div>
        <p className="text-xs text-muted-foreground">
          Requirements vary by lender and applicant profile. Do NOT send Aadhaar/PAN or financial
          statements via public image uploaders.
        </p>
        <div className="space-y-2">
          {app.documentChecklist.map((item) => (
            <div key={item.itemCode} className="rounded-xl border border-border bg-background p-3 text-xs space-y-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold text-foreground flex items-center gap-1.5">
                  <FileText className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                  {item.label}
                </span>
                <Badge variant="secondary">{item.status}</Badge>
              </div>
              <p className="text-muted-foreground">{item.applicabilityNote}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Applicant-Visible Timeline */}
      <section className="rounded-2xl border border-border bg-surface p-5 space-y-3">
        <h2 className="font-display text-base font-bold text-foreground">
          Confirmed Status History
        </h2>
        <div className="space-y-2">
          {detail.events.map((ev) => (
            <div key={ev.id} className="rounded-xl border border-border bg-background p-3 text-xs space-y-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold text-foreground flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                  {ev.newStatus ?? ev.eventType}
                </span>
                <span className="text-muted-foreground">
                  {new Date(ev.createdAt).toISOString().slice(0, 19).replace("T", " ")} UTC
                </span>
              </div>
              <p className="text-muted-foreground">{ev.applicantMessage}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
