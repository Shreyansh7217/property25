"use client";
import * as React from "react";
import { MediaUploadManager } from "@/components/media/media-upload-manager";
import { Button } from "@/components/ui/button";
import { listingRequest } from "./listing-checkout";
type Documentation = {
  ownershipType: string;
  assetIds: string[];
  verificationDetails: string;
};
export function ListingDocumentationEditor({
  propertyId,
}: {
  propertyId: string | null;
}) {
  const [data, setData] = React.useState<Documentation>({
    ownershipType: "OTHER",
    assetIds: [],
    verificationDetails: "",
  });
  const [message, setMessage] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  React.useEffect(() => {
    if (propertyId)
      void listingRequest<Documentation>(
        `/api/broker/properties/${propertyId}/documentation`,
        undefined,
        "GET",
      )
        .then(setData)
        .catch((e) => setMessage(e.message));
  }, [propertyId]);
  async function save(next = data) {
    if (!propertyId) return;
    setBusy(true);
    try {
      await listingRequest(
        `/api/broker/properties/${propertyId}/documentation`,
        next,
        "PATCH",
      );
      setData(next);
      setMessage("Ownership and private documents saved.");
    } catch (e) {
      setMessage((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="space-y-4 rounded-xl border bg-stone-50 p-4">
      <h3 className="font-semibold">Ownership &amp; documentation</h3>
      <p className="text-xs leading-5 text-muted-foreground">
        Supporting documents stay private. Payment does not verify property
        ownership.
      </p>
      {!propertyId ? (
        <p className="text-sm">
          Save your draft first to attach ownership information and private
          documents.
        </p>
      ) : (
        <>
          <label className="block text-sm">
            Ownership type
            <select
              className="mt-2 block w-full rounded-lg border bg-white p-3"
              value={data.ownershipType}
              onChange={(e) =>
                setData({ ...data, ownershipType: e.target.value })
              }
            >
              {[
                "FREEHOLD",
                "LEASEHOLD",
                "COOPERATIVE",
                "POWER_OF_ATTORNEY",
                "OTHER",
              ].map((type) => (
                <option key={type} value={type}>
                  {type.replaceAll("_", " ")}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-sm">
            Verification details
            <textarea
              value={data.verificationDetails}
              maxLength={2000}
              className="mt-2 block w-full rounded-lg border bg-white p-3"
              onChange={(e) =>
                setData({ ...data, verificationDetails: e.target.value })
              }
            />
          </label>
          <Button
            type="button"
            variant="outline"
            disabled={busy}
            onClick={() => save()}
          >
            Save ownership details
          </Button>
          <MediaUploadManager
            maxConcurrent={1}
            defaultPurpose="PRIVATE_VERIFICATION_DOC"
            allowedPurposes={["PRIVATE_VERIFICATION_DOC"]}
            accept="application/pdf,image/jpeg,image/png"
            onAssetUploaded={(asset) => {
              void save({
                ...data,
                assetIds: [...new Set([...data.assetIds, asset.id])],
              });
            }}
          />
          {data.assetIds.map((id, index) => (
            <div key={id} className="flex justify-between text-sm">
              <span>Private document {index + 1}</span>
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  save({
                    ...data,
                    assetIds: data.assetIds.filter((v) => v !== id),
                  })
                }
              >
                Remove
              </button>
            </div>
          ))}
        </>
      )}
      {message && (
        <p role="status" className="text-xs">
          {message}
        </p>
      )}
    </section>
  );
}
