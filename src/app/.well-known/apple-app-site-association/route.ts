import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

/**
 * iOS Universal Links Association File (`/.well-known/apple-app-site-association`)
 * - Strictly driven by `APPLE_TEAM_ID` and `IOS_BUNDLE_IDENTIFIER` env vars.
 * - Never fabricates Apple Developer Team IDs; returns 404 when unconfigured.
 * - Restricts deep-link matching exclusively to approved public routes (never `/admin/*` or `/dashboard/*`).
 */
export async function GET() {
  const teamId = process.env.APPLE_TEAM_ID?.trim();
  const bundleId = process.env.IOS_BUNDLE_IDENTIFIER?.trim();

  if (!teamId || !bundleId) {
    return NextResponse.json(
      {
        configured: false,
        status: "CONFIGURATION_BLOCKED",
        message:
          "APPLE_TEAM_ID and IOS_BUNDLE_IDENTIFIER must be configured with verified Apple Developer credentials before activating Universal Links.",
      },
      { status: 404, headers: { "Cache-Control": "no-store" } }
    );
  }

  return NextResponse.json(
    {
      applinks: {
        apps: [],
        details: [
          {
            appID: `${teamId}.${bundleId}`,
            paths: [
              "/property/*",
              "/projects",
              "/projects/*",
              "/developers",
              "/developers/*",
              "/search",
              "/localities/*",
              "/resources/*",
              "NOT /admin/*",
              "NOT /dashboard/*",
              "NOT /api/*",
            ],
          },
        ],
      },
    },
    {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        "Cache-Control": "public, max-age=300",
      },
    }
  );
}
