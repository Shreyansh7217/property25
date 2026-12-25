# 13 — Appointment Lifecycle and Status Matrix

## Site Visit Status Definitions (`SITE_VISIT_STATUSES`)

| Backend Status | Owner UI Label | Workspace Bucket | Confirmed? | Permitted Owner Actions | Consequences / Guardrails |
| --- | --- | --- | --- | --- | --- |
| `REQUESTED` | **Visit Requested** | Pending Requests | **No** | `Confirm Visit`, `Propose New Time`, `Decline Visit` | Clearly badged amber as awaiting confirmation; never counted as Confirmed Upcoming. |
| `PENDING_CONFIRMATION` | **Visit Requested** | Pending Requests | **No** | `Confirm Visit`, `Propose New Time`, `Decline Visit` | Same non-confirmed handling as `REQUESTED`. |
| `RESCHEDULE_REQUESTED` | **Reschedule Requested** | Pending Requests | **No** | `Confirm Visit`, `Propose New Time`, `Decline Visit` | Distinct from confirmed slots until explicitly approved. |
| `CONFIRMED` | **Confirmed** | Upcoming | **Yes** | `Mark Completed`, `Propose New Time`, `Decline Visit` | Counted under `Upcoming Confirmed` (and `Today's Visits` if IST date matches today). |
| `RESCHEDULED` | **New Time Proposed** | Upcoming | **No (Pending Buyer Ack)** | `Mark Completed`, `Propose New Time`, `Decline Visit` | Explicitly distinguished from `Confirmed` so buyer acceptance is never fabricated. |
| `COMPLETED` | **Completed** | Completed | **Yes** | None (terminal) | Requires explicit owner confirmation; never auto-marked completed when time passes; never marks property sold/rented. |
| `DECLINED` | **Declined** | Cancelled & Declined | **No** | None (terminal) | Requires confirmation `AlertDialog`; preserves enquiry history. |
| `CANCELLED` | **Cancelled** | Cancelled & Declined | **No** | None (terminal) | Never counted as upcoming; buyer-initiated cancellations preserved cleanly. |
| `NO_SHOW` | **Did Not Attend** | Cancelled & Declined | **No** | None (terminal) | Read-only display when present. |

## Enquiry Status Lifecycle (`ownerEnquiryActionSchema`)
- Owner-supported target statuses: `CONTACTED` (*Responded to buyer*), `NEGOTIATION` (*In discussion*), `CLOSED_WON` (*Closed (enquiry completed)*), `CLOSED_LOST` (*Not proceeding*, requires reason `>= 3` chars), `NOT_INTERESTED` (*Buyer not interested*, requires reason `>= 3` chars).
- Buyers always receive privacy-safe progress labels (`BUYER_SAFE_STATUS_LABELS`) rather than raw internal codes.
