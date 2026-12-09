import React from "react";
import { Pressable, SafeAreaView, ScrollView, StyleSheet, Text, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { fetchPublicProjectDetail } from "../../src/api/endpoints";
import { formatInrCompact } from "../../src/calculators/engine";
import { PropertyCard } from "../../src/components/PropertyCard";
import { ErrorStateView, PropertyCardSkeleton } from "../../src/components/StateViews";
import { useMobileApp } from "../../src/state/app-context";
import { Colors, Radius, Spacing } from "../../src/theme/tokens";

export default function ProjectDetailScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const router = useRouter();
  const { config, compareSlugs, toggleCompareSlug } = useMobileApp();

  const query = useQuery({
    queryKey: ["project-detail", slug],
    queryFn: ({ signal }) => fetchPublicProjectDetail(String(slug), { signal }),
    enabled: Boolean(slug),
  });

  if (query.isLoading) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.body}>
          <PropertyCardSkeleton />
        </View>
      </SafeAreaView>
    );
  }

  if (query.isError || !query.data) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.body}>
          <ErrorStateView
            title="Project Unavailable"
            message={query.error?.message || "Published project was not found."}
            onRetry={() => void query.refetch()}
          />
        </View>
      </SafeAreaView>
    );
  }

  const { project, linkedProperties } = query.data;

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.body}>
        <View style={styles.card}>
          <Text style={styles.title}>{project.name}</Text>
          <Pressable
            disabled={!project.builderSlug}
            onPress={() => project.builderSlug && router.push(`/developer/${project.builderSlug}`)}
          >
            <Text style={styles.builder}>By {project.builderName}</Text>
          </Pressable>
          <Text style={styles.loc}>
            {project.location.locality}, {project.location.city}, {project.location.state}
          </Text>
          {project.reraRegistrationNo && (
            <View style={styles.reraBox}>
              <Ionicons name="shield-checkmark" size={16} color={Colors.trustEmerald} />
              <Text style={styles.reraText}>RERA: {project.reraRegistrationNo}</Text>
            </View>
          )}
          <Text style={styles.price}>
            {project.priceRangeMin
              ? `${formatInrCompact(project.priceRangeMin)}${
                  project.priceRangeMax ? ` – ${formatInrCompact(project.priceRangeMax)}` : "+"
                }`
              : "Price on Request"}
          </Text>
          {project.description && <Text style={styles.desc}>{project.description}</Text>}
        </View>

        <Text style={styles.sectionTitle}>
          Active Published Listings ({linkedProperties.length})
        </Text>
        {linkedProperties.map((prop) => (
          <PropertyCard
            key={prop.id}
            property={prop}
            apiBaseUrl={config.apiBaseUrl}
            isCompared={compareSlugs.includes(prop.slug)}
            onPress={() => router.push(`/property/${prop.slug}`)}
            onToggleCompare={() => toggleCompareSlug(prop.slug)}
          />
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  body: { padding: Spacing.lg, gap: Spacing.md },
  card: {
    padding: Spacing.lg,
    borderRadius: Radius.lg,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: Spacing.xs,
  },
  title: { fontSize: 21, fontWeight: "800", color: Colors.textPrimary },
  builder: { fontSize: 14, fontWeight: "700", color: Colors.brandPrimary },
  loc: { fontSize: 13, color: Colors.textSecondary },
  reraBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: Spacing.xs,
    padding: Spacing.sm,
    borderRadius: Radius.md,
    backgroundColor: Colors.trustEmeraldLight,
  },
  reraText: { fontSize: 12, fontWeight: "700", color: Colors.trustEmerald },
  price: { fontSize: 18, fontWeight: "800", color: Colors.textPrimary, marginTop: Spacing.xs },
  desc: { fontSize: 14, color: Colors.textSecondary, lineHeight: 20, marginTop: Spacing.xs },
  sectionTitle: { fontSize: 16, fontWeight: "800", color: Colors.textPrimary, marginTop: Spacing.sm },
});
