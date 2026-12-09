import * as React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import {
  calculateDetailedAffordability,
  calculateDetailedEmi,
  calculateDownPaymentPlan,
  calculateLoanPrepayment,
  compareHomeLoanOffers,
} from "@/lib/calculators/emi-and-loan-engine";
import {
  calculateDetailedRentalYield,
  calculatePricePerArea,
  convertExtendedPropertyArea,
} from "@/lib/calculators/area-and-yield-engine";
import {
  formatIndianCompactInr,
  formatInrExact,
  parseValidatedNumber,
} from "@/lib/calculators/financial-formatters";
import {
  calculatePropertyBuyingCost,
  calculateStampDutyAndRegistration,
} from "@/lib/calculators/stamp-duty-rules";
import { EmiCalculatorClient } from "@/components/calculators/emi-calculator-client";
import {
  AffordabilityCalculatorClient,
  DownPaymentCalculatorClient,
} from "@/components/calculators/affordability-and-downpayment-clients";
import {
  BuyingCostCalculatorClient,
  StampDutyCalculatorClient,
} from "@/components/calculators/stamp-duty-and-buying-cost-clients";
import { AreaConverterClient } from "@/components/calculators/area-and-yield-clients";
import { HomeLoanComparisonClient } from "@/components/calculators/home-loan-comparison-client";
import { ToolsHubClient } from "@/components/calculators/tools-hub-client";

