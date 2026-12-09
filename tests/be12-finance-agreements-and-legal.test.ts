import { describe, expect, it } from "vitest";
import {
  getIndiaRentalJurisdictionGuidance,
  getNriRentalComplianceGuidance,
} from "@/modules/rentals/jurisdiction-and-providers";
import {
  buildControlledAgreementClauses,
  computeAgreementContentHash,
  generateAgreementDraftPdfBuffer,
  generateRentReceiptPdfBuffer,
} from "@/modules/rentals/pdf-generator";
import {
  computeInclusiveDurationMonths,
  computeTenancyFinancialSummary,
  generateRentSchedulePeriods,
  reconcileTenancyFinances,
} from "@/modules/rentals/rent-finance-engine";

describe("BE-12 Phase 52 — Jurisdiction Rules, Agreements, Draft PDFs & Receipts", () => {
  it("enforces Maharashtra Section 55 mandatory registration even for 11-month agreements and never reuses sale stamp duty blindly", () => {
    const mh11 = getIndiaRentalJurisdictionGuidance("Maharashtra", 11);
    expect(mh11.registrationCompulsory).toBe(true);
    expect(mh11.reusedSaleConveyanceRate).toBe(false);
    expect(mh11.stampDutyStatus).toBe("REQUIRES_VERIFICATION");
    expect(mh11.statutoryCitation).toMatch(/Section 55.*Maharashtra Rent Control Act/i);

    const ka11 = getIndiaRentalJurisdictionGuidance("Karnataka", 11);
    expect(ka11.registrationCompulsory).toBe(false);
    expect(ka11.reusedSaleConveyanceRate).toBe(false);

    const ka18 = getIndiaRentalJurisdictionGuidance("Karnataka", 18);
    expect(ka18.registrationCompulsory).toBe(true);
    expect(ka18.statutoryCitation).toMatch(/Section 17\(1\)\(d\)/i);

    const unknownState = getIndiaRentalJurisdictionGuidance("Goa", 11);
    expect(unknownState.stampDutyStatus).toBe("UNAVAILABLE");
    expect(unknownState.reusedSaleConveyanceRate).toBe(false);
  });

  it("provides factual NRI FEMA/Section 195 disclosures with automated tax deduction & cross-border remittance disabled", () => {
    const nri = getNriRentalComplianceGuidance();
    expect(nri.automatedTaxDeductionEnabled).toBe(false);
    expect(nri.crossBorderRemittanceEnabled).toBe(false);
    expect(nri.disclosures.join(" ")).toMatch(/NRO/i);
    expect(nri.disclosures.join(" ")).toMatch(/Section 195/i);
    expect(nri.disclosures.join(" ")).toMatch(/15CA.*15CB/i);
  });

  it("builds versioned controlled agreement clauses and generates valid paginated PDF 1.4 draft & receipt buffers", () => {
    const clauses = buildControlledAgreementClauses({
      templateCode: "TEMPLATE_IN_LEAVE_LICENSE_V1",
      propertyTitle: "Sea View Flat (Unit #402)",
      jurisdictionCity: "Mumbai",
      jurisdictionState: "Maharashtra",
      landlordNames: ["Test Owner A"],
      tenantNames: ["Test Tenant A"],
      leaseStartDate: "2026-12-01",
      leaseEndDate: "2027-10-31",
      durationMonths: 11,
      monthlyRentInr: 45_000,
      rentDueDay: 5,
      securityDepositInr: 150_000,
      maintenanceResponsibility: "Minor repairs by tenant; structural by landlord.",
      noticePeriodDays: 30,
      lockInMonths: 3,
    });
    expect(clauses.length).toBeGreaterThanOrEqual(11);
    const hash1 = computeAgreementContentHash(clauses);
    expect(hash1).toMatch(/^[a-f0-9]{64}$/);

    const { pdfBuffer, sha256Hash } = generateAgreementDraftPdfBuffer({
      agreementId: "ragr_test_001",
      tenancyId: "rten_test_001",
      versionNumber: 1,
      status: "DRAFT",
      jurisdictionState: "Maharashtra",
      contentHashSha256: hash1,
      clauses,
    });

    const pdfStr = pdfBuffer.toString("utf8");
    expect(pdfStr.startsWith("%PDF-1.4\n")).toBe(true);
    expect(pdfStr.trimEnd().endsWith("%%EOF")).toBe(true);
    expect(pdfStr).toContain("DRAFT DOCUMENT ONLY");
    expect(sha256Hash).toMatch(/^[a-f0-9]{64}$/);

    const receipt = generateRentReceiptPdfBuffer({
      receiptNumber: "LSF-RR-1234",
      tenancyId: "rten_test_001",
      propertyTitle: "Sea View Flat",
      landlordName: "Test Owner A",
      tenantName: "Test Tenant A",
      periodLabel: "2026-12",
      amountReceivedInr: 45_000,
      paymentDate: "2026-12-03",
      paymentMethod: "NEFT",
      verificationSource: "MANUAL_OWNER_VERIFIED",
      externalReference: "UTR987654321",
    });
    expect(receipt.pdfBuffer.toString("utf8").startsWith("%PDF-1.4\n")).toBe(true);
    expect(receipt.pdfBuffer.toString("utf8")).toContain("LSF-RR-1234");
  });
});

