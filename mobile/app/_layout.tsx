import React, { useEffect, useState } from "react";
import { View } from "react-native";
import { Stack, useRouter } from "expo-router";
import * as Linking from "expo-linking";
import { StatusBar } from "expo-status-bar";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { MobileErrorBoundary } from "../src/components/ErrorBoundary";
import { OfflineBanner } from "../src/components/StateViews";
import { parseAndValidateDeepLink } from "../src/linking/deep-links";
import { MobileAppProvider, useMobileApp } from "../src/state/app-context";
import { Colors } from "../src/theme/tokens";

function RootNavigator() {
  const router = useRouter();
  const { isOnline, t, config, refetchBootstrap } = useMobileApp();

  useEffect(() => {
    const allowedHosts = config.deepLinkHost ? [config.deepLinkHost] : [];
    const handleUrl = (url: string | null) => {
      if (!url) return;
      const resolved = parseAndValidateDeepLink(url, allowedHosts);
      if (resolved.kind === "PROPERTY_DETAIL") {
        router.push(`/property/${resolved.slug}`);
      } else if (resolved.kind === "PROJECT_DETAIL") {
        router.push(`/project/${resolved.slug}`);
      } else if (resolved.kind === "DEVELOPER_DETAIL") {
        router.push(`/developer/${resolved.slug}`);
      } else if (resolved.kind === "CALCULATORS") {
        router.push("/calculators");
      } else if (resolved.kind === "SEARCH") {
        router.push("/(tabs)/search");
      }
      // REJECTED routes safely remain on the current public screen (zero open redirect or lock bypass)
    };

    Linking.getInitialURL().then(handleUrl).catch(() => {});
    const sub = Linking.addEventListener("url", ({ url }) => handleUrl(url));
    return () => sub.remove();
  }, [config.deepLinkHost, router]);

  return (
    <View style={{ flex: 1, backgroundColor: Colors.background }}>
      <StatusBar style="dark" />
      {!isOnline && <OfflineBanner message={t.offlineBanner} onRetry={refetchBootstrap} />}
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: Colors.surface },
          headerTintColor: Colors.textPrimary,
          headerTitleStyle: { fontWeight: "700" },
          headerShadowVisible: false,
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="property/[slug]" options={{ title: "Property Details" }} />
        <Stack.Screen name="project/[slug]" options={{ title: "Project Details" }} />
        <Stack.Screen name="developer/[slug]" options={{ title: "Verified Developer" }} />
        <Stack.Screen name="compare" options={{ title: "Compare Properties" }} />
        <Stack.Screen name="calculators" options={{ title: "Financial Calculators" }} />
        <Stack.Screen name="locality" options={{ title: "Locality Intelligence" }} />
        <Stack.Screen name="account-gate" options={{ title: "Account & Feature Access" }} />
      </Stack>
    </View>
  );
}

export default function RootLayout() {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 30_000,
            gcTime: 5 * 60_000,
            retry: 1,
          },
        },
      })
  );

  return (
    <SafeAreaProvider>
      <MobileErrorBoundary>
        <QueryClientProvider client={queryClient}>
          <MobileAppProvider>
            <RootNavigator />
          </MobileAppProvider>
        </QueryClientProvider>
      </MobileErrorBoundary>
    </SafeAreaProvider>
  );
}