describe("UI-15 — Property Financial Tools, Pure Engines, Verified Rules & UI", () => {
  describe("1. Financial Formatters & Safe Numeric Parsing", () => {
    it("formats ₹1,50,000 and ₹1.5 Lakh consistently without losing numeric identity", () => {
      expect(formatInrExact(150_000)).toBe("₹1,50,000");
      expect(formatIndianCompactInr(150_000)).toBe("₹1.5 Lakh");
      expect(formatIndianCompactInr(42_000_000)).toBe("₹4.2 Cr");
    });

    it("guards empty input, negatives, NaN strings, and excessive decimals cleanly", () => {
      expect(parseValidatedNumber("", { label: "Principal" }).valid).toBe(false);
      expect(parseValidatedNumber("-500", { label: "Principal" }).valid).toBe(false);
      expect(parseValidatedNumber("abc", { label: "Principal" }).valid).toBe(false);
      expect(
        parseValidatedNumber("8.1234", { label: "Rate", maxDecimals: 2 }).valid
      ).toBe(false);
      expect(
        parseValidatedNumber("75,00,000", { label: "Principal" }).value
      ).toBe(7_500_000);
    });
  });

  describe("2. EMI, Amortization & Prepayment Mathematical Accuracy (Known-Value Tests)", () => {
    it("matches independently verified EMI for ₹50L @ 8.4% over 20 years and zeroes final balance", () => {
      const res = calculateDetailedEmi({
        loanPrincipalInr: 5_000_000,
        annualInterestRatePct: 8.4,
        tenureValue: 20,
        tenureUnit: "YEARS",
        startMonthIso: "2027-01",
      });

      expect(res.monthlyEmiInr).toBe(43_075);
      expect(res.totalMonths).toBe(240);
      expect(res.monthlySchedule.length).toBe(240);
      expect(res.monthlySchedule[0]?.periodLabel).toBe("Jan 2027");
      expect(res.monthlySchedule[239]?.closingBalanceInr).toBe(0);
      expect(res.yearlySchedule[19]?.closingBalanceInr).toBe(0);
    });

    it("handles zero interest, short 12-month tenure (12% p.a.), and throws on invalid rates", () => {
      const zeroRes = calculateDetailedEmi({
        loanPrincipalInr: 1_200_000,
        annualInterestRatePct: 0,
        tenureValue: 120,
        tenureUnit: "MONTHS",
      });
      expect(zeroRes.monthlyEmiInr).toBe(10_000);
      expect(zeroRes.totalInterestInr).toBe(0);
      expect(zeroRes.monthlySchedule[119]?.closingBalanceInr).toBe(0);

      const shortRes = calculateDetailedEmi({
        loanPrincipalInr: 100_000,
        annualInterestRatePct: 12,
        tenureValue: 12,
        tenureUnit: "MONTHS",
      });
      // Known exact value: 100000 * 0.01 * (1.01^12) / (1.01^12 - 1) = 8884.88 -> 8885
      expect(shortRes.monthlyEmiInr).toBe(8_885);

      expect(() =>
        calculateDetailedEmi({
          loanPrincipalInr: 5_000_000,
          annualInterestRatePct: -1,
          tenureValue: 20,
          tenureUnit: "YEARS",
        })
      ).toThrow();
    });

    it("simulates Reduce-Tenure and Reduce-EMI prepayment schedules accurately without post-payoff interest", () => {
      const reduceTenure = calculateLoanPrepayment({
        outstandingPrincipalInr: 7_500_000,
        annualInterestRatePct: 8.5,
        remainingMonths: 240,
        oneTimePrepaymentInr: 500_000,
        prepaymentMonth: 24,
        strategy: "REDUCE_TENURE",
      });

      expect(reduceTenure.revised.totalMonths).toBeLessThan(240);
      expect(reduceTenure.monthsSaved).toBeGreaterThanOrEqual(20);
      expect(reduceTenure.estimatedInterestSavedInr).toBeGreaterThan(1_000_000);
      expect(reduceTenure.revised.revisedMonthlyEmiInr).toBe(
        reduceTenure.original.monthlyEmiInr
      );

      const reduceEmi = calculateLoanPrepayment({
        outstandingPrincipalInr: 7_500_000,
        annualInterestRatePct: 8.5,
        remainingMonths: 240,
        oneTimePrepaymentInr: 500_000,
        prepaymentMonth: 24,
        strategy: "REDUCE_EMI",
      });

      expect(reduceEmi.revised.totalMonths).toBe(240);
      expect(reduceEmi.revised.revisedMonthlyEmiInr).toBeLessThan(
        reduceEmi.original.monthlyEmiInr
      );
      expect(reduceEmi.monthlyEmiReductionInr).toBeGreaterThan(4_000);
      expect(reduceEmi.estimatedInterestSavedInr).toBeGreaterThan(400_000);
    });
  });

  describe("3. Down Payment & Affordability Planning", () => {
    it("handles 0%, 20%, 100%, and rejects down payment greater than property price", () => {
      const zeroDp = calculateDownPaymentPlan({
        propertyPriceInr: 10_000_000,
        downPaymentMode: "PERCENT",
        downPaymentValue: 0,
        annualInterestRatePct: 8.5,
        tenureYears: 20,
      });
      expect(zeroDp.illustrativeLoanPrincipalInr).toBe(10_000_000);
      expect(zeroDp.loanToValuePct).toBe(100);

      const partialDp = calculateDownPaymentPlan({
        propertyPriceInr: 10_000_000,
        downPaymentMode: "PERCENT",
        downPaymentValue: 20,
        annualInterestRatePct: 8.5,
        tenureYears: 20,
      });
      expect(partialDp.downPaymentInr).toBe(2_000_000);
      expect(partialDp.illustrativeLoanPrincipalInr).toBe(8_000_000);
      expect(partialDp.loanToValuePct).toBe(80);

      const fullDp = calculateDownPaymentPlan({
        propertyPriceInr: 10_000_000,
        downPaymentMode: "PERCENT",
        downPaymentValue: 100,
        annualInterestRatePct: 8.5,
        tenureYears: 20,
      });
      expect(fullDp.illustrativeLoanPrincipalInr).toBe(0);
      expect(fullDp.monthlyEmiInr).toBe(0);

      expect(() =>
        calculateDownPaymentPlan({
          propertyPriceInr: 10_000_000,
          downPaymentMode: "AMOUNT",
          downPaymentValue: 12_000_000,
          annualInterestRatePct: 8.5,
          tenureYears: 20,
        })
      ).toThrow();
    });

    it("defines debt ratio numerator/denominator explicitly in Affordability output", () => {
      const res = calculateDetailedAffordability({
        monthlyHouseholdIncomeInr: 200_000,
        incomeBasis: "TAKE_HOME",
        existingMonthlyDebtEmisInr: 20_000,
        availableDownPaymentInr: 2_500_000,
        indicativeInterestRatePct: 8.5,
        tenureYears: 20,
        comfortableRatioPct: 45,
      });

      // 45% of 2,00,000 = 90,000 minus 20,000 existing = 70,000/mo available EMI
      expect(res.illustrativeAffordableEmiInr).toBe(70_000);
      expect(res.ratioDefinition.appliedHousingPlusDebtRatioPct).toBe(45);
      expect(res.ratioDefinition.denominatorLabel).toContain("Take-Home");
      expect(res.disclaimer).toContain("not a home loan approval");
    });
  });

  describe("4. Exact Area Conversion, Regional Units, Price-per-Area & Rental Yield", () => {
    it("performs exact international conversions and round-trips cleanly", () => {
      const sqydToSqft = convertExtendedPropertyArea({
        amount: 200,
        fromUnit: "SQYD",
        toUnit: "SQFT",
      });
      expect(sqydToSqft.convertedValue).toBe(1800);

      const acreToSqft = convertExtendedPropertyArea({
        amount: 1,
        fromUnit: "ACRE",
        toUnit: "SQFT",
      });
      expect(acreToSqft.convertedValue).toBe(43560);

      const haToSqm = convertExtendedPropertyArea({
        amount: 1,
        fromUnit: "HECTARE",
        toUnit: "SQM",
      });
      expect(haToSqm.convertedValue).toBe(10000);

      const sqftToSqm = convertExtendedPropertyArea({
        amount: 1000,
        fromUnit: "SQFT",
        toUnit: "SQM",
      });
      expect(sqftToSqm.convertedValue).toBe(92.903);

      const roundTrip = convertExtendedPropertyArea({
        amount: sqftToSqm.convertedExact,
        fromUnit: "SQM",
        toUnit: "SQFT",
      });
      expect(roundTrip.convertedValue).toBe(1000);

      // Regional explicit units
      const kanalToMarla = convertExtendedPropertyArea({
        amount: 1,
        fromUnit: "KANAL_PUNJAB_HARYANA",
        toUnit: "MARLA_PUNJAB_HARYANA",
      });
      expect(kanalToMarla.convertedValue).toBe(20);
      expect(kanalToMarla.involvesRegionalUnit).toBe(true);
    });

    it("computes price-per-area with strict Carpet Area semantics", () => {
      const ppa = calculatePricePerArea({
        propertyPriceInr: 12_000_000,
        areaValue: 1200,
        areaUnit: "SQFT",
        areaType: "CARPET",
      });
      expect(ppa.pricePerSqftInr).toBe(10_000);
      expect(ppa.areaTypeLabel).toBe("RERA Carpet Area");
      expect(ppa.comparabilityWarning).toContain("Super Built-up");
    });

    it("computes gross yield, unlevered net yield, acquisition denominator, and negative cash flow", () => {
      const base = calculateDetailedRentalYield({
        propertyPurchasePriceInr: 10_000_000,
        monthlyRentInr: 40_000,
        annualMaintenanceInr: 25_000,
        annualOtherExpensesInr: 15_000,
        vacancyMonthsPerYear: 1,
      });
      expect(base.grossAnnualRentInr).toBe(480_000);
      expect(base.effectiveAnnualRentInr).toBe(440_000);
      expect(base.netOperatingIncomeInr).toBe(400_000);
      expect(base.grossYieldPct).toBe(4.8);
      expect(base.netYieldPct).toBe(4);
      expect(base.isNegativeCashflow).toBe(false);

      const withAcq = calculateDetailedRentalYield({
        propertyPurchasePriceInr: 10_000_000,
        monthlyRentInr: 40_000,
        annualMaintenanceInr: 25_000,
        annualOtherExpensesInr: 15_000,
        vacancyMonthsPerYear: 1,
        acquisitionCostsInr: 1_000_000,
        includeAcquisitionCostsInDenominator: true,
      });
      expect(withAcq.investmentDenominatorInr).toBe(11_000_000);
      expect(withAcq.netYieldPct).toBe(3.64);

      const neg = calculateDetailedRentalYield({
        propertyPurchasePriceInr: 10_000_000,
        monthlyRentInr: 10_000,
        annualMaintenanceInr: 150_000,
        annualOtherExpensesInr: 20_000,
        vacancyMonthsPerYear: 2,
      });
      expect(neg.isNegativeCashflow).toBe(true);
      expect(neg.netYieldPct).toBeLessThan(0);
      expect(neg.illustrativePaybackYears).toBeNull();
    });
  });

  describe("5. Verified Official Stamp Duty Rules, Registration Caps & Unverified States", () => {
    it("calculates Maharashtra Mumbai MCGM rules with ₹30,000 registration cap and strict women concession", () => {
      const male = calculateStampDutyAndRegistration({
        stateCode: "MH",
        subJurisdictionCode: "MUMBAI_MCGM",
        transactionValueInr: 10_000_000,
        buyerCategory: "MALE",
        propertyCategory: "RESIDENTIAL",
      });
      expect(male.status).toBe("OFFICIAL_RULE_ESTIMATE");
      expect(male.stampDutyTotalInr).toBe(600_000); // 6%
      expect(male.registrationFeeInr).toBe(30_000); // capped at ₹30,000
      expect(male.registrationCapApplied).toBe(true);
      expect(male.totalStatutoryEstimateInr).toBe(630_000);

      const femaleRes = calculateStampDutyAndRegistration({
        stateCode: "MH",
        subJurisdictionCode: "MUMBAI_MCGM",
        transactionValueInr: 10_000_000,
        buyerCategory: "FEMALE_SOLE",
        propertyCategory: "RESIDENTIAL",
      });
      expect(femaleRes.stampDutyTotalInr).toBe(500_000); // 5%
      expect(femaleRes.registrationFeeInr).toBe(30_000); // no gender rebate on reg fee

      const jointRes = calculateStampDutyAndRegistration({
        stateCode: "MH",
        subJurisdictionCode: "MUMBAI_MCGM",
        transactionValueInr: 10_000_000,
        buyerCategory: "JOINT_MALE_FEMALE",
        propertyCategory: "RESIDENTIAL",
      });
      expect(jointRes.stampDutyTotalInr).toBe(600_000); // concession forfeited when male co-owner added

      const higherReadyReckoner = calculateStampDutyAndRegistration({
        stateCode: "MH",
        subJurisdictionCode: "MUMBAI_MCGM",
        transactionValueInr: 10_000_000,
        guidelineValueInr: 12_000_000,
        buyerCategory: "MALE",
        propertyCategory: "RESIDENTIAL",
      });
      expect(higherReadyReckoner.chargeableValueInr).toBe(12_000_000);
      expect(higherReadyReckoner.stampDutyTotalInr).toBe(720_000);
    });

    it("calculates Karnataka Urban slabs + cess/surcharge + 2% Registration Fee (effective Aug 31, 2025)", () => {
      const ka = calculateStampDutyAndRegistration({
        stateCode: "KA",
        subJurisdictionCode: "URBAN_CORPORATION",
        transactionValueInr: 10_000_000,
      });
      expect(ka.status).toBe("OFFICIAL_RULE_ESTIMATE");
      expect(ka.stampDutyTotalInr).toBe(560_000); // 5% + 10% cess + 2% surcharge on duty
      expect(ka.registrationFeeInr).toBe(200_000); // 2%
      expect(ka.totalStatutoryEstimateInr).toBe(760_000);
    });

    it("calculates NCT of Delhi female concession + 1% reg + ₹100 pasting", () => {
      const dl = calculateStampDutyAndRegistration({
        stateCode: "DL",
        transactionValueInr: 10_000_000,
        buyerCategory: "FEMALE_SOLE",
      });
      expect(dl.stampDutyTotalInr).toBe(400_000);
      expect(dl.registrationFeeInr).toBe(100_100);
      expect(dl.totalStatutoryEstimateInr).toBe(500_100);
    });

    it("keeps unverified jurisdictions unavailable and never treats missing statutory rules as ₹0", () => {
      const unverified = calculateStampDutyAndRegistration({
        stateCode: "HR",
        transactionValueInr: 10_000_000,
      });
      expect(unverified.status).toBe("UNAVAILABLE_PENDING_VERIFICATION");
      expect(unverified.stampDutyTotalInr).toBeNull();
      expect(unverified.registrationFeeInr).toBeNull();

      const buyingCost = calculatePropertyBuyingCost({
        propertyPriceInr: 10_000_000,
        stateCode: "HR",
        brokeragePct: 1,
        loanAmountInr: 8_000_000,
        loanProcessingFeePct: 0.5,
        legalAndMiscChargesInr: 50_000,
        gstPct: 0,
      });
      expect(buyingCost.hasExcludedUnavailableStatutory).toBe(true);
      expect(buyingCost.statutoryTotalInr).toBeNull();
      expect(
        buyingCost.lineItems.some((item) => item.sourceTag === "UNAVAILABLE")
      ).toBe(true);
    });
  });

  describe("6. Manual Home Loan Comparison Trade-Offs", () => {
    it("highlights EMI vs Total Cost trade-off and floating +1% sensitivity", () => {
      const cmp = compareHomeLoanOffers([
        {
          id: "a",
          label: "Offer A",
          principalInr: 7_500_000,
          annualInterestRatePct: 8.5,
          rateType: "FLOATING",
          tenureYears: 20,
          processingFeeType: "FLAT",
          processingFeeValue: 15_000,
          otherUpfrontChargesInr: 5_000,
        },
        {
          id: "b",
          label: "Offer B",
          principalInr: 7_500_000,
          annualInterestRatePct: 8.65,
          rateType: "FLOATING",
          tenureYears: 25,
          processingFeeType: "FLAT",
          processingFeeValue: 10_000,
          otherUpfrontChargesInr: 5_000,
        },
      ]);

      expect(cmp.lowestEmiOfferId).toBe("b");
      expect(cmp.lowestTotalCostOfferId).toBe("a");
      expect(cmp.tradeOffHighlight).toContain("lower monthly EMI");
      expect(cmp.offers[0]?.floatingSensitivity?.plusOnePctEmiInr).toBeGreaterThan(
        cmp.offers[0]!.monthlyEmiInr
      );
    });
  });

  describe("7. Interactive React Components & Privacy / Prefill Behavior", () => {
    it("prefills property price on EMI calculator, handles empty input without NaN, and simulates prepayment", () => {
      render(
        <EmiCalculatorClient
          initialPrefill={{
            priceInr: 42_000_000,
            propertyTitle: "4 BHK Garden Villa Whitefield",
            propertyRef: "LSF-101",
            propertySlug: "4-bhk-garden-villa-whitefield",
          }}
        />
      );

      expect(screen.getByText(/Pre-filled from published listing/i)).toBeTruthy();
      const principalInput = screen.getByLabelText(/Loan Principal Amount/i) as HTMLInputElement;
      expect(principalInput.value).toBe("42000000");

      // Clearing input shows validation error instead of NaN or silently snapping
      fireEvent.change(principalInput, { target: { value: "" } });
      expect(principalInput.value).toBe("");
      expect(
        screen.getAllByText(/Enter a value for Loan Principal Amount/i).length
      ).toBeGreaterThan(0);

      // Restore valid amount and toggle prepayment
      fireEvent.change(principalInput, { target: { value: "7500000" } });
      expect(screen.getByTestId("emi-monthly-value")).toHaveTextContent("₹65,087");

      fireEvent.click(screen.getByRole("button", { name: /Model a Prepayment Scenario/i }));
      expect(screen.getByTestId("prepay-interest-saved")).toBeTruthy();
    });

    it("renders Affordability without approval claims and keeps personal income out of share links", () => {
      render(<AffordabilityCalculatorClient />);
      expect(screen.getByTestId("affordability-max-budget")).toBeTruthy();
      expect(screen.getByText(/Not a Loan Approval Guarantee/i)).toBeTruthy();
      expect(screen.queryByRole("button", { name: /Copy Share Link/i })).toBeNull();
    });

    it("renders Down Payment, Area Price-per-SqFt, Stamp Duty verified/unavailable states, Buying Cost, Loan Comparison & Hub", () => {
      const { unmount: u1 } = render(<DownPaymentCalculatorClient />);
      expect(screen.getByTestId("dp-amount-value")).toHaveTextContent("₹20,00,000");
      u1();

      const { unmount: u2 } = render(<AreaConverterClient />);
      expect(screen.getByTestId("price-per-sqft-value")).toHaveTextContent("₹10,000");
      u2();

      const { unmount: u3 } = render(<StampDutyCalculatorClient />);
      expect(screen.getByTestId("stamp-duty-total")).toHaveTextContent("₹7,60,000");
      fireEvent.change(screen.getByLabelText(/State \/ Union Territory/i), {
        target: { value: "HR" },
      });
      expect(screen.getByTestId("stamp-duty-unavailable-state")).toBeTruthy();
      u3();

      const { unmount: u4 } = render(<BuyingCostCalculatorClient />);
      expect(screen.getByTestId("buying-cost-total")).toBeTruthy();
      u4();

      const { unmount: u5 } = render(<HomeLoanComparisonClient />);
      expect(screen.getByText(/Your Entered Offers \(2\/4\)/i)).toBeTruthy();
      fireEvent.click(screen.getByRole("button", { name: /Add Offer/i }));
      expect(screen.getByText(/Your Entered Offers \(3\/4\)/i)).toBeTruthy();
      u5();

      render(<ToolsHubClient />);
      expect(screen.getByText("Make Smarter Property Decisions.")).toBeTruthy();
    });
  });
});
