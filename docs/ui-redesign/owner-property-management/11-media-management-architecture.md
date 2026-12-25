# 11 — Media Management Architecture

Built cleanly atop `PropertyMediaUploader` (`src/components/posting/property-media-uploader.tsx`) and `OwnerPropertyCockpit` (`src/components/owner/owner-property-cockpit.tsx`) using existing media storage (`getPropertyMediaStorageStatus()` and `/api/media/upload`).

## 1. Media Category Separation
- **Property Photos (`IMAGE`, `SITE_PLAN`):** 4:3 card grid with cover star indicator, room category selector (`Exterior`, `Living Room`, `Bedroom`, `Kitchen`, `Bathroom`, `Balcony`, `Amenities`, `Site Overview`, `Neighbourhood`), optional caption, keyboard move left/right buttons, `Set Cover`, `Preview` lightbox trigger, and `Remove`.
- **Floor Plans (`FLOOR_PLAN`):** Dedicated tab in `PropertyMediaUploader` AND separated `Floor Plans` section in `OwnerPropertyCockpit`, using `object-contain` so architectural dimensions are never cropped.
- **Walkthrough Videos (`VIDEO`) & Brochures (`BROCHURE`):** Supported tabs using existing platform upload limits (`maxVideos`, `maxBrochures`), `preload="metadata"` without autoplay, and PDF card framing.
- **Private Documents:** Never mixed into public listing media grids or public previews.
