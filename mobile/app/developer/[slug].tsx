import React from "react";
import { Pressable, SafeAreaView, ScrollView, StyleSheet, Text, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import { fetchPublicDeveloperDetail } from "../../src/api/endpoints";
import { formatInrCompact } from "../../src/calculators/engine";
import { ErrorStateView, PropertyCardSkeleton } from "../../src/components/StateViews";
import { Colors, Radius, Spacing } from "../../src/theme/tokens";

export default function DeveloperDetailScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const router = useRouter();

  const query = useQuery({
    queryKey: ["developer-detail", slug],
    queryFn: ({ signal }) => fetchPublicDeveloperDetail(String(slug), { signal }),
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
            title="Developer Unavailable"
            message={query.error?.message || "Verified developer profile was not found."}
            onRetry={() => void query.refetch()}
          />
        </View>
      </SafeAreaView>
    );
  }

  const { developer, projects } = query.data;

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.body}>
        <View style={styles.card}>
          <Text style={styles.title}>{developer.name}</Text>
          {developer.description && <Text style={styles.desc}>{developer.description}</Text>}
        </View>

        <Text style={styles.sectionTitle}>Published Projects ({projects.length})</Text>
        {projects.map((p) => (
          <Pressable
            key={p.id}
            onPress={() => router.push(`/project/${p.slug}`)}
            style={styles.card}
          >
            <Text style={styles.projName}>{p.name}</Text>
            <Text style={styles.meta}>
              {p.location.locality}, {p.location.city}
            </Text>
            <Text style={styles.price}>
              {p.priceRangeMin ? `From ${formatInrCompact(p.priceRangeMin)}` : "Price on Request"}
            </Text>
          </Pressable>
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
    gap: 6,
  },
  title: { fontSize: 21, fontWeight: "800", color: Colors.textPrimary },
  desc: { fontSize: 14, color: Colors.textSecondary, lineHeight: 20 },
  sectionTitle: { fontSize: 16, fontWeight: "800", color: Colors.textPrimary },
  projName: { fontSize: 16, fontWeight: "700", color: Colors.textPrimary },
  meta: { fontSize: 13, color: Colors.textSecondary },
  price: { fontSize: 14, fontWeight: "700", color: Colors.brandPrimary },
});
