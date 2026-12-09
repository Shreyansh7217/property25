import {
  withMongoTransaction,
  getMongoTransactionSession,
} from "@/lib/db/mongoose-adapter";
import { syncEntityMediaReferences } from "@/modules/media/reference-service";
import { z } from "zod";
import type { AuthorizationActor } from "@/lib/auth/session";
import { prisma } from "@/lib/db/client";
import { getEditablePropertyDraft } from "@/modules/properties/posting-service";
import { assertCanReadPrivateAsset } from "@/modules/media/access-policy";
import { requireListingBroker } from "./service";
import { ListingDocumentation } from "./models";
import { ListingPaymentError } from "./rules";
const schema = z
  .object({
    ownershipType: z.enum([
      "FREEHOLD",
      "LEASEHOLD",
      "COOPERATIVE",
      "POWER_OF_ATTORNEY",
      "OTHER",
    ]),
    assetIds: z.array(z.string().cuid()).max(10),
    verificationDetails: z.string().trim().max(2000),
  })
  .strict();
export async function listingDocumentation(
  actor: AuthorizationActor,
  id: string,
  input?: unknown,
) {
  await requireListingBroker(actor);
  await getEditablePropertyDraft(actor, id);
  if (input === undefined)
    return (
      (await ListingDocumentation.findById(id).lean()) ?? {
        ownershipType: "OTHER",
        assetIds: [],
        verificationDetails: "",
      }
    );
  const data = schema.parse(input);
  for (const assetId of data.assetIds) {
    const asset = await prisma.cmsAsset.findUnique({ where: { id: assetId } });
    if (
      !asset ||
      asset.purpose !== "PRIVATE_VERIFICATION_DOC" ||
      asset.visibility !== "PRIVATE" ||
      asset.deletedAt ||
      asset.status !== "AVAILABLE"
    )
      throw new ListingPaymentError(
        "Only available private verification documents can be attached.",
      );
    await assertCanReadPrivateAsset(actor, asset);
  }
  return withMongoTransaction(async () => {
    const result = await ListingDocumentation.findByIdAndUpdate(
      id,
      { $set: { ...data, brokerId: actor.userId! } },
      {
        upsert: true,
        returnDocument: "after",
        session: getMongoTransactionSession(),
      },
    ).lean();
    await syncEntityMediaReferences(
      prisma,
      "VERIFICATION_DOCUMENT",
      `listing:${id}`,
      data.assetIds.map((assetId) => ({
        assetId,
        fieldKey: "ownershipDocument",
        label: "Private listing ownership document",
        href: `/admin/properties/${id}`,
        isPublished: false,
      })),
    );
    return result;
  });
}
