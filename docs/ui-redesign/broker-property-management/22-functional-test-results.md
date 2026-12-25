# 22 — Functional Test Results

**Verification Timestamp:** 2026-12-16  
**Execution Status:** All Phase 32 automated tests, regression suites, static checks, production build, and live route/API authorization guards **PASSED** (1 unrelated pre-existing date-window test failure transparently disclosed below).

---

## 1. Phase 32 Automated Suite (`tests/phase32-broker-property-management.test.tsx`)

**Result:** **8 / 8 PASSED**

1. **Indian Price Formatting & Zero Safeguard:** Verified compact Cr/Lakh formatting (`₹5.4 Cr`, `₹1.85 Lakh / mo`), full spoken `accessibleFull` labels, and `0 → "Price pending"` (never `₹0`).
2. **Three-Axis Status Separation:** Verified `formatPropertyListingStatusLabel`, `formatPaymentEntitlementLabel` (`Paid`, `Payment Pending`, `Payment Failed`), and `classifyPropertyExpiry` (`EXPIRED`, `EXPIRING_SOON`, `ACTIVE`).
3. **Summary Strip, Primary Status Tabs, Column Visibility & Table/Grid Toggle:** Verified real server `statusCounts` totals, Shopify tab switching, `Columns` popover hiding `Location` + persisting `p25.broker.propertyColumns`, and `Table | Grid` toggle persisting `p25.broker.propertyView`.
4. **Server Sort, Status Dropdown, Search & Active Filter Chips:** Verified `views_desc` sort, `REJECTED` status filter, `Enter`-triggered search query `P25-GGM-1042`, removable active chips, and `Clear all` reset.
5. **Confirmed Publication Mutation (`Pause Visibility`):** Verified keyboard-opened `PropertyRowActionMenu` → `PropertyStatusConfirmDialog` blocks immediate mutation until confirmed, then executes `PAUSE` command and renders `role="status"` success feedback.
6. **Empty State & Error Recovery:** Verified empty state renders `+ Add New Property` and `₹25 Listing Checkout` links; verified simulated API error displays `role="alert"` banner and recovers via `Retry`.
7. **Property Cockpit Overview, Performance, Completeness, Media Lightbox & Moderation Timeline:** Verified `Verified Listing` badge, `Live Listing` link (`ACTIVE` only), 4 separated engagement cards (`Total Views` vs `Unique Visitors`, `Property Enquiries`, `Saved Favorites`), `6 / 6 fields` completeness checklist, Media Lightbox open/Escape close, and human-readable `moderationHistory[]` timeline.
8. **Moderation Rejection Callout, RBAC & Owner Privacy:** Verified `REJECTED` listing hides `Verified Listing` and `Live Listing`, renders `"Property Owner (Private)"`, displays `role="alert"` moderation feedback, confirms `RESUBMIT` via `PATCH /api/account/properties/[id]/status`, and hides team reassignment form when `canReassign === false`.

---

## 2. Full Repository Regression & Quality Gates

| Verification Gate | Command | Result |
|---|---|---|
| TypeScript Check | `npm run typecheck` | **PASS** (`0` errors) |
| ESLint Check | `npm run lint` (`--max-warnings=0`) | **PASS** (`0` errors, `0` warnings) |
| Production Build | `npm run build` | **PASS** (`✓ Compiled successfully in 28.4s`, `40/40` static pages) |
| Broker & UI Regression Suite | `vitest run` (7 broker/UI test files) | **PASS** (`7/7` files, `51/51` tests) |
| Full Repository Test Suite | `npm test` | **`903 / 904` runnable tests PASS** (`122/123` runnable files passed, `1` skipped file / `3` skipped tests) |
| Live Production Route Guards | `next start -p 3095` | `/dashboard/broker/properties` → `307`, `/dashboard/broker/properties/prop_1` → `307`, `/dashboard/broker/pending-approvals` → `307`, `/api/broker/properties` → `401`, `/api/broker/properties/prop_1` → `401`, `/design-system/showroom/broker-property-management` → `404` |

---

## 3. Transparent Disclosure — Pre-Existing Unrelated Test Failure

- `tests/broker-agency.test.ts:884` (`periodViews` expects `12`, receives `0`): Caused by its pre-existing hardcoded seed date (`2026-11-15`), which sits 31 days prior to `2026-12-16` outside the 30-day rolling analytics window. Untouched per scope discipline.
