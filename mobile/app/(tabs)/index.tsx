import React, { useState } from "react";
import {
  Alert,
  Pressable,
  RefreshControl,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { fetchPublicProjects, searchPublishedProperties } from "../../src/api/endpoints";
import { formatInrCompact } from "../../src/calculators/engine";
import { CityPickerModal } from "../../src/components/CityPickerModal";
import { PropertyCard } from "../../src/components/PropertyCard";
import {
  EmptyStateView,
  ErrorStateView,
  PropertyCardSkeleton,
} from "../../src/components/StateViews";
import { useMobileApp } from "../../src/state/app-context";
import { Colors, Radius, Spacing, TouchTarget } from "../../src/theme/tokens";

export default function HomeScreen() {
  const router = useRouter();
  const {
    config,
    t,
    selectedCity,
    setSelectedCity,
    searchFilters,
    setSearchFilters,
    compareSlugs,
    toggleCompareSlug,
  } = useMobileApp();
  const [cityModalOpen, setCityModalOpen] = useState(false);

  const purpose = searchFilters.purpose === "RENT" ? "RENT" : "BUY";

  const propertiesQuery = useQuery({
    queryKey: ["home-properties", selectedCity?.name ?? "ALL", purpose],
    queryFn: ({ signal }) =>
      searchPublishedProperties(
        {
          city: selectedCity?.name,
          purpose,
          page: 1,
          pageSize: 6,
          sort: "RELEVANCE",
        },
        { signal }
      ),
  });

  const projectsQuery = useQuery({
    queryKey: ["home-projects", selectedCity?.name ?? "ALL"],
    queryFn: ({ signal }) =>
      fetchPublicProjects({ city: selectedCity?.name, page: 1, pageSize: 4 }, { signal }),
  });

  const handleToggleCompare = (slug: string) => {
    const res = toggleCompareSlug(slug);
    if (res.limitReached) {
      Alert.alert("Compare Limit", "You can compare up to 4 published properties at a time.");
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={
          <RefreshControl
            refreshing={propertiesQuery.isRefetching}
            onRefresh={() => {
              void propertiesQuery.refetch();
              void projectsQuery.refetch();
            }}
          />
        }
      >
        {/* Brand Hero Header */}
        <View style={styles.hero}>
          <View style={styles.heroTopRow}>
            <View>
              <Text style={styles.brandTitle}>property25</Text>
              <Text style={styles.brandSub}>{t.brandTagline}</Text>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Choose city, currently ${selectedCity?.name || t.allIndia}`}
              onPress={() => setCityModalOpen(true)}
              style={styles.cityPill}
            >
              <Ionicons name="location" size={14} color={Colors.white} />
              <Text style={styles.cityPillText} numberOfLines={1}>
                {selectedCity?.name || t.allIndia}
              </Text>
              <Ionicons name="chevron-down" size={14} color={Colors.white} />
            </Pressable>
          </View>

          <View style={styles.purposeTabs}>
            {(["BUY", "RENT"] as const).map((p) => {
              const active = purpose === p;
              return (
                <Pressable
                  key={p}
                  accessibilityRole="button"
                  onPress={() => setSearchFilters((prev) => ({ ...prev, purpose: p, page: 1 }))}
                  style={[styles.purposeTab, active && styles.purposeTabActive]}
                >
                  <Text style={[styles.purposeTabText, active && styles.purposeTabTextActive]}>
                    {p === "BUY" ? t.buy : t.rent}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Open property search"
            onPress={() => router.push("/(tabs)/search")}
            style={styles.searchBar}
          >
            <Ionicons name="search" size={18} color={Colors.textMuted} />
            <Text style={styles.searchPlaceholder}>{t.searchPlaceholder}</Text>
          </Pressable>
        </View>

        {/* Quick Approved Public Tools Row */}
        <View style={styles.quickGrid}>
          <Pressable
            accessibilityRole="button"
            style={styles.quickTile}
            onPress={() => router.push("/(tabs)/map")}
          >
            <Ionicons name="map" size={20} color={Colors.brandPrimary} />
            <Text style={styles.quickLabel}>{t.mapExplore}</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            style={styles.quickTile}
            onPress={() => router.push("/calculators")}
          >
            <Ionicons name="calculator" size={20} color={Colors.brandPrimary} />
            <Text style={styles.quickLabel}>{t.financialTools}</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            style={styles.quickTile}
            onPress={() => router.push("/compare")}
          >
            <Ionicons name="git-compare" size={20} color={Colors.brandPrimary} />
            <Text style={styles.quickLabel}>
              {t.compare} ({compareSlugs.length}/4)
            </Text>
          </Pressable>
        </View>

        {/* Genuine Published Properties */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>
            {t.featuredProperties}
            {typeof propertiesQuery.data?.totalCount === "number"
              ? ` (${propertiesQuery.data.totalCount})`
              : ""}
          </Text>
          <Pressable onPress={() => router.push("/(tabs)/search")}>
            <Text style={styles.seeAll}>See all</Text>
          </Pressable>
        </View>

        {propertiesQuery.isLoading ? (
          <>
            <PropertyCardSkeleton />
            <PropertyCardSkeleton />
          </>
        ) : propertiesQuery.isError ? (
          <ErrorStateView
            message={propertiesQuery.error.message}
            onRetry={() => void propertiesQuery.refetch()}
          />
        ) : (propertiesQuery.data?.items.length ?? 0) === 0 ? (
          <EmptyStateView
            title={t.noResultsTitle}
            body={t.noResultsBody}
            actionLabel="Browse All Cities"
            onAction={() => setSelectedCity(null)}
          />
        ) : (
          propertiesQuery.data?.items.map((prop) => (
            <PropertyCard
              key={prop.id}
              property={prop}
              apiBaseUrl={config.apiBaseUrl}
              isCompared={compareSlugs.includes(prop.slug)}
              onPress={() => router.push(`/property/${prop.slug}`)}
              onToggleCompare={() => handleToggleCompare(prop.slug)}
            />
          ))
        )}

        {/* Approved New Projects */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>{t.verifiedProjects}</Text>
          <Pressable onPress={() => router.push("/(tabs)/projects")}>
            <Text style={styles.seeAll}>Explore</Text>
          </Pressable>
        </View>

        {projectsQuery.data?.items && projectsQuery.data.items.length > 0 ? (
          projectsQuery.data.items.map((proj) => (
            <Pressable
              key={proj.id}
              accessibilityRole="button"
              onPress={() => router.push(`/project/${proj.slug}`)}
              style={styles.projectCard}
            >
              <View style={styles.projectRow}>
                <Text style={styles.projectName}>{proj.name}</Text>
                {proj.reraRegistrationNo && (
                  <View style={styles.reraBadge}>
                    <Text style={styles.reraText}>RERA</Text>
                  </View>
                )}
              </View>
              <Text style={styles.projectSub}>
                By {proj.builderName} · {proj.location.locality}, {proj.location.city}
              </Text>
              <Text style={styles.projectPrice}>
                {proj.priceRangeMin ? `From ${formatInrCompact(proj.priceRangeMin)}` : "Price on Request"}
              </Text>
            </Pressable>
          ))
        ) : (
          <EmptyStateView
            icon="business-outline"
            title="No published projects in this view"
            body="Published projects from verified developers will appear here automatically."
          />
        )}
      </ScrollView>

      <CityPickerModal
        visible={cityModalOpen}
        selectedCity={selectedCity}
        onSelect={setSelectedCity}
        onClose={() => setCityModalOpen(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  scroll: { paddingBottom: 32 },
  hero: {
    backgroundColor: Colors.brandNavy,
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.lg,
    paddingBottom: Spacing.xl,
    gap: Spacing.md,
  },
  heroTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: Spacing.sm,
  },
  brandTitle: { fontSize: 21, fontWeight: "800", color: Colors.white },
  brandSub: { fontSize: 12, color: "#CBD5E1", marginTop: 2 },
  cityPill: {
    minHeight: 38,
    maxWidth: 150,
    paddingHorizontal: Spacing.md,
    borderRadius: Radius.full,
    backgroundColor: "rgba(255,255,255,0.14)",
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  cityPillText: { color: Colors.white, fontSize: 12, fontWeight: "700" },
  purposeTabs: { flexDirection: "row", gap: Spacing.sm },
  purposeTab: {
    minHeight: 38,
    paddingHorizontal: Spacing.lg,
    borderRadius: Radius.full,
    backgroundColor: "rgba(255,255,255,0.12)",
    justifyContent: "center",
  },
  purposeTabActive: { backgroundColor: Colors.brandPrimary },
  purposeTabText: { color: "#CBD5E1", fontWeight: "700", fontSize: 13 },
  purposeTabTextActive: { color: Colors.white },
  searchBar: {
    minHeight: TouchTarget.minHeight + 4,
    borderRadius: Radius.md,
    backgroundColor: Colors.surface,
    paddingHorizontal: Spacing.md,
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
  },
  searchPlaceholder: { fontSize: 14, color: Colors.textMuted, flex: 1 },
  quickGrid: {
    flexDirection: "row",
    gap: Spacing.sm,
    paddingHorizontal: Spacing.lg,
    marginTop: Spacing.lg,
  },
  quickTile: {
    flex: 1,
    minHeight: 72,
    padding: Spacing.sm,
    borderRadius: Radius.md,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  quickLabel: { fontSize: 11, fontWeight: "700", color: Colors.textPrimary, textAlign: "center" },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: Spacing.lg,
    marginTop: Spacing.xl,
    marginBottom: Spacing.md,
  },
  sectionTitle: { fontSize: 17, fontWeight: "800", color: Colors.textPrimary },
  seeAll: { fontSize: 13, fontWeight: "700", color: Colors.brandPrimary },
  projectCard: {
    marginHorizontal: Spacing.lg,
    marginBottom: Spacing.md,
    padding: Spacing.lg,
    borderRadius: Radius.lg,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 4,
  },
  projectRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  projectName: { fontSize: 16, fontWeight: "700", color: Colors.textPrimary, flex: 1 },
  reraBadge: {
    backgroundColor: Colors.trustEmeraldLight,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 3,
    borderRadius: Radius.sm,
  },
  reraText: { color: Colors.trustEmerald, fontSize: 11, fontWeight: "800" },
  projectSub: { fontSize: 13, color: Colors.textSecondary },
  projectPrice: { fontSize: 14, fontWeight: "700", color: Colors.brandPrimary, marginTop: 4 },
});
