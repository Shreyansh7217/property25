import React, { useState } from "react";
import {
  Dimensions,
  FlatList,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Image } from "expo-image";
import { Ionicons } from "@expo/vector-icons";
import type { MediaAssetDto } from "../contracts/api";
import { Colors, Radius, Spacing, TouchTarget } from "../theme/tokens";
import { resolveMediaUrl } from "./PropertyCard";

const { width: SCREEN_WIDTH } = Dimensions.get("window");

export function PropertyGallery({
  images,
  apiBaseUrl,
  title,
}: {
  images: MediaAssetDto[];
  apiBaseUrl: string;
  title: string;
}) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [fullscreenOpen, setFullscreenOpen] = useState(false);

  const validUrls = images
    .map((img) => ({
      uri: resolveMediaUrl(img.url, apiBaseUrl),
      alt: img.altText || title,
    }))
    .filter((i): i is { uri: string; alt: string } => Boolean(i.uri));

  if (validUrls.length === 0) {
    return (
      <View style={styles.emptyGallery}>
        <Ionicons name="images-outline" size={38} color={Colors.textMuted} />
        <Text style={styles.emptyText}>No gallery photos uploaded yet</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={validUrls}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        keyExtractor={(item, idx) => `${item.uri}-${idx}`}
        onMomentumScrollEnd={(e) => {
          const idx = Math.round(e.nativeEvent.contentOffset.x / SCREEN_WIDTH);
          setActiveIndex(Math.max(0, Math.min(validUrls.length - 1, idx)));
        }}
        renderItem={({ item }) => (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Open fullscreen gallery photo ${activeIndex + 1} of ${validUrls.length}`}
            onPress={() => setFullscreenOpen(true)}
            style={styles.slide}
          >
            <Image
              source={{ uri: item.uri }}
              style={styles.slideImage}
              contentFit="cover"
              cachePolicy="memory-disk"
              transition={200}
            />
          </Pressable>
        )}
      />

      <View style={styles.counterBadge}>
        <Ionicons name="images" size={13} color={Colors.white} />
        <Text style={styles.counterText}>
          {activeIndex + 1} / {validUrls.length}
        </Text>
      </View>

      <Modal
        visible={fullscreenOpen}
        animationType="fade"
        onRequestClose={() => setFullscreenOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close fullscreen gallery"
            onPress={() => setFullscreenOpen(false)}
            style={styles.closeBtn}
          >
            <Ionicons name="close" size={24} color={Colors.white} />
          </Pressable>
          <ScrollView
            contentContainerStyle={styles.zoomContainer}
            maximumZoomScale={3}
            minimumZoomScale={1}
          >
            <Image
              source={{ uri: validUrls[activeIndex]?.uri }}
              style={styles.fullscreenImg}
              contentFit="contain"
              cachePolicy="memory-disk"
            />
          </ScrollView>
          <Text style={styles.modalCaption}>
            {activeIndex + 1} of {validUrls.length} · {title}
          </Text>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    height: 260,
    backgroundColor: Colors.brandNavy,
    position: "relative",
  },
  slide: {
    width: SCREEN_WIDTH,
    height: 260,
  },
  slideImage: {
    width: "100%",
    height: "100%",
  },
  emptyGallery: {
    height: 220,
    backgroundColor: Colors.surfaceMuted,
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.sm,
  },
  emptyText: {
    fontSize: 13,
    color: Colors.textMuted,
    fontWeight: "600",
  },
  counterBadge: {
    position: "absolute",
    right: Spacing.lg,
    bottom: Spacing.md,
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "rgba(15, 23, 42, 0.78)",
    paddingHorizontal: Spacing.md,
    paddingVertical: 5,
    borderRadius: Radius.full,
  },
  counterText: {
    color: Colors.white,
    fontSize: 12,
    fontWeight: "700",
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: "#020617",
    justifyContent: "center",
  },
  closeBtn: {
    position: "absolute",
    top: 52,
    right: 20,
    zIndex: 10,
    minHeight: TouchTarget.minHeight,
    minWidth: TouchTarget.minWidth,
    borderRadius: Radius.full,
    backgroundColor: "rgba(255,255,255,0.16)",
    alignItems: "center",
    justifyContent: "center",
  },
  zoomContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  fullscreenImg: {
    width: SCREEN_WIDTH,
    height: 440,
  },
  modalCaption: {
    color: Colors.white,
    textAlign: "center",
    padding: Spacing.lg,
    fontSize: 13,
  },
});
