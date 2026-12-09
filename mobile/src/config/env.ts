export type MobileAppEnv = "development" | "test" | "preview" | "production";

export interface MobileRuntimeConfig {
  appEnv: MobileAppEnv;
  apiBaseUrl: string;
  deepLinkHost: string | null;
  mapProvider: string;
  telemetryEnabled: boolean;
  appVersion: string;
  isConfigured: boolean;
  configurationError: string | null;
}

const VALID_ENVS = new Set<MobileAppEnv>(["development", "test", "preview", "production"]);

export function resolveMobileConfig(
  envSource: Record<string, string | undefined> = process.env
): MobileRuntimeConfig {
  const rawEnv = (envSource.EXPO_PUBLIC_APP_ENV || "development").trim().toLowerCase();
  const appEnv: MobileAppEnv = VALID_ENVS.has(rawEnv as MobileAppEnv)
    ? (rawEnv as MobileAppEnv)
    : "development";

  const rawUrl = (envSource.EXPO_PUBLIC_API_BASE_URL || "").trim().replace(/\/+$/, "");
  const deepLinkHost = envSource.EXPO_PUBLIC_DEEP_LINK_HOST?.trim() || null;
  const mapProvider = envSource.EXPO_PUBLIC_MAP_PROVIDER?.trim() || "NATIVE_PLATFORM_DEFAULT";
  const telemetryEnabled = envSource.EXPO_PUBLIC_TELEMETRY_ENABLED === "true";

  // Never hardcode localhost as a production API endpoint!
  if (appEnv === "production") {
    if (!rawUrl) {
      return {
        appEnv,
        apiBaseUrl: "",
        deepLinkHost,
        mapProvider,
        telemetryEnabled,
        appVersion: "1.0.0",
        isConfigured: false,
        configurationError:
          "EXPO_PUBLIC_API_BASE_URL is required for production builds and must use HTTPS.",
      };
    }
    if (!rawUrl.startsWith("https://") || /localhost|127\.0\.0\.1|10\.0\.2\.2/i.test(rawUrl)) {
      return {
        appEnv,
        apiBaseUrl: "",
        deepLinkHost,
        mapProvider,
        telemetryEnabled,
        appVersion: "1.0.0",
        isConfigured: false,
        configurationError:
          "Production builds strictly require a public HTTPS backend URL (localhost/HTTP blocked).",
      };
    }
  }

  // In non-production dev/test, fall back cleanly only when explicitly in dev/test
  const effectiveUrl =
    rawUrl ||
    (appEnv === "development" || appEnv === "test" ? "http://10.0.2.2:3005" : "");

  if (!effectiveUrl || !/^https?:\/\/[^/\s]+/i.test(effectiveUrl)) {
    return {
      appEnv,
      apiBaseUrl: "",
      deepLinkHost,
      mapProvider,
      telemetryEnabled,
      appVersion: "1.0.0",
      isConfigured: false,
      configurationError: "Backend API URL is missing or malformed.",
    };
  }

  return {
    appEnv,
    apiBaseUrl: effectiveUrl,
    deepLinkHost,
    mapProvider,
    telemetryEnabled,
    appVersion: "1.0.0",
    isConfigured: true,
    configurationError: null,
  };
}

/**
 * Guard verifying no server-side database URIs or private keys leaked into mobile bundle env.
 */
export function assertNoEmbeddedSecrets(
  envSource: Record<string, string | undefined> = process.env
): { safe: boolean; violations: string[] } {
  const forbiddenPublicPatterns = [
    /^EXPO_PUBLIC_.*MONGODB/i,
    /^EXPO_PUBLIC_.*DATABASE_URL/i,
    /^EXPO_PUBLIC_.*AUTH_SECRET/i,
    /^EXPO_PUBLIC_.*RAZORPAY_KEY_SECRET/i,
    /^EXPO_PUBLIC_.*META_APP_SECRET/i,
    /^EXPO_PUBLIC_.*ACCESS_TOKEN/i,
    /^EXPO_PUBLIC_.*PRIVATE_KEY/i,
  ];
  const violations: string[] = [];
  for (const key of Object.keys(envSource)) {
    if (forbiddenPublicPatterns.some((re) => re.test(key)) && envSource[key]) {
      violations.push(key);
    }
  }
  return { safe: violations.length === 0, violations };
}
