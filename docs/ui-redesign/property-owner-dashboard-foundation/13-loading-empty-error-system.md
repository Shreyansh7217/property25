# 13 — Owner Loading, Empty & Error Recovery System

## 1. 100% Owner Route Loading Skeleton Coverage

Created `src/components/owner/owner-route-skeleton.tsx` (`overview`, `properties`, `enquiries`, `settings`, `detail` variants — `role="status"`, `aria-busy="true"`, `motion-reduce:animate-none`) and wired `loading.tsx` across all **10** owner routes:
- `src/app/dashboard/owner/loading.tsx` (`overview`)
- `src/app/dashboard/owner/properties/loading.tsx` (`properties`)
- `src/app/dashboard/owner/properties/[id]/loading.tsx` (`detail`)
- `src/app/dashboard/owner/properties/[id]/analytics/loading.tsx` (`detail`)
- `src/app/dashboard/owner/enquiries/loading.tsx` (`enquiries`)
- `src/app/dashboard/owner/payments/loading.tsx` (`detail`)
- `src/app/dashboard/owner/listing-checkout/loading.tsx` (`detail`)
- `src/app/dashboard/owner/notifications/loading.tsx` (`detail`)
- `src/app/dashboard/owner/profile/loading.tsx` (`settings`)
- `src/app/dashboard/owner/settings/loading.tsx` (`settings`)

Sidebar and header stay completely mounted during route transitions (Bonus Prompt 15.1 preserved — zero white flash, zero fake percentages).

## 2. Honest Empty States
- **First-Time Owner (0 Properties):** Warm onboarding card with 3-step honest guidance and `Post Your First Property` CTA (`screenshots/states/09-owner-first-time-empty-1440.png`).
- **No Buyer Enquiries:** Clear explanation inside `OwnerRecentEnquiriesCard` without fake seeker messages.
- **No Recorded Views:** Honest message inside `OwnerAnalyticsChart` explaining views appear once public visitors inspect live listings.
- **No Property Photos:** Calm architectural fallback (`"No property photos uploaded yet"`) instead of stock photos.
- **No Pending Actions:** Action Required Center cleanly omits itself instead of rendering an empty warning card.

## 3. Recoverable Error Handling
- `OwnerOverviewView` supports explicit `role="alert"` error banners with a live `Retry` action calling `/api/owner/overview` (`cache: "no-store"`), retaining the last confirmed portfolio state rather than misrepresenting network failure as zero properties (`screenshots/states/11-owner-error-recovery-1440.png`).
