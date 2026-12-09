import React, { useState } from "react";
import {
  Alert,
  FlatList,
  Pressable,
  SafeAreaView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { fetchDynamicFilterSchema, searchPublishedProperties } from "../../src/api/endpoints";
import { CityPickerModal } from "../../src/components/CityPickerModal";
import { FilterSheetModal } from "../../src/components/FilterSheetModal";
import { PropertyCard } from "../../src/components/PropertyCard";
import {
  EmptyStateView,
  ErrorStateView,
  PropertyCardSkeleton,
} from "../../src/components/StateViews";
import { useMobileApp } from "../../src/state/app-context";
import { Colors, Radius, Spacing, TouchTarget } from "../../src/theme/tokens";

export default function SearchScreen() {
  const router = useRouter();
  const {
    config,
    t,
    selectedCity,
    setSelectedCity,
    searchFilters,
    setSearchFilters,
    resetSearchFilters,
    compareSlugs,
    toggleCompareSlug,
  } = useMobileApp();
  const [keyword, setKeyword] = useState(searchFilters.q ?? "");
  const [filterOpen, setFilterOpen] = useState(false);
  const [cityOpen, setCityOpen] = useState(false);

  const schemaQuery = useQuery({
    queryKey: ["dynamic-filters", searchFilters.purpose, searchFilters.category],
    queryFn: ({ signal }) =>
      fetchDynamicFilterSchema(
        { purpose: searchFilters.purpose, category: searchFilters.category },
        { signal }
      ),
    staleTime: 5 * 60_000,
  });

  const searchQuery = useQuery({
    queryKey: ["property-search", searchFilters],
    queryFn: ({ signal }) => searchPublishedProperties(searchFilters, { signal }),
  });

  const applyKeyword = () => {
    setSearchFilters((prev) => ({ ...prev, q: keyword.trim() || undefined, page: 1 }));
  };

  const activeFilterCount = [
    searchFilters.category,
    searchFilters.bedrooms?.length,
    searchFilters.minPrice,
    searchFilters.maxPrice,
    searchFilters.q,
  ].filter(Boolean).length;

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.toolbar}>
        <View style={styles.searchInputRow}>
          <Ionicons name="search" size={18} color={Colors.textMuted} />
          <TextInput
            value={keyword}
            onChangeText={setKeyword}
            onSubmitEditing={applyKeyword}
            returnKeyType="search"
            placeholder={t.searchPlaceholder}
            placeholderTextColor={Colors.textMuted}
            style={styles.input}
            accessibilityLabel="Search properties by keyword or locality"
          />
          {keyword.length > 0 && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Clear search text"
              onPress={() => {
                setKeyword("");
                setSearchFilters((prev) => ({ ...prev, q: undefined, page: 1 }));
              }}
            >
              <Ionicons name="close-circle" size={18} color={Colors.textMuted} />
            </Pressable>
          )}
        </View>

        <View style={styles.filterBar}>
          <Pressable
            accessibilityRole="button"
            onPress={() => setCityOpen(true)}
            style={styles.pillBtn}
          >
            <Ionicons name="location-outline" size={15} color={Colors.brandPrimary} />
            <Text style={styles.pillText}>{selectedCity?.name || t.allIndia}</Text>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            onPress={() => setFilterOpen(true)}
            style={[styles.pillBtn, activeFilterCount > 0 && styles.pillBtnActive]}
          >
            <Ionicons
              name="options-outline"
              size={15}
              color={activeFilterCount > 0 ? Colors.white : Colors.brandPrimary}
            />
            <Text style={[styles.pillText, activeFilterCount > 0 && styles.pillTextActive]}>
              Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ""}
            </Text>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            onPress={() => router.push("/(tabs)/map")}
            style={styles.pillBtn}
          >
            <Ionicons name="map-outline" size={15} color={Colors.brandPrimary} />
            <Text style={styles.pillText}>Map</Text>
          </Pressable>
        </View>
      </View>

      <FlatList
        contentContainerStyle={styles.listContent}
        data={searchQuery.data?.items ?? []}
        keyExtractor={(item) => item.id}
        ListHeaderComponent={
          <View style={styles.countBar}>
            <Text style={styles.countText}>
              {searchQuery.isLoading
                ? "Searching published listings..."
                : `${searchQuery.data?.totalCount ?? 0} Published ${
                    (searchQuery.data?.totalCount ?? 0) === 1 ? "Property" : "Properties"
                  } · ${searchFilters.purpose || "BUY"}`}
            </Text>
          </View>
        }
        ListEmptyComponent={
          searchQuery.isLoading ? (
            <>
              <PropertyCardSkeleton />
              <PropertyCardSkeleton />
            </>
          ) : searchQuery.isError ? (
            <ErrorStateView
              message={searchQuery.error.message}
              onRetry={() => void searchQuery.refetch()}
            />
          ) : (
            <EmptyStateView
              title={t.noResultsTitle}
              body={t.noResultsBody}
              actionLabel="Reset Filters"
              onAction={() => {
                setKeyword("");
                resetSearchFilters();
              }}
            />
          )
        }
        renderItem={({ item }) => (
          <PropertyCard
            property={item}
            apiBaseUrl={config.apiBaseUrl}
            isCompared={compareSlugs.includes(item.slug)}
            onPress={() => router.push(`/property/${item.slug}`)}
            onToggleCompare={() => {
              const res = toggleCompareSlug(item.slug);
              if (res.limitReached) {
                Alert.alert("Compare Limit", "At most 4 properties can be compared at once.");
              }
            }}
          />
        )}
        ListFooterComponent={
          searchQuery.data && searchQuery.data.totalPages > 1 ? (
            <View style={styles.pagination}>
              <Pressable
                disabled={(searchFilters.page ?? 1) <= 1}
                onPress={() =>
                  setSearchFilters((prev) => ({
                    ...prev,
                    page: Math.max(1, (prev.page ?? 1) - 1),
                  }))
                }
                style={[styles.pageBtn, (searchFilters.page ?? 1) <= 1 && { opacity: 0.4 }]}
              >
                <Text style={styles.pageBtnText}>Previous</Text>
              </Pressable>
              <Text style={styles.pageInfo}>
                Page {searchQuery.data.page} of {searchQuery.data.totalPages}
              </Text>
              <Pressable
                disabled={!searchQuery.data.hasMore}
                onPress={() =>
                  setSearchFilters((prev) => ({ ...prev, page: (prev.page ?? 1) + 1 }))
                }
                style={[styles.pageBtn, !searchQuery.data.hasMore && { opacity: 0.4 }]}
              >
                <Text style={styles.pageBtnText}>Next</Text>
              </Pressable>
            </View>
          ) : null
        }
      />

      <FilterSheetModal
        visible={filterOpen}
        filters={searchFilters}
        schema={schemaQuery.data}
        onApply={setSearchFilters}
        onReset={resetSearchFilters}
        onClose={() => setFilterOpen(false)}
      />

      <CityPickerModal
        visible={cityOpen}
        selectedCity={selectedCity}
        onSelect={setSelectedCity}
        onClose={() => setCityOpen(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  toolbar: {
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    padding: Spacing.lg,
    gap: Spacing.md,
  },
  searchInputRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    minHeight: TouchTarget.minHeight,
    paddingHorizontal: Spacing.md,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.background,
  },
  input: { flex: 1, fontSize: 14, color: Colors.textPrimary },
  filterBar: { flexDirection: "row", gap: Spacing.sm, flexWrap: "wrap" },
  pillBtn: {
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
  pillBtnActive: { backgroundColor: Colors.brandPrimary, borderColor: Colors.brandPrimary },
  pillText: { fontSize: 13, fontWeight: "700", color: Colors.brandPrimary },
  pillTextActive: { color: Colors.white },
  listContent: { padding: Spacing.lg },
  countBar: { marginBottom: Spacing.md },
  countText: { fontSize: 13, fontWeight: "700", color: Colors.textSecondary },
  pagination: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginVertical: Spacing.md,
  },
  pageBtn: {
    minHeight: TouchTarget.minHeight,
    paddingHorizontal: Spacing.lg,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
    justifyContent: "center",
  },
  pageBtnText: { fontSize: 13, fontWeight: "700", color: Colors.textPrimary },
  pageInfo: { fontSize: 13, color: Colors.textSecondary, fontWeight: "600" },
});
