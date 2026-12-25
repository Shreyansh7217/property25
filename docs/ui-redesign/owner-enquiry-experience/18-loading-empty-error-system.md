# 18 — Loading, Empty, and Error Recovery System

## 1. Loading Architecture (Preserving Bonus Prompt 15.1)
- **Route Boundary:** `src/app/dashboard/owner/enquiries/loading.tsx` renders `<OwnerRouteSkeleton variant="enquiries" />` immediately on navigation while keeping `OwnerDashboardShell` mounted and stable.
- **Layout-Matched Skeleton (`src/components/owner/owner-route-skeleton.tsx`):** Mirrors exact final proportions — Page Header + 4 Summary Metric Cards + Status Tabs & Filter Bar + `xl:` 2-Panel Split Inbox List & Detail Card — with `role="status"`, `aria-busy="true"`, screen-reader label, and `motion-reduce:animate-none` (zero fake percentages, zero fictional buyer names).
- **Screenshot Proof:** `screenshots/after-loading-skeleton-1440.png`.

## 2. Distinct Empty & Neutral States
| State | Trigger | Heading & Guidance | Recovery Action | Screenshot Proof |
| --- | --- | --- | --- | --- |
| First-Time Owner Empty | `totalCount === 0` & no active filters | **No buyer enquiries yet** — explains enquiries appear automatically when buyers contact via Property25 (no paid upsell) | `View My Properties`, `Post Property` | `after-empty-enquiries-1440.png` |
| Filtered Empty | Active status/property/search filter returns `0` matches | **No enquiries match your filters** — cites active property filter when set | `Clear all filters` | Verified in tests |
| Desktop Unselected State | Desktop inbox with `selectedId === null` | **Select an enquiry** — calm neutral empty right pane | Choose any list row | `after-unselected-inbox-1440.png` |
| Empty Site Visits | Zero site visits across portfolio or filter | **No upcoming site visits** / **No confirmed appointments yet** / **No visits match your current filter** | `View My Properties` or `Show All Visits` | `after-empty-visits-1440.png` |

## 3. Mutation Pending States & Error Recovery
- **Request Sequencing (`requestSeqRef`):** Rapid filter/tab switches discard stale out-of-order HTTP responses so earlier queries never overwrite newer results.
- **Double-Submit Prevention:** `actionBusy` disables all mutation triggers and renders inline pending text/spinners (`Confirming...`, `Saving...`) until authoritative server completion.
- **Recoverable Error Banner (`role="alert"`):** Never hides previously loaded enquiries or masquerades as an empty inbox. Provides an explicit **Retry** button and plain-language guidance when network connectivity is interrupted before confirmation (never auto-retrying uncertain mutations).
- **Screenshot Proof:** `screenshots/after-error-recovery-1440.png`.
