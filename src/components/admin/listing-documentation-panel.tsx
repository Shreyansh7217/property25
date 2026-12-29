import { assertPermission, getCurrentActor } from "@/lib/auth/session";
import { prisma } from "@/lib/db/client";
import { ListingDocumentation } from "@/modules/listing-payments/models";
import { initializeListingPayments } from "@/modules/listing-payments/service";
import {
  assertCanReadPrivateAsset,
  createPrivateMediaAccessToken,
} from "@/modules/media/access-policy";
import { formatCodeWords } from "@/lib/property/listing-words";
export async function ListingDocumentationPanel({
  propertyId,
}: {
  propertyId: string;
}) {
  const actor = await getCurrentActor();
  assertPermission(actor, "property:moderate");
  await initializeListingPayments();
  const documentation = await ListingDocumentation.findById(propertyId).lean();
  if (!documentation) return null;
  const documents = [];
  for (const id of documentation.assetIds) {
    const asset = await prisma.cmsAsset.findUnique({ where: { id } });
    if (!asset || asset.deletedAt) continue;
    try {
      await assertCanReadPrivateAsset(actor, asset);
      const { token } = createPrivateMediaAccessToken({
        assetId: id,
        userId: actor.userId!,
        disposition: "attachment",
        ttlSeconds: 300,
      });
      documents.push({
        id,
        name: asset.originalName,
        url: `/api/media/private/${id}?token=${encodeURIComponent(token)}`,
      });
    } catch {
      /* Private document permissions remain independent of moderation. */
    }
  }
  return (
    <section className="mt-6 space-y-4 rounded-2xl border bg-white p-6">
      <h2 className="font-display text-lg font-semibold">
        Broker ownership &amp; supporting documents
      </h2>
      <p className="text-sm">
        Ownership type: {formatCodeWords(documentation.ownershipType)}
      </p>
      <p className="whitespace-pre-wrap text-sm text-muted-foreground">
        {documentation.verificationDetails}
      </p>
      {documents.map((document) => (
        <a
          key={document.id}
          className="block text-sm text-[#6B1D2F] underline"
          href={document.url}
        >
          {document.name}
        </a>
      ))}
      {documentation.assetIds.length > documents.length && (
        <p className="text-xs text-muted-foreground">
          Some private documents require verification-review permissions.
        </p>
      )}
      <p className="text-xs text-muted-foreground">
        Payment confirms the listing fee. Review documents and listing accuracy
        before approval.
      </p>
    </section>
  );
}
