import { createHash } from "node:crypto";
import { prisma, isDatabaseConfigured } from "@/lib/db/client";
import { connectToMongoDB } from "@/lib/db/mongodb";
import { getMongoTransactionSession } from "@/lib/db/mongoose-adapter";
import { UserProspect, UserInterest } from "./models";
import { assertPermission, type AuthorizationActor } from "@/lib/auth/session";
import { z } from "zod";
export async function capturePotentialLead(
  userId: string,
  provider?: string,
  login = false,
) {
  if (!isDatabaseConfigured()) return;
  await connectToMongoDB();
  const session = getMongoTransactionSession();
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      fullName: true,
      email: true,
      phone: true,
      phoneVerifiedAt: true,
      createdAt: true,
      profile: { select: { accountType: true } },
    },
  });
  if (!user) return;
  await UserProspect.updateOne(
    { _id: userId },
    {
      $set: {
        name: user.fullName,
        email: user.email,
        accountType: user.profile?.accountType ?? "BUYER",
        ...(user.phoneVerifiedAt && user.phone ? { phone: user.phone } : {}),
        ...(provider ? { provider } : {}),
        ...(login ? { lastLogin: new Date() } : {}),
      },
      $setOnInsert: { registrationDate: user.createdAt, status: "NEW" },
      ...(!user.phoneVerifiedAt ? { $unset: { phone: 1 } } : {}),
    },
    { upsert: true, session },
  );
}
export const interestSchema = z
  .object({
    event: z.enum([
      "PROPERTY_OPENED",
      "PHOTOS_VIEWED",
      "LOCATION_VIEWED",
      "SAVED",
      "ENQUIRY_INITIATED",
      "ENQUIRY_SUBMITTED",
      "SEARCH",
    ]),
    propertyId: z
      .string()
      .min(1)
      .max(100)
      .regex(/^[A-Za-z0-9_-]+$/)
      .optional(),
    q: z.string().trim().max(120).optional(),
    city: z.string().trim().max(100).optional(),
    purpose: z.enum(["BUY", "RENT", "LEASE"]).optional(),
    type: z.string().trim().max(100).optional(),
  })
  .strict()
  .refine(
    (v) => v.event === "SEARCH" || Boolean(v.propertyId),
    "A property is required for this activity.",
  );
export async function recordUserInterest(userId: string, input: unknown) {
  const event = interestSchema.parse(input);
  await capturePotentialLead(userId);
  const property = event.propertyId
    ? await prisma.property.findFirst({
        where: { id: event.propertyId, status: "ACTIVE", deletedAt: null },
        select: {
          id: true,
          price: true,
          propertyType: true,
          listingPurposeCode: true,
          location: { select: { city: true, locality: true } },
        },
      })
    : null;
  if (event.propertyId && !property) return;
  const window = Math.floor(Date.now() / 900000);
  const id = createHash("sha256")
    .update(
      `${userId}:${event.event}:${event.propertyId ?? JSON.stringify(event)}:${window}`,
    )
    .digest("hex");
  await UserInterest.updateOne(
    { _id: id },
    {
      $setOnInsert: {
        userId,
        propertyId: event.propertyId,
        event: event.event,
        details: {
          q: event.q,
          city: event.city ?? property?.location?.city,
          locality: property?.location?.locality,
          purpose: event.purpose ?? property?.listingPurposeCode,
          type: event.type ?? property?.propertyType,
          askingPrice: property?.price,
        },
      },
    },
    { upsert: true },
  );
  if (event.propertyId) {
    await UserProspect.updateOne(
      { _id: userId },
      {
        $set: {
          lastPropertyId: event.propertyId,
          ...(event.event === "ENQUIRY_SUBMITTED"
            ? { enquirySubmitted: true }
            : {}),
        },
        $addToSet: { viewedPropertyIds: event.propertyId },
      },
    );
    await UserProspect.updateOne(
      { _id: userId, firstPropertyId: { $exists: false } },
      { $set: { firstPropertyId: event.propertyId } },
    );
  }
  if (event.event === "SEARCH")
    await UserProspect.updateOne(
      { _id: userId },
      {
        $set: {
          lastSearch: {
            q: event.q,
            city: event.city,
            purpose: event.purpose,
            type: event.type,
          },
        },
      },
    );
}
export async function adminProspects(
  actor: AuthorizationActor,
  query: URLSearchParams,
) {
  assertPermission(actor, "admin:view_users");
  await connectToMongoDB();
  const filter: Record<string, unknown> = {};
  const q = query.get("q");
  if (q) {
    const slash = String.fromCharCode(92);
    const escaped = [...q.slice(0, 120)].map(char => ".*+?^${}()|[]".includes(char) || char === slash ? slash + char : char).join("");
    filter.$or = ["name", "email", "phone"].map((k) => ({
      [k]: { $regex: escaped, $options: "i" },
    }));
  }
  const status = query.get("status");
  if (status)
    filter.status = z
      .enum(["NEW", "CONTACTED", "QUALIFIED", "CONVERTED", "INACTIVE"])
      .parse(status);
  if (query.get("propertyId"))
    filter.viewedPropertyIds = query.get("propertyId");
  if (query.get("city")) filter["lastSearch.city"] = query.get("city");
  if (query.get("purpose")) filter["lastSearch.purpose"] = query.get("purpose");
  if (query.get("since") || query.get("until")) {
    const range: Record<string, Date> = {};
    if (query.get("since"))
      range.$gte = z.coerce.date().parse(query.get("since"));
    if (query.get("until")) {
      const until = z.coerce.date().parse(query.get("until"));
      until.setUTCHours(23, 59, 59, 999);
      range.$lte = until;
    }
    filter.registrationDate = range;
  }
  const page = Math.max(1, Math.min(10000, Number(query.get("page")) || 1));
  return {
    items: await UserProspect.find(filter)
      .sort({ updatedAt: -1 })
      .skip((page - 1) * 25)
      .limit(25)
      .lean(),
    total: await UserProspect.countDocuments(filter),
    page,
  };
}
