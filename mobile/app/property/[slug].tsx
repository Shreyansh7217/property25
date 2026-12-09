import React, { useState } from "react";
import {
  Alert,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import MapView, { Marker } from "react-native-maps";
import { Ionicons } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { fetchPropertyDetailBySlug } from "../../src/api/endpoints";
import { formatInrCompact, formatInrFull } from "../../src/calculators/engine";
import { EnquiryModal } from "../../src/components/EnquiryModal";
import { PropertyGallery } from "../../src/components/PropertyGallery";
import { ErrorStateView, PropertyCardSkeleton } from "../../src/components/StateViews";
import { useMobileApp } from "../../src/state/app-context";
import { Colors, Radius, Spacing, TouchTarget } from "../../src/theme/tokens";

export default function PropertyDetailScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const router = useRouter();
  const { config, compareSlugs, toggleCompareSlug, sessionToken } = useMobileApp();
  const [enquiryOpen, setEnquiryOpen] = useState(false);

  const detailQuery = useQuery({
    queryKey: ["property-detail", slug],
    queryFn: ({ signal }) => fetchPropertyDetailBySlug(String(slug), { signal }),
    enabled: Boolean(slug),
  });

  if (detailQuery.isLoading) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.padded}>
          <PropertyCardSkeleton />
        </View>
      </SafeAreaView>
    );
  }

  if (detailQuery.isError || !detailQuery.data) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.padded}>
          <ErrorStateView
            title="Property Unavailable"
            message={
              detailQuery.error?.message ||
              "This listing may be unpublished or temporarily unavailable."
            }
            onRetry={() => void detailQuery.refetch()}
          />
        </View>
      </SafeAreaView>
    );
  }

  const prop = detailQuery.data;
  const gallery =
    prop.gallery && prop.gallery.length > 0
      ? prop.gallery
      : prop.media && prop.media.length > 0
        ? prop.media
        : prop.coverImageUrl
          ? [{ url: prop.coverImageUrl, altText: prop.title }]
          : [];

  const lat = prop.latitude ?? prop.location?.latitude;
  const lng = prop.longitude ?? prop.location?.longitude;
  const hasPublicCoords = typeof lat === "number" && typeof lng === "number" && Number.isFinite(lat) && Number.isFinite(lng);
  const isCompared = compareSlugs.includes(prop.slug);

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <PropertyGallery images={gallery} apiBaseUrl={config.apiBaseUrl} title={prop.title} />

        <View style={styles.body}>
          <View style={styles.rowBetween}>
            <Text style={styles.price}>{formatInrCompact(prop.price)}</Text>
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                const res = toggleCompareSlug(prop.slug);
                if (res.limitReached) {
                  Alert.alert("Compare Limit", "At most 4 listings can be compared at once.");
                }
              }}
              style={[styles.comparePill, isCompared && styles.comparePillActive]}
            >
              <Ionicons
                name={isCompared ? "checkmark-circle" : "git-compare-outline"}
                size={15}
                color={isCompared ? Colors.white : Colors.brandPrimary}
              />
              <Text style={[styles.compareText, isCompared && { color: Colors.white }]}>
                {isCompared ? "Compared" : "Compare"}
              </Text>
            </Pressable>
          </View>

          <Text style={styles.exactPrice}>
            Exact Asking Price: {formatInrFull(prop.price)}
            {prop.pricePerSqft ? ` · ₹${Math.round(prop.pricePerSqft).toLocaleString("en-IN")}/sq.ft.` : ""}
          </Text>
          <Text style={styles.title}>{prop.title}</Text>
          <Text style={styles.location}>
            {[prop.location.locality, prop.location.city, prop.location.state].filter(Boolean).join(", ")}
          </Text>

          {/* Specifications Grid */}
          <View style={styles.specGrid}>
            {typeof prop.bedrooms === "number" && (
              <View style={styles.specBox}>
                <Text style={styles.specLabel}>Configuration</Text>
                <Text style={styles.specVal}>{prop.bedrooms} BHK</Text>
              </View>
            )}
            {typeof prop.bathrooms === "number" && (
              <View style={styles.specBox}>
                <Text style={styles.specLabel}>Bathrooms</Text>
                <Text style={styles.specVal}>{prop.bathrooms}</Text>
              </View>
            )}
            {(prop.carpetAreaSqft || prop.builtUpAreaSqft || prop.plotAreaSqft) && (
              <View style={styles.specBox}>
                <Text style={styles.specLabel}>Area</Text>
                <Text style={styles.specVal}>
                  {Math.round(
                    (prop.carpetAreaSqft || prop.builtUpAreaSqft || prop.plotAreaSqft)!
                  ).toLocaleString("en-IN")}{" "}
                  sq.ft.
                </Text>
              </View>
            )}
            {prop.possessionStatus && (
              <View style={styles.specBox}>
                <Text style={styles.specLabel}>Possession</Text>
                <Text style={styles.specVal}>{prop.possessionStatus.replaceAll("_", " ")}</Text>
              </View>
            )}
          </View>

          {prop.projectSlug && prop.projectName && (
            <Pressable
              accessibilityRole="button"
              onPress={() => router.push(`/project/${prop.projectSlug}`)}
              style={styles.projectLink}
            >
              <Ionicons name="business" size={18} color={Colors.brandPrimary} />
              <Text style={styles.projectLinkText}>Project: {prop.projectName}</Text>
              <Ionicons name="chevron-forward" size={16} color={Colors.brandPrimary} />
            </Pressable>
          )}

          {prop.description && (
            <View style={styles.section}>
              <Text style={styles.sectionHeading}>Overview</Text>
              <Text style={styles.description}>{prop.description}</Text>
            </View>
          )}

          {prop.amenities && prop.amenities.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.sectionHeading}>Recorded Amenities</Text>
              <View style={styles.amenityRow}>
                {prop.amenities.map((a, i) => (
                  <View key={a.id || `${a.name}-${i}`} style={styles.amenityChip}>
                    <Text style={styles.amenityText}>{a.name}</Text>
                  </View>
                ))}
              </View>
            </View>
          )}

          {hasPublicCoords && (
            <View style={styles.section}>
              <Text style={styles.sectionHeading}>Approximate Public Location</Text>
              <View style={styles.miniMapWrap}>
                <MapView
                  style={styles.miniMap}
                  scrollEnabled={false}
                  zoomEnabled={false}
                  initialRegion={{
                    latitude: lat,
                    longitude: lng,
                    latitudeDelta: 0.03,
                    longitudeDelta: 0.03,
                  }}
                >
                  <Marker coordinate={{ latitude: lat, longitude: lng }} title={prop.location.locality} />
                </MapView>
              </View>
              <Text style={styles.privacyNote}>
                {prop.coordinatePrivacyNote ||
                  "Exact private residential door coordinates are withheld for owner privacy."}
              </Text>
            </View>
          )}
        </View>
      </ScrollView>

      <View style={styles.bottomBar}>
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push("/calculators")}
          style={styles.emiShortcut}
        >
          <Ionicons name="calculator-outline" size={18} color={Colors.brandPrimary} />
          <Text style={styles.emiText}>EMI</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          onPress={() => setEnquiryOpen(true)}
          style={styles.enquireBtn}
        >
          <Text style={styles.enquireText}>Send Property Enquiry</Text>
        </Pressable>
      </View>

      <EnquiryModal
        visible={enquiryOpen}
        propertyId={prop.id}
        subjectTitle={prop.title}
        bearerToken={sessionToken}
        onClose={() => setEnquiryOpen(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  padded: { padding: Spacing.lg },
  scroll: { paddingBottom: 96 },
  body: { padding: Spacing.lg, gap: Spacing.md },
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  price: { fontSize: 24, fontWeight: "800", color: Colors.textPrimary },
  exactPrice: { fontSize: 12, color: Colors.textMuted },
  title: { fontSize: 19, fontWeight: "700", color: Colors.textPrimary, lineHeight: 26 },
  location: { fontSize: 14, color: Colors.textSecondary },
  comparePill: {
    minHeight: 38,
    paddingHorizontal: Spacing.md,
    borderRadius: Radius.full,
    borderWidth: 1,
    borderColor: Colors.brandPrimaryBorder,
    backgroundColor: Colors.brandPrimaryLight,
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  comparePillActive: { backgroundColor: Colors.brandPrimary, borderColor: Colors.brandPrimary },
  compareText: { fontSize: 12, fontWeight: "700", color: Colors.brandPrimary },
  specGrid: { flexDirection: "row", flexWrap: "wrap", gap: Spacing.sm },
  specBox: {
    width: "48%",
    padding: Spacing.md,
    borderRadius: Radius.md,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  specLabel: { fontSize: 11, color: Colors.textMuted, fontWeight: "600" },
  specVal: { fontSize: 14, fontWeight: "700", color: Colors.textPrimary, marginTop: 2 },
  projectLink: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    padding: Spacing.md,
    borderRadius: Radius.md,
    backgroundColor: Colors.brandPrimaryLight,
    borderWidth: 1,
    borderColor: Colors.brandPrimaryBorder,
  },
  projectLinkText: { flex: 1, fontSize: 14, fontWeight: "700", color: Colors.brandPrimary },
  section: { gap: Spacing.sm, marginTop: Spacing.xs },
  sectionHeading: { fontSize: 16, fontWeight: "800", color: Colors.textPrimary },
  description: { fontSize: 14, color: Colors.textSecondary, lineHeight: 21 },
  amenityRow: { flexDirection: "row", flexWrap: "wrap", gap: Spacing.xs },
  amenityChip: {
    paddingHorizontal: Spacing.md,
    paddingVertical: 6,
    borderRadius: Radius.full,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  amenityText: { fontSize: 12, fontWeight: "600", color: Colors.textSecondary },
  miniMapWrap: { height: 170, borderRadius: Radius.lg, overflow: "hidden", borderWidth: 1, borderColor: Colors.border },
  miniMap: { flex: 1 },
  privacyNote: { fontSize: 11, color: Colors.textMuted },
  bottomBar: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: "row",
    gap: Spacing.sm,
    padding: Spacing.md,
    backgroundColor: Colors.surface,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  emiShortcut: {
    minHeight: TouchTarget.minHeight + 4,
    paddingHorizontal: Spacing.lg,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.brandPrimaryBorder,
    backgroundColor: Colors.brandPrimaryLight,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  emiText: { fontSize: 14, fontWeight: "700", color: Colors.brandPrimary },
  enquireBtn: {
    flex: 1,
    minHeight: TouchTarget.minHeight + 4,
    borderRadius: Radius.md,
    backgroundColor: Colors.brandPrimary,
    alignItems: "center",
    justifyContent: "center",
  },
  enquireText: { color: Colors.white, fontSize: 15, fontWeight: "700" },
});