describe("BE-12 Phase 52 — Rent Schedule, Immutable Ledger, Deposits & Reconciliation", () => {
  it("generates exact timezone-safe monthly rent periods, handles February boundaries, and prorates ONLY when authorized", () => {
    expect(computeInclusiveDurationMonths("2026-12-01", "2027-10-31")).toBe(11);

    // Mid-month start (16 Jan -> 28 Feb) without proration
    const noProrate = generateRentSchedulePeriods({
      leaseStartDate: "2027-01-16",
      leaseEndDate: "2027-02-28",
      monthlyRentInr: 31_000,
      rentDueDay: 5,
      prorationAuthorized: false,
    });
    expect(noProrate).toHaveLength(2);
    expect(noProrate[0]!.expectedAmountInr).toBe(31_000);
    expect(noProrate[0]!.isProrated).toBe(false);
    expect(noProrate[1]!.periodEndDate).toBe("2027-02-28");

    // Mid-month start WITH proration authorized (16 days out of 31 in Jan -> 16,000 INR)
    const prorated = generateRentSchedulePeriods({
      leaseStartDate: "2027-01-16",
      leaseEndDate: "2027-02-28",
      monthlyRentInr: 31_000,
      rentDueDay: 5,
      prorationAuthorized: true,
    });
    expect(prorated[0]!.isProrated).toBe(true);
    expect(prorated[0]!.expectedAmountInr).toBe(16_000);
    expect(prorated[1]!.isProrated).toBe(false);
    expect(prorated[1]!.expectedAmountInr).toBe(31_000);
  });

  it("keeps security deposits strictly separate from rent revenue and excludes unverified tenant payment claims from verified balance", () => {
    const summary = computeTenancyFinancialSummary([
      {
        entryId: "e1",
        entryType: "DEPOSIT_EXPECTED",
        amountInr: 150_000,
        direction: "DEBIT",
        isDepositBucket: true,
        verificationSource: "SYSTEM_SCHEDULE",
      },
      {
        entryId: "e2",
        entryType: "DEPOSIT_RECEIVED",
        amountInr: 150_000,
        direction: "CREDIT",
        isDepositBucket: true,
        verificationSource: "MANUAL_OWNER_VERIFIED",
        receiptNumber: "LSF-DR-01",
      },
      {
        entryId: "e3",
        scheduleItemId: "s1",
        entryType: "RENT_CHARGE",
        amountInr: 45_000,
        direction: "DEBIT",
        isDepositBucket: false,
        verificationSource: "SYSTEM_SCHEDULE",
      },
      {
        entryId: "e4",
        scheduleItemId: "s1",
        entryType: "MANUAL_PAYMENT_RECORDED",
        amountInr: 45_000,
        direction: "CREDIT",
        isDepositBucket: false,
        verificationSource: "MANUAL_TENANT_CLAIMED_UNVERIFIED", // Unverified claim MUST NOT mark rent paid!
      },
    ]);

    expect(summary.securityDeposit.currentHeldBalanceInr).toBe(150_000);
    expect(summary.rent.totalScheduledChargesInr).toBe(45_000);
    expect(summary.rent.confirmedManualPaidInr).toBe(0);
    expect(summary.rent.unverifiedTenantClaimedInr).toBe(45_000);
    expect(summary.rent.verifiedOutstandingRentInr).toBe(45_000);
  });

  it("detects duplicate provider payments, missing receipts, receipt on unverified entry, and excess deposit refunds without auto-fabricating corrections", () => {
    const recon = reconcileTenancyFinances([
      {
        entryId: "p1",
        scheduleItemId: "s1",
        entryType: "GATEWAY_PAYMENT_VERIFIED",
        amountInr: 45_000,
        direction: "CREDIT",
        isDepositBucket: false,
        verificationSource: "PAYMENT_GATEWAY_VERIFIED",
        providerPaymentId: "pay_dup_1",
        receiptNumber: null, // missing receipt warning
      },
      {
        entryId: "p2",
        scheduleItemId: "s1",
        entryType: "GATEWAY_PAYMENT_VERIFIED",
        amountInr: 45_000,
        direction: "CREDIT",
        isDepositBucket: false,
        verificationSource: "PAYMENT_GATEWAY_VERIFIED",
        providerPaymentId: "pay_dup_1", // duplicate provider payment critical!
        receiptNumber: "LSF-GW-01",
      },
      {
        entryId: "d1",
        entryType: "DEPOSIT_RECEIVED",
        amountInr: 50_000,
        direction: "CREDIT",
        isDepositBucket: true,
        verificationSource: "MANUAL_OWNER_VERIFIED",
      },
      {
        entryId: "d2",
        entryType: "DEPOSIT_REFUNDED",
        amountInr: 60_000, // exceeds received deposit critical!
        direction: "DEBIT",
        isDepositBucket: true,
        verificationSource: "MANUAL_OWNER_VERIFIED",
      },
    ]);

    expect(recon.isClean).toBe(false);
    const codes = recon.issues.map((i) => i.code);
    expect(codes).toContain("DUPLICATE_PROVIDER_PAYMENT");
    expect(codes).toContain("MISSING_RECEIPT_ON_CONFIRMED_PAYMENT");
    expect(codes).toContain("DEPOSIT_REFUND_EXCEEDS_RECEIVED");
  });
});
