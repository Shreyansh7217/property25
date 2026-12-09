/** Read-only deployment audit. Reports counts only, never contact details or secrets. */
import mongoose from "mongoose";
import { connectToMongoDB } from "../../src/lib/db/mongodb";
import { prisma } from "../../src/lib/db/client";
async function main() {
  await connectToMongoDB();
  const hello = await mongoose.connection.db!.admin().command({ hello: 1 });
  const users = await prisma.user.findMany({
    where: { deletedAt: null },
    select: {
      id: true,
      roles: true,
      profile: { select: { accountType: true } },
      roleAssignments: { where: { status: "ACTIVE" }, select: { role: true } },
    },
  });
  const conflicts = users.filter((u) => {
    const roles = new Set([
      ...u.roles,
      ...u.roleAssignments.map((r) => r.role),
      u.profile?.accountType,
    ]);
    return (
      roles.has("OWNER") && (roles.has("BROKER") || roles.has("AGENCY_ADMIN"))
    );
  });
  const media = await prisma.propertyMedia.findMany({
    select: { assetId: true, url: true },
  });
  const assets = await prisma.cmsAsset.findMany({
    where: {
      deletedAt: null,
      purpose: {
        in: [
          "PROPERTY_PHOTO",
          "FLOOR_PLAN",
          "PROPERTY_VIDEO",
          "BROCHURE",
          "SITE_PLAN",
          "VIRTUAL_TOUR",
        ],
      },
    },
    select: { visibility: true, provider: true },
  });
  console.log(
    JSON.stringify(
      {
        transactionsSupported: Boolean(
          hello.setName || hello.msg === "isdbgrid",
        ),
        listingRoleConflicts: conflicts.length,
        propertyMedia: media.length,
        legacyStaticMedia: media.filter((m) =>
          m.url.startsWith("/images/properties/"),
        ).length,
        externalMediaWithoutAsset: media.filter(
          (m) => !m.assetId && /^https?:/.test(m.url),
        ).length,
        assetsRequiringPrivateMigration: assets.filter(
          (a) => a.visibility !== "PRIVATE",
        ).length,
        pendingBrokerApplications: await prisma.businessVerification.count({
          where: { type: "BROKER", status: "PENDING_REVIEW" },
        }),
        incompleteBrokerApplications: await prisma.businessVerification.count({
          where: { type: "BROKER", status: "NOT_SUBMITTED" },
        }),
        razorpayConfigured: [
          "RAZORPAY_KEY_ID",
          "RAZORPAY_KEY_SECRET",
          "RAZORPAY_WEBHOOK_SECRET",
        ].every((k) => Boolean(process.env[k]?.trim())),
        phoneVerifyConfigured: [
          "TWILIO_ACCOUNT_SID",
          "TWILIO_AUTH_TOKEN",
          "TWILIO_VERIFY_SERVICE_SID",
        ].every((k) => Boolean(process.env[k]?.trim())),
      },
      null,
      2,
    ),
  );
}
main()
  .catch((error) => {
    console.error(
      error instanceof Error ? error.name : "Readiness audit failed",
    );
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
