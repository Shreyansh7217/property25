# 14 — Property Preview Architecture

## 1. Private Draft & Non-Live Preview (`/dashboard/broker/properties/[id]/preview`)

- Mounts the production `PrivatePropertyPreviewPage` with `allowDraftPreview: true` and `robots: noindex` so brokers and authorized agency members can inspect the exact customer-facing listing presentation **before** moderation approval or while a listing is paused, rejected, or in draft.
- Accessible directly from:
  - `PropertyRowActionMenu` (`Private Listing Preview`) in both Table and Grid views
  - `BrokerPropertyCockpit` header (`Private Preview` outline button)

---

## 2. Live Public Listing Separation (`/property/[slug]`)

- To prevent broken `404` clicks or false claims that an unapproved draft is publicly live, the `View Live Public Listing` menu item and `Live Listing` cockpit button are **strictly gated on `property.status === "ACTIVE"`** (`target="_blank"`).
- Non-active listings (`DRAFT`, `PENDING_MODERATION`, `REJECTED`, `CHANGES_REQUESTED`, `PAUSED`, `EXPIRED`, `SOLD`, `RENTED`, `ARCHIVED`) offer `Private Preview` only.
