import React, { useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { fetchLocalityIntelligence } from "../src/api/endpoints";
import { formatInrCompact } from "../src/calculators/engine";
import type { LocalityIntelligenceResponse } from "../src/contracts/api";
import { Colors, Radius, Spacing, TouchTarget } from "../src/theme/tokens";

export default function LocalityIntelligenceScreen() {
  const [citySlug, setCitySlug] = useState("bengaluru");
  const [localitySlug, setLocalitySlug] = useState("whitefield-bengaluru");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<LocalityIntelligenceResponse | null>(null);

  const loadLocality = async () => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetchLocalityIntelligence(citySlug.trim(), localitySlug.trim());
      setData(res);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Locality data unavailable.");
      setData(null);
    } finally {
      setBusy(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.body}>
        <View style={styles.card}>
          <Text style={styles.title}>Measured Locality Intelligence</Text>
          <Text style={styles.sub}>
            Returns strictly observed platform inventory metrics — never fabricated price trends.
          </Text>
          <TextInput
            style={styles.input}
            value={citySlug}
            onChangeText={setCitySlug}
            placeholder="City slug (e.g. bengaluru)"
            autoCapitalize="none"
          />
          <TextInput
            style={styles.input}
            value={localitySlug}
            onChangeText={setLocalitySlug}
            placeholder="Locality slug (e.g. whitefield-bengaluru)"
            autoCapitalize="none"
          />
          <Pressable style={styles.btn} onPress={() => void loadLocality()} disabled={busy}>
            {busy ? (
              <ActivityIndicator color={Colors.white} />
            ) : (
              <Text style={styles.btnText}>Load Locality Intelligence</Text>
            )}
          </Pressable>
        </View>

        {error && <Text style={styles.errText}>{error}</Text>}

        {data && (
          <View style={styles.card}>
            <Text style={styles.title}>
              {data.locality.name}, {data.city.name}
            </Text>
            <Text style={styles.metric}>
              Published Listings: {data.market.activeListingCount} · Projects: {data.projectsCount}
            </Text>
            <Text style={styles.metric}>
              Avg Asking Price/sq.ft.:{" "}
              {data.market.avgPricePerSqft
                ? `₹${Math.round(data.market.avgPricePerSqft).toLocaleString("en-IN")}`
                : "Insufficient verified sample"}
            </Text>
            <Text style={styles.metric}>
              Median Asking Price:{" "}
              {data.market.medianAskingPrice
                ? formatInrCompact(data.market.medianAskingPrice)
                : "Insufficient verified sample"}
            </Text>
            {data.market.disclosure && <Text style={styles.sub}>{data.market.disclosure}</Text>}
          </View>
        )}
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
    gap: Spacing.sm,
  },
  title: { fontSize: 16, fontWeight: "800", color: Colors.textPrimary },
  sub: { fontSize: 12, color: Colors.textSecondary, lineHeight: 18 },
  input: {
    minHeight: TouchTarget.minHeight,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: Spacing.md,
    fontSize: 14,
    color: Colors.textPrimary,
  },
  btn: {
    minHeight: 46,
    borderRadius: Radius.md,
    backgroundColor: Colors.brandPrimary,
    alignItems: "center",
    justifyContent: "center",
  },
  btnText: { color: Colors.white, fontSize: 14, fontWeight: "700" },
  metric: { fontSize: 14, fontWeight: "600", color: Colors.textPrimary },
  errText: { color: Colors.danger, fontSize: 13 },
});
