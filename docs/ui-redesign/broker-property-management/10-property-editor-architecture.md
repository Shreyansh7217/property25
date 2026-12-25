# 10 — Property Editor Architecture

## 1. Production Editor Preservation & Integration

Rather than duplicating or regressing the comprehensive Prompt 24 listing editor, Property25's broker create and edit routes directly mount the canonical production editor inside the broker dashboard shell:

- **Create Property:** `/dashboard/broker/properties/new` (`src/app/dashboard/broker/properties/new/page.tsx`) → `PostPropertyPage`
- **Edit Property & Media:** `/dashboard/broker/properties/[id]/edit` (`src/app/dashboard/broker/properties/[id]/edit/page.tsx`) → `EditPropertyPage` → `PropertyPostingWizard` (`src/components/posting/property-posting-wizard.tsx`)

---

## 2. Verified Production Capabilities Preserved

- **Multi-step guided architecture:** Category & Purpose → Location → Specifications & Pricing → Description & Amenities → Media Upload & Cover Selection → Review & Submit.
- **Draft saving:** Brokers can save incomplete listings as `DRAFT` at any point without losing entered fields.
- **Optimistic concurrency:** Preserves `expectedVersion` conflict protection so concurrent agency edits never silently overwrite each other.
- **Unsaved changes guard:** Warns before navigating away from dirty form state.
- **Direct entry from every Phase 32 surface:** Accessible in one click from the inventory header (`+ Add Property`), every desktop table row (`Edit` button + `Edit Details & Media` menu item), every grid/mobile card (`Edit` button), cockpit header (`Edit & Media`), moderation rejection banner (`Edit Listing`), and cockpit media tab (`Upload, Reorder & Set Cover`).
