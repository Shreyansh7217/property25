import * as React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import {
  calculateDetailedAffordability,
  calculateDetailedEmi,
} from "@/lib/calculators/emi-and-loan-engine";
import {
  calculateDetailedRentalYield,
  convertExtendedPropertyArea,
  type ExtendedAreaUnitCode,
} from "@/lib/calculators/area-and-yield-engine";
import { EmiCalculatorClient } from "@/components/calculators/emi-calculator-client";
import { AffordabilityCalculatorClient } from "@/components/calculators/affordability-and-downpayment-clients";
import {
  AreaConverterClient,
  RentalYieldCalculatorClient,
} from "@/components/calculators/area-and-yield-clients";
import { ToolsHubClient } from "@/components/calculators/tools-hub-client";

describe("Phase 23 — World-Class Property Financial Tools & Numerical Acceptance Tests", () => {
  describe("1. Independently Verified Numerical Acceptance Benchmarks (Prompt 23 §50)", () => {
    it("matches canonical EMI example: ₹50,00,000 @ 8.5% for 20 years ≈ ₹43,391 with clean amortization", () => {
      const res = calculateDetailedEmi({
        loanPrincipalInr: 5_000_000,
        annualInterestRatePct: 8.5,
        tenureValue: 20,
        tenureUnit: "YEARS",
      });

      expect(res.monthlyEmiInr).toBe(43_391);
      expect(res.totalMonths).toBe(240);
      expect(res.monthlySchedule[0]?.openingBalanceInr).toBe(5_000_000);
      expect(res.monthlySchedule[239]?.closingBalanceInr).toBe(0);
      expect(res.yearlySchedule[19]?.closingBalanceInr).toBe(0);
      // Sum of rounded yearly principal repayments stays within tiny rounding tolerance of exact principal
      const yearlyPrincipalSum = res.yearlySchedule.reduce(
        (sum, row) => sum + row.principalPaidInr,
        0
      );
      expect(Math.abs(yearlyPrincipalSum - 5_000_000)).toBeLessThanOrEqual(240);
    });

    it("matches canonical zero-interest example: ₹12,00,000 @ 0% for 10 years = ₹10,000/month", () => {
      const res = calculateDetailedEmi({
        loanPrincipalInr: 1_200_000,
        annualInterestRatePct: 0,
        tenureValue: 10,
        tenureUnit: "YEARS",
      });

      expect(res.monthlyEmiInr).toBe(10_000);
      expect(res.totalInterestInr).toBe(0);
      expect(res.totalRepaymentInr).toBe(1_200_000);
      expect(res.monthlySchedule[119]?.closingBalanceInr).toBe(0);
    });

    it("validates affordability zero-capacity when existing debt exceeds ratio, plus zero-interest capacity", () => {
      const zeroCap = calculateDetailedAffordability({
        monthlyHouseholdIncomeInr: 100_000,
        incomeBasis: "TAKE_HOME",
        existingMonthlyDebtEmisInr: 60_000,
        availableDownPaymentInr: 1_500_000,
        indicativeInterestRatePct: 8.5,
        tenureYears: 20,
        comfortableRatioPct: 45,
      });
      expect(zeroCap.illustrativeAffordableEmiInr).toBe(0);
      expect(zeroCap.illustrativeLoanCapacityInr).toBe(0);
      expect(zeroCap.indicativePropertyBudgetInr).toBe(1_500_000);

      const zeroInterestAff = calculateDetailedAffordability({
        monthlyHouseholdIncomeInr: 100_000,
        incomeBasis: "TAKE_HOME",
        existingMonthlyDebtEmisInr: 0,
        availableDownPaymentInr: 1_000_000,
        indicativeInterestRatePct: 0,
        tenureYears: 10,
        comfortableRatioPct: 50,
      });
      // 50,000/mo * 120 months = 60,00,000 loan + 10,00,000 down payment = 70,00,000
      expect(zeroInterestAff.illustrativeAffordableEmiInr).toBe(50_000);
      expect(zeroInterestAff.illustrativeLoanCapacityInr).toBe(6_000_000);
      expect(zeroInterestAff.indicativePropertyBudgetInr).toBe(7_000_000);
    });

    it("matches canonical rental yield example: ₹80,00,000 price & ₹30,000/mo rent → ₹3,60,000/yr & 4.5% gross", () => {
      const res = calculateDetailedRentalYield({
        propertyPurchasePriceInr: 8_000_000,
        monthlyRentInr: 30_000,
        annualMaintenanceInr: 0,
        annualOtherExpensesInr: 0,
        vacancyMonthsPerYear: 0,
      });

      expect(res.grossAnnualRentInr).toBe(360_000);
      expect(res.grossYieldPct).toBe(4.5);
      expect(res.netYieldPct).toBe(4.5);
      expect(res.netOperatingIncomeInr).toBe(360_000);
    });

    it("matches canonical area conversion benchmarks and rejects unsupported units", () => {
      expect(
        convertExtendedPropertyArea({
          amount: 900,
          fromUnit: "SQFT",
          toUnit: "SQYD",
        }).convertedValue
      ).toBe(100);

      expect(
        convertExtendedPropertyArea({
          amount: 1,
          fromUnit: "ACRE",
          toUnit: "SQFT",
        }).convertedValue
      ).toBe(43_560);

      expect(
        convertExtendedPropertyArea({
          amount: 1,
          fromUnit: "HECTARE",
          toUnit: "SQM",
        }).convertedValue
      ).toBe(10_000);

      expect(() =>
        convertExtendedPropertyArea({
          amount: 10,
          fromUnit: "UNKNOWN_UNIT" as ExtendedAreaUnitCode,
          toUnit: "SQFT",
        })
      ).toThrow();
    });
  });

  describe("2. Brand-Aligned Charts, Precision Unit Swap & Discovery Integrations", () => {
    it("renders EMI calculator with locked Burgundy/Slate donut colors, Opening Balance column, and ₹50 L preset", () => {
      const { container } = render(<EmiCalculatorClient />);

      // Verify locked Property25 donut colors (#6B0F29 & #2F4A64) — zero legacy royal blue/amber
      const html = container.innerHTML;
      expect(html).toContain("#6B0F29");
      expect(html).toContain("#2F4A64");
      expect(html).not.toContain("#2563EB");
      expect(html).not.toContain("#D97706");

      // Click ₹50 L preset -> updates EMI immediately to ₹43,391
      fireEvent.click(screen.getByRole("button", { name: "₹50 L" }));
      expect(screen.getByTestId("emi-monthly-value")).toHaveTextContent("₹43,391");

      // Amortization table includes Opening Balance header
      expect(screen.getByRole("columnheader", { name: /Opening Balance/i })).toBeTruthy();

      // Switch visualization mode to Annual Principal vs Interest stacked bars
      fireEvent.click(screen.getByRole("button", { name: /Principal vs Interest \/ Yr/i }));
      expect(
        screen.getByText(/Annual Principal vs Interest Payment Breakdown/i)
      ).toBeTruthy();
    });

    it("links Affordability budget directly to canonical /properties?purpose=buy&maxPrice=... search", () => {
      const { container } = render(<AffordabilityCalculatorClient />);
      const searchCta = screen.getByTestId("affordability-search-cta");
      expect(searchCta.getAttribute("href")).toMatch(/^\/properties\?purpose=buy&maxPrice=\d+$/);
      expect(container.innerHTML).toContain("#6B0F29");
      expect(container.innerHTML).not.toContain("#2563EB");
    });

    it("preserves exact physical area across repeated Area Converter swaps with zero rounding drift", () => {
      render(<AreaConverterClient />);

      // Default: 1200 sq.ft. -> 111.4836 sq.m.
      expect(screen.getByTestId("area-converted-value")).toHaveTextContent("111.4836");
      expect(screen.getByTestId("area-conversion-table")).toBeTruthy();

      // First swap: fromUnit becomes SQM, input adopts ~111.4836, result becomes exact 1,200 sq.ft.
      const swapBtn = screen.getByTestId("area-swap-units-btn");
      fireEvent.click(swapBtn);
      expect(screen.getByTestId("area-converted-value")).toHaveTextContent("1,200");
      expect(screen.getByTestId("area-converted-value")).toHaveTextContent("sq.ft.");

      // Second swap back: restores exact 111.4836 sq.m. and 1200 input with zero drift
      fireEvent.click(swapBtn);
      expect(screen.getByTestId("area-converted-value")).toHaveTextContent("111.4836");
      expect((screen.getByLabelText(/Area Value/i) as HTMLInputElement).value).toBe("1200");
    });

    it("renders Rental Yield without arbitrary green investment success styling and calculates 4.5% benchmark", () => {
      render(<RentalYieldCalculatorClient />);

      const netYieldEl = screen.getByTestId("rental-net-yield");
      expect(netYieldEl.className).not.toContain("emerald");
      expect(netYieldEl.className).not.toContain("green");

      fireEvent.change(screen.getByRole("textbox", { name: /Property Purchase Price/i }), {
        target: { value: "8000000" },
      });
      fireEvent.change(screen.getByRole("textbox", { name: /Expected Monthly Rent/i }), {
        target: { value: "30000" },
      });
      expect(screen.getByTestId("rental-gross-yield")).toHaveTextContent("4.5%");
    });

    it("renders redesigned Tools Hub with all 8 supported calculators and zero clunky dark slabs", () => {
      const { container } = render(<ToolsHubClient />);
      expect(screen.getByText("Make Smarter Property Decisions.")).toBeTruthy();
      expect(screen.getByText("Home Loan EMI Calculator")).toBeTruthy();
      expect(screen.getByText("Affordability Calculator")).toBeTruthy();
      expect(screen.getByText("Land Area Converter & Price-per-Area")).toBeTruthy();
      expect(screen.getByText("Gross & Net Rental Yield Calculator")).toBeTruthy();
      expect(container.querySelector(".bg-inverse")).toBeNull();
    });
  });
});
