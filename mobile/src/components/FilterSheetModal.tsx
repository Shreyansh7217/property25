import React, { useState } from "react";
import {
  Modal,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import type { DynamicFilterSchemaResponse, PropertySearchFilters } from "../contracts/api";
import { Colors, Radius, Spacing, TouchTarget } from "../theme/tokens";

const PURPOSES = ["BUY", "RENT"] as const;
const BHK_OPTIONS = [1, 2, 3, 4, 5];
const SORT_OPTIONS: Array<{ value: PropertySearchFilters["sort"]; label: string }> = [
  { value: "RELEVANCE", label: "Relevance" },
  { value: "NEWEST", label: "Newest First" },
  { value: "PRICE_ASC", label: "Price: Low to High" },
  { value: "PRICE_DESC", label: "Price: High to Low" },
];

export function FilterSheetModal({
  visible,
  filters,
  schema,
  onApply,
  onReset,
  onClose,
}: {
  visible: boolean;
  filters: PropertySearchFilters;
  schema?: DynamicFilterSchemaResponse | null;
  onApply: (next: PropertySearchFilters) => void;
  onReset: () => void;
  onClose: () => void;
}) {
  const [draft, setDraft] = useState<PropertySearchFilters>(filters);

  const toggleBhk = (bhk: number) => {
    const existing = draft.bedrooms ?? [];
    const next = existing.includes(bhk)
      ? existing.filter((b) => b !== bhk)
      : [...existing, bhk].sort((a, b) => a - b);
    setDraft((prev) => ({ ...prev, bedrooms: next.length ? next : undefined }));
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      onShow={() => setDraft(filters)}
      onRequestClose={onClose}
    >
      <SafeAreaView style={styles.safe}>
        <View style={styles.header}>
          <Text style={styles.title}>Search Filters</Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close filters"
            onPress={onClose}
            style={styles.closeBtn}
          >
            <Ionicons name="close" size={22} color={Colors.textPrimary} />
          </Pressable>
        </View>

        <ScrollView contentContainerStyle={styles.content}>
          <Text style={styles.sectionLabel}>Listing Purpose</Text>
          <View style={styles.chipRow}>
            {PURPOSES.map((p) => (
              <Pressable
                key={p}
                accessibilityRole="button"
                onPress={() => setDraft((prev) => ({ ...prev, purpose: p }))}
                style={[styles.chip, draft.purpose === p && styles.chipActive]}
              >
                <Text style={[styles.chipText, draft.purpose === p && styles.chipTextActive]}>
                  {p === "BUY" ? "Buy" : "Rent"}
                </Text>
              </Pressable>
            ))}
          </View>

          {schema?.categories && schema.categories.length > 0 && (
            <>
              <Text style={styles.sectionLabel}>Property Category</Text>
              <View style={styles.chipRow}>
                {schema.categories.map((cat) => {
                  const active = draft.category === cat.value;
                  return (
                    <Pressable
                      key={cat.value}
                      accessibilityRole="button"
                      onPress={() =>
                        setDraft((prev) => ({
                          ...prev,
                          category: active ? undefined : cat.value,
                        }))
                      }
                      style={[styles.chip, active && styles.chipActive]}
                    >
                      <Text style={[styles.chipText, active && styles.chipTextActive]}>
                        {cat.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </>
          )}

          <Text style={styles.sectionLabel}>Bedrooms (BHK)</Text>
          <View style={styles.chipRow}>
            {BHK_OPTIONS.map((b) => {
              const active = Boolean(draft.bedrooms?.includes(b));
              return (
                <Pressable
                  key={b}
                  accessibilityRole="button"
                  onPress={() => toggleBhk(b)}
                  style={[styles.chip, active && styles.chipActive]}
                >
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>
                    {b === 5 ? "5+ BHK" : `${b} BHK`}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <Text style={styles.sectionLabel}>Budget Range (INR)</Text>
          <View style={styles.rowInputs}>
            <TextInput
              keyboardType="numeric"
              placeholder="Min ₹ (e.g. 5000000)"
              placeholderTextColor={Colors.textMuted}
              value={draft.minPrice ? String(draft.minPrice) : ""}
              onChangeText={(txt) => {
                const n = Number(txt.replace(/[^0-9]/g, ""));
                setDraft((prev) => ({ ...prev, minPrice: n > 0 ? n : undefined }));
              }}
              style={styles.numInput}
              accessibilityLabel="Minimum budget in Rupees"
            />
            <TextInput
              keyboardType="numeric"
              placeholder="Max ₹ (e.g. 25000000)"
              placeholderTextColor={Colors.textMuted}
              value={draft.maxPrice ? String(draft.maxPrice) : ""}
              onChangeText={(txt) => {
                const n = Number(txt.replace(/[^0-9]/g, ""));
                setDraft((prev) => ({ ...prev, maxPrice: n > 0 ? n : undefined }));
              }}
              style={styles.numInput}
              accessibilityLabel="Maximum budget in Rupees"
            />
          </View>

          <Text style={styles.sectionLabel}>Sort Results</Text>
          <View style={styles.chipRow}>
            {SORT_OPTIONS.map((opt) => {
              const active = (draft.sort ?? "RELEVANCE") === opt.value;
              return (
                <Pressable
                  key={opt.value}
                  accessibilityRole="button"
                  onPress={() => setDraft((prev) => ({ ...prev, sort: opt.value }))}
                  style={[styles.chip, active && styles.chipActive]}
                >
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>
                    {opt.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </ScrollView>

        <View style={styles.footer}>
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              onReset();
              onClose();
            }}
            style={styles.resetBtn}
          >
            <Text style={styles.resetBtnText}>Reset</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              onApply({ ...draft, page: 1 });
              onClose();
            }}
            style={styles.applyBtn}
          >
            <Text style={styles.applyBtnText}>Apply Filters</Text>
          </Pressable>
        </View>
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
  content: { padding: Spacing.lg, gap: Spacing.md },
  sectionLabel: {
    fontSize: 14,
    fontWeight: "700",
    color: Colors.textPrimary,
    marginTop: Spacing.sm,
  },
  chipRow: { flexDirection: "row", flexWrap: "wrap", gap: Spacing.sm },
  chip: {
    minHeight: 40,
    paddingHorizontal: Spacing.md,
    borderRadius: Radius.full,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
    justifyContent: "center",
  },
  chipActive: {
    backgroundColor: Colors.brandPrimary,
    borderColor: Colors.brandPrimary,
  },
  chipText: { fontSize: 13, fontWeight: "600", color: Colors.textSecondary },
  chipTextActive: { color: Colors.white },
  rowInputs: { flexDirection: "row", gap: Spacing.sm },
  numInput: {
    flex: 1,
    minHeight: TouchTarget.minHeight,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
    paddingHorizontal: Spacing.md,
    fontSize: 14,
    color: Colors.textPrimary,
  },
  footer: {
    flexDirection: "row",
    gap: Spacing.md,
    padding: Spacing.lg,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  resetBtn: {
    flex: 1,
    minHeight: TouchTarget.minHeight,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  resetBtnText: { fontSize: 14, fontWeight: "700", color: Colors.textPrimary },
  applyBtn: {
    flex: 2,
    minHeight: TouchTarget.minHeight,
    borderRadius: Radius.md,
    backgroundColor: Colors.brandPrimary,
    alignItems: "center",
    justifyContent: "center",
  },
  applyBtnText: { fontSize: 14, fontWeight: "700", color: Colors.white },
});
