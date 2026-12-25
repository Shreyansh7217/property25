# 21 — Privacy & Authorization

## 1. Route & API Authorization Guards Verified Live

All broker property routes and APIs enforce server-side session verification, broker role validation, and agency membership boundaries:
- Unauthenticated page requests to `/dashboard/broker/properties`, `/dashboard/broker/properties/[id]`, and `/dashboard/broker/pending-approvals` return **`307 Temporary Redirect`** to sign-in.
- Unauthenticated API requests to `GET /api/broker/properties` and `GET /api/broker/properties/[id]` return **`401 Unauthorized`**.
- The dev-only Visual QA showroom (`/design-system/showroom/broker-property-management`) explicitly calls `notFound()` whenever `process.env.NODE_ENV !== "development"` and returns **`404 Not Found`** in production builds.

---

## 2. Agency Role & Owner Identity Privacy Enforcement

- **Phase 21 Legal Owner Privacy:** In `getBrokerPropertyDetail()`, non-owner assigned agents and `STAFF` agency members receive `legalOwnerName: "Property Owner (Private)"`, displayed respectfully in `BrokerPropertyCockpit` without leaking personal owner details.
- **Role-Based Mutation Controls (`canEdit`, `canReassign`):**
  - `STAFF` (read-only) members and suspended agencies receive `canEdit: false` → `Edit & Media`, moderation edit/resubmit controls, upload CTA, and status action buttons are omitted in the UI and blocked server-side.
  - Only Agency Owners and Managers (`canReassign: true`) see the agent reassignment form in `Team & Assignment`; non-managers see an explicit read-only status notice while still viewing authorized audit history.
- **Protected Media Serving:** Private uploaded listing media under `/images/properties/*` remains gated by `/api/protected-property-file` (`401 Unauthorized` when unauthenticated).
- **Zero Sensitive Local Storage:** `localStorage` stores only two non-sensitive UI view flags (`p25.broker.propertyColumns` and `p25.broker.propertyView`).
