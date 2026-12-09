import React from "react";
import { Pressable, SafeAreaView, ScrollView, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { LockedFeatureNoticeCard } from "../../src/components/StateViews";
import { getPushReadinessStatus } from "../../src/notifications/push-readiness";
import { useMobileApp } from "../../src/state/app-context";
import { Colors, Radius, Spacing, TouchTarget } from "../../src/theme/tokens";

export default function MoreResourcesScreen() {
  const router = useRouter();
  const { locale, setLocale, compareSlugs, bootstrap, config, t } = useMobileApp();
  const pushStatus = getPushReadinessStatus();

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.body}>
        <Text style={styles.heading}>Tools &amp; Platform Resources</Text>

        <View style={styles.card}>
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push("/calculators")}
            style={styles.row}
          >
            <Ionicons name="calculator-outline" size={20} color={Colors.brandPrimary} />
            <View style={styles.rowText}>
              <Text style={styles.rowTitle}>Financial Calculators</Text>
              <Text style={styles.rowSub}>EMI, Affordability, Rental Yield &amp; Verified Stamp Duty</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={Colors.textMuted} />
          </Pressable>

          <View style={styles.divider} />

          <Pressable
            accessibilityRole="button"
            onPress={() => router.push("/compare")}
            style={styles.row}
          >
            <Ionicons name="git-compare-outline" size={20} color={Colors.brandPrimary} />
            <View style={styles.rowText}>
              <Text style={styles.rowTitle}>Compare Properties ({compareSlugs.length}/4)</Text>
              <Text style={styles.rowSub}>Server-validated side-by-side comparison</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={Colors.textMuted} />
          </Pressable>

          <View style={styles.divider} />

          <Pressable
            accessibilityRole="button"
            onPress={() => router.push("/locality")}
            style={styles.row}
          >
            <Ionicons name="analytics-outline" size={20} color={Colors.brandPrimary} />
            <View style={styles.rowText}>
              <Text style={styles.rowTitle}>Locality Intelligence</Text>
              <Text style={styles.rowSub}>Measured market insights &amp; verified nearby facilities</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={Colors.textMuted} />
          </Pressable>

          <View style={styles.divider} />

          <Pressable
            accessibilityRole="button"
            onPress={() => router.push("/account-gate")}
            style={styles.row}
          >
            <Ionicons name="shield-checkmark-outline" size={20} color={Colors.brandNavy} />
            <View style={styles.rowText}>
              <Text style={styles.rowTitle}>Account, Saved Items &amp; Feature Locks</Text>
              <Text style={styles.rowSub}>
                {bootstrap?.publicLaunchMode !== false
                  ? "Locked in Public Launch Mode · Guest Discovery Active"
                  : "Secure Session & Device Readiness"}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={Colors.textMuted} />
          </Pressable>
        </View>

        {/* Language Toggle (EN / HI UI Shell Readiness) */}
        <View style={styles.card}>
          <Text style={styles.sectionLabel}>Display Language (UI Shell)</Text>
          <View style={styles.langRow}>
            {(["en", "hi"] as const).map((code) => (
              <Pressable
                key={code}
                accessibilityRole="button"
                onPress={() => setLocale(code)}
                style={[styles.langBtn, locale === code && styles.langBtnActive]}
              >
                <Text style={[styles.langText, locale === code && styles.langTextActive]}>
                  {code === "en" ? "English (India)" : "हिन्दी (UI Labels)"}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>

        <LockedFeatureNoticeCard title={t.lockedNoticeTitle} body={t.lockedNoticeBody} />

        <View style={styles.metaCard}>
          <Text style={styles.metaLine}>Brand: property25 · App v{config.appVersion}</Text>
          <Text style={styles.metaLine}>Environment: {config.appEnv}</Text>
          <Text style={styles.metaLine}>
            Push Delivery: {pushStatus.pushDeliveryLive ? "LIVE" : "DISABLED (NOT LIVE)"}
          </Text>
          <Text style={styles.metaLine}>
            Public Launch Mode: {bootstrap?.publicLaunchMode === false ? "false" : "true (Enforced)"}
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  body: { padding: Spacing.lg, gap: Spacing.lg },
  heading: { fontSize: 20, fontWeight: "800", color: Colors.textPrimary },
  card: {
    borderRadius: Radius.lg,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.md,
    gap: Spacing.sm,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
    minHeight: TouchTarget.minHeight + 8,
    paddingVertical: Spacing.xs,
  },
  rowText: { flex: 1 },
  rowTitle: { fontSize: 15, fontWeight: "700", color: Colors.textPrimary },
  rowSub: { fontSize: 12, color: Colors.textSecondary, marginTop: 2 },
  divider: { height: 1, backgroundColor: Colors.border },
  sectionLabel: { fontSize: 14, fontWeight: "700", color: Colors.textPrimary },
  langRow: { flexDirection: "row", gap: Spacing.sm },
  langBtn: {
    flex: 1,
    minHeight: TouchTarget.minHeight,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  langBtnActive: { backgroundColor: Colors.brandPrimary, borderColor: Colors.brandPrimary },
  langText: { fontSize: 13, fontWeight: "700", color: Colors.textSecondary },
  langTextActive: { color: Colors.white },
  metaCard: {
    padding: Spacing.md,
    borderRadius: Radius.md,
    backgroundColor: Colors.surfaceMuted,
    gap: 4,
  },
  metaLine: { fontSize: 12, color: Colors.textSecondary },
});
