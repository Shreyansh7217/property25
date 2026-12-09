import React, { useMemo } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import MapView, { Marker, type Region } from "react-native-maps";
import { Ionicons } from "@expo/vector-icons";
import { formatInrCompact } from "../calculators/engine";
import type { PublicPropertySummary } from "../contracts/api";
import { Colors, Radius, Spacing, TouchTarget } from "../theme/tokens";

export const INDIA_DEFAULT_REGION: Region = {
  latitude: 20.5937,
  longitude: 78.9629,
  latitudeDelta: 18,
  longitudeDelta: 18,
};

export function regionToBboxString(region: Region): string {
  const west = Math.max(-180, region.longitude - region.longitudeDelta / 2);
  const east = Math.min(180, region.longitude + region.longitudeDelta / 2);
  const south = Math.max(-90, region.latitude - region.latitudeDelta / 2);
  const north = Math.min(90, region.latitude + region.latitudeDelta / 2);
  return `${west.toFixed(5)},${south.toFixed(5)},${east.toFixed(5)},${north.toFixed(5)}`;
}

export function NativePropertyMap({
  properties,
  region,
  onRegionChangeComplete,
  selectedProperty,
  onSelectProperty,
  onOpenPropertyDetail,
  onSearchThisArea,
  onRequestLocation,
  regionDirty,
}: {
  properties: PublicPropertySummary[];
  region: Region;
  onRegionChangeComplete: (r: Region) => void;
  selectedProperty: PublicPropertySummary | null;
  onSelectProperty: (p: PublicPropertySummary | null) => void;
  onOpenPropertyDetail: (slug: string) => void;
  onSearchThisArea: () => void;
  onRequestLocation: () => void;
  regionDirty: boolean;
}) {
  const mappable = useMemo(
    () =>
      properties.filter((p) => {
        const lat = p.latitude ?? p.location?.latitude;
        const lng = p.longitude ?? p.location?.longitude;
        return (
          typeof lat === "number" &&
          typeof lng === "number" &&
          Number.isFinite(lat) &&
          Number.isFinite(lng) &&
          Math.abs(lat) <= 90 &&
          Math.abs(lng) <= 180
        );
      }),
    [properties]
  );

  return (
    <View style={styles.wrap}>
      <MapView
        style={styles.map}
        region={region}
        onRegionChangeComplete={onRegionChangeComplete}
        showsUserLocation={false}
        showsMyLocationButton={false}
      >
        {mappable.map((prop) => {
          const lat = (prop.latitude ?? prop.location?.latitude)!;
          const lng = (prop.longitude ?? prop.location?.longitude)!;
          return (
            <Marker
              key={prop.id}
              coordinate={{ latitude: lat, longitude: lng }}
              title={prop.title}
              description={`${formatInrCompact(prop.price)} · Approximate public location`}
              pinColor={
                selectedProperty?.id === prop.id ? Colors.brandNavy : Colors.brandPrimary
              }
              onPress={() => onSelectProperty(prop)}
            />
          );
        })}
      </MapView>

      <View style={styles.topControls}>
        {regionDirty && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Search published properties in this map area"
            onPress={onSearchThisArea}
            style={styles.searchAreaBtn}
          >
            <Ionicons name="refresh" size={15} color={Colors.white} />
            <Text style={styles.searchAreaText}>Search This Area</Text>
          </Pressable>
        )}

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Use my location for nearby properties"
          onPress={onRequestLocation}
          style={styles.locateBtn}
        >
          <Ionicons name="locate" size={18} color={Colors.brandPrimary} />
          <Text style={styles.locateText}>Use My Location</Text>
        </Pressable>
      </View>

      <View style={styles.privacyBanner}>
        <Ionicons name="shield-checkmark-outline" size={14} color={Colors.trustEmerald} />
        <Text style={styles.privacyText}>
          Approximate locality pins shown ({mappable.length} mapped) to protect homeowner privacy.
        </Text>
      </View>

      {selectedProperty && (
        <Pressable
          accessibilityRole="button"
          onPress={() => onOpenPropertyDetail(selectedProperty.slug)}
          style={styles.previewCard}
        >
          <View style={styles.previewBody}>
            <Text style={styles.previewPrice}>{formatInrCompact(selectedProperty.price)}</Text>
            <Text style={styles.previewTitle} numberOfLines={1}>
              {selectedProperty.title}
            </Text>
            <Text style={styles.previewLoc} numberOfLines={1}>
              {selectedProperty.location.locality}, {selectedProperty.location.city}
            </Text>
          </View>
          <View style={styles.previewAction}>
            <Text style={styles.previewActionText}>View</Text>
            <Ionicons name="chevron-forward" size={16} color={Colors.white} />
          </View>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, position: "relative" },
  map: { flex: 1 },
  topControls: {
    position: "absolute",
    top: Spacing.md,
    left: Spacing.md,
    right: Spacing.md,
    flexDirection: "row",
    justifyContent: "space-between",
    gap: Spacing.sm,
  },
  searchAreaBtn: {
    minHeight: TouchTarget.minHeight,
    paddingHorizontal: Spacing.lg,
    borderRadius: Radius.full,
    backgroundColor: Colors.brandNavy,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  searchAreaText: { color: Colors.white, fontSize: 13, fontWeight: "700" },
  locateBtn: {
    minHeight: TouchTarget.minHeight,
    paddingHorizontal: Spacing.md,
    borderRadius: Radius.full,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  locateText: { color: Colors.brandPrimary, fontSize: 13, fontWeight: "700" },
  privacyBanner: {
    position: "absolute",
    bottom: 96,
    left: Spacing.md,
    right: Spacing.md,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: Spacing.md,
    paddingVertical: 6,
    borderRadius: Radius.md,
    backgroundColor: "rgba(255,255,255,0.94)",
    borderWidth: 1,
    borderColor: Colors.border,
  },
  privacyText: { flex: 1, fontSize: 11, color: Colors.textSecondary },
  previewCard: {
    position: "absolute",
    bottom: Spacing.md,
    left: Spacing.md,
    right: Spacing.md,
    flexDirection: "row",
    alignItems: "center",
    padding: Spacing.md,
    borderRadius: Radius.lg,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: Spacing.md,
  },
  previewBody: { flex: 1 },
  previewPrice: { fontSize: 16, fontWeight: "800", color: Colors.textPrimary },
  previewTitle: { fontSize: 14, fontWeight: "600", color: Colors.textPrimary },
  previewLoc: { fontSize: 12, color: Colors.textSecondary },
  previewAction: {
    minHeight: 38,
    paddingHorizontal: Spacing.md,
    borderRadius: Radius.md,
    backgroundColor: Colors.brandPrimary,
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
  },
  previewActionText: { color: Colors.white, fontWeight: "700", fontSize: 13 },
});
