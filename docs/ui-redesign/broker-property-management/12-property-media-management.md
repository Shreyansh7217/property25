# 12 — Property Media Management

## 1. End-to-End Media Experience

Broker property media is integrated cleanly across three surfaces:
1. **Inventory Table & Grid (`PropertyIdentityCell` & `ManagedPropertyGridCard`):** Displays real `coverImageUrl` (`80×56px` table thumbnail or `16:10` card media header) with a sharp Deep Slate (`#1E2936/85`) camera count badge (`mediaCount`). Listings without photographs display an honest architectural placeholder (`No cover photograph`) with `0` count — zero fabricated stock photography.
2. **Property Cockpit Media Tab (`BrokerPropertyCockpit`):** Renders a responsive 2–4 column `4:3` media gallery displaying every uploaded image, floor plan, or video linked to the listing, showing:
   - Burgundy Prime `Cover` pill on `item.isPrimary`
   - Media type label (`IMAGE`, `FLOOR PLAN`, `VIDEO`, etc.)
   - Exact per-media `moderationStatus` badge (`APPROVED`, `PENDING`, `REJECTED`)
   - High-contrast `#1E2936/85` maximize trigger opening the architectural Lightbox `Dialog` (`object-contain` `16:10` viewer with reference code and moderation status)
   - Direct `Upload, Reorder & Set Cover` action into `/dashboard/broker/properties/[id]/edit`
3. **Upload, Reorder, Cover & Delete Manager (`/edit`):** Managed by Prompt 24's `MediaUploadManager` preserving existing storage, protected file serving (`/api/protected-property-file`), MIME/size validation, cover selection, ordering, and removal.
