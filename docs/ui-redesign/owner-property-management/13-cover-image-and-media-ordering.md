# 13 — Cover Image Selection, Reordering & Fullscreen Preview

- **Cover Photo Designation:** First uploaded photo defaults to cover (`isPrimary: true`). Any other photo offers one-click `Set Cover` (`setCoverPhoto()`), immediately moving the Burgundy `Cover Photo` star badge and synchronizing with `PropertyListingPreview`, `OwnerPropertyCard`, and `OwnerPropertyCockpit`.
- **Safe Cover Reassignment on Removal:** Removing the primary cover automatically promotes the next remaining photo (`removeMediaItem()`) and cleans up unattached freshly uploaded `CmsAsset` files via `DELETE /api/media/upload/[assetId]`.
- **Accessible Photo Reordering:** Explicit keyboard- and touch-friendly `Move media left` / `Move media right` buttons (`moveMediaItem()`) update `sortOrder` without requiring pointer drag gestures.
- **Phase 37 Fullscreen Preview Lightbox:**
  - Added `Maximize2` preview trigger + `Dialog` (`object-contain`) to every photo and floor plan tile in `PropertyMediaUploader`.
  - Added interactive `Dialog` Lightbox in `OwnerPropertyCockpit` supporting click-to-open from hero or gallery tiles, `Previous`/`Next` buttons, `ArrowLeft`/`ArrowRight`/`Esc` keyboard navigation, item counter (`1 / 3`), and automatic focus restoration.
