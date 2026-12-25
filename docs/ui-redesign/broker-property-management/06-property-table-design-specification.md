# 06 — Property Table Design Specification

## 1. Column Architecture (`BrokerListingsWorkspace`)

| Column | Optional? | Width / Behavior | Content Specification |
|---|---|---|---|
| **Property** | Core (Locked) | `max-w-[300px]` | `PropertyIdentityCell`: `80×56px` rounded-lg cover photo (or ivory placeholder) + `#1E2936` photo-count badge, clickable title link to cockpit, green `ShieldCheck` icon ONLY if `isVerified`, `category · type · purpose`, mono `referenceCode` + `Agent: <name>`. Renders inline amber moderation callout if `moderationReason` exists. |
| **Location** | Optional (`visibleColumns.location`) | `max-w-[165px]` | Locality (medium foreground) + `MapPin` icon and City (muted 11px). |
| **Price** | Core (Locked) | `whitespace-nowrap` | `formatPropertyPriceSummary()`: Indian compact price (`₹5.4 Cr`, `₹4.6 Lakh / mo`, `Price pending` — never `₹0`), full INR `aria-label`, and `purposeCode` sub-label. |
| **Status & Entitlement** | Core (Locked) | `min-w-[172px]` | Separated `BrokerStatusBadge` + `whitespace-nowrap` payment entitlement `Badge` (`Paid`, `Payment Pending`, `Payment Failed`) + `PropertyExpiryBadge` (`Expires in 4d` / `Live (23d left)` + `Renew ₹49`). |
| **Performance** | Optional (`visibleColumns.performance`) | `whitespace-nowrap` | `viewsTotal` + `(uniqueViewsTotal uniq)` on line 1; linked `enquiryCount enq` (`/dashboard/broker/leads`) + `favoriteCount` saves on line 2. |
| **Updated (IST)** | Optional (`visibleColumns.updated`) | `hidden xl:table-cell whitespace-nowrap` | `formatPropertyDateIst(updatedAt)` + `Added <createdAt>`. |
| **Actions** | Core (Sticky Right) | `sticky right-0` opaque `bg-surface` / `group-hover:bg-warm` | Quick `Edit` button (`/edit`), `Manage` ghost button (`2xl+`), and `PropertyRowActionMenu` (`DropdownMenu`) with view, receipt, renewal, and confirmed lifecycle actions. |

---

## 2. Interaction & Persistence Rules

- Clicking any non-interactive area of a row navigates cleanly to `/dashboard/broker/properties/[id]`.
- Interactive links, buttons, and the sticky `Actions` cell stop propagation so accidental row navigations never occur.
- Optional column toggles persist to `localStorage` under `p25.broker.propertyColumns` (strictly non-sensitive UI preferences).
