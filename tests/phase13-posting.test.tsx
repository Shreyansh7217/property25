import { act, fireEvent, render, waitFor } from "@testing-library/react";
import * as React from "react";
import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import { PropertyMediaUploader } from "@/components/posting/property-media-uploader";
import { BROKER_MINIMUM_PROPERTIES, LISTING_DAYS, LISTING_FEES } from "@/modules/listing-payments/rules";
import type { PropertyMediaInputItem } from "@/validations/property-posting";

afterEach(() => vi.unstubAllGlobals());

const rupees = (paise: number) => `₹${paise / 100}`;

describe("listing fees shown to advertisers", () => {
  it.each(["src/app/(public)/pricing/page.tsx", "src/components/posting/post-property-landing.tsx"])(
    "%s states the fees the checkout charges",
    (file) => {
      const text = readFileSync(file, "utf8");
      for (const fee of [
        LISTING_FEES.OWNER.initial,
        LISTING_FEES.OWNER.renewal,
        LISTING_FEES.BROKER.initial,
        LISTING_FEES.BROKER.renewal,
      ]) {
        expect(text).toContain(rupees(fee));
      }
      expect(text).toMatch(new RegExp(`${LISTING_DAYS}[ -]days?`));
    }
  );

  it("states the broker batch minimum", () => {
    const text = readFileSync("src/components/posting/post-property-landing.tsx", "utf8");
    expect(text).toContain(`minimum ${BROKER_MINIMUM_PROPERTIES} listings`);
    expect(text).toContain(rupees(LISTING_FEES.BROKER.initial * BROKER_MINIMUM_PROPERTIES));
  });
});

describe("photo uploads", () => {
  it("keeps every photo when several finish together", async () => {
    const waiting: Array<() => void> = [];
    let made = 0;
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        await new Promise<void>((resolve) => waiting.push(resolve));
        made += 1;
        return new Response(
          JSON.stringify({
            asset: {
              assetId: `asset-${made}`,
              url: `/api/media/file/asset-${made}`,
              mimeType: "image/png",
              sizeBytes: 10,
              originalName: `${made}.png`,
              mediaType: "IMAGE",
            },
          }),
          { status: 201 }
        );
      })
    );
    let latest: PropertyMediaInputItem[] = [];
    function Page() {
      const [media, setMedia] = React.useState<PropertyMediaInputItem[]>([]);
      latest = media;
      return (
        <PropertyMediaUploader
          media={media}
          onChange={setMedia}
          storageStatus={{ available: true, provider: "test" } as never}
          limits={{ maxImages: 10, maxImageSizeMb: 10, maxFloorPlans: 2, maxVideos: 1, maxVideoSizeMb: 10, maxBrochures: 1, maxDocumentSizeMb: 5 } as never}
        />
      );
    }
    render(<Page />);
    const files = [1, 2, 3].map((n) => new File([new Uint8Array([n])], `${n}.png`, { type: "image/png" }));
    fireEvent.change(document.querySelector('input[type="file"]')!, { target: { files } });
    await waitFor(() => expect(waiting).toHaveLength(3));
    await act(async () => waiting.forEach((finish) => finish()));
    await waitFor(() => expect(latest).toHaveLength(3));
    expect(latest.filter((item) => item.isPrimary)).toHaveLength(1);
  });
});
