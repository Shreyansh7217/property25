import React from "react";
import { Pressable, SafeAreaView, ScrollView, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { fetchComparableProperties } from "../src/api/endpoints";
import { formatInrCompact } from "../src/calculators/engine";
import { EmptyStateView, ErrorStateView } from "../src/components/StateViews";
import { useMobileApp } from "../src/state/app-context";
import { Colors, Radius, Spacing, TouchTarget } from "../src/theme/tokens";

export default function CompareScreen() {
  const router = useRouter();
  const { compareSlugs, removeCompareSlug, clearCompareSlugs } = useMobileApp();

  const compareQuery = useQuery({
    queryKey: ["compare-properties", compareSlugs.join(",")],
    queryFn: ({ signal }) => fetchComparableProperties(compareSlugs, { signal }),
    enabled: compareSlugs.length > 0,
  });

  if (compareSlugs.length === 0) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.padded}>
          <EmptyStateView
            icon="git-compare-outline"
            title="No properties selected for comparison"
            body="Tap Compare on up to 4 published properties to inspect prices, area, and specifications side by side."
            actionLabel="Search Properties"
            onAction={() => router.push("/(tabs)/search")}
          />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.topRow}>
        <Text style={styles.countText}>Comparing {compareSlugs.length} of 4 max properties</Text>
        <Pressable onPress={clearCompareSlugs}>
          <Text style={styles.clearText}>Clear All</Text>
        </Pressable>
      </View>

      {compareQuery.isError ? (
        <View style={styles.padded}>
          <ErrorStateView
            message={compareQuery.error.message}
            onRetry={() => void compareQuery.refetch()}
          />
        </View>
      ) : (
        <ScrollView horizontal contentContainerStyle={styles.hScroll}>
          {(compareQuery.data?.items ?? []).map((item) => (
            <View key={item.id} style={styles.colCard}>
              <View style={styles.colHeader}>
                <Text style={styles.colTitle} numberOfLines={2}>
                  {item.title}
                </Text>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Remove ${item.title} from compare`}
                  onPress={() => removeCompareSlug(item.slug)}
                  style={styles.removeBtn}
                >
                  <Ionicons name="close-circle" size={20} color={Colors.textMuted} />
                </Pressable>
              </View>
              <Text style={styles.price}>{formatInrCompact(item.price)}</Text>
              <Text style={styles.rowItem}>
                Location: {item.location.locality}, {item.location.city}
              </Text>
              <Text style={styles.rowItem}>Type: {item.propertyType.replaceAll("_", " ")}</Text>
              <Text style={styles.rowItem}>
                BHK: {typeof item.bedrooms === "number" ? `${item.bedrooms} BHK` : "N/A"}
              </Text>
              <Text style={styles.rowItem}>
                Area:{" "}
                {item.carpetAreaSqft || item.builtUpAreaSqft
                  ? `${Math.round((item.carpetAreaSqft || item.builtUpAreaSqft)!).toLocaleString("en-IN")} sq.ft.`
                  : "Not specified"}
              </Text>
              <Pressable
                onPress={() => router.push(`/property/${item.slug}`)}
                style={styles.viewBtn}
              >
                <Text style={styles.viewBtnText}>Open Detail</Text>
              </Pressable>
            </View>
          ))}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  padded: { padding: Spacing.lg },
  topRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: Spacing.lg,
  },
  countText: { fontSize: 13, fontWeight: "700", color: Colors.textSecondary },
  clearText: { fontSize: 13, fontWeight: "700", color: Colors.danger },
  hScroll: { paddingHorizontal: Spacing.lg, gap: Spacing.md, paddingBottom: 24 },
  colCard: {
    width: 260,
    padding: Spacing.lg,
    borderRadius: Radius.lg,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: Spacing.sm,
  },
  colHeader: { flexDirection: "row", justifyContent: "space-between", gap: 6 },
  colTitle: { flex: 1, fontSize: 15, fontWeight: "700", color: Colors.textPrimary },
  removeBtn: { minWidth: 32, minHeight: 32, alignItems: "center", justifyContent: "center" },
  price: { fontSize: 20, fontWeight: "800", color: Colors.brandPrimary },
  rowItem: { fontSize: 13, color: Colors.textSecondary },
  viewBtn: {
    marginTop: Spacing.sm,
    minHeight: TouchTarget.minHeight,
    borderRadius: Radius.md,
    backgroundColor: Colors.brandNavy,
    alignItems: "center",
    justifyContent: "center",
  },
  viewBtnText: { color: Colors.white, fontSize: 13, fontWeight: "700" },
});
