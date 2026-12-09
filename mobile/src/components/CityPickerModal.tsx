import React, { useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Modal,
  Pressable,
  SafeAreaView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { searchPanIndiaCities } from "../api/endpoints";
import type { PublicCityRecord } from "../contracts/api";
import { Colors, Radius, Spacing, TouchTarget } from "../theme/tokens";

export function CityPickerModal({
  visible,
  selectedCity,
  onSelect,
  onClose,
}: {
  visible: boolean;
  selectedCity: PublicCityRecord | null;
  onSelect: (city: PublicCityRecord | null) => void;
  onClose: () => void;
}) {
  const [query, setQuery] = useState("");

  const citiesQuery = useQuery({
    queryKey: ["pan-india-cities", query],
    queryFn: ({ signal }) =>
      searchPanIndiaCities({ q: query.trim(), limit: 30 }, { signal }),
    enabled: visible,
    staleTime: 60_000,
  });

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={styles.safe}>
        <View style={styles.header}>
          <Text style={styles.title}>Select City (Pan-India)</Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close city selector"
            onPress={onClose}
            style={styles.closeBtn}
          >
            <Ionicons name="close" size={22} color={Colors.textPrimary} />
          </Pressable>
        </View>

        <View style={styles.searchWrap}>
          <Ionicons name="search" size={18} color={Colors.textMuted} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search any Indian city (e.g. Bengaluru, Delhi, Mumbai)"
            placeholderTextColor={Colors.textMuted}
            style={styles.input}
            autoCapitalize="words"
            accessibilityLabel="Search Indian city"
          />
        </View>

        <Pressable
          accessibilityRole="button"
          onPress={() => {
            onSelect(null);
            onClose();
          }}
          style={[styles.row, !selectedCity && styles.rowSelected]}
        >
          <Text style={styles.cityName}>All Cities (Pan-India)</Text>
          {!selectedCity && <Ionicons name="checkmark" size={18} color={Colors.brandPrimary} />}
        </Pressable>

        {citiesQuery.isLoading ? (
          <View style={styles.center}>
            <ActivityIndicator size="small" color={Colors.brandPrimary} />
          </View>
        ) : citiesQuery.isError ? (
          <View style={styles.center}>
            <Text style={styles.errorText}>{citiesQuery.error.message}</Text>
          </View>
        ) : (
          <FlatList
            data={citiesQuery.data?.items ?? []}
            keyExtractor={(item) => item.id || item.slug}
            keyboardShouldPersistTaps="handled"
            ListEmptyComponent={
              <View style={styles.center}>
                <Text style={styles.emptyText}>No canonical cities found for &ldquo;{query}&rdquo;.</Text>
              </View>
            }
            renderItem={({ item }) => {
              const isSelected = selectedCity?.slug === item.slug;
              return (
                <Pressable
                  accessibilityRole="button"
                  onPress={() => {
                    onSelect(item);
                    onClose();
                  }}
                  style={[styles.row, isSelected && styles.rowSelected]}
                >
                  <View>
                    <Text style={styles.cityName}>{item.name}</Text>
                    {item.stateName && <Text style={styles.stateName}>{item.stateName}</Text>}
                  </View>
                  {isSelected && (
                    <Ionicons name="checkmark" size={18} color={Colors.brandPrimary} />
                  )}
                </Pressable>
              );
            }}
          />
        )}
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  title: { fontSize: 17, fontWeight: "700", color: Colors.textPrimary },
  closeBtn: {
    minWidth: TouchTarget.minWidth,
    minHeight: TouchTarget.minHeight,
    alignItems: "center",
    justifyContent: "center",
  },
  searchWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    margin: Spacing.lg,
    paddingHorizontal: Spacing.md,
    minHeight: TouchTarget.minHeight,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  input: { flex: 1, fontSize: 14, color: Colors.textPrimary },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    minHeight: 52,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  rowSelected: { backgroundColor: Colors.brandPrimaryLight },
  cityName: { fontSize: 15, fontWeight: "600", color: Colors.textPrimary },
  stateName: { fontSize: 12, color: Colors.textMuted, marginTop: 2 },
  center: { padding: Spacing.xxl, alignItems: "center" },
  emptyText: { fontSize: 14, color: Colors.textSecondary },
  errorText: { fontSize: 14, color: Colors.danger, textAlign: "center" },
});
