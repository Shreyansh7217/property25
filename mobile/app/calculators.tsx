import React, { useMemo, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { estimateStampDutyServer } from "../src/api/endpoints";
import {
  calculateHomeAffordability,
  calculateHomeLoanEmi,
  calculateRentalYield,
  formatInrFull,
} from "../src/calculators/engine";
import type { StampDutyEstimateResponse } from "../src/contracts/api";
import { Colors, Radius, Spacing, TouchTarget } from "../src/theme/tokens";

type CalcTab = "emi" | "affordability" | "yield" | "stamp";

export default function CalculatorsScreen() {
  const [tab, setTab] = useState<CalcTab>("emi");

  // EMI inputs
  const [principal, setPrincipal] = useState("7500000");
  const [rate, setRate] = useState("8.5");
  const [years, setYears] = useState("20");

  // Affordability inputs
  const [monthlyIncome, setMonthlyIncome] = useState("200000");
  const [existingEmi, setExistingEmi] = useState("15000");
  const [downPayment, setDownPayment] = useState("2000000");

  // Rental Yield inputs
  const [propValue, setPropValue] = useState("10000000");
  const [monthlyRent, setMonthlyRent] = useState("32000");
  const [annualMaint, setAnnualMaint] = useState("36000");

  // Stamp Duty inputs (server-verified MongoDB rules via /api/calculators/stamp-duty/estimate)
  const [stateCode, setStateCode] = useState("KA");
  const [txValue, setTxValue] = useState("10000000");
  const [stampBusy, setStampBusy] = useState(false);
  const [stampResult, setStampResult] = useState<StampDutyEstimateResponse | null>(null);

  const emiOutput = useMemo(() => {
    try {
      return {
        ok: true as const,
        data: calculateHomeLoanEmi({
          loanPrincipalInr: Number(principal),
          annualInterestRatePct: Number(rate),
          tenureYears: Number(years),
        }),
      };
    } catch (e) {
      return { ok: false as const, error: e instanceof Error ? e.message : "Invalid inputs" };
    }
  }, [principal, rate, years]);

  const affordOutput = useMemo(() => {
    try {
      return {
        ok: true as const,
        data: calculateHomeAffordability({
          monthlyIncomeInr: Number(monthlyIncome),
          existingMonthlyEmisInr: Number(existingEmi),
          downPaymentInr: Number(downPayment),
          annualInterestRatePct: Number(rate),
          tenureYears: Number(years),
        }),
      };
    } catch (e) {
      return { ok: false as const, error: e instanceof Error ? e.message : "Invalid inputs" };
    }
  }, [monthlyIncome, existingEmi, downPayment, rate, years]);

  const yieldOutput = useMemo(() => {
    try {
      return {
        ok: true as const,
        data: calculateRentalYield({
          propertyPriceInr: Number(propValue),
          monthlyRentInr: Number(monthlyRent),
          annualMaintenanceAndTaxInr: Number(annualMaint),
        }),
      };
    } catch (e) {
      return { ok: false as const, error: e instanceof Error ? e.message : "Invalid inputs" };
    }
  }, [propValue, monthlyRent, annualMaint]);

  const runStampDuty = async () => {
    setStampBusy(true);
    try {
      const res = await estimateStampDutyServer({
        stateCode: stateCode.trim().toUpperCase(),
        propertyCategory: "RESIDENTIAL",
        buyerCategory: "MALE",
        transactionValueInr: Number(txValue),
      });
      setStampResult(res);
    } catch (err) {
      setStampResult({
        ok: false,
        message: err instanceof Error ? err.message : "Unable to estimate stamp duty.",
      });
    } finally {
      setStampBusy(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
        <View style={styles.tabRow}>
          {(
            [
              ["emi", "EMI"],
              ["affordability", "Affordability"],
              ["yield", "Rental Yield"],
              ["stamp", "Stamp Duty"],
            ] as const
          ).map(([key, label]) => (
            <Pressable
              key={key}
              accessibilityRole="button"
              onPress={() => setTab(key)}
              style={[styles.tabBtn, tab === key && styles.tabBtnActive]}
            >
              <Text style={[styles.tabText, tab === key && styles.tabTextActive]}>{label}</Text>
            </Pressable>
          ))}
        </View>

        {tab === "emi" && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Home Loan EMI Calculator</Text>
            <Text style={styles.label}>Loan Principal (INR)</Text>
            <TextInput style={styles.input} keyboardType="numeric" value={principal} onChangeText={setPrincipal} />
            <Text style={styles.label}>Annual Interest Rate (%)</Text>
            <TextInput style={styles.input} keyboardType="decimal-pad" value={rate} onChangeText={setRate} />
            <Text style={styles.label}>Tenure (Years)</Text>
            <TextInput style={styles.input} keyboardType="numeric" value={years} onChangeText={setYears} />

            {emiOutput.ok ? (
              <View style={styles.resultBox}>
                <Text style={styles.resHighlight}>
                  Monthly EMI: {formatInrFull(emiOutput.data.monthlyEmiInr)}
                </Text>
                <Text style={styles.resLine}>
                  Total Interest: {formatInrFull(emiOutput.data.totalInterestInr)} ({emiOutput.data.interestSharePct}%)
                </Text>
                <Text style={styles.resLine}>
                  Total Repayment: {formatInrFull(emiOutput.data.totalRepaymentInr)}
                </Text>
              </View>
            ) : (
              <Text style={styles.errText}>{emiOutput.error}</Text>
            )}
          </View>
        )}

        {tab === "affordability" && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Home Affordability Estimator (50% FOIR)</Text>
            <Text style={styles.label}>Net Monthly Income (INR)</Text>
            <TextInput style={styles.input} keyboardType="numeric" value={monthlyIncome} onChangeText={setMonthlyIncome} />
            <Text style={styles.label}>Existing Monthly EMIs (INR)</Text>
            <TextInput style={styles.input} keyboardType="numeric" value={existingEmi} onChangeText={setExistingEmi} />
            <Text style={styles.label}>Available Down Payment (INR)</Text>
            <TextInput style={styles.input} keyboardType="numeric" value={downPayment} onChangeText={setDownPayment} />

            {affordOutput.ok ? (
              <View style={styles.resultBox}>
                <Text style={styles.resHighlight}>
                  Est. Property Budget: {formatInrFull(affordOutput.data.maxPropertyBudgetInr)}
                </Text>
                <Text style={styles.resLine}>
                  Max Loan Eligibility: {formatInrFull(affordOutput.data.maxLoanAmountInr)}
                </Text>
                <Text style={styles.resLine}>
                  Eligible Monthly EMI: {formatInrFull(affordOutput.data.eligibleMonthlyEmiInr)}
                </Text>
              </View>
            ) : (
              <Text style={styles.errText}>{affordOutput.error}</Text>
            )}
          </View>
        )}

        {tab === "yield" && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Gross &amp; Net Rental Yield Calculator</Text>
            <Text style={styles.label}>Property Value (INR)</Text>
            <TextInput style={styles.input} keyboardType="numeric" value={propValue} onChangeText={setPropValue} />
            <Text style={styles.label}>Expected Monthly Rent (INR)</Text>
            <TextInput style={styles.input} keyboardType="numeric" value={monthlyRent} onChangeText={setMonthlyRent} />
            <Text style={styles.label}>Annual Maintenance &amp; Property Tax (INR)</Text>
            <TextInput style={styles.input} keyboardType="numeric" value={annualMaint} onChangeText={setAnnualMaint} />

            {yieldOutput.ok ? (
              <View style={styles.resultBox}>
                <Text style={styles.resHighlight}>
                  Gross Yield: {yieldOutput.data.grossYieldPct}% · Net Yield: {yieldOutput.data.netYieldPct}%
                </Text>
                <Text style={styles.resLine}>
                  Annual Net Rental Income: {formatInrFull(yieldOutput.data.netAnnualIncomeInr)}
                </Text>
              </View>
            ) : (
              <Text style={styles.errText}>{yieldOutput.error}</Text>
            )}
          </View>
        )}

        {tab === "stamp" && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Indian Stamp Duty &amp; Registration (Server Rules)</Text>
            <Text style={styles.label}>State Code (e.g. MH, KA, DL, UP, TN)</Text>
            <TextInput
              style={styles.input}
              autoCapitalize="characters"
              value={stateCode}
              onChangeText={setStateCode}
            />
            <Text style={styles.label}>Property Consideration Value (INR)</Text>
            <TextInput style={styles.input} keyboardType="numeric" value={txValue} onChangeText={setTxValue} />

            <Pressable
              accessibilityRole="button"
              onPress={() => void runStampDuty()}
              style={styles.actionBtn}
              disabled={stampBusy}
            >
              {stampBusy ? (
                <ActivityIndicator color={Colors.white} />
              ) : (
                <Text style={styles.actionBtnText}>Calculate Official Stamp Duty</Text>
              )}
            </Pressable>

            {stampResult && (
              <View style={styles.resultBox}>
                {stampResult.ok && stampResult.estimate ? (
                  <>
                    <Text style={styles.resHighlight}>
                      Total Statutory Charges: {formatInrFull(stampResult.estimate.totalStatutoryChargesInr)}
                    </Text>
                    <Text style={styles.resLine}>
                      Stamp Duty ({stampResult.estimate.stampDutyRatePct}%):{" "}
                      {formatInrFull(stampResult.estimate.stampDutyInr)}
                    </Text>
                    <Text style={styles.resLine}>
                      Registration Fee: {formatInrFull(stampResult.estimate.registrationFeeInr)}
                    </Text>
                  </>
                ) : (
                  <Text style={styles.errText}>
                    {stampResult.message || "Verified statutory rule unavailable for this state."}
                  </Text>
                )}
              </View>
            )}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  body: { padding: Spacing.lg, gap: Spacing.md },
  tabRow: { flexDirection: "row", flexWrap: "wrap", gap: Spacing.xs },
  tabBtn: {
    minHeight: 38,
    paddingHorizontal: Spacing.md,
    borderRadius: Radius.full,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
    justifyContent: "center",
  },
  tabBtnActive: { backgroundColor: Colors.brandNavy, borderColor: Colors.brandNavy },
  tabText: { fontSize: 12, fontWeight: "700", color: Colors.textSecondary },
  tabTextActive: { color: Colors.white },
  card: {
    padding: Spacing.lg,
    borderRadius: Radius.lg,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: Spacing.sm,
  },
  cardTitle: { fontSize: 16, fontWeight: "800", color: Colors.textPrimary },
  label: { fontSize: 12, fontWeight: "600", color: Colors.textSecondary },
  input: {
    minHeight: TouchTarget.minHeight,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: Spacing.md,
    fontSize: 14,
    color: Colors.textPrimary,
  },
  actionBtn: {
    marginTop: Spacing.sm,
    minHeight: 46,
    borderRadius: Radius.md,
    backgroundColor: Colors.brandPrimary,
    alignItems: "center",
    justifyContent: "center",
  },
  actionBtnText: { color: Colors.white, fontSize: 14, fontWeight: "700" },
  resultBox: {
    marginTop: Spacing.sm,
    padding: Spacing.md,
    borderRadius: Radius.md,
    backgroundColor: Colors.brandPrimaryLight,
    gap: 4,
  },
  resHighlight: { fontSize: 16, fontWeight: "800", color: Colors.brandNavy },
  resLine: { fontSize: 13, color: Colors.textPrimary },
  errText: { fontSize: 13, color: Colors.danger },
});
