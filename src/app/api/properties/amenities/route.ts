import { NextResponse } from "next/server";
import {
  getPropertyPostingSettings,
  listAmenitiesCatalog,
} from "@/modules/properties/posting-service";

export const dynamic = "force-dynamic";

export async function GET() {
  const [amenities, settings] = await Promise.all([
    listAmenitiesCatalog(),
    getPropertyPostingSettings(),
  ]);
  return NextResponse.json(
    {
      amenities,
      limits: {
        maxImages: settings.maxImages,
        maxFloorPlans: settings.maxFloorPlans,
        maxVideos: settings.maxVideos,
        maxBrochures: settings.maxBrochures,
        maxImageSizeMb: settings.maxImageSizeMb,
        maxVideoSizeMb: settings.maxVideoSizeMb,
        maxDocumentSizeMb: settings.maxDocumentSizeMb,
        requireCoverImage: settings.requireCoverImage,
        allowedPurposes: settings.allowedPurposes,
      },
    },
    { status: 200 }
  );
}
