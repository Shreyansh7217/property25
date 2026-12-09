import type { ConfigContext, ExpoConfig } from "expo/config";

const APP_ENV = process.env.EXPO_PUBLIC_APP_ENV || "development";
const API_BASE_URL = process.env.EXPO_PUBLIC_API_BASE_URL || "";
const DEEP_LINK_HOST = process.env.EXPO_PUBLIC_DEEP_LINK_HOST || "";

// Unconfirmed provisional identifiers clearly separated by environment profile.
// Replace with verified Play Console / Apple Developer identifiers before store submission.
const ANDROID_PACKAGE =
  process.env.EXPO_PUBLIC_ANDROID_PACKAGE ||
  (APP_ENV === "production" ? "in.landspacefinder.app" : "in.landspacefinder.app.dev");

const IOS_BUNDLE_ID =
  process.env.EXPO_PUBLIC_IOS_BUNDLE_ID ||
  (APP_ENV === "production" ? "in.landspacefinder.app" : "in.landspacefinder.app.dev");

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: "property25",
  slug: "land-space-finder",
  version: "1.0.0",
  orientation: "portrait",
  scheme: "landspacefinder",
  userInterfaceStyle: "light",
  icon: "./assets/icon.png",
  splash: {
    image: "./assets/splash-icon.png",
    resizeMode: "contain",
    backgroundColor: "#0F172A",
  },
  ios: {
    supportsTablet: true,
    bundleIdentifier: IOS_BUNDLE_ID,
    buildNumber: "1",
    infoPlist: {
      NSLocationWhenInUseUsageDescription:
        "property25 uses your location only when you tap 'Use My Location' to find nearby published properties.",
      ITSAppUsesNonExemptEncryption: false,
    },
    ...(DEEP_LINK_HOST ? { associatedDomains: [`applinks:${DEEP_LINK_HOST}`] } : {}),
  },
  android: {
    package: ANDROID_PACKAGE,
    versionCode: 1,
    adaptiveIcon: {
      foregroundImage: "./assets/adaptive-icon.png",
      backgroundColor: "#0F172A",
    },
    // Minimal permissions only: optional coarse/fine location when user explicitly requests nearby search.
    // Explicitly omits microphone, contacts, SMS, call logs, and background location.
    permissions: [
      "android.permission.ACCESS_COARSE_LOCATION",
      "android.permission.ACCESS_FINE_LOCATION",
    ],
    blockedPermissions: [
      "android.permission.ACCESS_BACKGROUND_LOCATION",
      "android.permission.RECORD_AUDIO",
      "android.permission.READ_CONTACTS",
      "android.permission.READ_SMS",
    ],
    ...(DEEP_LINK_HOST
      ? {
          intentFilters: [
            {
              action: "VIEW",
              autoVerify: true,
              data: [
                { scheme: "https", host: DEEP_LINK_HOST, pathPrefix: "/property/" },
                { scheme: "https", host: DEEP_LINK_HOST, pathPrefix: "/projects" },
                { scheme: "https", host: DEEP_LINK_HOST, pathPrefix: "/developers" },
                { scheme: "https", host: DEEP_LINK_HOST, pathPrefix: "/search" },
              ],
              category: ["BROWSABLE", "DEFAULT"],
            },
          ],
        }
      : {}),
  },
  plugins: [
    "expo-router",
    "expo-font",
    "expo-secure-store",
    [
      "expo-location",
      {
        locationWhenInUsePermission:
          "Allow property25 to show nearby published properties when you tap 'Use My Location'.",
        isIosBackgroundLocationEnabled: false,
        isAndroidBackgroundLocationEnabled: false,
      },
    ],
  ],
  experiments: {
    typedRoutes: true,
  },
  extra: {
    appEnv: APP_ENV,
    apiBaseUrl: API_BASE_URL,
    deepLinkHost: DEEP_LINK_HOST,
    pushDeliveryLive: false,
  },
});
