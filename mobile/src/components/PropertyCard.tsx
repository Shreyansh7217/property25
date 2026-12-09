import React, { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Image } from "expo-image";
import { Ionicons } from "@expo/vector-icons";
import { formatInrCompact } from "../calculators/engine";
import type { PublicPropertySummary } from "../contracts/api";
import { Colors, Radius, Spacing, TouchTarget } from "../theme/tokens";

interface Props {
  property: PublicPropertySummary;
  apiBaseUrl: string;
  isCompared: boolean;
  onPress: () => void;
  onToggleCompare: () => void;
}

export function resolveMediaUrl(rawUrl: string | null | undefined, apiBaseUrl: string): string | null {
  if (!rawUrl) return null;
  if (/^https?:\/\//i.test(rawUrl)) return rawUrl;
  if (rawUrl.startsWith("/")) return `${apiBaseUrl}${rawUrl}`;
  return `${apiBaseUrl}/${rawUrl}`;
}

export function PropertyCard({
  property,
  apiBaseUrl,
  isCompared,
  onPress,
  onToggleCompare,
}: Props) {
  const [imgFailed, setImgFailed] = useState(false);
  const imageUri = resolveMediaUrl(property.coverImageUrl, apiBaseUrl);

  const areaSqft = property.carpetAreaSqft || property.builtUpAreaSqft || property.plotAreaSqft;
  const locationLabel = [property.location?.locality, property.location?.city]
    .filter(Boolean)
    .join(", ");

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${property.title}, ${formatInrCompact(property.price)} in ${locationLabel}`}
      onPress={onPress}
      style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
    >
      <View style={styles.imageContainer}>
        {imageUri && !imgFailed ? (
          <Image
            source={{ uri: imageUri }}
            style={styles.image}
            contentFit="cover"
            transition={200}
            cachePolicy="memory-disk"
            onError={() => setImgFailed(true)}
          />
        ) : (
          <View style={styles.placeholder}>
            <Ionicons name="business-outline" size={32} color={Colors.textMuted} />
            <Text style={styles.placeholderText}>property25</Text>
          </View>
        )}

        <View style={styles.badgeRow}>
          <View style={styles.purposeBadge}>
            <Text style={styles.purposeBadgeText}>
              {(property.listingPurposeCode || property.transactionType || "BUY").toUpperCase()}
            </Text>
          </View>
          <View style={styles.typeBadge}>
            <Text style={styles.typeBadgeText}>{property.propertyType.replaceAll("_", " ")}</Text>
          </View>
        </View>
      </View>

      <View style={styles.body}>
        <View style={styles.priceRow}>
          <Text style={styles.price}>{formatInrCompact(property.price)}</Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={isCompared ? "Remove from compare" : "Add to compare"}
            onPress={(e) => {
              e.stopPropagation();
              onToggleCompare();
            }}
            style={[styles.compareBtn, isCompared && styles.compareBtnActive]}
          >
            <Ionicons
              name={isCompared ? "checkmark-circle" : "git-compare-outline"}
              size={15}
              color={isCompared ? Colors.white : Colors.brandPrimary}
            />
            <Text style={[styles.compareBtnText, isCompared && styles.compareBtnTextActive]}>
              {isCompared ? "Compared" : "Compare"}
            </Text>
          </Pressable>
        </View>

        <Text style={styles.title} numberOfLines={2}>
          {property.title}
        </Text>

        <View style={styles.locationRow}>
          <Ionicons name="location-outline" size={14} color={Colors.textMuted} />
          <Text style={styles.locationText} numberOfLines={1}>
            {locationLabel || "Published India Location"}
          </Text>
        </View>

        <View style={styles.metaRow}>
          {typeof property.bedrooms === "number" && property.bedrooms > 0 && (
            <View style={styles.metaPill}>
              <Text style={styles.metaText}>{property.bedrooms} BHK</Text>
            </View>
          )}
          {typeof areaSqft === "number" && areaSqft > 0 && (
            <View style={styles.metaPill}>
              <Text style={styles.metaText}>{Math.round(areaSqft).toLocaleString("en-IN")} sq.ft.</Text>
            </View>
          )}
          {property.projectName && (
            <View style={styles.metaPill}>
              <Text style={styles.metaText} numberOfLines={1}>
                {property.projectName}
              </Text>
            </View>
          )}
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: Radius.lg,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: "hidden",
    marginBottom: Spacing.lg,
  },
  cardPressed: {
    opacity: 0.94,
  },
  imageContainer: {
    height: 185,
    backgroundColor: Colors.surfaceMuted,
    position: "relative",
  },
  image: {
    width: "100%",
    height: "100%",
  },
  placeholder: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  placeholderText: {
    fontSize: 12,
    color: Colors.textMuted,
    fontWeight: "600",
  },
  badgeRow: {
    position: "absolute",
    top: Spacing.md,
    left: Spacing.md,
    flexDirection: "row",
    gap: Spacing.xs,
  },
  purposeBadge: {
    backgroundColor: Colors.brandNavy,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
    borderRadius: Radius.sm,
  },
  purposeBadgeText: {
    color: Colors.white,
    fontSize: 11,
    fontWeight: "700",
  },
  typeBadge: {
    backgroundColor: "rgba(255,255,255,0.92)",
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
    borderRadius: Radius.sm,
  },
  typeBadgeText: {
    color: Colors.textPrimary,
    fontSize: 11,
    fontWeight: "600",
  },
  body: {
    padding: Spacing.lg,
    gap: Spacing.xs,
  },
  priceRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: Spacing.sm,
  },
  price: {
    fontSize: 20,
    fontWeight: "800",
    color: Colors.textPrimary,
  },
  compareBtn: {
    minHeight: 34,
    paddingHorizontal: Spacing.md,
    borderRadius: Radius.full,
    borderWidth: 1,
    borderColor: Colors.brandPrimaryBorder,
    backgroundColor: Colors.brandPrimaryLight,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  compareBtnActive: {
    backgroundColor: Colors.brandPrimary,
    borderColor: Colors.brandPrimary,
  },
  compareBtnText: {
    fontSize: 12,
    fontWeight: "600",
    color: Colors.brandPrimary,
  },
  compareBtnTextActive: {
    color: Colors.white,
  },
  title: {
    fontSize: 16,
    fontWeight: "700",
    color: Colors.textPrimary,
    lineHeight: 22,
  },
  locationRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  locationText: {
    fontSize: 13,
    color: Colors.textSecondary,
    flex: 1,
  },
  metaRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing.xs,
    marginTop: Spacing.xs,
  },
  metaPill: {
    backgroundColor: Colors.surfaceMuted,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
    borderRadius: Radius.sm,
    minHeight: TouchTarget.minHeight - 16,
    justifyContent: "center",
  },
  metaText: {
    fontSize: 12,
    color: Colors.textSecondary,
    fontWeight: "600",
  },
});
