# Global CMS Media Picker (`GlobalMediaPicker`)

## 1. Component Architecture

Located in `src/components/media/global-media-picker.tsx`, the Global Media Picker provides two exports:
- `<GlobalMediaPicker />` — Full modal dialog with **Browse Media Library** and **Upload New Media** tabs, folder filter, search input, type filter derived from `selectionMode`, multi/single selection state, and instant asset selection after upload.
- `<MediaPickerTriggerButton />` — Drop-in trigger button that opens `<GlobalMediaPicker />` and returns the selected `MediaAssetDto` via `onAssetSelected(asset)`.

## 2. Selection Modes & Scope Modes

### `selectionMode`
- `"single-image"` — Filters to `type = IMAGE` and allows selecting 1 image.
- `"multi-image"` — Filters to `type = IMAGE` and allows selecting multiple images.
- `"video"` — Filters to `type = VIDEO` (`MP4` / `WebM`).
- `"pdf"` — Filters to `type = DOCUMENT` (`application/pdf`).
- `"logo"` — Filters to `type = LOGO`.
- `"favicon"` — Filters to `type = FAVICON`.
- `"any"` — Displays all authorized public/scoped media types.

### `scopeMode`
- `"CMS_PICKER"` — Used in Admin CMS Studio, Dynamic Page Builder, Editorial Studio, and Branding Studio. Strictly excludes `PRIVATE` verification documents.
- `"MY_ASSETS"` — Used in Owner/Broker Property Media Uploader (`src/components/posting/property-media-uploader.tsx`) so advertisers can reuse their own previously uploaded property photos, floor plans, videos, and brochures without seeing other users' assets.
- `"ADMIN_LIBRARY"` — Full administrative media workspace scope.

## 3. Integrated Surfaces

1. **Dynamic Page Builder (`/admin/website/pages`)**: Attaches `CmsAsset` (`assetId` + `imageUrl`/`url`/`posterImageUrl`/`images[]`) to `HERO`, `SPLIT_HERO`, `TEXT_IMAGE`, `IMAGE`, `IMAGE_GALLERY`, and `VIDEO_SECTION` blocks.
2. **CMS Studio (`/admin/cms`)**: Attaches `CmsAsset` to Homepage Hero and Image sections.
3. **Editorial Blog & Guide Studio (`/admin/content/blog`)**: Selects or uploads article cover images (`coverAssetId` + `coverImageUrl`) and inserts structured `"image"` blocks directly into articles.
4. **Website Branding Studio (`/admin/website/branding`)**: Selects primary logo, header/footer logos, browser favicon, Apple touch icon, default OG image, and fallback property cover.
5. **Property Posting Wizard (`/post-property` & `/owner/properties/...`)**: Allows owners and brokers to pick from their uploaded media library alongside drag-and-drop uploads.
