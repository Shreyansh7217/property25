import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

/**
 * Android App Links Verification File (`/.well-known/assetlinks.json`)
 * - Strictly driven by `ANDROID_PACKAGE_NAME` and `ANDROID_SHA256_CERT_FINGERPRINTS`.
 * - Never fabricates Play Console signing fingerprints; returns 404 when unconfigured.
 */
export async function GET() {
  const packageName = process.env.ANDROID_PACKAGE_NAME?.trim();
  const rawFingerprints = process.env.ANDROID_SHA256_CERT_FINGERPRINTS?.trim();

  if (!packageName || !rawFingerprints) {
    return NextResponse.json(
      {
        configured: false,
        status: "CONFIGURATION_BLOCKED",
        message:
          "ANDROID_PACKAGE_NAME and ANDROID_SHA256_CERT_FINGERPRINTS must be configured with verified Play App Signing certificates before activating Android App Links.",
      },
      { status: 404, headers: { "Cache-Control": "no-store" } }
    );
  }

  const fingerprints = rawFingerprints
    .split(",")
    .map((f) => f.trim().toUpperCase())
    .filter((f) => /^[0-9A-F]{2}(:[0-9A-F]{2}){31}$/.test(f));

  if (fingerprints.length === 0) {
    return NextResponse.json(
      {
        configured: false,
        status: "INVALID_FINGERPRINTS",
        message: "ANDROID_SHA256_CERT_FINGERPRINTS does not contain valid SHA-256 hex fingerprints.",
      },
      { status: 400, headers: { "Cache-Control": "no-store" } }
    );
  }

  return NextResponse.json(
    [
      {
        relation: ["delegate_permission/common.handle_all_urls"],
        target: {
          namespace: "android_app",
          package_name: packageName,
          sha256_cert_fingerprints: fingerprints,
        },
      },
    ],
    {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        "Cache-Control": "public, max-age=300",
      },
    }
  );
}
