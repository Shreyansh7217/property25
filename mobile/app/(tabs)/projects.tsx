import React, { useState } from "react";
import {
  FlatList,
  Pressable,
  SafeAreaView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { fetchPublicDevelopers, fetchPublicProjects } from "../../src/api/endpoints";
import { formatInrCompact } from "../../src/calculators/engine";
import {
  EmptyStateView,
  ErrorStateView,
  PropertyCardSkeleton,
} from "../../src/components/StateViews";
import { useMobileApp } from "../../src/state/app-context";
import { Colors, Radius, Spacing, TouchTarget } from "../../src/theme/tokens";

export default function ProjectsAndDevelopersScreen() {
  const router = useRouter();
  const { selectedCity } = useMobileApp();
  const [segment, setSegment] = useState<"projects" | "developers">("projects");
  const [reraOnly, setReraOnly] = useState(false);

  const projectsQuery = useQuery({
    queryKey: ["public-projects", selectedCity?.name, reraOnly],
    queryFn: ({ signal }) =>
      fetchPublicProjects({ city: selectedCity?.name, reraOnly, page: 1, pageSize: 20 }, { signal }),
    enabled: segment === "projects",
  });

  const developersQuery = useQuery({
    queryKey: ["public-developers", selectedCity?.name, reraOnly],
    queryFn: ({ signal }) =>
      fetchPublicDevelopers({ city: selectedCity?.name, reraOnly }, { signal }),
    enabled: segment === "developers",
  });

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <Text style={styles.title}>Projects &amp; Developers</Text>
        <View style={styles.segmentRow}>
          <Pressable
            accessibilityRole="button"
            onPress={() => setSegment("projects")}
            style={[styles.segBtn, segment === "projects" && styles.segBtnActive]}
          >
            <Text style={[styles.segText, segment === "projects" && styles.segTextActive]}>
              Projects
            </Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={() => setSegment("developers")}
            style={[styles.segBtn, segment === "developers" && styles.segBtnActive]}
          >
            <Text style={[styles.segText, segment === "developers" && styles.segTextActive]}>
              Developers
            </Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={() => setReraOnly((r) => !r)}
            style={[styles.reraToggle, reraOnly && styles.reraToggleActive]}
          >
            <Ionicons
              name="shield-checkmark"
              size={14}
              color={reraOnly ? Colors.white : Colors.trustEmerald}
            />
            <Text style={[styles.reraToggleText, reraOnly && { color: Colors.white }]}>
              RERA Only
            </Text>
          </Pressable>
        </View>
      </View>

      {segment === "projects" ? (
        <FlatList
          contentContainerStyle={styles.list}
          data={projectsQuery.data?.items ?? []}
          keyExtractor={(item) => item.id}
          ListEmptyComponent={
            projectsQuery.isLoading ? (
              <PropertyCardSkeleton />
            ) : projectsQuery.isError ? (
              <ErrorStateView
                message={projectsQuery.error.message}
                onRetry={() => void projectsQuery.refetch()}
              />
            ) : (
              <EmptyStateView
                icon="business-outline"
                title="No published projects match"
                body="Only verified projects published by approved developers are listed here."
              />
            )
          }
          renderItem={({ item }) => (
            <Pressable
              accessibilityRole="button"
              onPress={() => router.push(`/project/${item.slug}`)}
              style={styles.card}
            >
              <View style={styles.rowBetween}>
                <Text style={styles.cardTitle}>{item.name}</Text>
                {item.reraRegistrationNo && (
                  <View style={styles.badge}>
                    <Text style={styles.badgeText}>RERA Verified</Text>
                  </View>
                )}
              </View>
              <Text style={styles.cardSub}>By {item.builderName}</Text>
              <Text style={styles.cardMeta}>
                {item.location.locality}, {item.location.city}
                {item.bhkConfigs.length ? ` · ${item.bhkConfigs.join(", ")} BHK` : ""}
              </Text>
              <Text style={styles.price}>
                {item.priceRangeMin
                  ? `${formatInrCompact(item.priceRangeMin)}${
                      item.priceRangeMax ? ` – ${formatInrCompact(item.priceRangeMax)}` : "+"
                    }`
                  : "Price on Request"}
              </Text>
            </Pressable>
          )}
        />
      ) : (
        <FlatList
          contentContainerStyle={styles.list}
          data={developersQuery.data?.items ?? []}
          keyExtractor={(item) => item.id}
          ListEmptyComponent={
            developersQuery.isLoading ? (
              <PropertyCardSkeleton />
            ) : developersQuery.isError ? (
              <ErrorStateView
                message={developersQuery.error.message}
                onRetry={() => void developersQuery.refetch()}
              />
            ) : (
              <EmptyStateView
                icon="people-outline"
                title="No verified developers match"
                body="Verified builder organizations with published projects appear here."
              />
            )
          }
          renderItem={({ item }) => (
            <Pressable
              accessibilityRole="button"
              onPress={() => router.push(`/developer/${item.slug}`)}
              style={styles.card}
            >
              <View style={styles.rowBetween}>
                <Text style={styles.cardTitle}>{item.name}</Text>
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>Verified</Text>
                </View>
              </View>
              {item.description && (
                <Text style={styles.cardSub} numberOfLines={2}>
                  {item.description}
                </Text>
              )}
              <Text style={styles.cardMeta}>
                {item.activeProjectCount ?? 0} Active Projects
                {item.city ? ` · ${item.city}` : ""}
              </Text>
            </Pressable>
          )}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  header: {
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    padding: Spacing.lg,
    gap: Spacing.md,
  },
  title: { fontSize: 19, fontWeight: "800", color: Colors.textPrimary },
  segmentRow: { flexDirection: "row", gap: Spacing.sm, flexWrap: "wrap" },
  segBtn: {
    minHeight: TouchTarget.minHeight - 6,
    paddingHorizontal: Spacing.lg,
    borderRadius: Radius.full,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.background,
    justifyContent: "center",
  },
  segBtnActive: { backgroundColor: Colors.brandNavy, borderColor: Colors.brandNavy },
  segText: { fontSize: 13, fontWeight: "700", color: Colors.textSecondary },
  segTextActive: { color: Colors.white },
  reraToggle: {
    minHeight: TouchTarget.minHeight - 6,
    paddingHorizontal: Spacing.md,
    borderRadius: Radius.full,
    borderWidth: 1,
    borderColor: Colors.trustEmerald,
    backgroundColor: Colors.trustEmeraldLight,
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  reraToggleActive: { backgroundColor: Colors.trustEmerald },
  reraToggleText: { fontSize: 12, fontWeight: "700", color: Colors.trustEmerald },
  list: { padding: Spacing.lg },
  card: {
    padding: Spacing.lg,
    borderRadius: Radius.lg,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: Spacing.md,
    gap: 5,
  },
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 },
  cardTitle: { fontSize: 16, fontWeight: "700", color: Colors.textPrimary, flex: 1 },
  badge: {
    backgroundColor: Colors.trustEmeraldLight,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 3,
    borderRadius: Radius.sm,
  },
  badgeText: { color: Colors.trustEmerald, fontSize: 11, fontWeight: "700" },
  cardSub: { fontSize: 13, color: Colors.textSecondary },
  cardMeta: { fontSize: 12, color: Colors.textMuted },
  price: { fontSize: 15, fontWeight: "800", color: Colors.brandPrimary, marginTop: 4 },
});
