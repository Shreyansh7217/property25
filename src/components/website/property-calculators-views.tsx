"use client";

/**
 * Backward-Compatible Calculator Views Export Bridge (UI-15)
 * Re-exports the upgraded UI-15 calculator clients under existing component names
 * so legacy routes, tests, and imports continue operating seamlessly.
 */

export { EmiCalculatorClient as EmiCalculatorView } from "@/components/calculators/emi-calculator-client";
export {
  AffordabilityCalculatorClient as AffordabilityCalculatorView,
  DownPaymentCalculatorClient as DownPaymentCalculatorView,
} from "@/components/calculators/affordability-and-downpayment-clients";
export {
  AreaConverterClient as AreaConverterView,
  RentalYieldCalculatorClient as RentalYieldCalculatorView,
} from "@/components/calculators/area-and-yield-clients";
export {
  BuyingCostCalculatorClient as BuyingCostCalculatorView,
  StampDutyCalculatorClient as StampDutyCalculatorView,
} from "@/components/calculators/stamp-duty-and-buying-cost-clients";
export { HomeLoanComparisonClient as HomeLoanComparisonView } from "@/components/calculators/home-loan-comparison-client";
export { ToolsHubClient as ResourcesHubView } from "@/components/calculators/tools-hub-client";
