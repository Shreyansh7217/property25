import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import {
  extractBearerToken,
  isValidMobileNativeHeader,
  registerMobileDeviceSchema,
  authenticateMobileClient,
  MOBILE_MIN_SUPPORTED_VERSION,
} from "@/modules/mobile/mobile-session-service";
import { GET as getAppleAssociation } from "@/app/.well-known/apple-app-site-association/route";
import { GET as getAndroidAssetLinks } from "@/app/.well-known/assetlinks.json/route";

describe("BE-14 Mobile Backend Adapters, Security & Universal/App Links", () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    process.env = { ...originalEnv };
  });

  it("extracts strictly valid opaque Bearer tokens and rejects malformed/short tokens", () => {
    const validToken = "AbCdEfGhIjKlMnOpQrStUvWxYz0123456789_-abcd";
    const reqOk = new Request("https://landspacefinder.in/api/mobile/auth/session", {
      headers: { Authorization: `Bearer ${validToken}` },
    });
    expect(extractBearerToken(reqOk)).toBe(validToken);

    const reqShort = new Request("https://landspacefinder.in/api/mobile/auth/session", {
      headers: { Authorization: "Bearer short" },
    });
    expect(extractBearerToken(reqShort)).toBeNull();

    const reqBasic = new Request("https://landspacefinder.in/api/mobile/auth/session", {
      headers: { Authorization: "Basic dXNlcjpwYXNz" },
    });
    expect(extractBearerToken(reqBasic)).toBeNull();
  });

  it("validates explicit native mobile client headers for non-browser mutation endpoints", () => {
    expect(
      isValidMobileNativeHeader(
        new Request("https://landspacefinder.in/api/mobile/enquiries", {
          headers: { "x-lsf-client": "mobile-native-android" },
        })
      )
    ).toBe(true);
    expect(
      isValidMobileNativeHeader(
        new Request("https://landspacefinder.in/api/mobile/enquiries", {
          headers: { "x-lsf-client": "mobile-native-ios" },
        })
      )
    ).toBe(true);
    expect(
      isValidMobileNativeHeader(
        new Request("https://landspacefinder.in/api/mobile/enquiries")
      )
    ).toBe(false);
  });

  it("strictly blocks mobile customer login while PUBLIC_LAUNCH_MODE=true", async () => {
    process.env.TEST_PUBLIC_LAUNCH_MODE = "true";
    await expect(
      authenticateMobileClient({
        email: "buyer@example.com",
        password: "Password@123",
      })
    ).rejects.toMatchObject({
      code: "FEATURE_LOCKED",
      statusCode: 403,
    });
    expect(MOBILE_MIN_SUPPORTED_VERSION).toBe("1.0.0");
  });

  it("validates mobile device token registration payloads strictly", () => {
    const ok = registerMobileDeviceSchema.safeParse({
      deviceInstallationId: "install-uuid-12345678",
      pushToken: "ExponentPushToken[xxxxxxxxxxxxxxxxxxxxxx]",
      platform: "android",
      permissionState: "GRANTED",
      appVersion: "1.0.0",
    });
    expect(ok.success).toBe(true);

    const badExtra = registerMobileDeviceSchema.safeParse({
      deviceInstallationId: "install-uuid-12345678",
      pushToken: "ExponentPushToken[xxxxxxxxxxxxxxxxxxxxxx]",
      platform: "android",
      permissionState: "GRANTED",
      userId: "attacker_spoofed_id",
    });
    expect(badExtra.success).toBe(false);
  });

  it("returns 404 CONFIGURATION_BLOCKED for Universal Links & App Links when store credentials are unset", async () => {
    delete process.env.APPLE_TEAM_ID;
    delete process.env.IOS_BUNDLE_IDENTIFIER;
    delete process.env.ANDROID_PACKAGE_NAME;
    delete process.env.ANDROID_SHA256_CERT_FINGERPRINTS;

    const aasaRes = await getAppleAssociation();
    expect(aasaRes.status).toBe(404);
    const aasaBody = await aasaRes.json();
    expect(aasaBody.configured).toBe(false);

    const assetRes = await getAndroidAssetLinks();
    expect(assetRes.status).toBe(404);
    const assetBody = await assetRes.json();
    expect(assetBody.configured).toBe(false);
  });

  it("emits compliant public-only AASA and Android AssetLinks when verified credentials are configured", async () => {
    process.env.APPLE_TEAM_ID = "ABCDE12345";
    process.env.IOS_BUNDLE_IDENTIFIER = "in.landspacefinder.app";
    process.env.ANDROID_PACKAGE_NAME = "in.landspacefinder.app";
    process.env.ANDROID_SHA256_CERT_FINGERPRINTS =
      "AA:BB:CC:DD:EE:FF:00:11:22:33:44:55:66:77:88:99:AA:BB:CC:DD:EE:FF:00:11:22:33:44:55:66:77:88:99";

    const aasaRes = await getAppleAssociation();
    expect(aasaRes.status).toBe(200);
    const aasa = await aasaRes.json();
    expect(aasa.applinks.details[0].appID).toBe("ABCDE12345.in.landspacefinder.app");
    expect(aasa.applinks.details[0].paths).toContain("NOT /admin/*");
    expect(aasa.applinks.details[0].paths).toContain("NOT /dashboard/*");

    const assetRes = await getAndroidAssetLinks();
    expect(assetRes.status).toBe(200);
    const links = await assetRes.json();
    expect(links[0].target.package_name).toBe("in.landspacefinder.app");
    expect(links[0].target.sha256_cert_fingerprints).toHaveLength(1);
  });
});
