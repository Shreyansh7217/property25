# 09 — Property Management Detail Workspace (`BrokerPropertyCockpit`)

**Production File:** `src/components/broker/broker-property-cockpit.tsx`  
**Route:** `/dashboard/broker/properties/[id]` (with route-level skeleton in `src/app/dashboard/broker/properties/[id]/loading.tsx`)

---

## 1. Architectural Structure

1. **Cockpit Header Card:** Back link to `/dashboard/broker/properties`, `BrokerStatusBadge`, mono `referenceCode`, `purpose · category · type` pill, conditional `Verified Listing` pill (ONLY when `detail.isVerified === true`), organization badge, `28px` display title, locality/city/state + version (`vN`), and quick actions (`Edit & Media`, `Analytics`, `Private Preview`, and `Live Listing` ONLY when `status === "ACTIVE"`).
2. **Moderation Feedback Alert Banner:** Automatically rendered when `detail.moderationReason` is present or status is `REJECTED` / `CHANGES_REQUESTED`, displaying the exact recorded moderation message plus direct `Edit Listing` and `Resubmit` (confirmation-protected) buttons.
3. **4-Card Real Engagement Strip:** Strictly separates `Total Views` (`viewsTotal`), `Unique Visitors` (`uniqueViewsTotal`), `Property Enquiries` (`enquiryCount` → linked to `/dashboard/broker/leads`), and `Saved Favorites` (`favoriteCount`).
4. **5-Section Operational Tabs (`role="tablist"`):**
   - **Overview:** Cover photo + structured specs (`Asking Price`, `Carpet Area`, conditional `Configuration` BHK, `Legal Owner Record`, `Listed By`, `Assigned Agent`), confirmation-protected lifecycle controls, `Listing Description`, and right-rail `PropertyCompletenessChecklist`.
   - **Media (`N`):** Responsive 4:3 media grid with Cover pill, moderation status pill, Lightbox `Dialog`, and `Upload, Reorder & Set Cover` action into `/edit`.
   - **Approval & Timeline (`N`):** Chronological vertical stepper from real `detail.moderationHistory[]` formatted into human-readable transitions (`Approve Listing (Pending Review → Published)`) with IST timestamps.
   - **Ownership & Docs:** Embeds `ListingDocumentationEditor` backed by `/api/broker/properties/[id]/documentation`.
   - **Team & Assignment:** Reassignment form (rendered ONLY when `detail.canReassign && detail.organization`) + chronological `assignmentHistory[]` audit log.
