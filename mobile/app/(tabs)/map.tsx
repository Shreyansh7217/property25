import React, { useState } from "react";
import {
  Alert,
  FlatList,
  Pressable,
  SafeAreaView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import * as Location from "expo-location";
import { useRouter } from "expo-router";
import type { Region } from "react-native-maps";
import { Ionicons } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { searchPublishedProperties } from "../../src/api/endpoints";
import {
  INDIA_DEFAULT_REGION,
  NativePropertyMap,
  regionToBboxString,
} from "../../src/components/NativePropertyMap";
import { PropertyCard } from "../../src/components/PropertyCard";
import { EmptyStateView, ErrorStateView } from "../../src/components/StateViews";
import type { PublicPropertySummary } from "../../src/contracts/api";
import { useMobileApp } from "../../src/state/app-context";
import { Colors, Radius, Spacing, TouchTarget } from "../../src/theme/tokens";

export default function MapExploreScreen() {
  const router = useRouter();
  const { config, searchFilters, compareSlugs, toggleCompareSlug } = useMobileApp();
  const [region, setRegion] = useState<Region>(INDIA_DEFAULT_REGION);
  const [appliedBbox, setAppliedBbox] = useState<string | undefined>(undefined);
  const [regionDirty, setRegionDirty] = useState(false);
  const [selectedProperty, setSelectedProperty] = useState<PublicPropertySummary | null>(null);
  const [viewMode, setViewMode] = useState<"map" | "list">("map");

  const mapQuery = useQuery({
    queryKey: ["map-properties", searchFilters.city, searchFilters.purpose, appliedBbox],
    queryFn: ({ signal }) =>
      searchPublishedProperties(
        {
          city: searchFilters.city,
          purpose: searchFilters.purpose,
          bbox: appliedBbox,
          page: 1,
          pageSize: 30,
        },
        { signal }
      ),
  });

  // Phase 22 — Optional on-demand user geolocation ONLY when user explicitly taps "Use My Location"
  const handleUseMyLocation = async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        Alert.alert(
          "Location Permission Declined",
          "You can browse any city or pan the map manually without granting GPS permission."
        );
        return;
      }
      const pos = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      const nextRegion: Region = {
        latitude: pos.coords.latitude,
        longitude: pos.coords.longitude,
        latitudeDelta: 0.18,
        longitudeDelta: 0.18,
      };
      setRegion(nextRegion);
      setAppliedBbox(regionToBboxString(nextRegion));
      setRegionDirty(false);
    } catch {
      Alert.alert(
        "Location Unavailable",
        "Unable to read device location right now. You can select any city manually."
      );
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Property Map Explorer</Text>
          <Text style={styles.subtitle}>
            {mapQuery.isLoading
              ? "Loading published markers..."
              : `${mapQuery.data?.totalCount ?? 0} published listings`}
          </Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={viewMode === "map" ? "Switch to accessible list view" : "Switch to map view"}
          onPress={() => setViewMode((m) => (m === "map" ? "list" : "map"))}
          style={styles.toggleBtn}
        >
          <Ionicons
            name={viewMode === "map" ? "list" : "map"}
            size={16}
            color={Colors.brandPrimary}
          />
          <Text style={styles.toggleText}>{viewMode === "map" ? "List" : "Map"}</Text>
        </Pressable>
      </View>

      {mapQuery.isError ? (
        <View style={styles.padded}>
          <ErrorStateView
            message={mapQuery.error.message}
            onRetry={() => void mapQuery.refetch()}
          />
        </View>
      ) : viewMode === "map" ? (
        <NativePropertyMap
          properties={mapQuery.data?.items ?? []}
          region={region}
          regionDirty={regionDirty}
          selectedProperty={selectedProperty}
          onSelectProperty={setSelectedProperty}
          onOpenPropertyDetail={(slug) => router.push(`/property/${slug}`)}
          onRegionChangeComplete={(next) => {
            setRegion(next);
            setRegionDirty(true);
          }}
          onSearchThisArea={() => {
            setAppliedBbox(regionToBboxString(region));
            setRegionDirty(false);
          }}
          onRequestLocation={() => {
            void handleUseMyLocation();
          }}
        />
      ) : (
        <FlatList
          contentContainerStyle={styles.padded}
          data={mapQuery.data?.items ?? []}
          keyExtractor={(item) => item.id}
          ListEmptyComponent={
            <EmptyStateView
              title="No listings in this map area"
              body="Zoom out or tap Reset Area to explore published listings across India."
              actionLabel="Reset Map Area"
              onAction={() => {
                setAppliedBbox(undefined);
                setRegion(INDIA_DEFAULT_REGION);
              }}
            />
          }
          renderItem={({ item }) => (
            <PropertyCard
              property={item}
              apiBaseUrl={config.apiBaseUrl}
              isCompared={compareSlugs.includes(item.slug)}
              onPress={() => router.push(`/property/${item.slug}`)}
              onToggleCompare={() => toggleCompareSlug(item.slug)}
            />
          )}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  title: { fontSize: 17, fontWeight: "800", color: Colors.textPrimary },
  subtitle: { fontSize: 12, color: Colors.textSecondary },
  toggleBtn: {
    minHeight: TouchTarget.minHeight - 4,
    paddingHorizontal: Spacing.md,
    borderRadius: Radius.full,
    borderWidth: 1,
    borderColor: Colors.brandPrimaryBorder,
    backgroundColor: Colors.brandPrimaryLight,
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  toggleText: { fontSize: 13, fontWeight: "700", color: Colors.brandPrimary },
  padded: { padding: Spacing.lg },
});
