# 16 — Approval Tracking & Publication Workflows

Upgraded inside `OwnerPropertyCockpit` (`src/components/owner/owner-property-cockpit.tsx`) using `buildApprovalStages()`:

- **4-Stage Honest Progress Strip:** Visualizes exact backend state across `Step 01 Draft Created`, `Step 02 Submitted`, `Step 03 Under Review / Changes Required / Approved`, and `Step 04 Published Live` — zero fabricated approval percentages, zero fake reviewer names, and zero invented approval ETAs.
- **Changes Required / Rejected Callout:** Displays exact `detail.moderationReason` inside an approachable amber attention banner paired with a direct `Edit & Update Listing` button (`/dashboard/owner/properties/[id]/edit`).
- **Pending Revision Safety:** When an active published listing has a queued edit (`detail.pendingRevision`), renders `"Pending Revision Queued for Moderation"` with the proposed title/price and confirms the live listing remains publicly visible until moderators decide.
- **Chronological Timeline:** Displays real `moderationHistory` and `statusHistory` entries formatted in IST (`Asia/Kolkata`) without fabricating missing history.
- **Strict Moderation Enforcement:** Frontend never bypasses backend moderation or `assertOwnerSubmission()` rules; `View Public Page` appears strictly when `status === "ACTIVE"`.
