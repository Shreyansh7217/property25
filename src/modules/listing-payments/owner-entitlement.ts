import { assertCurrentListingPayment } from "./periods";
import type { AuthorizationActor } from "@/lib/auth/session";
import { AuthorizationError } from "@/lib/auth/session";
import { prisma } from "@/lib/db/client";
import { connectToMongoDB } from "@/lib/db/mongodb";
import {
  getMongoTransactionSession,
  withMongoTransaction,
} from "@/lib/db/mongoose-adapter";
import { listingAccountConflict } from "@/modules/auth/destination";
import { OwnerEntitlement, OwnerEntitlementEvent } from "./models";
import { ListingPaymentError } from "./rules";
export async function assertSingleListingAccount(actor: AuthorizationActor) {
  if (
    actor.roles.some((r) => ["SUPER_ADMIN", "ADMIN", "MODERATOR"].includes(r))
  )
    return;
  const profile = await prisma.userProfile.findUnique({
    where: { userId: actor.userId! },
    select: { accountType: true },
  });
  if (listingAccountConflict(actor.roles, profile?.accountType))
    throw new AuthorizationError(
      "Your listing account roles require administrator review. Broker and Self Owner cannot operate simultaneously.",
    );
}
export async function ownerEntitlementState(actor: AuthorizationActor) {
  if (!actor.isAuthenticated || !actor.userId || !actor.roles.includes("OWNER"))
    throw new AuthorizationError("Self Owner access is required.");
  await assertSingleListingAccount(actor);
  await connectToMongoDB();
  return OwnerEntitlement.findById(actor.userId)
    .session(getMongoTransactionSession() ?? null)
    .lean();
}
export async function releaseOwnerEntitlement(
  propertyId: string,
  status: string,
  version: number,
) {
  if (
    !["SOLD", "RENTED", "ARCHIVED", "REJECTED", "CHANGES_REQUESTED"].includes(
      status,
    )
  )
    return;
  const session = getMongoTransactionSession();
  const entitlement = await OwnerEntitlement.findOneAndUpdate(
    { currentPropertyId: propertyId, status: "ALLOCATED" },
    { $set: { currentPropertyId: null, status: "AVAILABLE" } },
    { returnDocument: "after", session },
  ).lean();
  if (entitlement)
    await OwnerEntitlementEvent.updateOne(
      { _id: `${entitlement._id}:${propertyId}:${version}:${status}` },
      {
        $setOnInsert: {
          ownerId: entitlement._id,
          propertyId,
          orderId: entitlement.orderId,
          action: `RELEASED_${status}`,
        },
      },
      { upsert: true, session },
    );
}
export async function assertOwnerSubmission(
  actor: AuthorizationActor,
  propertyId?: string,
) {
  if (!propertyId)
    throw new ListingPaymentError(
      "Save a draft before submitting your property.",
      402,
    );
  const entitlement = await ownerEntitlementState(actor);
  await assertCurrentListingPayment(propertyId);
  if (!entitlement || entitlement.status === "REVOKED")
    throw new ListingPaymentError(
      "Pay ₹99 for a new 30-day listing or ₹149 to renew this property.",
      402,
      "LISTING_PAYMENT_REQUIRED",
    );
  const property = await prisma.property.findUnique({
    where: { id: propertyId },
    select: { ownerId: true, listingPurposeCode: true },
  });
  if (property?.ownerId !== actor.userId)
    throw new AuthorizationError(
      "Self Owners can submit only their own property.",
    );
  if (
    property.listingPurposeCode &&
    !["BUY", "RENT", "LEASE"].includes(property.listingPurposeCode)
  )
    throw new ListingPaymentError("Self Owner listings support sale and rent.");
  const another = await prisma.property.findFirst({
    where: {
      ownerId: actor.userId,
      deletedAt: null,
      id: { not: propertyId },
      status: { in: ["ACTIVE", "UNDER_OFFER", "PAUSED", "PENDING_MODERATION"] },
      OR: [{expiresAt:null},{expiresAt:{gt:new Date()}}],
    },
    select: { id: true },
  });
  if (another)
    throw new ListingPaymentError(
      "Only one active or pending property is allowed. Mark your current property sold, rented, or removed before replacing it.",
      409,
    );
  if (entitlement.currentPropertyId && entitlement.currentPropertyId !== propertyId) {
    const current = await prisma.property.findUnique({where:{id:entitlement.currentPropertyId},select:{expiresAt:true}});
    if (current?.expiresAt && current.expiresAt <= new Date()) {
      await OwnerEntitlement.updateOne({_id:actor.userId,currentPropertyId:entitlement.currentPropertyId},{$set:{currentPropertyId:null,status:"AVAILABLE"}},{session:getMongoTransactionSession()});
      entitlement.currentPropertyId = null;
    }
  }
  if (
    entitlement.currentPropertyId &&
    entitlement.currentPropertyId !== propertyId
  )
    throw new ListingPaymentError(
      "Your entitlement is already allocated to another property.",
      409,
    );
  if (getMongoTransactionSession()) {
    const claimed = await OwnerEntitlement.findOneAndUpdate(
      {
        _id: actor.userId,
        status: { $in: ["AVAILABLE", "ALLOCATED"] },
        $or: [{ currentPropertyId: null }, { currentPropertyId: propertyId }],
      },
      { $set: { status: "ALLOCATED", currentPropertyId: propertyId } },
      { session: getMongoTransactionSession(), returnDocument: "after" },
    );
    if (!claimed)
      throw new ListingPaymentError(
        "Your listing entitlement was allocated in another session.",
        409,
      );
    await OwnerEntitlementEvent.updateOne(
      { _id: `${actor.userId}:${propertyId}:ALLOCATED` },
      {
        $setOnInsert: {
          ownerId: actor.userId,
          propertyId,
          orderId: entitlement.orderId,
          action: "ALLOCATED",
        },
      },
      { upsert: true, session: getMongoTransactionSession() },
    );
  }
}
export async function submitOwnerBatch(
  actor: AuthorizationActor,
  batchId: string,
) {
  const { getListingBatch, eligibleListing } = await import("./service");
  const batch = await getListingBatch(actor, batchId);
  if (batch.propertyIds.length !== 1)
    throw new ListingPaymentError("Select exactly one property.");
  return withMongoTransaction(async () => {
    await assertOwnerSubmission(actor, batch.propertyIds[0]);
    const { payload } = await eligibleListing(actor, batch.propertyIds[0]!);
    const { saveOrSubmitPropertyListing } =
      await import("@/modules/properties/posting-service");
    return saveOrSubmitPropertyListing(actor, payload);
  });
}

export async function assertPropertyListingSlotForModeration(
  userId: string,
  propertyId: string,
) {
  const profile = await prisma.userProfile.findUnique({
    where: { userId },
    select: { accountType: true },
  });
  if (!["OWNER","BROKER"].includes(profile?.accountType ?? "")) return;
  const assignments = await prisma.roleAssignment.findMany({
    where: { userId, status: "ACTIVE" },
    select: { role: true },
  });
  const roles = assignments.map((a) => a.role);
  if (profile?.accountType === "BROKER" && roles.includes("BROKER")) {
    const {assertPaidBrokerSubmission} = await import("./service");
    await assertPaidBrokerSubmission({userId,isAuthenticated:true,roles,organizations:[],activeRole:"BROKER"},propertyId);
  }
  if (roles.includes("OWNER"))
    await assertOwnerSubmission(
      {
        userId,
        isAuthenticated: true,
        roles,
        organizations: [],
        activeRole: "OWNER",
      },
      propertyId,
    );
}
