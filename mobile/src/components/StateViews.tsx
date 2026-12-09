import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Colors, Radius, Spacing, TouchTarget } from "../theme/tokens";

export function OfflineBanner({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <View style={styles.offlineBanner} accessibilityRole="alert">
      <Ionicons name="cloud-offline-outline" size={18} color={Colors.warningAmber} />
      <Text style={styles.offlineText}>{message}</Text>
      {onRetry && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Retry network request"
          onPress={onRetry}
          style={styles.retryPill}
        >
          <Text style={styles.retryPillText}>Retry</Text>
        </Pressable>
      )}
    </View>
  );
}

export function PropertyCardSkeleton() {
  return (
    <View style={styles.skeletonCard} accessibilityLabel="Loading property">
      <View style={styles.skeletonImage} />
      <View style={styles.skeletonBody}>
        <View style={[styles.skeletonLine, { width: "45%" }]} />
        <View style={[styles.skeletonLine, { width: "85%", height: 16 }]} />
        <View style={[styles.skeletonLine, { width: "60%" }]} />
      </View>
    </View>
  );
}

export function EmptyStateView({
  icon = "search-outline",
  title,
  body,
  actionLabel,
  onAction,
}: {
  icon?: keyof typeof Ionicons.glyphMap;
  title: string;
  body: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <View style={styles.stateBox}>
      <Ionicons name={icon} size={36} color={Colors.textMuted} />
      <Text style={styles.stateTitle}>{title}</Text>
      <Text style={styles.stateBody}>{body}</Text>
      {actionLabel && onAction && (
        <Pressable
          accessibilityRole="button"
          style={styles.primaryBtn}
          onPress={onAction}
        >
          <Text style={styles.primaryBtnText}>{actionLabel}</Text>
        </Pressable>
      )}
    </View>
  );
}

export function ErrorStateView({
  title = "Unable to load data",
  message,
  onRetry,
}: {
  title?: string;
  message: string;
  onRetry?: () => void;
}) {
  return (
    <View style={[styles.stateBox, styles.errorBox]} accessibilityRole="alert">
      <Ionicons name="alert-circle-outline" size={34} color={Colors.danger} />
      <Text style={styles.stateTitle}>{title}</Text>
      <Text style={styles.stateBody}>{message}</Text>
      {onRetry && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Retry loading"
          style={styles.primaryBtn}
          onPress={onRetry}
        >
          <Text style={styles.primaryBtnText}>Try Again</Text>
        </Pressable>
      )}
    </View>
  );
}

export function LockedFeatureNoticeCard({
  title,
  body,
}: {
  title: string;
  body: string;
}) {
  return (
    <View style={styles.lockedCard} accessibilityRole="summary">
      <View style={styles.lockedHeader}>
        <Ionicons name="lock-closed" size={18} color={Colors.warningAmber} />
        <Text style={styles.lockedTitle}>{title}</Text>
      </View>
      <Text style={styles.lockedBody}>{body}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  offlineBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    backgroundColor: Colors.warningAmberLight,
    borderBottomWidth: 1,
    borderBottomColor: "#FDE68A",
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
  },
  offlineText: {
    flex: 1,
    fontSize: 12,
    color: "#92400E",
    fontWeight: "500",
  },
  retryPill: {
    paddingHorizontal: Spacing.md,
    paddingVertical: 6,
    borderRadius: Radius.full,
    backgroundColor: Colors.warningAmber,
  },
  retryPillText: {
    color: Colors.white,
    fontSize: 12,
    fontWeight: "600",
  },
  skeletonCard: {
    borderRadius: Radius.lg,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: "hidden",
    marginBottom: Spacing.md,
  },
  skeletonImage: {
    height: 170,
    backgroundColor: Colors.surfaceMuted,
  },
  skeletonBody: {
    padding: Spacing.lg,
    gap: Spacing.sm,
  },
  skeletonLine: {
    height: 12,
    borderRadius: Radius.sm,
    backgroundColor: Colors.surfaceMuted,
  },
  stateBox: {
    alignItems: "center",
    justifyContent: "center",
    padding: Spacing.xxl,
    borderRadius: Radius.lg,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: Spacing.sm,
    marginVertical: Spacing.md,
  },
  errorBox: {
    borderColor: "#FECACA",
    backgroundColor: Colors.dangerLight,
  },
  stateTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: Colors.textPrimary,
    textAlign: "center",
  },
  stateBody: {
    fontSize: 13,
    color: Colors.textSecondary,
    textAlign: "center",
    lineHeight: 19,
  },
  primaryBtn: {
    marginTop: Spacing.sm,
    minHeight: TouchTarget.minHeight,
    paddingHorizontal: Spacing.xl,
    borderRadius: Radius.md,
    backgroundColor: Colors.brandPrimary,
    justifyContent: "center",
    alignItems: "center",
  },
  primaryBtnText: {
    color: Colors.white,
    fontSize: 14,
    fontWeight: "600",
  },
  lockedCard: {
    padding: Spacing.lg,
    borderRadius: Radius.lg,
    backgroundColor: Colors.warningAmberLight,
    borderWidth: 1,
    borderColor: "#FDE68A",
    gap: Spacing.xs,
  },
  lockedHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
  },
  lockedTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: "#78350F",
  },
  lockedBody: {
    fontSize: 13,
    color: "#92400E",
    lineHeight: 19,
  },
});
