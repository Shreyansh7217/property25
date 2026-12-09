import React from "react";
import { SafeAreaView, StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { EmptyStateView } from "../src/components/StateViews";
import { Colors, Spacing } from "../src/theme/tokens";

export default function NotFoundScreen() {
  const router = useRouter();
  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.body}>
        <EmptyStateView
          icon="compass-outline"
          title="Destination Unavailable"
          body="This link is either not recognized or belongs to a restricted platform feature."
          actionLabel="Return to Home"
          onAction={() => router.replace("/")}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  body: { padding: Spacing.lg, flex: 1, justifyContent: "center" },
});
